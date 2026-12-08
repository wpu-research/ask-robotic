'use client'
// Drone Lab: tek simülasyon ekranı. Üstte aşama şeridi, solda görev adımları, ortada TEK 3B sahne (atölye masası + pist aynı dünyada),
// sağda (aşama 1-3) ya da sahnenin altında (aşama 4-6) aşamaya özel panel. Aşama değişince sahne ve drone aynı kalır; yalnız kamera
// (masadan piste animasyon), ortam ve panel değişir. Aşama 4-5: blok/Python sonucu ortak sahnede oynar; aşama 6: kumandayla uçuş.
// Hepsi öğrencinin kendi drone'unu (model + fizik) kullanır. Durum 'drone:lab:v1' (localStorage); her aşama bitince öğrenme olayı yazılır.
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildToQuadParams, type Selection } from '@/lib/drone/garaj'
import {
  EXPECTED_SPIN, SLOT_IDS, TEST_ORDER, accepts, chooseIntent, isPlaced, place, propIssues, remove, slotBlocker, swapPart, type Assembly, type Held, type SlotId, type Spin,
} from '@/lib/drone/lab/assembly'
import { intentById } from '@/lib/drone/lab/intents'
import { buildOf, emptyLabState, loadLab, saveLab, type Failsafe, type LabState } from '@/lib/drone/lab/state'
import { STAGES, STAGE_IDS, WORKSHOP_STAGES, nextStage, stageOutcomeIds, type StageId } from '@/lib/drone/lab/stages'
import { stageComplete, stageStatuses, stepsFor, suggestedStage } from '@/lib/drone/lab/steps'
import { recordAttempt } from '@/lib/learning/browser'
import { AyarPanel, ElektronikPanel, MekanikPanel, Message } from './lab-panels'
import { sceneModeOf } from '@/lib/drone/lab/flight'
import type { FlyHud, PlaybackInfo, TraceCam } from './flight-layer'
import { FlyOverlay, FlyPanel, TraceBar, TraceHud } from './lab-flight'
import { LabScene, type Focus, type LabSceneApi } from './lab-scene'
import './lab.css'

const DroneBlocksLab = dynamic(() => import('../drone-blocks-lab').then((m) => m.DroneBlocksLab), { ssr: false, loading: () => <p className="lab-loading">…</p> })
const DroneCodeLab = dynamic(() => import('../drone-code-lab').then((m) => m.DroneCodeLab), { ssr: false, loading: () => <p className="lab-loading">…</p> })

type Lang = 'tr' | 'en'
type Msg = { text: string; kind: 'info' | 'warn' | 'ok' } | null
const BLOCK_ACH: Record<string, string> = { 'ilk-kalkis': 'bl-ilk', kare: 'bl-kare', kapi: 'bl-kapi' }
const PY_ACH: Record<string, string> = { hover: 'py-hover', square: 'py-square', 'pid-alt': 'py-pid' }
const ELEC_ORDER: SlotId[] = ['esc', 'fc', 'rx', 'vtx', 'battery']

