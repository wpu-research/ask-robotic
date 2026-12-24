'use client'
// ESOF 301 final projesi (öğrenci): 1 Görev → 2 Pi terminali (Python yaz, çalıştır, denetle) → 3 Rapor → 4 Teslim.
// Taslak sunucuda kendiliğinden kaydedilir. Doğruluk ve terminal adımları istemcide hesaplanır; öğretmen aynı veriden yeniden hesaplar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { emptyOsData, emptyOsReport, OS_REPORT_SECTIONS, OS_RUBRIC, type OsData, type OsReport } from '@/lib/os-proje/contract'
import { osProblem } from '@/lib/os-proje/problems'
import { isOsTask } from '@/lib/os-proje/task'
import { TERM_STEPS, termScore } from '@/lib/os-proje/term-steps'
import { PiTerminal } from './pi-terminal'
import '@/components/rover/rover-proje.css'

type Step = 'gorev' | 'terminal' | 'rapor' | 'teslim'
const STEPS: Array<{ id: Step; tr: string; en: string; icon: string }> = [
  { id: 'gorev', tr: 'Görev', en: 'Task', icon: '📋' },
  { id: 'terminal', tr: 'Pi terminali', en: 'Pi terminal', icon: '🖥️' },
  { id: 'rapor', tr: 'Rapor', en: 'Report', icon: '📝' },
  { id: 'teslim', tr: 'Teslim', en: 'Submit', icon: '📤' },
]
const STATUS: Record<string, { tr: string; en: string }> = {
  taslak: { tr: 'Taslak', en: 'Draft' }, teslim: { tr: 'Teslim edildi', en: 'Submitted' },
  notlandi: { tr: 'Notlandı', en: 'Graded' }, iade: { tr: 'Düzeltme istendi', en: 'Revision requested' },
}
interface Row {
  id: string; classId: string | null; task: unknown; data: Partial<OsData>; report: Partial<OsReport>; status: string
  grade: number | null; rubric: Record<string, number> | null; feedback: string | null
}

export const normOsData = (d: Partial<OsData> | undefined): OsData => {
  const e = emptyOsData()
  return { ...e, ...(d ?? {}), files: { ...(d?.files ?? {}) }, runs: d?.runs ?? [], terminal: { ...e.terminal, ...(d?.terminal ?? {}) } }
}

