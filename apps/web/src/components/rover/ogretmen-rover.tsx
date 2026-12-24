'use client'
// Öğretmen: sınıfın rover teslimleri, proje ayrıntısı, rubrikle notlama.
import Link from 'next/link'
import { Fragment, useCallback, useEffect, useState } from 'react'
import { REPORT_SECTIONS } from '@/lib/rover/contract'
import { kitOf } from '@/lib/rover/kits'
import { isKitTask as isTask } from '@/lib/rover/task-check'
import { canGrade, gradeOf, RUBRIC, suggestScenario, type RoverStatus, type RubricId } from '@/lib/rover/task'
import { formatDate, lastTaskResult, safeReport, safeResults, safeSketch } from './rapor-html'
import { SketchKodu, SonucTablosu } from './rapor-step'
import './rover-rapor.css'

type Row = { id: string; userId: string; name: string; task: unknown; status: string; submittedAt: string | null; grade: number | null }
type Project = { id: string; task: unknown; status: string; data: unknown; report: unknown; rubric: unknown; feedback: string | null }
type Send = (body: Record<string, unknown>, done: string) => Promise<void>

const STATUS: Record<RoverStatus | 'yok', { tr: string; en: string }> = {
  yok: { tr: 'Başlamadı', en: 'Not started' },
  taslak: { tr: 'Taslak', en: 'Draft' },
  teslim: { tr: 'Teslim edildi', en: 'Submitted' },
  notlandi: { tr: 'Notlandı', en: 'Graded' },
  iade: { tr: 'İade edildi', en: 'Returned' },
}
const INFO: Record<string, { tr: string; en: string }> = {
  engel: { tr: 'engel', en: 'obstacles' }, sure: { tr: 'süre', en: 'duration' }, yol: { tr: 'yol', en: 'distance' },
  durma: { tr: 'durma mesafesi', en: 'stop distance' }, hucre: { tr: 'hücre', en: 'cell' }, sutun: { tr: 'sütun', en: 'columns' },
  satir: { tr: 'satır', en: 'rows' }, kenar: { tr: 'kenar', en: 'side' }, ileri: { tr: 'ileri', en: 'forward' },
  garaj: { tr: 'garaj', en: 'garage' }, tolerans: { tr: 'tolerans', en: 'tolerance' }, esik: { tr: 'eşik', en: 'threshold' },
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body) throw new Error(body?.error ?? `HTTP ${res.status}`)
  return body as T
}