export function DroneLab({ lang, initialStage, gorev }: { lang: Lang; initialStage: StageId | null; gorev: string | null }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [lab, setLab] = useState<LabState>(emptyLabState)
  const [ready, setReady] = useState(false)
  const [stage, setStageState] = useState<StageId>(initialStage ?? 'mekanik')
  const [held, setHeld] = useState<Held | null>(null)
  const [msg, setMsg] = useState<Msg>(null)
  const [hintLvl, setHintLvl] = useState<Record<string, number>>({})
  const [flash, setFlash] = useState<StageId | null>(null)
  const [mtab, setMtab] = useState<'gorev' | 'panel'>('panel')
  const [running, setRunning] = useState(false)
  const [spin, setSpin] = useState<number | null>(null)
  const [sceneApi, setSceneApi] = useState<LabSceneApi | null>(null)
  const [hud, setHud] = useState<FlyHud | null>(null)
  const [pbInfo, setPbInfo] = useState<PlaybackInfo | null>(null)
  const [traceCam, setTraceCam] = useState<TraceCam>('free')
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const msgTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // yükle (hidrasyondan sonra), URL'deki aşama yoksa önerilen aşamayı aç
  useEffect(() => {
    let s = loadLab(window.localStorage)
    if (gorev && stageOf(initialStage) === 'mekanik' && !s.assembly.intent) { const it = intentById(gorev); if (it) s = { ...s, assembly: chooseIntent(it.id) } }
    setLab(s)
    if (!initialStage) setStageState(suggestedStage(s) ?? 'ucus')
    setReady(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (ready) saveLab(window.localStorage, lab) }, [lab, ready])
  useEffect(() => () => { timers.current.forEach(clearTimeout); if (msgTimer.current) clearTimeout(msgTimer.current) }, [])

  const setStage = useCallback((s: StageId) => {
    setStageState(s); setHeld(null); setMtab('panel'); setFlash(null)
    try { const u = new URL(window.location.href); u.searchParams.set('asama', s); u.searchParams.delete('gorev'); window.history.replaceState(null, '', u) } catch { /* yok say */ }
  }, [])

  // aşama bitince öğrenme olayı (bir kez) ve tebrik şeridi
  useEffect(() => {
    if (!ready) return
    for (const s of STAGE_IDS) {
      if (!lab.done[s] && stageComplete(s, lab)) {
        recordAttempt({ itemId: STAGES[s].itemId, outcomeIds: stageOutcomeIds(s), correct: true, source: 'drone-lab' })
        setLab((l) => ({ ...l, done: { ...l.done, [s]: true } }))
        setFlash(s)
      }
    }
  }, [lab, ready])

  const say = useCallback((text: string, kind: 'info' | 'warn' | 'ok' = 'info') => {
    setMsg({ text, kind })
    if (msgTimer.current) clearTimeout(msgTimer.current)
    msgTimer.current = setTimeout(() => setMsg(null), 7000)
  }, [])
  const a = lab.assembly
  const setA = (n: Assembly) => setLab((l) => ({ ...l, assembly: n }))
  const mark = useCallback((id: string) => setLab((l) => (l.ach[id] ? l : { ...l, ach: { ...l.ach, [id]: true } })), [])

  // ---------------------------------------------------------------- yerleştirme
  const onSlot = (slot: SlotId | null, kind: Held | null) => {
    const k = kind ?? held
    if (!slot) { say(k ? t('Parçayı parlayan yuvalardan birine bırak.', 'Drop the part on one of the glowing slots.') : t('Önce tepsiden bir parça seç.', 'Pick a part from the tray first.'), 'info'); return }
    if (!k) { say(t('Önce tepsiden bir parça seç (motor, pervane CW/CCW...).', 'Pick a part from the tray first (motor, propeller CW/CCW...).'), 'info'); return }
    const r = place(a, slot, k)
    if (!r.ok) { say(r.why[lang], 'warn'); return }
    setA(r.a)
    if (slot.startsWith('prop')) {
      const i = Number(slot[4]), bad = propIssues(r.a).find((x) => x.slot === i)
      if (bad) say(lang === 'en' ? bad.en : bad.tr, 'warn')
      else say(t(`Doğru: bu motor ${EXPECTED_SPIN[i].toUpperCase()} döner, ${EXPECTED_SPIN[i].toUpperCase()} pervane taktın.`, `Correct: this motor spins ${EXPECTED_SPIN[i].toUpperCase()}, you fitted a ${EXPECTED_SPIN[i].toUpperCase()} propeller.`), 'ok')
    } else setMsg(null)
    // tepsiyi otomatik ilerlet: motorlar bitince tutulan parça boşalır
    if (slot.startsWith('motor') && r.a.motors.every(Boolean)) setHeld(null)
    else if (!slot.startsWith('motor') && !slot.startsWith('prop')) setHeld(null)
  }
  const onAllMotors = () => {
    let n = a
    for (const sl of ['motor0', 'motor1', 'motor2', 'motor3'] as SlotId[]) { const r = place(n, sl, 'motor'); if (r.ok) n = r.a }
    setA(n); setHeld(null); say(t('Dört motor takıldı. Şimdi pervaneler: her motorun yönü farklı.', 'All four motors fitted. Now the propellers: each motor spins differently.'), 'ok')
  }
  const onPlace = (slot: SlotId | null, h: Held) => onSlot(slot, h)
  const onIntent = (id: string) => { const it = intentById(id); if (!it) return; setA(chooseIntent(it.id)); setHeld('motor'); say(t(`${it.title.tr}: gövde atölye masasına geldi. Şimdi motorları tak.`, `${it.title.en}: the frame is on the table. Now fit the motors.`), 'ok') }
  const onSwap = (cat: Parameters<typeof swapPart>[1], id: string) => { setA(swapPart(a, cat, id)); say(t('Parça değişti: yuvadaki bağlı parçalar çıkarıldı, yeniden tak.', 'Part changed: dependent parts were removed, fit them again.'), 'info') }
  const onRemove = (slot: SlotId) => setA(remove(a, slot))

  const build = useMemo(() => buildOf(lab), [lab])
  const mine = build.ok
  const quad = useMemo(() => (mine ? buildToQuadParams(build) ?? undefined : undefined), [mine, build])
  const flyParts: Selection | undefined = mine ? (build.parts as Selection) : undefined

  // ---------------------------------------------------------------- ayar testi
  const runTest = () => {
    if (running) return
    setRunning(true)
    TEST_ORDER.forEach((slot, n) => timers.current.push(setTimeout(() => setSpin(slot), n * 1500)))
    timers.current.push(setTimeout(() => { setSpin(null); setRunning(false); setLab((l) => ({ ...l, test: { ...l.test, ran: true } })) }, TEST_ORDER.length * 1500))
  }
  const setPropsOff = (off: boolean) => {
    if (running) return
    setLab((l) => ({ ...l, test: { ...l.test, propsOff: off, offEver: l.test.offEver || off } }))
  }
  const answer = (slot: number, s: Spin) => setLab((l) => { const answers = [...l.test.answers]; answers[slot] = s; return { ...l, test: { ...l.test, answers } } })
  const setFailsafe = (f: Failsafe) => setLab((l) => ({ ...l, test: { ...l.test, failsafe: f } }))

  // ---------------------------------------------------------------- sahne parametreleri
  const workshop = WORKSHOP_STAGES.includes(stage)
  const sceneMode = sceneModeOf(stage)
  const hot = useMemo<SlotId[]>(() => {
    if (!a.intent || !workshop) return []
    if (stage === 'mekanik') {
      const free = (s: SlotId) => !isPlaced(a, s) && !slotBlocker(a, s)
      if (held) return SLOT_IDS.filter((s) => accepts(s, held) && free(s))
      if (!a.motors.every(Boolean)) return SLOT_IDS.filter((s) => s.startsWith('motor') && free(s))
      if (!a.props.every(Boolean)) return SLOT_IDS.filter((s) => s.startsWith('prop') && free(s))
      return []
    }
    if (stage === 'elektronik') {
      const nxt = ELEC_ORDER.find((s) => !isPlaced(a, s))
      return nxt && !slotBlocker(a, nxt) ? [nxt] : []
    }
    return []
  }, [a, held, stage, workshop])
  const bad = useMemo(() => propIssues(a).map((x) => x.slot), [a])
  const focus: Focus = stage === 'elektronik' ? 'stack' : stage === 'ayar' ? 'top' : 'body'
  const testView = useMemo(() => ({ propsOff: lab.test.propsOff, spinSlot: spin }), [lab.test.propsOff, spin])

  useEffect(() => {
    if (!hud || stage !== 'ucus') return
    if (hud.alt > 0.4) mark('fl-kalk')
    if (hud.phase === 'full') mark('fl-egitim') // eğitim kapıları geçildi
    if (hud.phase === 'full' && hud.passed >= 3) mark('fl-kapi')
    if (hud.phase === 'full' && hud.finished) mark('fl-bitir')
  }, [hud, stage, mark])

  const steps = stepsFor(stage, lab)
  const doneCount = steps.filter((s) => s.done).length
  const cur = steps.find((s) => !s.done && !s.optional) ?? steps.find((s) => !s.done) ?? null
  const status = stageStatuses(lab)
  const suggested = suggestedStage(lab)
  const complete = stageComplete(stage, lab)
  const nxt = nextStage(stage)

  const stageTitle = STAGES[stage].title[lang]

  return (
    <div className="lab" data-testid="drone-lab" data-stage={stage} data-ready={ready || undefined}>
      <nav className="lab-strip" aria-label={t('Aşamalar', 'Stages')} data-testid="lab-strip">
        <ol>
          {STAGE_IDS.map((s) => (
            <li key={s}>
              <button type="button" className={`lab-st ${status[s]} ${s === stage ? 'cur' : ''}`} aria-current={s === stage ? 'step' : undefined} onClick={() => setStage(s)} data-testid={`lab-stage-${s}`} data-status={status[s]}>
                <i aria-hidden="true">{status[s] === 'done' ? '✓' : STAGES[s].n}</i>
                <span><b>{STAGES[s].short[lang]}</b><small className="lab-st-full">{STAGES[s].title[lang]}</small></span>
                {s === suggested && s !== stage && <em>{t('sıradaki', 'next')}</em>}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="lab-now" data-testid="lab-now">
        <b>{stageTitle}</b>
        <span>{cur ? `${t('Şimdi', 'Now')}: ${cur.title[lang]}` : t('Tüm adımlar tamam.', 'All steps done.')}</span>
        <small>{doneCount}/{steps.length}</small>
      </div>

      <div className="lab-mtabs" role="tablist" aria-label={t('Panel', 'Panel')}>
        <button type="button" role="tab" aria-selected={mtab === 'gorev'} onClick={() => setMtab('gorev')} data-testid="lab-tab-gorev">{t('Görev', 'Tasks')}</button>
        <button type="button" role="tab" aria-selected={mtab === 'panel'} onClick={() => setMtab('panel')} data-testid="lab-tab-panel">{workshop ? t('Parçalar', 'Parts') : t('Uygulama', 'Workspace')}</button>
      </div>

      <div className={`lab-grid ${workshop ? 'ws' : 'emb'}`} data-mtab={mtab}>
        <aside className="lab-steps" aria-label={t('Görev adımları', 'Task steps')} data-testid="lab-steps">
          <h2>{t('Görev', 'Task')}: {stageTitle}</h2>
          <p className="lab-sub">{STAGES[stage].intro[lang]}</p>
          <ol>
            {steps.map((s) => {
              const isCur = cur?.id === s.id
              const lvl = hintLvl[s.id] ?? 0
              return (
                <li key={s.id} className={`${s.done ? 'done' : ''} ${isCur ? 'cur' : ''}`} data-testid={`lab-step-${s.id}`} data-done={s.done}>
                  <i aria-hidden="true">{s.done ? '✓' : isCur ? '▶' : '○'}</i>
                  <div>
                    <span>{s.title[lang]}{s.optional && <small> ({t('ek', 'extra')})</small>}</span>
                    {isCur && !s.done && (
                      <div className="lab-hint">
                        {lvl > 0 && <p data-testid="lab-hint">{s.hints[Math.min(lvl, 3) - 1][lang]}</p>}
                        {lvl < 3 && <button type="button" onClick={() => setHintLvl((h) => ({ ...h, [s.id]: lvl + 1 }))} data-testid="lab-hint-btn">{lvl === 0 ? t('İpucu 1/3', 'Hint 1/3') : t(`İpucu ${lvl + 1}/3`, `Hint ${lvl + 1}/3`)}</button>}
                        {lvl >= 3 && <small>{t('İpucu 3/3', 'Hint 3/3')}</small>}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
          {(complete || flash === stage) && (
            <div className="lab-done" role="status" data-testid="lab-done">
              <b>{t('Aşama tamam!', 'Stage complete!')}</b>
              {nxt ? <button type="button" className="dr-btn go" onClick={() => setStage(nxt)} data-testid="lab-next">{t('Sıradaki', 'Next')}: {STAGES[nxt].title[lang]} →</button> : <p className="lab-sub">{t('Drone akademisinin tüm lab aşamalarını bitirdin.', 'You finished every lab stage.')}</p>}
            </div>
          )}
          {!mine && !workshop && <p className="lab-note warn" data-testid="lab-default-note">{t('Kendi drone\'un henüz uçmaya hazır değil (Mekanik, Elektronik, Ayar). Şimdilik varsayılan 5" drone kullanılıyor.', 'Your own drone is not ready yet (Mechanics, Electronics, Setup). The default 5" drone is used for now.')}</p>}
          {mine && !workshop && <p className="lab-note ok" data-testid="lab-mine-note">{t(`Kendi drone'un uçuyor: ${build.metrics!.auwG.toFixed(0)} g, TWR ${build.metrics!.twr.toFixed(1)}.`, `Your own drone is flying: ${build.metrics!.auwG.toFixed(0)} g, TWR ${build.metrics!.twr.toFixed(1)}.`)}</p>}
        </aside>

        <div className="lab-main">
          <div className="lab-scene-wrap">
            <LabScene lang={lang} assembly={a} hot={hot} bad={bad} focus={focus} test={testView} mode={sceneMode} flightParts={flyParts ?? null} flightQuad={quad ?? null}
              onApi={setSceneApi} onHud={setHud} onPlayback={setPbInfo} onTraceCam={setTraceCam} onSlot={onSlot} />
            {sceneMode === 'trace' && <TraceHud info={pbInfo} />}
            {sceneMode === 'fly' && <FlyOverlay lang={lang} hud={hud} api={sceneApi} />}
            <Message m={workshop ? msg : null} />
          </div>
          {sceneMode === 'trace' && <TraceBar lang={lang} api={sceneApi} info={pbInfo} cam={traceCam} onCam={setTraceCam} />}
        </div>
        {stage === 'bloklar' && <div className="lab-embed" data-testid="lab-embed-bloklar"><DroneBlocksLab lang={lang} initialProgram={gorev && /^[a-z-]+$/.test(gorev) ? gorev : undefined} parts={flyParts} quad={quad} scene={sceneApi} onResult={(r) => { if (r.passed && BLOCK_ACH[r.presetId]) mark(BLOCK_ACH[r.presetId]) }} /></div>}
        {stage === 'python' && <div className="lab-embed" data-testid="lab-embed-python"><DroneCodeLab lang={lang} initialTaskId={gorev ?? undefined} parts={flyParts} quad={quad} scene={sceneApi} onResult={(r) => { if (r.passed && PY_ACH[r.taskId]) mark(PY_ACH[r.taskId]) }} /></div>}
        {stage === 'ucus' && <div className="lab-embed"><FlyPanel lang={lang} api={sceneApi} hud={hud} mine={mine} summary={mine ? t(`Kendi drone'un uçuyor: ${build.metrics!.auwG.toFixed(0)} g, itki/ağırlık ${build.metrics!.twr.toFixed(1)}.`, `Your own drone is flying: ${build.metrics!.auwG.toFixed(0)} g, thrust/weight ${build.metrics!.twr.toFixed(1)}.`) : ''} /></div>}

        {workshop && (
          <aside className="lab-side" data-testid="lab-side">
            {stage === 'mekanik' && <MekanikPanel lang={lang} a={a} held={held} setHeld={setHeld} onPlace={onPlace} onRemove={onRemove} onSwap={onSwap} onIntent={onIntent} onAllMotors={onAllMotors} />}
            {stage === 'elektronik' && <ElektronikPanel lang={lang} a={a} held={held} setHeld={setHeld} onPlace={onPlace} onRemove={onRemove} onSwap={onSwap} onIntent={onIntent} onAllMotors={onAllMotors} onWire={() => { setA({ ...a, wired: true }); say(t('Kablolar bağlandı: 3B modelde göründüler.', 'Wires connected: they now show in the 3D model.'), 'ok') }} />}
            {stage === 'ayar' && <AyarPanel lang={lang} a={a} test={lab.test} running={running} spinSlot={spin} onPropsOff={setPropsOff} onRun={runTest} onAnswer={answer} onFailsafe={setFailsafe} />}
          </aside>
        )}
      </div>
    </div>
  )
}

const stageOf = (s: StageId | null): StageId => s ?? 'mekanik'
