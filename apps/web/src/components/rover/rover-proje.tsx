'use client'
// Rover dönem sonu projesi: Mekanik → Elektronik → Yazılım → (Simülasyon) → Rapor → Teslim. Rover'ın IDE görevlerinde resmi deneme yazılım adımındadır.
// Veri sunucuda (`/api/rover/proje`); her değişiklik kısa gecikmeyle kaydedilir. Öğretmen `?ogretmen=<sınıf>&proje=<id>` ile salt okunur açar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { MikroEditor } from '@/components/mikro/mikro-editor'
import { evaluateGoals } from '@/lib/mikro/goals'
import { runMission } from '@/lib/mikro/robot-missions'
import { project as mkProject, onStart } from '@/lib/mikro/program'
import type { MikroProject } from '@/lib/mikro/types'
import type { Circuit } from '@/lib/lab/contract'
import { emptyData, emptyReport, REPORT_SECTIONS, type RoverData, type RoverReport, type ScenarioResult } from '@/lib/rover/contract'
import { kitAssemblyComplete, ROBOT_IDS, type KitMission as RoverMission, type KitTask, type RobotId, type RobotKit } from '@/lib/rover/kit'
import { KITS, kitOf } from '@/lib/rover/kits'
import { RUBRIC } from '@/lib/rover/task'
import { isKitTask } from '@/lib/rover/task-check'
import type { RoverPins, WiringResult } from '@/lib/rover/contract'
import type { RoverMission as ArenaMission } from '@/lib/rover/missions'
import { MontajStep } from './montaj-step'
import { ElektronikStep } from './elektronik-step'
import { RoverIde } from './rover-ide'
import { RaporStep } from './rapor-step'
import './rover.css'
import './rover-proje.css'

type Step = 'mekanik' | 'elektronik' | 'yazilim' | 'simulasyon' | 'rapor' | 'teslim'
const STEPS: Array<{ id: Step; tr: string; en: string; icon: string }> = [
  { id: 'mekanik', tr: 'Mekanik', en: 'Mechanics', icon: '🔩' },
  { id: 'elektronik', tr: 'Elektronik', en: 'Electronics', icon: '🔌' },
  { id: 'yazilim', tr: 'Yazılım', en: 'Software', icon: '🧩' },
  { id: 'simulasyon', tr: 'Simülasyon', en: 'Simulation', icon: '🏁' },
  { id: 'rapor', tr: 'Rapor', en: 'Report', icon: '📝' },
  { id: 'teslim', tr: 'Teslim', en: 'Submit', icon: '📤' },
]
const STATUS: Record<string, { tr: string; en: string }> = {
  taslak: { tr: 'Taslak', en: 'Draft' }, teslim: { tr: 'Teslim edildi', en: 'Submitted' },
  notlandi: { tr: 'Notlandı', en: 'Graded' }, iade: { tr: 'Düzeltmen istendi', en: 'Revision requested' },
}

interface Row {
  id: string; classId: string | null; task: unknown; data: Partial<RoverData>; report: Partial<RoverReport>; status: string
  grade: number | null; rubric: Record<string, number> | null; feedback: string | null; submittedAt: string | null
}
interface Props {
  en: boolean; userName: string; teacher?: { classId: string; projectId: string }; robot?: RobotId; initialClassId?: string
  /** Girişsiz deneme: sunucuya hiçbir şey yazılmaz, çalışma yalnız bu tarayıcıda (localStorage) durur; teslim yoktur. */
  demo?: { kind: string; level: 'orta' | 'lise'; robot?: RobotId }
}

const normData = (d: Partial<RoverData> | undefined): RoverData => ({ ...emptyData(), ...(d ?? {}), assembly: { ...emptyData().assembly, ...(d?.assembly ?? {}) } })
const normReport = (r: Partial<RoverReport> | undefined): RoverReport => ({ ...emptyReport(), ...(r ?? {}) })

