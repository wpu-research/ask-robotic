'use client'
// ESOF 301 final projeleri (öğretmen): sınıf listesi, tek projede kod dosyaları, otomatik denetim ve terminal adımları
// (öğrencinin kayıtlı verisinden yeniden hesaplanır), rapor ve rubrikle notlama / iade / görevi yeniden çekme.
import Link from 'next/link'
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { OS_REPORT_SECTIONS, OS_RUBRIC, OS_TITLES, type OsRubricId } from '@/lib/os-proje/contract'
import { osProblem } from '@/lib/os-proje/problems'
import { canGrade, isOsTask, osGradeOf } from '@/lib/os-proje/task'
import { termScore } from '@/lib/os-proje/term-steps'
import { normOsData, TermSteps } from './os-final'
import '@/components/rover/rover-proje.css'

interface ListRow { id: string; userId: string; name: string; task: unknown; status: string; submittedAt: string | null; grade: number | null }
interface Project extends ListRow { data: unknown; report: { sections?: Record<string, string> } | null; rubric: unknown; feedback: string | null; classId: string }
const STATUS: Record<string, { tr: string; en: string }> = {
  taslak: { tr: 'Taslak', en: 'Draft' }, teslim: { tr: 'Teslim edildi', en: 'Submitted' },
  notlandi: { tr: 'Notlandı', en: 'Graded' }, iade: { tr: 'İade edildi', en: 'Returned' }, yok: { tr: 'Başlamadı', en: 'Not started' },
}

async function call<T>(url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? 'Hata')
  return j as T
}

export function OgretmenOs({ classId, en, students }: { classId: string; en: boolean; students: Array<{ id: string; name: string }> }) {
  const lang = en ? 'en' : 'tr'
  const api = `/api/ogretmen/sinif/${classId}/esof301`
  const [rows, setRows] = useState<ListRow[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const load = useCallback(() => call<{ projects: ListRow[] }>(api).then((r) => { setRows(r.projects); setError('') }, (e: Error) => setError(e.message)), [api])
  useEffect(() => { void load() }, [load])
  if (!rows) return <p className="muted" role="status">{error || (en ? 'Loading…' : 'Yükleniyor…')}</p>
  const started = new Set(rows.map((r) => r.userId))
  const waiting = students.filter((s) => !started.has(s.id))
  return (
    <section className="panel" data-testid="og-os">
      {error && <p className="rv-err" role="alert">{error}</p>}
      <table className="rv-table">
        <thead><tr>{(en ? ['Student', 'Topic', 'Status', 'Grade'] : ['Öğrenci', 'Başlık', 'Durum', 'Not']).map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <Fragment key={r.id}>
              <tr>
                <td><button type="button" className="btn btn-ghost btn-sm" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? '▾' : '▸'} {r.name}</button></td>
                <td>{isOsTask(r.task) ? OS_TITLES[r.task.kind][lang] : '—'}</td>
                <td>{(STATUS[r.status] ?? STATUS.yok)[lang]}</td>
                <td><b>{r.grade ?? '—'}</b></td>
              </tr>
              {open === r.id && <tr><td colSpan={4}><Detail api={api} classId={classId} id={r.id} en={en} onChanged={load} /></td></tr>}
            </Fragment>
          ))}
          {waiting.map((s) => <tr key={s.id}><td>{s.name}</td><td>—</td><td>{STATUS.yok[lang]}</td><td>—</td></tr>)}
        </tbody>
      </table>
    </section>
  )
}

function Detail({ api, classId, id, en, onChanged }: { api: string; classId: string; id: string; en: boolean; onChanged: () => void }) {
  const [p, setP] = useState<Project | null>(null)
  const [msg, setMsg] = useState('')
  const reload = useCallback(() => call<{ project: Project }>(`${api}?proje=${id}`).then((r) => setP(r.project), (e: Error) => setMsg(e.message)), [api, id])
  useEffect(() => { void reload() }, [reload])
  if (!p) return <p className="muted">{msg || '…'}</p>
  const send = async (body: Record<string, unknown>, ok: string) => {
    try { await call(api, { projectId: id, ...body }); setMsg(ok); await reload(); onChanged() } catch (e) { setMsg((e as Error).message) }
  }
  return <Review key={`${p.status}-${JSON.stringify(p.task)}`} project={p} classId={classId} en={en} send={send} msg={msg} />
}