export function OgretmenRover({ classId, students, en }: { classId: string; students: Array<{ id: string; name: string }>; en: boolean }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const api = `/api/ogretmen/sinif/${classId}/rover`
  const lang = en ? 'en' : 'tr'

  const load = useCallback(() => call<{ projects: Row[] }>(api).then(
    (r) => { setRows(r.projects); setError('') },
    (e: Error) => setError(e.message),
  ), [api])
  useEffect(() => { void load() }, [load])

  if (!rows) return <p className={error ? 'rvr-error' : 'muted'} role="status">{error || (en ? 'Loading…' : 'Yükleniyor…')}</p>
  const started = new Set(rows.map((r) => r.userId))
  const waiting = students.filter((s) => !started.has(s.id))
  if (!rows.length && !waiting.length) return <p className="muted">{en ? 'No students in this class yet.' : 'Bu sınıfta henüz öğrenci yok.'}</p>
  return (
    <section className="panel">
      {error && <p className="rvr-error" role="alert">{error}</p>}
      <div className="rvr-table-wrap">
        <table className="rvr-table">
          <thead><tr>{(en ? ['Student', 'Task', 'Status', 'Submitted', 'Grade'] : ['Öğrenci', 'Görev', 'Durum', 'Teslim', 'Not']).map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <Fragment key={r.id}>
                <tr>
                  <td><button type="button" className="rvr-row-btn" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? '▾' : '▸'} {r.name}</button></td>
                  <td>{isTask(r.task) ? `${kitOf(r.task.robot).emoji} ${kitOf(r.task.robot).taskTitles[r.task.kind][lang]}` : '—'}</td>
                  <td><span className={`rvr-badge rvr-badge-${r.status}`}>{(STATUS[r.status as RoverStatus] ?? STATUS.yok)[lang]}</span></td>
                  <td>{formatDate(r.submittedAt, en)}</td>
                  <td><b>{r.grade ?? '—'}</b></td>
                </tr>
                {open === r.id && <tr><td colSpan={5} className="rvr-detail-cell"><Detail api={api} classId={classId} id={r.id} en={en} onChanged={load} /></td></tr>}
              </Fragment>
            ))}
            {waiting.map((s) => (
              <tr key={s.id}><td>{s.name}</td><td>—</td><td><span className="rvr-badge">{STATUS.yok[lang]}</span></td><td>—</td><td>—</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Detail({ api, classId, id, en, onChanged }: { api: string; classId: string; id: string; en: boolean; onChanged: () => void }) {
  const [project, setProject] = useState<Project | null>(null)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const fetchProject = useCallback(() => call<{ project: Project }>(`${api}?proje=${id}`), [api, id])
  useEffect(() => {
    let stale = false
    fetchProject().then(
      (r) => { if (!stale) setProject(r.project) },
      (e: Error) => { if (!stale) setError(e.message) },
    )
    return () => { stale = true }
  }, [fetchProject])

  const send: Send = async (body, done) => {
    setError('')
    setMessage('')
    try {
      await call(api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ projectId: id, ...body }) })
      setMessage(done)
      onChanged()
      setProject((await fetchProject()).project)
      setVersion((v) => v + 1)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!project) return <p className={error ? 'rvr-error' : 'muted'} role="status">{error || (en ? 'Loading…' : 'Yükleniyor…')}</p>
  return (
    <>
      {error && <p className="rvr-error" role="alert">{error}</p>}
      {message && <p className="rvr-ok" role="status">{message}</p>}
      {/* İşlemden sonra form sunucudaki değerlerle baştan kurulur. */}
      <Review key={version} project={project} classId={classId} en={en} send={send} />
    </>
  )
}

function Review({ project, classId, en, send }: { project: Project; classId: string; en: boolean; send: Send }) {
  const lang = en ? 'en' : 'tr'
  const task = isTask(project.task) ? project.task : null
  const data = (project.data ?? {}) as { assembly?: { done?: unknown; mistakes?: unknown }; results?: unknown; sketch?: unknown; code?: unknown }
  const results = safeResults(data.results)
  const report = safeReport(project.report)
  const sketch = safeSketch(data.sketch)
  const kit = kitOf(task?.robot)
  const steps = data.assembly?.done
  const done = Array.isArray(steps) ? Math.min(steps.length, kit.assembly.order.length) : 0
  const mistakes = typeof data.assembly?.mistakes === 'number' ? data.assembly.mistakes : 0
  const last = task ? lastTaskResult(results, task) : null
  const suggestion = last ? suggestScenario(last.done, last.total) : null
  const mission = task ? kit.mission(task) : null

  const [scores, setScores] = useState<Record<RubricId, string>>(() => {
    const saved = gradeOf(project.rubric)?.rubric
    return Object.fromEntries(RUBRIC.map((c) => [c.id, saved ? String(saved[c.id]) : c.id === 'senaryo' && suggestion != null ? String(suggestion) : ''])) as Record<RubricId, string>
  })
  const [feedback, setFeedback] = useState(project.feedback ?? '')
  const [busy, setBusy] = useState(false)
  const total = gradeOf(Object.fromEntries(RUBRIC.map((c) => [c.id, scores[c.id].trim() === '' ? NaN : Number(scores[c.id])])))
  const gradable = canGrade(project.status)

  async function run(body: Record<string, unknown>, message: string) {
    setBusy(true)
    await send(body, message)
    setBusy(false)
  }
  const reroll = () => {
    if (window.confirm(en ? 'Draw a new task for this student? The current task will change.' : 'Bu öğrenciye yeni görev çekilsin mi? Mevcut görevi değişecek.')) {
      void run({ action: 'yeniden' }, en ? 'New task assigned.' : 'Yeni görev atandı.')
    }
  }

  return (
    <div className="rvr">
      <div className="rvr-bar">
        <Link className="btn btn-ghost btn-sm" href={`/rover?ogretmen=${classId}&proje=${project.id}`}>{en ? 'Open the robot' : 'Robotu aç'} ({kit.title[lang]})</Link>
        {project.status !== 'notlandi' && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={reroll}>{en ? 'Draw a new task' : 'Görevi yeniden çek'}</button>}
      </div>

      {mission && task && (
        <section>
          <h3 className="rvr-title">{en ? mission.en.title : mission.title} <span className="chip">{task.level === 'lise' ? (en ? 'High school' : 'Lise') : en ? 'Middle school' : 'Ortaokul'}</span></h3>
          <p className="rvr-intro">{en ? mission.en.intro : mission.intro}</p>
          <p className="rvr-info">{Object.entries(mission.info).filter(([k]) => INFO[k]).map(([k, v]) => <span key={k} className="chip">{INFO[k][lang]}: {v}</span>)}</p>
        </section>
      )}

      <section>
        <h3 className="rvr-title">{en ? 'Assembly' : 'Montaj'}</h3>
        <p className="rvr-intro">
          <progress value={done} max={kit.assembly.order.length} /> {done}/{kit.assembly.order.length} {en ? 'steps' : 'adım'} · {en ? 'wrong placements' : 'yanlış yerleştirme'}: {mistakes}
        </p>
      </section>

      <section>
        <h3 className="rvr-title">{en ? 'Software' : 'Yazılım'}</h3>
        {sketch
          ? <SketchKodu sketch={sketch} en={en} open />
          : <p className="rvr-intro muted">{data.code
            ? (en ? 'Block program: use "Open the robot" to view it.' : 'Blok programı: görmek için "Robotu aç" düğmesini kullan.')
            : (en ? 'No code written yet.' : 'Henüz kod yazılmadı.')}</p>}
      </section>

      {task && (
        <section>
          <h3 className="rvr-title">{en ? 'Scenario results' : 'Senaryo sonuçları'}</h3>
          <SonucTablosu results={results} task={task} en={en} />
        </section>
      )}

      <section>
        <h3 className="rvr-title">{en ? 'Report' : 'Rapor'}</h3>
        {REPORT_SECTIONS.map((s) => {
          const text = report.sections[s.id]?.trim()
          return (
            <div key={s.id}>
              <h4 className="rvr-subtitle">{en ? s.en : s.tr}</h4>
              <p className={text ? 'rvr-answer' : 'rvr-answer muted'}>{text || (en ? 'Empty' : 'Boş')}</p>
            </div>
          )
        })}
        <div className="rvr-images">
          {report.images.map((img, i) => (
            <figure key={i} className="rvr-figure">
              {/* eslint-disable-next-line @next/next/no-img-element -- gömülü base64 görsel */}
              <img src={img.dataUrl} alt={img.caption || (en ? 'Report image' : 'Rapor görseli')} />
              <figcaption className="muted">{img.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <form className="rvr-rubric" onSubmit={(e) => { e.preventDefault(); if (total) void run({ action: 'notla', rubric: total.rubric, feedback }, en ? 'Grade saved.' : 'Not kaydedildi.') }}>
        <h3 className="rvr-title">{en ? 'Rubric' : 'Rubrik'}</h3>
        {!gradable && <p className="muted">{en ? 'Only submitted projects can be graded or returned.' : 'Yalnız teslim edilen proje notlanır ya da iade edilir.'}</p>}
        <div className="rvr-scores">
          {RUBRIC.map((c) => (
            <label key={c.id}>
              <span>{c[lang]} <small className="muted">%{c.weight}</small></span>
              <input type="number" min={0} max={100} step={1} required disabled={!gradable} value={scores[c.id]} onChange={(e) => setScores({ ...scores, [c.id]: e.target.value })} />
              {c.id === 'senaryo' && (
                <small className="muted">{suggestion == null ? (en ? 'No result for the assigned task' : 'Atanan görev için sonuç yok') : `${en ? 'Suggested' : 'Öneri'}: ${suggestion}`}</small>
              )}
            </label>
          ))}
        </div>
        <p className="rvr-total" aria-live="polite">{en ? 'Total' : 'Toplam'}: <b>{total?.grade ?? '—'}</b></p>
        <label className="rvr-feedback">
          <span>{en ? 'Feedback' : 'Geri bildirim'}</span>
          <textarea className="rvr-text" rows={4} maxLength={4000} disabled={!gradable} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </label>
        <div className="rvr-bar">
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !gradable || !total}>{en ? 'Save grade' : 'Notla'}</button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy || !gradable || !feedback.trim()} title={en ? 'Write what needs fixing first' : 'Önce neyin düzeltileceğini yaz'}
            onClick={() => void run({ action: 'iade', feedback }, en ? 'Returned to the student.' : 'Öğrenciye iade edildi.')}>
            {en ? 'Return for fixes' : 'Düzeltmeye gönder (iade)'}
          </button>
        </div>
      </form>
    </div>
  )
}
