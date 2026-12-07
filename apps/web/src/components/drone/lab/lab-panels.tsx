'use client'
// Drone Lab yan panelleri: Mekanik (amaç + tepsi + yön kontrolü), Elektronik (tepsi + uyumluluk + kablolama), Ayar (motor testi + failsafe + sonuç).
// Mantık lib/drone/lab (saf); burada yalnız görünüm. Parça tepsisi tıkla ve sürükle çalışır; yuva listesi klavye/dokunmatik yedeğidir.
import { useState } from 'react'
import { CATALOG, CATEGORY_LABEL, checkCompatibility, createBuild, partById, wiringFor, type PartCategory, type RuleId, type Severity } from '@/lib/drone/garaj'
import {
  EXPECTED_SPIN, SPIN_WHY, TEST_ORDER, electronicsPlaced, fullSelection, isPlaced, propIssues, slotBlocker, slotLabel, type Assembly, type Held, type SlotId, type Spin,
} from '@/lib/drone/lab/assembly'
import { INTENTS, type IntentId } from '@/lib/drone/lab/intents'
import { FAILSAFES, SAFE_FAILSAFES, type Failsafe, type TestState } from '@/lib/drone/lab/state'
import { bi, type Bi, type Lang } from '@/lib/drone/lab/stages'
import { GarajWiring } from '../garaj-wiring'
import { DRAG_MIME } from './lab-scene'

type T = (tr: string, en: string) => string
const tOf = (lang: Lang): T => (tr, en) => (lang === 'en' ? en : tr)

export interface TrayProps {
  lang: Lang
  a: Assembly
  held: Held | null
  setHeld(h: Held | null): void
  /** Tek tıkla: yuvaya yerleştir (slot null → boş yer). */ onPlace(slot: SlotId | null, held: Held): void
  onRemove(slot: SlotId): void
  onSwap(cat: PartCategory, id: string): void
  onIntent(id: IntentId): void
  onAllMotors(): void
}

function Item({ held, kind, active, disabled, why, label, sub, onPick, children }: { held: Held; kind?: string; active: boolean; disabled?: boolean; why?: string; label: string; sub?: string; onPick(): void; children?: React.ReactNode }) {
  return (
    <button type="button" className={`lab-item ${active ? 'on' : ''}`} data-testid={`lab-item-${kind ?? held}`} aria-pressed={active} disabled={disabled} title={why}
      draggable={!disabled} onClick={onPick}
      onDragStart={(e) => { e.dataTransfer.setData(DRAG_MIME, held); e.dataTransfer.effectAllowed = 'copy' }}>
      <b>{label}</b>{sub && <small>{sub}</small>}{why && <em>{why}</em>}{children}
    </button>
  )
}