function Review({ project, classId, en, send, msg }: { project: Project; classId: string; en: boolean; send: (b: Record<string, unknown>, ok: string) => Promise<void>; msg: string }) {
  const lang = en ? 'en' : 'tr'
  const task = isOsTask(project.task) ? project.task : null
  const data = normOsData(project.data as never)
  const problem = useMemo(() => (task ? osProblem(task) : null), [task])
  const check = problem && data.files['cikti.json'] != null ? problem.check(data.files['cikti.json']) : null
  const term = termScore(data)
  const auto: Partial<Record<OsRubricId, number>> = { dogruluk: check ? Math.round((100 * check.score) / Math.max(1, check.total)) : 0, terminal: term.score }
  const [scores, setScores] = useState<Record<OsRubricId, string>>(() => {
    const saved = osGradeOf(project.rubric)?.rubric
    return Object.fromEntries(OS_RUBRIC.map((c) => [c.id, saved ? String(saved[c.id]) : auto[c.id] != null ? String(auto[c.id]) : ''])) as Record<OsRubricId, string>
  })
  const [feedback, setFeedback] = useState(project.feedback ?? '')
  const [file, setFile] = useState<string>(Object.keys(data.files).includes('main.py') ? 'main.py' : Object.keys(data.files)[0] ?? '')
  const total = osGradeOf(Object.fromEntries(OS_RUBRIC.map((c) => [c.id, scores[c.id].trim() === '' ? NaN : Number(scores[c.id])])))
  return (
    <div className="rv-card" data-testid="og-os-review">
      <p>
        <Link className="btn btn-ghost btn-sm" href={`/esof301/final?ogretmen=${classId}&proje=${project.id}`}>{en ? 'Open as student sees it' : 'Öğrencinin gördüğü gibi aç'}</Link>{' '}
        {project.status !== 'notlandi' && <button className="btn btn-ghost btn-sm" onClick={() => window.confirm(en ? 'Draw a new topic?' : 'Yeni başlık çekilsin mi?') && void send({ action: 'yeniden' }, en ? 'New topic.' : 'Yeni başlık atandı.')}>{en ? 'Draw a new topic' : 'Başlığı yeniden çek'}</button>}
      </p>
      {problem && <h3>{problem.title[lang]} <span className="muted">#{task!.seed.toString(36).toUpperCase()}</span></h3>}
      <h4>{en ? 'Auto check' : 'Otomatik denetim'}: {check ? `${check.score}/${check.total}` : (en ? 'no cikti.json' : 'cikti.json yok')}</h4>
      {check && <ul className="rv-checklist">{check.items.map((c) => <li key={c.id}>{c.ok ? '✅' : '❌'} {c[lang]}</li>)}</ul>}
      <h4>{en ? 'Terminal steps' : 'Terminal adımları'}: {term.done}/{term.total}</h4>
      <TermSteps term={term} en={en} compact />
      <details><summary>{en ? 'Command history' : 'Komut geçmişi'} ({data.terminal.history.length})</summary><pre className="os-brief">{data.terminal.history.slice(-200).join('\n')}</pre></details>
      <h4>{en ? 'Files' : 'Dosyalar'}</h4>
      <p>{Object.keys(data.files).sort().map((f) => <button key={f} className={`rv-chipbtn`} aria-pressed={file === f} onClick={() => setFile(f)}>{f}</button>)}</p>
      {file && <pre className="os-brief" style={{ fontFamily: 'ui-monospace, monospace', maxHeight: 420, overflow: 'auto' }}>{data.files[file]}</pre>}
      <h4>{en ? 'Report' : 'Rapor'}</h4>
      {OS_REPORT_SECTIONS.map((s) => <div key={s.id}><b>{en ? s.en : s.tr}</b><p className="muted" style={{ whiteSpace: 'pre-wrap' }}>{project.report?.sections?.[s.id]?.trim() || (en ? 'Empty' : 'Boş')}</p></div>)}
      <h4>{en ? 'Grade' : 'Not'}</h4>
      <table className="rv-table"><tbody>
        {OS_RUBRIC.map((c) => (
          <tr key={c.id}><th>{c[lang]} (%{c.weight}){auto[c.id] != null ? ` · ${en ? 'auto' : 'öneri'} ${auto[c.id]}` : ''}</th>
            <td><input type="number" min={0} max={100} value={scores[c.id]} disabled={!canGrade(project.status)} onChange={(e) => setScores({ ...scores, [c.id]: e.target.value })} aria-label={c[lang]} /></td></tr>
        ))}
        <tr><th>{en ? 'Total' : 'Toplam'}</th><td><b>{total?.grade ?? '—'}</b></td></tr>
      </tbody></table>
      <textarea rows={3} style={{ width: '100%' }} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder={en ? 'Feedback' : 'Geri bildirim'} />
      {canGrade(project.status) ? (
        <p>
          <button className="btn btn-primary" disabled={!total} onClick={() => void send({ action: 'notla', rubric: Object.fromEntries(OS_RUBRIC.map((c) => [c.id, Number(scores[c.id])])), feedback }, en ? 'Graded.' : 'Notlandı.')}>{en ? 'Save grade' : 'Notu kaydet'}</button>{' '}
          <button className="btn btn-ghost" onClick={() => void send({ action: 'iade', feedback }, en ? 'Returned.' : 'İade edildi.')}>{en ? 'Return for revision' : 'Düzeltmeye gönder'}</button>
        </p>
      ) : <p className="muted">{en ? 'Can be graded after submission.' : 'Teslimden sonra notlanabilir.'}</p>}
      {msg && <p role="status">{msg}</p>}
    </div>
  )
}