export function RoverProje({ en, userName, teacher, robot, initialClassId, demo }: Props) {
  const demoRobot: RobotId = demo?.robot ?? 'rover'
  // rover'ın anahtarı eskisi gibi; öbür kitler ayrı kayıt tutar
  const demoKey = demo ? `rover-demo:${demoRobot === 'rover' ? '' : `${demoRobot}:`}${demo.kind}:${demo.level}` : null
  const L = (tr: string, e: string) => (en ? e : tr)
  const [row, setRow] = useState<Row | null>(null)
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([])
  const [err, setErr] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('mekanik')
  const [data, setData] = useState<RoverData>(emptyData())
  const [report, setReport] = useState<RoverReport>(emptyReport())
  const [saveState, setSaveState] = useState<'' | 'kaydediliyor' | 'kaydedildi' | 'hata'>('')
  const [classId, setClassId] = useState<string | null | undefined>(initialClassId)
  const [needRobot, setNeedRobot] = useState(false)
  const [robotPick, setRobotPick] = useState<RobotId | null>(robot ?? null)

  // ---- yükleme ----
  useEffect(() => {
    if (demo && demoKey) {
      let saved: { seed?: number; data?: Partial<RoverData>; report?: Partial<RoverReport> } | null = null
      try { saved = JSON.parse(localStorage.getItem(demoKey) ?? 'null') } catch { /* bozuk kayıt: baştan */ }
      const seed = saved && Number.isInteger(saved.seed) ? (saved.seed as number) : 1 + Math.floor(Math.random() * 2_000_000_000)
      try { localStorage.setItem(demoKey, JSON.stringify({ ...(saved ?? {}), seed })) } catch { /* depolama kapalı: kayıtsız çalışır */ }
      setNeedRobot(false)
      setRow({ id: 'demo', classId: null, task: { robot: demoRobot, kind: demo.kind, seed, level: demo.level }, data: {}, report: {}, status: 'taslak', grade: null, rubric: null, feedback: null, submittedAt: null })
      setData(normData(saved?.data)); setReport(normReport(saved?.report))
      return
    }
    let off = false
    const url = teacher ? `/api/ogretmen/sinif/${teacher.classId}/rover?proje=${teacher.projectId}` : `/api/rover/proje?${new URLSearchParams({ ...(classId === undefined ? {} : { sinif: classId ?? 'bos' }), ...(robotPick ? { robot: robotPick } : {}) })}`
    fetch(url, { cache: 'no-store' }).then(async (r) => {
      const j = await r.json().catch(() => ({}))
      if (off) return
      if (!r.ok) { setErr(r.status === 401 ? 'giris' : j.error ?? L('Proje açılamadı', 'Could not open the project')); return }
      setClasses(j.classes ?? [])
      if (!j.project) { setNeedRobot(true); setRow(null); return }
      setNeedRobot(false); setRow(j.project)
      setData(normData(j.project.data)); setReport(normReport(j.project.report))
    })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, robotPick, teacher?.classId, teacher?.projectId, demoKey])

  const task: KitTask | null = row && isKitTask(row.task) ? row.task : null
  const kit: RobotKit = kitOf(task?.robot)
  const locked = !!teacher || !row || !(row.status === 'taslak' || row.status === 'iade')
  const mission = useMemo<RoverMission | null>(() => (task ? kit.mission(task) : null), [task, kit])
  const practice = useMemo(() => kit.practice(task?.level ?? 'orta'), [task?.level, kit])

  // ---- otomatik kayıt ----
  const pending = useRef<{ data?: RoverData; report?: RoverReport }>({})
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flush = useCallback(async () => {
    if (!row || locked) return
    if (demoKey) {
      try {
        localStorage.setItem(demoKey, JSON.stringify({ ...JSON.parse(localStorage.getItem(demoKey) ?? '{}'), ...pending.current }))
        setSaveState('kaydedildi')
      } catch { setSaveState('hata') }
      pending.current = {}
      return
    }
    const body = { id: row.id, ...pending.current }
    pending.current = {}
    setSaveState('kaydediliyor')
    const r = await fetch('/api/rover/proje', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    setSaveState(r?.ok ? 'kaydedildi' : 'hata')
  }, [row, locked, demoKey])
  const queue = useCallback((p: { data?: RoverData; report?: RoverReport }) => {
    if (locked) return
    pending.current = { ...pending.current, ...p }
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 1200)
  }, [flush, locked])
  useEffect(() => () => clearTimeout(timer.current), [])
  const updData = useCallback((f: (d: RoverData) => RoverData) => setData((d) => { const n = f(d); queue({ data: n }); return n }), [queue])
  const updReport = useCallback((r: RoverReport) => { setReport(r); queue({ report: r }) }, [queue])

  // ---- türetilmiş ----
  const circuit: Circuit = data.circuit ?? kit.starterCircuit()
  const wiring = useMemo(() => kit.analyzeWiring(circuit), [circuit, kit])
  const profile = useMemo(() => kit.profile(wiring), [wiring, kit])
  const code: MikroProject = data.code ?? mkProject(L('Robot programım', 'My robot program'), [onStart()])
  const ino = useMemo(() => kit.ino(code, wiring.pins, { title: task ? kit.taskTitles[task.kind].tr : kit.title.tr }), [code, wiring.pins, task, kit])
  const montajDone = kitAssemblyComplete(kit, data.assembly)
  const wiringOk = wiring.checks.filter((c) => c.ok).length
  const lastTask = mission ? [...data.results].reverse().find((r) => r.missionId === mission.id) : undefined

  if (err === 'giris') return <div className="rv-card"><p>{L('Rover projesi için giriş yapmalısın.', 'Sign in to work on your rover project.')}</p><Link className="btn" href="/giris?next=/rover">{L('Giriş yap', 'Sign in')}</Link></div>
  if (err) return <div className="rv-card rv-err">{err}</div>
  if (needRobot && !teacher) return <RobotSecim en={en} onPick={setRobotPick} />
  if (!row || !task || !mission) return <div className="rv-card">{L('Proje yükleniyor…', 'Loading project…')}</div>

  // Arena köprüsü olan kit + IDE'de çözülebilen görev: yazılım adımı gerçek Arduino C++ (derleme + sanal Arduino); ayrı simülasyon adımı yok.
  const arena = kit.three?.arena
  const ide = !!arena && arena.kinds.includes(task.kind)
  const steps = (ide ? STEPS.filter((s) => s.id !== 'simulasyon').map((s) => (s.id === 'yazilim' ? { ...s, icon: '💻' } : s)) : STEPS).filter((s) => !demo || s.id !== 'teslim')

  const stepDone: Record<Step, boolean> = {
    mekanik: montajDone, elektronik: wiring.driveOk && wiringOk === wiring.checks.length, yazilim: ide ? !!data.sketch : !!data.code,
    simulasyon: !!lastTask && lastTask.done === lastTask.total, rapor: REPORT_SECTIONS.every((s) => (report.sections[s.id] ?? '').trim().length >= 40),
    teslim: row.status !== 'taslak' && row.status !== 'iade',
  }

  // Arena köprüsü olan kit: adımlar sırayla açılır; önceki adım bitmeden sonrakine geçilmez. Öğretmen ve teslim edilmiş proje her adımı görür.
  const gated = !!arena && !teacher && !locked && !demo
  const firstOpen = steps.findIndex((s) => !stepDone[s.id])
  const reachable = (i: number) => !gated || firstOpen === -1 || i <= firstOpen
  const blocker = gated && firstOpen >= 0 && firstOpen < steps.length - 1 ? steps[firstOpen] : null

  return (
    <div className="rv-proje" data-testid="rover-proje">
      <header className="rv-head">
        <div>
          <p className="rv-eyebrow">{L('Dönem sonu projesi', 'End-of-term project')}{teacher ? ` · ${L('öğretmen görünümü', 'teacher view')}` : ''}</p>
          <h2 data-testid="rover-task-title">{kit.emoji} {kit.title[en ? 'en' : 'tr']}: {kit.taskTitles[task.kind]?.[en ? 'en' : 'tr'] ?? task.kind}</h2>
          <p className="muted">{en ? mission.en.intro : mission.intro}</p>
          <p className="rv-meta">
            <span className={`rv-badge s-${row.status}`}>{en ? STATUS[row.status]?.en : STATUS[row.status]?.tr}</span>
            <span>{L('Görev no', 'Task no')} #{task.seed.toString(36).toUpperCase()}</span>
            <span>{task.level === 'lise' ? L('Lise', 'High school') : L('Ortaokul', 'Middle school')}</span>
            {row.grade != null && <span className="rv-grade">{L('Not', 'Grade')}: <b>{row.grade}</b></span>}
            {!teacher && saveState && <span className="muted">{saveState === 'kaydediliyor' ? L('Kaydediliyor…', 'Saving…') : saveState === 'kaydedildi' ? L('Kaydedildi', 'Saved') : L('Kaydedilemedi', 'Not saved')}</span>}
          </p>
          {!teacher && classes.length > 1 && (
            <label className="rv-class">{L('Sınıf', 'Class')}: <select value={row.classId ?? ''} onChange={(e) => setClassId(e.target.value || null)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
          )}
          {demo && <p className="rv-info" data-testid="rover-demo">{L('Deneme modu: giriş gerekmez. Çalışman yalnız bu tarayıcıda saklanır; teslim ve not yoktur, bütün adımlar açıktır.', 'Demo mode: no sign-in needed. Your work is kept only in this browser; there is no submission or grade, and every step is open.')}</p>}
          {!demo && !teacher && !row.classId && <p className="rv-info">{L('Bir sınıfa katılmadığın için projeni teslim edemezsin; yine de çalışabilirsin.', 'You have not joined a class, so you cannot submit; you can still work.')}</p>}
          {row.feedback && <p className="rv-feedback">💬 <b>{L('Öğretmen notu', 'Teacher note')}:</b> {row.feedback}</p>}
        </div>
      </header>

      <nav className="rv-nav" aria-label={L('Proje adımları', 'Project steps')}>
        {steps.map((s, i) => (
          <button key={s.id} className={`rv-stepbtn${step === s.id ? ' on' : ''}${stepDone[s.id] ? ' done' : ''}`} aria-current={step === s.id} onClick={() => setStep(s.id)} data-testid={`rover-step-${s.id}`}
            disabled={!reachable(i)} title={!reachable(i) && blocker ? L(`Önce "${blocker.tr}" adımını tamamla`, `Finish "${blocker.en}" first`) : undefined}>
            <span aria-hidden="true">{stepDone[s.id] ? '✓' : reachable(i) ? s.icon : '🔒'}</span> {i + 1}. {en ? s.en : s.tr}
          </button>
        ))}
      </nav>
      {blocker && <p className="rv-info" data-testid="rover-step-gate">🔒 {L(`Sıradaki adımlar "${blocker.tr}" adımı tamamlanınca açılır.`, `The next steps open once "${blocker.en}" is complete.`)}</p>}

      {step === 'mekanik' && <MontajStep kit={kit} value={data.assembly} onChange={(a) => updData((d) => ({ ...d, assembly: a }))} en={en} locked={locked} />}

      {step === 'elektronik' && (
        <ElektronikStep kitId={kit.id} circuit={circuit} onCircuit={(c) => updData((d) => ({ ...d, circuit: c }))} wiring={wiring} locked={locked} en={en} />
      )}

      {step === 'yazilim' && ide && (
        <RoverIde kit={kit} en={en} mission={mission as unknown as ArenaMission} wiring={wiring as unknown as WiringResult} pins={wiring.pins as RoverPins} sketch={data.sketch ?? null} locked={locked}
          results={data.results} onSketch={(c) => updData((d) => ({ ...d, sketch: c }))}
          onResult={(r) => updData((d) => ({ ...d, results: [...d.results, r].slice(-30) }))} />
      )}

      {step === 'yazilim' && !ide && (
        <section className="rv-card">
          <p className="muted">{L(
            'Robotunu bloklarla programla; "Arduino C++ (.ino)" sekmesinde aynı programın Arduino Uno koduna bak ve indir. Sahne senin kişisel görevin; aşağıdan alıştırma sahnelerini de seçebilirsin. Robot, kablolamanda bağladığın sensörlerle ve motor yönleriyle çalışır.',
            'Program your robot with blocks; the "Arduino C++ (.ino)" tab shows the same program as Arduino Uno code. The scene is your personal task; you can also pick practice scenes below. The robot runs with the sensors and motor directions from your wiring.')}</p>
          {!wiring.driveOk && <p className="rv-warn">⚠ {L('Kablolaman henüz tam değil: bazı motorlar dönmeyebilir. Elektronik adımındaki kontrol listesine bak.', 'Your wiring is not complete: some motors may not turn. See the checklist in the Electronics step.')}</p>}
          <SimPicker en={en} mission={mission} practice={practice} profile={profile} code={code} storageKey={demo && kit.id !== 'rover' ? `rover:${row.id}:${kit.id}` : `rover:${row.id}`}
            onCode={(p) => updData((d) => ({ ...d, code: p }))} ino={{ code: ino.code, warnings: ino.warnings, fileName: `${kit.id}.ino` }} />
          {Object.values(wiring.pins).every((v) => v == null) && <p className="muted">{L('Pinler kablolamandan gelir; bağlanmamış pinler için varsayılan tablo:', 'Pins come from your wiring; default table for unconnected pins:')} {Object.entries(kit.defaultPins).map(([k, v]) => `${k}=${v}`).join(', ')}</p>}
        </section>
      )}

      {step === 'simulasyon' && !ide && (
        <SimulasyonStep en={en} mission={mission} profile={profile} code={code} results={data.results} locked={locked}
          onResult={(r) => updData((d) => ({ ...d, results: [...d.results, r].slice(-30) }))} />
      )}

      {step === 'rapor' && (
        <RaporStep value={report} onChange={updReport} results={data.results} task={task} studentName={userName} en={en} locked={locked} sketch={ide ? data.sketch : null} />
      )}

      {step === 'teslim' && (
        <TeslimStep en={en} row={row} locked={locked} teacher={!!teacher}
          checklist={[
            { ok: montajDone, tr: `Montaj tamam (${data.assembly.done.length}/${kit.assembly.order.length})`, en: `Assembly done (${data.assembly.done.length}/${kit.assembly.order.length})` },
            { ok: wiringOk === wiring.checks.length, tr: `Kablolama denetimleri (${wiringOk}/${wiring.checks.length})`, en: `Wiring checks (${wiringOk}/${wiring.checks.length})` },
            { ok: !!lastTask, tr: 'Görev simülasyonda denendi', en: 'Task tried in simulation' },
            { ok: !!lastTask && lastTask.done === lastTask.total, tr: 'Görevin bütün hedefleri tamam', en: 'All task goals done' },
            { ok: stepDone.rapor, tr: 'Raporun her bölümü dolu (en az 40 karakter)', en: 'Every report section filled (40+ characters)' },
          ]}
          onSubmitted={() => setRow((r) => (r ? { ...r, status: 'teslim', submittedAt: new Date().toISOString() } : r))}
          flush={flush} />
      )}
    </div>
  )
}

// ---------------- Yazılım: görev / alıştırma seçimi + editör ----------------
function SimPicker({ en, mission, practice, profile, code, storageKey, onCode, ino }: {
  ino: { code: string; warnings?: string[]; fileName: string }
  en: boolean; mission: RoverMission; practice: RoverMission[]; profile: ReturnType<RobotKit['profile']>; code: MikroProject; storageKey: string; onCode: (p: MikroProject) => void
}) {
  const L = (tr: string, e: string) => (en ? e : tr)
  const [pick, setPick] = useState('task')
  const m = pick === 'task' ? mission : practice.find((p) => p.id === pick) ?? mission
  const robot = useMemo(() => ({ profile, scene: m.scene }), [profile, m])
  // editör kendi yerel kaydını tutar; sunucudaki kodu başlangıç olarak verir
  const initial = useRef(code).current
  return (
    <>
      <div className="rv-picker" role="tablist">
        <button role="tab" aria-selected={pick === 'task'} className={pick === 'task' ? 'on' : ''} onClick={() => setPick('task')} data-testid="rover-pick-task">⭐ {L('Benim görevim', 'My task')}</button>
        {practice.map((p) => <button key={p.id} role="tab" aria-selected={pick === p.id} className={pick === p.id ? 'on' : ''} onClick={() => setPick(p.id)}>{L('Alıştırma', 'Practice')}: {en ? p.en.title : p.title}</button>)}
      </div>
      {pick !== 'task' && <p className="muted">{en ? m.en.intro : m.intro}</p>}
      <MikroEditor key={m.id} activity={m} storageKey={storageKey} robot={robot} initialProject={initial} onProjectChange={onCode} arduino={ino} />
    </>
  )
}

// ---------------- Simülasyon: resmi deneme ----------------
function SimulasyonStep({ en, mission, profile, code, results, locked, onResult }: {
  en: boolean; mission: RoverMission; profile: ReturnType<RobotKit['profile']>; code: MikroProject; results: ScenarioResult[]; locked: boolean; onResult: (r: ScenarioResult) => void
}) {
  const L = (tr: string, e: string) => (en ? e : tr)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState<{ status: Array<{ id: string; text: string; done: boolean }>; error: string | null; timeMs: number; collisions: number } | null>(null)
  const run = () => {
    setBusy(true)
    setTimeout(() => {
      const sim = runMission(mission, code, profile)
      const { status } = evaluateGoals(mission.goals, { sim, ws: code.workspace })
      const r = sim.robot!
      const res = { status: status.map((s) => ({ id: s.id, text: (en ? mission.en.goals?.[s.id]?.text : undefined) ?? s.text, done: s.done })), error: sim.error?.message ?? null, timeMs: r.timeMs, collisions: r.collisions }
      setLast(res)
      if (!locked) onResult({ missionId: mission.id, done: status.filter((s) => s.done).length, total: status.length, timeMs: r.timeMs, collisions: r.collisions, at: new Date().toISOString() })
      setBusy(false)
    }, 30)
  }
  return (
    <section className="rv-card">
      <p className="muted">{L(
        'Resmi deneme: programın, senin kablolamanla kişisel görev sahnende baştan sona çalıştırılır ve hedefler ölçülür. Her deneme kaydedilir; öğretmenin son denemeni görür.',
        'Official run: your program runs from start to finish on your personal task scene with your wiring, and the goals are measured. Every run is saved; your teacher sees the latest one.')}</p>
      <button className="btn btn-primary" disabled={busy} onClick={run} data-testid="rover-official-run">{busy ? L('Çalışıyor…', 'Running…') : `▶ ${L('Görevi resmi olarak dene', 'Run the task officially')}`}</button>
      {last && (
        <div className="rv-result" data-testid="rover-official-result">
          <ul>{last.status.map((s) => <li key={s.id}>{s.done ? '✅' : '❌'} {s.text}</li>)}</ul>
          <p className="muted">{L('Süre', 'Time')}: {(last.timeMs / 1000).toFixed(1)} s · {L('Çarpışma', 'Collisions')}: {last.collisions}{last.error ? ` · ⚠ ${last.error}` : ''}</p>
        </div>
      )}
      <h3>{L('Deneme geçmişi', 'Run history')}</h3>
      {results.length === 0 ? <p className="muted">{L('Henüz deneme yok.', 'No runs yet.')}</p> : (
        <table className="rv-table"><thead><tr><th>#</th><th>{L('Hedef', 'Goals')}</th><th>{L('Süre', 'Time')}</th><th>{L('Çarpışma', 'Collisions')}</th><th>{L('Tarih', 'Date')}</th></tr></thead>
          <tbody>{results.filter((r) => r.missionId === mission.id).map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.done}/{r.total}</td><td>{(r.timeMs / 1000).toFixed(1)} s</td><td>{r.collisions}</td><td>{new Date(r.at).toLocaleString(en ? 'en-GB' : 'tr-TR')}</td></tr>)}</tbody>
        </table>
      )}
    </section>
  )
}