/** Parça türünü değiştiren küçük açılır liste (uyumluluk dersleri için). */
function Swap({ cat, a, onSwap, lang }: { cat: PartCategory; a: Assembly; onSwap(c: PartCategory, id: string): void; lang: Lang }) {
  const t = tOf(lang)
  return (
    <label className="lab-swap">
      <span>{t('Parçayı değiştir', 'Change part')}: {CATEGORY_LABEL[cat][lang]}</span>
      <select value={a.chosen[cat] ?? ''} onChange={(e) => onSwap(cat, e.target.value)} data-testid={`lab-swap-${cat}`}>
        {CATALOG[cat].map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  )
}

export function Message({ m }: { m: { text: string; kind: 'info' | 'warn' | 'ok' } | null }) {
  return <p className={`lab-msg ${m?.kind ?? ''}`} role="status" aria-live="polite" data-testid="lab-msg">{m?.text ?? ''}</p>
}

// ------------------------------------------------------------------ 1. Mekanik

const intentLine = (id: IntentId) => {
  const it = INTENTS.find((i) => i.id === id)!
  const f = partById('frame', it.sel.frame), b = partById('battery', it.sel.battery)
  return `${f?.sizeInch}" · ${b?.cells}S · ${f?.wheelbaseMm} mm`
}

export function MekanikPanel(p: TrayProps) {
  const { lang, a } = p
  const t = tOf(lang)
  const iss = propIssues(a)
  const motorsLeft = a.motors.filter((m) => !m).length
  const motor = partById('motor', a.chosen.motor), prop = partById('prop', a.chosen.prop)
  if (!a.intent) {
    return (
      <div className="lab-panel" data-testid="lab-panel-mekanik">
        <h2>{t('Ne tür bir drone kuracaksın?', 'What kind of drone will you build?')}</h2>
        <p className="lab-sub">{t('Amaç, gövdeyi (ve uyumlu parçaları) belirler. Atölye masasında boş gövde seni bekliyor.', 'The purpose picks the frame (and matching parts). An empty frame waits on the workshop table.')}</p>
        <div className="lab-intents">
          {INTENTS.map((i) => (
            <button key={i.id} type="button" className="lab-intent" onClick={() => p.onIntent(i.id)} data-testid={`lab-intent-${i.id}`}>
              <b>{i.title[lang]}</b><span>{i.desc[lang]}</span><small>{intentLine(i.id)}</small>
            </button>
          ))}
        </div>
      </div>
    )
  }
  const slotRow = (i: number) => {
    const mId = `motor${i}` as SlotId, pId = `prop${i}` as SlotId
    const pr = a.props[i]
    const bad = pr && pr !== EXPECTED_SPIN[i]
    return (
      <li key={i} className={bad ? 'bad' : ''} data-testid={`lab-row-${i}`}>
        <span className="lab-row-name">{slotLabel(i, lang)}</span>
        <button type="button" className={`lab-chip ${a.motors[i] ? 'ok' : ''}`} onClick={() => (p.held ? p.onPlace(mId, p.held) : a.motors[i] ? p.onRemove(mId) : p.onPlace(mId, 'motor'))} aria-label={`${slotLabel(i, lang)}: ${t('motor', 'motor')}`}>
          {a.motors[i] ? `✓ ${t('motor', 'motor')}` : t('motor yok', 'no motor')}
        </button>
        <button type="button" className={`lab-chip ${pr ? (bad ? 'bad' : 'ok') : ''}`} disabled={!a.motors[i]} onClick={() => (p.held && p.held.startsWith('prop') ? p.onPlace(pId, p.held) : pr ? p.onRemove(pId) : undefined)} aria-label={`${slotLabel(i, lang)}: ${t('pervane', 'propeller')}`}>
          {pr ? `${bad ? '⚠' : '✓'} ${pr.toUpperCase()}` : t('pervane yok', 'no prop')}
        </button>
      </li>
    )
  }
  return (
    <div className="lab-panel" data-testid="lab-panel-mekanik">
      <h2>{t('Parça tepsisi', 'Part tray')}</h2>
      <p className="lab-sub">{t('Parçaya tıkla, sonra 3B\'de parlayan yuvaya tıkla ya da parçayı sürükleyip bırak.', 'Click a part, then a glowing slot in 3D, or drag the part onto it.')}</p>
      <div className="lab-tray">
        <Item held="motor" active={p.held === 'motor'} label={`${t('Motor', 'Motor')} × ${motorsLeft}`} sub={motor?.name} disabled={motorsLeft === 0} onPick={() => p.setHeld(p.held === 'motor' ? null : 'motor')} />
        <Item held="prop-ccw" active={p.held === 'prop-ccw'} label={t('Pervane CCW ↺', 'Propeller CCW ↺')} sub={prop?.name} onPick={() => p.setHeld(p.held === 'prop-ccw' ? null : 'prop-ccw')} />
        <Item held="prop-cw" active={p.held === 'prop-cw'} label={t('Pervane CW ↻', 'Propeller CW ↻')} sub={prop?.name} onPick={() => p.setHeld(p.held === 'prop-cw' ? null : 'prop-cw')} />
        <Item held="strap" active={p.held === 'strap'} disabled={a.strap} label={t('Batarya askısı', 'Battery strap')} onPick={() => p.onPlace('strap', 'strap')} />
      </div>
      {motorsLeft > 0 && <button type="button" className="dr-btn ghost lab-all" onClick={p.onAllMotors} data-testid="lab-motor-all">{t('Hepsini tak', 'Fit all')}</button>}

      <h3>{t('Montaj durumu', 'Assembly status')}</h3>
      <ul className="lab-rows" aria-label={t('Kollar', 'Arms')}>{[0, 1, 2, 3].map(slotRow)}</ul>
      <p className="lab-sub small">{a.strap ? `✓ ${t('Batarya askısı takıldı', 'Battery strap fitted')}` : t('Batarya askısı henüz yok.', 'No battery strap yet.')}</p>

      <div className={`lab-note ${iss.length ? 'bad' : ''}`} role={iss.length ? 'alert' : undefined} data-testid="lab-spin-note">
        {iss.length ? iss.map((x) => <p key={x.slot}><b>⚠ </b>{lang === 'en' ? x.en : x.tr}</p>) : <p><b>{t('Neden CW ve CCW?', 'Why CW and CCW?')}</b> {SPIN_WHY[lang]}</p>}
        <p className="lab-dirs">{[0, 1, 2, 3].map((i) => <span key={i}>M{[1, 3, 4, 2][i]} {EXPECTED_SPIN[i].toUpperCase()}</span>)}</p>
      </div>
      <details className="lab-more">
        <summary>{t('Parçayı değiştir', 'Change a part')}</summary>
        <Swap cat="motor" a={a} onSwap={p.onSwap} lang={lang} />
        <Swap cat="prop" a={a} onSwap={p.onSwap} lang={lang} />
        <button type="button" className="dr-btn ghost" onClick={() => p.onIntent(a.intent!)}>{t('Baştan başla', 'Start over')}</button>
      </details>
    </div>
  )
}

// ------------------------------------------------------------------ 2. Elektronik

const RULE_WHY: Partial<Record<RuleId, Bi>> = {
  'stack-fc': bi('Neden önemli: vida delikleri uyuşmazsa kart çerçeveye oturmaz; zorlamak kartı kırar.', 'Why it matters: if the screw holes do not match the board does not fit; forcing it breaks the board.'),
  'stack-esc': bi('Neden önemli: vida delikleri uyuşmazsa kart çerçeveye oturmaz; zorlamak kartı kırar.', 'Why it matters: if the screw holes do not match the board does not fit; forcing it breaks the board.'),
  'stack-mismatch': bi('Neden önemli: FC ve ESC aynı delik aralığında olmalı, yoksa üst üste vidalanamaz.', 'Why it matters: FC and ESC need the same hole spacing or they cannot be bolted together.'),
  'prop-fit': bi('Neden önemli: pervane kola ya da komşu pervaneye çarparsa kırılır ve drone kontrolden çıkar.', 'Why it matters: a propeller that hits an arm or its neighbour breaks and the drone loses control.'),
  'prop-motor': bi('Neden önemli: motor belirli pervane boyunda verimli çalışır; yanlış boyda akım artar ya da itki düşer.', 'Why it matters: a motor is efficient only with certain propeller sizes; the wrong size raises current or drops thrust.'),
  'cells-esc': bi('Neden önemli: ESC\'nin elektroniği belli gerilime dayanır; fazlası onu yakar.', 'Why it matters: the ESC electronics tolerate only a certain voltage; more burns it.'),
  'cells-motor': bi('Neden önemli: gerilim motor devrini belirler (KV × V); fazlası motoru ısıtır.', 'Why it matters: voltage sets motor speed (KV × V); too much heats the motor.'),
  'esc-current': bi('Neden önemli: ESC\'nin taşıyabileceğinden fazla akım çeken motor ESC\'yi ısıtıp yakar.', 'Why it matters: a motor drawing more than the ESC can carry overheats and burns it.'),
  'battery-current': bi('Neden önemli: batarya bu akımı verirse gerilimi çöker, ısınır ya da şişer.', 'Why it matters: asked for this current the battery sags, heats or puffs.'),
  uart: bi('Neden önemli: her çevre birimi FC\'de bir seri port (UART) ister; portlar bitince bağlanamaz.', 'Why it matters: every peripheral needs a serial port (UART) on the FC; with none left it cannot connect.'),
  twr: bi('Neden önemli: itki/ağırlık oranı drone\'un havalanıp çevik olmasını belirler.', 'Why it matters: thrust-to-weight decides whether the drone lifts off and how agile it is.'),
}
const SEV: Record<Severity, string> = { error: 'Hata', warning: 'Uyarı', info: 'Bilgi' }
const SEV_EN: Record<Severity, string> = { error: 'Error', warning: 'Warning', info: 'Info' }

const ELEC: Array<{ slot: SlotId; cat: PartCategory; tr: string; en: string }> = [
  { slot: 'esc', cat: 'esc', tr: 'ESC', en: 'ESC' },
  { slot: 'fc', cat: 'fc', tr: 'FC (uçuş kontrolcüsü)', en: 'FC (flight controller)' },
  { slot: 'rx', cat: 'rx', tr: 'Alıcı', en: 'Receiver' },
  { slot: 'vtx', cat: 'vtx', tr: 'VTX / kamera', en: 'VTX / camera' },
  { slot: 'battery', cat: 'battery', tr: 'Batarya', en: 'Battery' },
]

export function ElektronikPanel(p: TrayProps & { onWire(): void }) {
  const { lang, a } = p
  const t = tOf(lang)
  const sel = fullSelection(a)
  const issues = checkCompatibility(sel).filter((i) => i.rule !== 'missing' && i.rule !== 'champ')
  const build = createBuild(sel)
  const wires = wiringFor(sel)
  const uartBad = wires.wires.some((w) => w.error)
  const allPlaced = electronicsPlaced(a)
  const errs = issues.filter((i) => i.severity === 'error').length
  const [showSvg, setShowSvg] = useState(false)
  if (!a.intent) return <div className="lab-panel"><p className="lab-lock" data-testid="lab-gate">{t('Önce Mekanik aşamasında gövdeni seç ve kur.', 'First pick and build your frame in the Mechanics stage.')}</p></div>
  return (
    <div className="lab-panel" data-testid="lab-panel-elektronik">
      <h2>{t('Elektronik parçalar', 'Electronic parts')}</h2>
      <p className="lab-sub">{t('Parçaya tıkla: gövdeye oturur. Listeden başka bir parça seçersen uyumluluk motoru ne olacağını söyler.', 'Click a part: it seats on the frame. Pick another part from the list and the compatibility engine tells you what happens.')}</p>
      <div className="lab-tray one">
        {ELEC.map((x) => {
          const block = slotBlocker(a, x.slot)
          const placed = isPlaced(a, x.slot)
          const part = partById(x.cat, a.chosen[x.cat])
          return (
            <div key={x.slot} className="lab-elec">
              <Item held={x.slot as Held} active={false} disabled={placed || !!block} why={!placed ? block?.[lang] : undefined} label={`${placed ? '✓ ' : ''}${t(x.tr, x.en)}`} sub={part?.name} onPick={() => p.onPlace(x.slot, x.slot as Held)} />
              <Swap cat={x.cat} a={a} onSwap={p.onSwap} lang={lang} />
            </div>
          )
        })}
      </div>

      <section className="lab-compat" data-testid="lab-compat" data-ok={build.ok} aria-label={t('Uyumluluk', 'Compatibility')}>
        <h3>{t('Uyumluluk', 'Compatibility')} <span className={`lab-badge ${errs ? 'bad' : issues.length ? 'warn' : 'ok'}`}>{errs ? t(`${errs} hata`, `${errs} error(s)`) : issues.length ? t('Uyarı var', 'Warnings') : t('Sorun yok', 'All good')}</span></h3>
        {issues.length === 0 && <p className="lab-sub small">{t('Seçtiğin parçalar birbirine uyuyor.', 'Your parts fit together.')}</p>}
        <ul>
          {issues.map((i, k) => (
            <li key={`${i.rule}-${k}`} className={i.severity}><b>{(lang === 'en' ? SEV_EN : SEV)[i.severity]}: </b>{lang === 'en' ? i.en : i.tr}{RULE_WHY[i.rule] && <small>{RULE_WHY[i.rule]![lang]}</small>}</li>
          ))}
        </ul>
      </section>

      <section className="lab-wiring" data-testid="lab-wiring">
        <h3>{t('Kablolama özeti', 'Wiring summary')} <span className={`lab-badge ${uartBad ? 'bad' : 'ok'}`}>UART {wires.uartsUsed}/{wires.uartsFree}</span></h3>
        <ul>
          {wires.wires.slice(0, 20).map((w, i) => <li key={i} className={w.error ? 'error' : w.kind}><i aria-hidden="true" />{lang === 'en' ? w.en : w.tr}</li>)}
        </ul>
        <button type="button" className="dr-btn go" disabled={!allPlaced || uartBad || errs > 0 || a.wired} onClick={p.onWire} data-testid="lab-wire">{a.wired ? `✓ ${t('Kablolar bağlandı', 'Wires connected')}` : t('Kabloları bağla', 'Connect wires')}</button>
        {!allPlaced && <p className="lab-sub small">{t('Önce beş parçanın hepsini tak.', 'Fit all five parts first.')}</p>}
        <button type="button" className="dr-btn ghost" onClick={() => setShowSvg((s) => !s)}>{showSvg ? t('Şemayı gizle', 'Hide diagram') : t('Kablo şemasını göster', 'Show wiring diagram')}</button>
        {showSvg && <GarajWiring sel={sel} lang={lang} />}
      </section>
    </div>
  )
}

// ------------------------------------------------------------------ 3. Ayar ve test

const FS_TEXT: Record<Failsafe, { t: Bi; why: Bi }> = {
  drop: { t: bi('Motorları hemen kes', 'Cut motors immediately'), why: bi('Drone olduğu yerden düşer; insanın üstüne düşebilir. Yalnız çok alçakta mantıklı.', 'It drops from where it is, maybe on someone. Only sensible very low.') },
  land: { t: bi('Alçalıp in', 'Descend and land'), why: bi('Güvenli: drone olduğu yere yavaşça iner, sinyal dönerse kontrolü geri alırsın.', 'Safe: it lands slowly where it is; if the link returns you take over.') },
  rth: { t: bi('Eve dön (GPS)', 'Return home (GPS)'), why: bi('Güvenli: GPS ile kalkış noktasına uçar ve iner. GPS ve yeterli batarya gerekir.', 'Safe: flies back to takeoff by GPS and lands. Needs GPS and enough battery.') },
  hold: { t: bi('Son komutu sürdür', 'Keep the last command'), why: bi('Tehlikeli: ileri uçuyorsa ileri uçmaya devam eder ve kaybolur (flyaway).', 'Dangerous: if flying forward it keeps going and is lost (flyaway).') },
}

export interface AyarProps {
  lang: Lang
  a: Assembly
  test: TestState
  running: boolean
  spinSlot: number | null
  onPropsOff(off: boolean): void
  onRun(): void
  onAnswer(slot: number, s: Spin): void
  onFailsafe(f: Failsafe): void
}

export function AyarPanel(p: AyarProps) {
  const { lang, a, test } = p
  const t = tOf(lang)
  const build = createBuild(fullSelection(a))
  const m = build.metrics
  if (!a.intent) return <div className="lab-panel"><p className="lab-lock" data-testid="lab-gate">{t('Önce Mekanik ve Elektronik aşamalarında drone\'unu kur.', 'First build your drone in the Mechanics and Electronics stages.')}</p></div>
  const twrClass = !m ? '' : m.twr < 1.2 ? 'bad' : m.twr < 4 ? 'warn' : 'ok'
  return (
    <div className="lab-panel" data-testid="lab-panel-ayar">
      <h2>{t('Motor testi (pervanesiz)', 'Motor test (no propellers)')}</h2>
      <div className="lab-btnrow">
        <button type="button" className="dr-btn ghost" onClick={() => p.onPropsOff(!test.propsOff)} disabled={p.running} data-testid="lab-props-off" aria-pressed={test.propsOff}>
          {test.propsOff ? t('Pervaneleri geri tak', 'Put props back') : t('Pervaneleri çıkar', 'Take props off')}
        </button>
        <button type="button" className="dr-btn go" onClick={p.onRun} disabled={!test.propsOff || p.running} data-testid="lab-run-test">{p.running ? t('Test sürüyor…', 'Testing…') : t('Testi başlat', 'Start test')}</button>
      </div>
      {!test.propsOff && !test.offEver && <p className="lab-sub small">{t('Güvenlik: motor testinden önce pervaneleri çıkar.', 'Safety: take the propellers off before the motor test.')}</p>}
      {p.spinSlot !== null && <p className="lab-spinning" data-testid="lab-spinning">{t('Dönüyor', 'Spinning')}: {slotLabel(p.spinSlot, lang)}</p>}

      <h3>{t('Motor yönü: sen söyle', 'Motor direction: you tell')}</h3>
      <ul className="lab-rows ans" aria-label={t('Motor yönleri', 'Motor directions')}>
        {TEST_ORDER.map((slot) => {
          const ans = test.answers[slot]
          const ok = ans === EXPECTED_SPIN[slot]
          return (
            <li key={slot} className={ans ? (ok ? 'okrow' : 'bad') : ''}>
              <span className="lab-row-name">{slotLabel(slot, lang)}</span>
              {(['ccw', 'cw'] as Spin[]).map((s) => <button key={s} type="button" className={`lab-chip ${ans === s ? (ok ? 'ok' : 'bad') : ''}`} disabled={!test.ran} aria-pressed={ans === s} onClick={() => p.onAnswer(slot, s)} data-testid={`lab-ans-${slot}-${s}`}>{s.toUpperCase()}</button>)}
              {ans && !ok && <small>{t(`Yanlış: M${[1, 3, 4, 2][slot]} ${EXPECTED_SPIN[slot].toUpperCase()} döner.`, `Wrong: M${[1, 3, 4, 2][slot]} spins ${EXPECTED_SPIN[slot].toUpperCase()}.`)}</small>}
            </li>
          )
        })}
      </ul>
      {!test.ran && <p className="lab-sub small">{t('Önce testi başlat, motorların döndüğünü izle.', 'Start the test first and watch the motors spin.')}</p>}

      <h3>{t('Failsafe: sinyal kopunca', 'Failsafe: when the link drops')}</h3>
      <div className="lab-fs" role="radiogroup" aria-label="Failsafe">
        {FAILSAFES.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={test.failsafe === f} className={`lab-fs-opt ${test.failsafe === f ? (SAFE_FAILSAFES.includes(f) ? 'ok' : 'bad') : ''}`} onClick={() => p.onFailsafe(f)} data-testid={`lab-fs-${f}`}>
            <b>{FS_TEXT[f].t[lang]}</b>
            {test.failsafe === f && <small>{FS_TEXT[f].why[lang]}</small>}
          </button>
        ))}
      </div>

      <section className={`lab-result ${twrClass}`} data-testid="lab-result" aria-label={t('Sonuç kartı', 'Result card')}>
        <h3>{t('Sonuç kartı', 'Result card')} <span className={`lab-badge ${build.ok ? 'ok' : build.complete ? 'bad' : 'warn'}`}>{build.ok ? t('Uçmaya hazır', 'Ready to fly') : build.complete ? t('Düzeltilmeli', 'Needs fixes') : t('Eksik parça', 'Missing parts')}</span></h3>
        {m ? (
          <dl>
            <div><dt>AUW</dt><dd data-testid="lab-auw">{m.auwG.toFixed(0)} g</dd></div>
            <div><dt>TWR</dt><dd data-testid="lab-twr">{m.twr.toFixed(1)} : 1</dd></div>
            <div><dt>{t('Uçuş süresi', 'Flight time')}</dt><dd data-testid="lab-flight">{m.flightMin.toFixed(1)} {t('dk', 'min')}</dd></div>
            <div><dt>{t('Askıda gaz', 'Hover throttle')}</dt><dd>%{(m.hoverThrottle * 100).toFixed(0)}</dd></div>
          </dl>
        ) : <p className="lab-sub small">{t('Tüm parçalar seçili olunca hesaplanır.', 'Computed once all parts are chosen.')}</p>}
        <small>{t('TWR = 4 · itki / AUW (tablo itkisi −%15). Uçuş süresi askıda, %80 kapasiteyle.', 'TWR = 4 · thrust / AUW (table thrust −15%). Flight time while hovering, 80% capacity.')}</small>
        {m && m.twr < 2 && <p className="lab-note bad">{t('TWR 2:1\'in altında: drone güçlükle havalanır. Daha güçlü motor ya da hafif parça seç.', 'TWR is below 2:1: the drone barely lifts off. Pick stronger motors or lighter parts.')}</p>}
        {build.issues.filter((i) => i.severity === 'error').map((i, k) => <p key={k} className="lab-note bad">{lang === 'en' ? i.en : i.tr}</p>)}
      </section>
    </div>
  )
}