export function OsFinal({ en, teacher, classId }: { en: boolean; teacher?: { classId: string; projectId: string }; classId?: string }) {
  const L = (tr: string, e: string) => (en ? e : tr)
  const [row, setRow] = useState<Row | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('gorev')
  const [data, setData] = useState<OsData>(emptyOsData())
  const [report, setReport] = useState<OsReport>(emptyOsReport())
  const [saveState, setSaveState] = useState('')

  useEffect(() => {
    let off = false
    const url = teacher ? `/api/ogretmen/sinif/${teacher.classId}/esof301?proje=${teacher.projectId}` : `/api/esof301/final${classId ? `?sinif=${classId}` : ''}`
    fetch(url, { cache: 'no-store' }).then(async (r) => {
      const j = await r.json().catch(() => ({}))
      if (off) return
      if (!r.ok) { setErr(r.status === 401 ? 'giris' : j.error ?? L('Proje açılamadı', 'Could not open the project')); return }
      setRow(j.project); setData(normOsData(j.project.data)); setReport({ ...emptyOsReport(), ...(j.project.report ?? {}) })
    })
    return () => { off = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacher?.classId, teacher?.projectId, classId])

  const task = row && isOsTask(row.task) ? row.task : null
  const problem = useMemo(() => (task ? osProblem(task) : null), [task])
  const locked = !!teacher || !row || !(row.status === 'taslak' || row.status === 'iade')

  // ---- otomatik kayıt ----
  const pending = useRef<{ data?: OsData; report?: OsReport }>({})
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flush = useCallback(async () => {
    if (!row || locked || (!pending.current.data && !pending.current.report)) return
    const body = { id: row.id, ...pending.current }
    pending.current = {}
    setSaveState('kaydediliyor')
    const r = await fetch('/api/esof301/final', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    setSaveState(r?.ok ? 'kaydedildi' : `hata:${j?.error ?? ''}`)
  }, [row, locked])
  const queue = useCallback((p: { data?: OsData; report?: OsReport }) => {
    if (locked) return
    pending.current = { ...pending.current, ...p }
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, 1000)
  }, [flush, locked])
  useEffect(() => () => clearTimeout(timer.current), [])
  const upd = useCallback((f: (d: OsData) => OsData) => setData((d) => { const n = f(d); queue({ data: n }); return n }), [queue])

  const check = useMemo(() => (problem && data.files['cikti.json'] != null ? problem.check(data.files['cikti.json']) : null), [problem, data.files])
  const term = useMemo(() => termScore(data), [data])

  if (err === 'giris') return <div className="rv-card"><p>{L('Final projesi için giriş yapmalısın.', 'Sign in to work on your final project.')}</p><Link className="btn" href="/giris?next=/esof301/final">{L('Giriş yap', 'Sign in')}</Link></div>
  if (err) return <div className="rv-card rv-err">{err}</div>
  if (!row || !task || !problem) return <div className="rv-card">{L('Proje yükleniyor…', 'Loading project…')}</div>

  const reportOk = OS_REPORT_SECTIONS.every((s) => (report.sections[s.id] ?? '').trim().length >= 60)
  const done: Record<Step, boolean> = {
    gorev: Object.keys(data.files).length > 0, terminal: !!check && check.score === check.total && term.done === term.total,
    rapor: reportOk, teslim: row.status !== 'taslak' && row.status !== 'iade',
  }
  const checklist = [
    { ok: !!check, tr: 'Programın cikti.json üretti', en: 'Your program produced cikti.json' },
    { ok: !!check && check.score === check.total, tr: `Otomatik denetim tam (${check?.score ?? 0}/${check?.total ?? '?'})`, en: `Auto check full (${check?.score ?? 0}/${check?.total ?? '?'})` },
    { ok: term.done === term.total, tr: `Terminal adımları (${term.done}/${term.total})`, en: `Terminal steps (${term.done}/${term.total})` },
    { ok: reportOk, tr: 'Raporun her bölümü dolu (en az 60 karakter)', en: 'Every report section filled (60+ characters)' },
  ]

  return (
    <div className="rv-proje" data-testid="os-final">
      <header className="rv-head">
        <div>
          <p className="rv-eyebrow">ESOF 301 · {L('Final projesi', 'Final project')}{teacher ? ` · ${L('öğretmen görünümü', 'teacher view')}` : ''}</p>
          <h2 data-testid="os-task-title">🐧 {problem.title[en ? 'en' : 'tr']}</h2>
          <p className="rv-meta">
            <span className={`rv-badge s-${row.status}`}>{STATUS[row.status]?.[en ? 'en' : 'tr']}</span>
            <span>{L('Görev no', 'Task no')} #{task.seed.toString(36).toUpperCase()}</span>
            {row.grade != null && <span className="rv-grade">{L('Not', 'Grade')}: <b>{row.grade}</b></span>}
            {!teacher && saveState && <span className="muted">{saveState === 'kaydediliyor' ? L('Kaydediliyor…', 'Saving…') : saveState === 'kaydedildi' ? L('Kaydedildi', 'Saved') : `${L('Kaydedilemedi', 'Not saved')} ${saveState.slice(5)}`}</span>}
          </p>
          {!teacher && !row.classId && <p className="rv-info">{L('Bir sınıfa katılmadığın için teslim edemezsin; yine de çalışabilirsin.', 'You have not joined a class, so you cannot submit; you can still work.')}</p>}
          {row.feedback && <p className="rv-feedback">💬 <b>{L('Öğretmen notu', 'Teacher note')}:</b> {row.feedback}</p>}
        </div>
      </header>

      <nav className="rv-nav" aria-label={L('Proje adımları', 'Project steps')}>
        {STEPS.map((s, i) => (
          <button key={s.id} className={`rv-stepbtn${step === s.id ? ' on' : ''}${done[s.id] ? ' done' : ''}`} aria-current={step === s.id} onClick={() => setStep(s.id)} data-testid={`os-step-${s.id}`}>
            <span aria-hidden="true">{done[s.id] ? '✓' : s.icon}</span> {i + 1}. {en ? s.en : s.tr}
          </button>
        ))}
      </nav>

      {step === 'gorev' && (
        <section className="rv-card">
          <pre className="os-brief" data-testid="os-brief">{problem.brief[en ? 'en' : 'tr']}</pre>
          <h3>{L('Nasıl çalışacaksın?', 'How you will work')}</h3>
          <p className="muted">{L(
            'Bütün işi Pi terminalinde yapacaksın: klasörleri ve dosyaları terminalden oluştur, Python kodunu yaz, `python3 main.py` ile çalıştır, `final-kontrol` ile denetle. Aşağıdaki terminal adımları da puanlanır.',
            'You do everything in the Pi terminal: create folders and files, write Python, run `python3 main.py` and check with `final-kontrol`. The terminal steps below are graded too.')}</p>
          <TermSteps term={term} en={en} />
          {!locked && <button className="btn btn-primary" onClick={() => setStep('terminal')} data-testid="os-go-terminal">🖥️ {L('Terminali aç', 'Open the terminal')}</button>}
        </section>
      )}

      {step === 'terminal' && (
        <section className="rv-card">
          <div className="os-term-grid">
            <PiTerminal key={`${row.id}-${task.seed}`} en={en} files={data.files} inputs={problem.inputs} starter={problem.starter} terminal={data.terminal} locked={locked}
              onFiles={(files) => upd((d) => ({ ...d, files }))}
              onTerminal={(terminal) => upd((d) => ({ ...d, terminal }))}
              onRun={(r) => upd((d) => ({ ...d, runs: [...d.runs, r].slice(-30) }))}
              onCheck={() => check} />
            <aside>
              <h3>{L('Terminal adımları', 'Terminal steps')} ({term.done}/{term.total})</h3>
              <TermSteps term={term} en={en} compact />
              <h3>{L('Son denetim', 'Last check')}</h3>
              {check ? (
                <ul className="rv-checklist" data-testid="os-check">{check.items.map((c) => <li key={c.id}>{c.ok ? '✅' : '❌'} {en ? c.en : c.tr}</li>)}</ul>
              ) : <p className="muted">{L('Henüz cikti.json yok.', 'No cikti.json yet.')}</p>}
            </aside>
          </div>
        </section>
      )}

      {step === 'rapor' && (
        <section className="rv-card" data-testid="os-rapor">
          {OS_REPORT_SECTIONS.map((s) => (
            <label key={s.id} className="os-sec">
              <b>{en ? s.en : s.tr}</b>
              <span className="muted">{s.hint}</span>
              <textarea rows={5} value={report.sections[s.id] ?? ''} disabled={locked}
                onChange={(e) => { const r = { ...report, sections: { ...report.sections, [s.id]: e.target.value } }; setReport(r); queue({ report: r }) }} />
              {s.id === 'sonuclar' && check && <p className="muted">{L('Otomatik denetim', 'Auto check')}: {check.score}/{check.total} · {L('Terminal adımları', 'Terminal steps')}: {term.done}/{term.total}</p>}
            </label>
          ))}
        </section>
      )}

      {step === 'teslim' && <Teslim en={en} row={row} locked={locked} teacher={!!teacher} checklist={checklist} flush={flush}
        onSubmitted={() => setRow((r) => (r ? { ...r, status: 'teslim' } : r))} />}
    </div>
  )
}

export function TermSteps({ term, en, compact }: { term: ReturnType<typeof termScore>; en: boolean; compact?: boolean }) {
  return (
    <ol className="rv-checklist" data-testid="os-term-steps">
      {term.steps.map((s) => <li key={s.id}>{s.ok ? '✅' : '⬜'} {s.title[en ? 'en' : 'tr']}{!compact && <HintOf id={s.id} en={en} />}</li>)}
    </ol>
  )
}
function HintOf({ id, en }: { id: string; en: boolean }) {
  const s = TERM_STEPS.find((x) => x.id === id)
  return s ? <span className="muted"> · {s.hint[en ? 'en' : 'tr']}</span> : null
}

function Teslim({ en, row, locked, teacher, checklist, flush, onSubmitted }: {
  en: boolean; row: Row; locked: boolean; teacher: boolean; checklist: Array<{ ok: boolean; tr: string; en: string }>; flush: () => Promise<void>; onSubmitted: () => void
}) {
  const L = (tr: string, e: string) => (en ? e : tr)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!window.confirm(L('Teslim ettikten sonra projeni değiştiremezsin (öğretmenin geri göndermedikçe). Teslim edilsin mi?', 'After submitting you cannot change your project. Submit?'))) return
    setBusy(true); await flush()
    const r = await fetch('/api/esof301/final', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: row.id, action: 'teslim' }) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    setBusy(false)
    if (r?.ok) { setMsg(L('Teslim edildi.', 'Submitted.')); onSubmitted() } else setMsg(j?.error ?? L('Teslim edilemedi', 'Could not submit'))
  }
  return (
    <section className="rv-card" data-testid="os-teslim">
      <h3>{L('Teslim öncesi kontrol', 'Before you submit')}</h3>
      <ul className="rv-checklist">{checklist.map((c, i) => <li key={i}>{c.ok ? '✅' : '⬜'} {en ? c.en : c.tr}</li>)}</ul>
      {row.grade != null && row.rubric && (
        <table className="rv-table"><tbody>{OS_RUBRIC.map((c) => <tr key={c.id}><th>{en ? c.en : c.tr} (%{c.weight})</th><td>{row.rubric![c.id] ?? '—'}</td></tr>)}</tbody></table>
      )}
      {!teacher && !locked && row.classId && <button className="btn btn-primary" disabled={busy} onClick={submit} data-testid="os-submit">📤 {L('Projeyi teslim et', 'Submit project')}</button>}
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}