// ---------------- Teslim ----------------
function TeslimStep({ en, row, locked, teacher, checklist, onSubmitted, flush }: {
  en: boolean; row: Row; locked: boolean; teacher: boolean; checklist: Array<{ ok: boolean; tr: string; en: string }>; onSubmitted: () => void; flush: () => Promise<void>
}) {
  const L = (tr: string, e: string) => (en ? e : tr)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!window.confirm(L('Teslim ettikten sonra projeni değiştiremezsin (öğretmenin geri göndermedikçe). Teslim edilsin mi?', 'After submitting you cannot change your project (unless your teacher sends it back). Submit?'))) return
    setBusy(true)
    await flush()
    const r = await fetch('/api/rover/proje', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: row.id, action: 'teslim' }) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    setBusy(false)
    if (r?.ok) { setMsg(L('Teslim edildi. Notun açıklanınca burada görünecek.', 'Submitted. Your grade will appear here.')); onSubmitted() } else setMsg(j?.error ?? L('Teslim edilemedi', 'Could not submit'))
  }
  return (
    <section className="rv-card" data-testid="rover-teslim">
      <h3>{L('Teslim öncesi kontrol', 'Before you submit')}</h3>
      <ul className="rv-checklist">{checklist.map((c, i) => <li key={i}>{c.ok ? '✅' : '⬜'} {en ? c.en : c.tr}</li>)}</ul>
      {row.grade != null && row.rubric && (
        <div className="rv-gradebox">
          <h3>{L('Notun', 'Your grade')}: {row.grade}</h3>
          <table className="rv-table"><tbody>{RUBRIC.map((c) => <tr key={c.id}><th>{en ? c.en : c.tr} (%{c.weight})</th><td>{row.rubric![c.id] ?? '—'}</td></tr>)}</tbody></table>
        </div>
      )}
      {!teacher && !locked && row.classId && (
        <button className="btn btn-primary" disabled={busy} onClick={submit} data-testid="rover-submit">📤 {L('Projeyi teslim et', 'Submit project')}</button>
      )}
      {!teacher && !locked && !checklist.every((c) => c.ok) && <p className="muted">{L('Eksiklerle de teslim edebilirsin ama notun buna göre verilir.', 'You can submit with gaps, but they affect your grade.')}</p>}
      {locked && !teacher && <p className="muted">{L('Proje teslim edildi; düzenleme kapalı.', 'Project submitted; editing is closed.')}</p>}
      {msg && <p className="rv-info" role="status">{msg}</p>}
    </section>
  )
}

// ---------------- Robot seçimi (proje ilk açılışta) ----------------
function RobotSecim({ en, onPick }: { en: boolean; onPick: (r: RobotId) => void }) {
  const L = (tr: string, e: string) => (en ? e : tr)
  return (
    <section className="rv-card" data-testid="robot-secim">
      <p className="rv-eyebrow">{L('Dönem sonu projesi', 'End-of-term project')}</p>
      <h2>{L('Robotunu seç', 'Choose your robot')}</h2>
      <p className="muted">{L('Seçtiğin robotu sıfırdan kuracak, kablolayacak, programlayacak ve sana özel görevi çözeceksin. Seçim sonradan değiştirilemez (öğretmenin değiştirebilir).', 'You will build, wire and program the robot you choose and solve a task made just for you. The choice is final (your teacher can change it).')}</p>
      <div className="rv-robots">
        {ROBOT_IDS.map((id) => {
          const k = KITS[id]
          return (
            <button key={id} className="rv-robot" onClick={() => onPick(id)} data-testid={`robot-sec-${id}`}>
              <span className="rv-robot-emoji" aria-hidden="true">{k.emoji}</span>
              <b>{k.title[en ? 'en' : 'tr']}</b>
              <span className="muted">{k.summary[en ? 'en' : 'tr']}</span>
              <span className="muted">{k.taskKinds.length} {L('görev türü', 'task types')} · {k.assembly.order.length} {L('montaj adımı', 'assembly steps')}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
