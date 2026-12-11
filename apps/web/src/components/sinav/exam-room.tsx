'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LabEditor } from '@/components/lab/lab-editor'
import type { Circuit } from '@/lib/lab/contract'
import type { AttemptStatus, StudentView } from '@/lib/sinav/service'
import { acknowledgeWork, AttemptClock, cleanWork, isDirty, STATUS_INTERVAL_MS, type AttemptRequest } from '@/lib/sinav/attempt-clock'

type Tab = 'mcq' | 'definition' | 'project'
type SaveState = 'idle' | 'saving' | 'saved' | 'error'

const fmt = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  return `${h ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function ExamRoom() {
  const router = useRouter()
  const [view, setView] = useState<StudentView | null>(null)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState<Tab>('mcq')
  const [mcq, setMcq] = useState<Record<string, number>>({})
  const [definition, setDefinition] = useState('')
  const [left, setLeft] = useState(Infinity)
  const [untimed, setUntimed] = useState(false)
  const [save, setSave] = useState<{ state: SaveState; at?: string; msg?: string }>({ state: 'idle' })
  const [submitted, setSubmitted] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [reloading, setReloading] = useState(false)
  const [briefOpen, setBriefOpen] = useState(true)

  const clock = useRef(new AttemptClock())
  const work = useRef({ ...cleanWork(), circuit: undefined as Circuit | undefined, code: undefined as string | undefined })
  const answers = useRef({ mcq, definition })
  const currentView = useRef<StudentView | null>(null)
  const done = useRef(false)
  const reopen = useRef(false)
  const confirmedDeadline = useRef<string | undefined>(undefined)
  const mounted = useRef(false)
  const send = useRef<(kind: AttemptRequest) => Promise<void>>(async () => {})

  const request = useCallback(async (requested: AttemptRequest) => {
    const kind = reopen.current ? 'view' : requested
    if (kind !== 'view' && !currentView.current) return
    if ((kind === 'save' || kind === 'manual' || kind === 'automatic') && done.current) return
    if (kind === 'save' && !isDirty(work.current)) return
    if (kind === 'manual' && confirmedDeadline.current !== clock.current.status?.deadlineAt) {
      setSubmitting(false); setConfirm(false)
      setSave({ state: 'error', msg: 'Time changed. Review your work and submit again.' })
      return
    }
    const ticket = clock.current.begin(kind)
    if (ticket === null) return
    const submittingNow = kind === 'manual' || kind === 'automatic'
    if (submittingNow) setSubmitting(true)
    const sent = { ...work.current }
    const payload = {
      expectedDeadlineAt: kind === 'manual' ? confirmedDeadline.current : clock.current.status?.deadlineAt,
      expectedWriteVersion: clock.current.status?.writeVersion,
      ...answers.current, blur: sent.blur, pastes: sent.pastes,
      ...(sent.lab !== sent.savedLab || submittingNow ? { circuit: sent.circuit, code: sent.code } : {}),
      ...(submittingNow ? { mode: kind } : {}),
    }
    if (kind === 'save') setSave({ state: 'saving' })
    const path = kind === 'view' ? '/api/sinav' : kind === 'status' ? '/api/sinav/durum' : kind === 'save' ? '/api/sinav/kaydet' : '/api/sinav/teslim'
    try {
      const r = await fetch(path, {
        cache: 'no-store', signal: AbortSignal.timeout(15_000),
        ...(kind === 'view' || kind === 'status' ? {} : {
          method: kind === 'save' ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
        }),
      })
      const b = await r.json().catch(() => ({}))
      if (!mounted.current) return
      if (r.status === 401) { router.replace('/sinav'); return }
      // 409 is NOT proof of submission: an extension may already have reopened the attempt.
      if (!r.ok) throw new Error(b.error ?? 'Request failed – will retry')
      const status = (kind === 'view' || kind === 'status' ? b : b.status) as AttemptStatus
      const previousReopenVersion = clock.current.status?.reopenVersion
      if (!status || !clock.current.accept(status, ticket)) throw new Error('Invalid status – will retry')
      setUntimed(status.untimed)
      setLeft(clock.current.remainingMs())
      if (kind === 'view') {
        const v = b as StudentView
        currentView.current = v
        setView(v)
        answers.current = { mcq: v.answers.mcq ?? {}, definition: v.answers.definition ?? '' }
        setMcq(answers.current.mcq); setDefinition(answers.current.definition)
        work.current = { ...cleanWork(), circuit: undefined, code: undefined }
        if (!v.mcq.length) setTab(v.session.config.definitionPoints > 0 ? 'definition' : 'project')
        reopen.current = false
        setReloading(false); setConfirm(false)
        confirmedDeadline.current = undefined
        done.current = v.submitted
        setSubmitted(v.submitted)
        setLoadError('')
        setSave({ state: 'idle' })
      } else if (status.submitted) {
        done.current = true
        setSubmitted(true); setConfirm(false); setSubmitting(false)
      } else if (done.current || (previousReopenVersion !== undefined && status.reopenVersion !== previousReopenVersion)) {
        // Only a confirmed reopening replaces the editor, with a fresh saved-work snapshot.
        reopen.current = true
        setReloading(true); setConfirm(false)
      }
      if (b.saved && !done.current && !reopen.current) {
        acknowledgeWork(work.current, sent)
        setSave(isDirty(work.current) ? { state: 'idle' } : { state: 'saved', at: new Date().toLocaleTimeString() })
      } else if ((kind === 'save' || submittingNow) && !status.submitted) {
        setSave({ state: 'error', msg: kind === 'manual' ? 'Exam state changed. Review your work and submit again.' : 'Exam state updated – unsaved changes retained' })
      }
    } catch (e) {
      if (!mounted.current) return
      const msg = e instanceof Error ? e.message : 'Network error – will retry'
      if (!currentView.current) setLoadError(msg)
      else setSave({ state: 'error', msg })
      // Keep dirty revisions and payload after all failures. Next polling/autosave cycle retries.
    } finally {
      clock.current.finish(ticket)
      if (mounted.current) {
        if (submittingNow) setSubmitting(false)
        if (reopen.current && kind !== 'view') void send.current('view')
        else {
          const next = clock.current.nextPending(done.current)
          if (next) void send.current(next)
        }
      }
    }
  }, [router])
  send.current = request

  useEffect(() => {
    mounted.current = true
    // Laboratuvar arayüzü İngilizce olmalı.
    if (document.documentElement.lang !== 'en' && !sessionStorage.getItem('exam-lang-reload')) {
      try { sessionStorage.setItem('exam-lang-reload', '1') } catch { /* gizli pencere */ }
      document.cookie = 'ask-locale=en; path=/; max-age=31536000; samesite=lax'
      window.location.reload()
      return () => { mounted.current = false }
    }
    void request('view')
    const poll = () => { void request(currentView.current ? 'status' : 'view') }
    const statusTimer = setInterval(poll, STATUS_INTERVAL_MS)
    const saveTimer = setInterval(() => { void request('save') }, 10_000)
    const tick = setInterval(() => {
      setLeft(clock.current.remainingMs())
      if (clock.current.shouldSubmit()) void request('automatic')
    }, 1000)
    window.addEventListener('focus', poll); window.addEventListener('online', poll)
    return () => {
      mounted.current = false
      clearInterval(statusTimer); clearInterval(saveTimer); clearInterval(tick)
      window.removeEventListener('focus', poll); window.removeEventListener('online', poll)
    }
  }, [request])

  const flush = useCallback(() => request('save'), [request])
  const doSubmit = useCallback(() => {
    confirmedDeadline.current = clock.current.status?.deadlineAt
    setSubmitting(true)
    return request('manual')
  }, [request])

  // Mark dirty synchronously in input handlers, never as a side effect of a status/render update.
  useEffect(() => {
    const t = setTimeout(() => { void flush() }, 1500)
    return () => clearTimeout(t)
  }, [mcq, definition, flush])

  // Pencereden çıkma ve yapıştırma sayacı; kapatırken uyarı
  useEffect(() => {
    let hidden = false
    const leave = () => { if (!hidden && !done.current) { hidden = true; work.current.blur++ } }
    const back = () => { hidden = false }
    const vis = () => (document.hidden ? leave() : back())
    const paste = (e: ClipboardEvent) => { if (!done.current && (e.clipboardData?.getData('text').length ?? 0) > 40) work.current.pastes++ }
    const unload = (e: BeforeUnloadEvent) => { if (!done.current) { void flush(); e.preventDefault() } }
    window.addEventListener('blur', leave); window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', vis); document.addEventListener('paste', paste, true)
    window.addEventListener('beforeunload', unload)
    return () => {
      window.removeEventListener('blur', leave); window.removeEventListener('focus', back)
      document.removeEventListener('visibilitychange', vis); document.removeEventListener('paste', paste, true)
      window.removeEventListener('beforeunload', unload)
    }
  }, [flush])

  const onLabChange = useCallback((circuit: Circuit, code: string) => {
    const w = work.current
    if (w.circuit !== undefined) w.lab++
    w.circuit = circuit; w.code = code
  }, [])

  if (loadError) return <div className="exam-join" lang="en"><div className="exam-join-card"><p className="exam-error">{loadError}</p></div></div>
  if (!view) return <div className="exam-join" lang="en"><div className="exam-join-card"><p>Loading exam…</p></div></div>
  if (submitted) {
    return (
      <div className="exam-join" lang="en"><div className="exam-join-card">
        <p className="exam-eyebrow">ESOF 323 · Robotics</p>
        <h1>Exam submitted</h1>
        <p>Thank you, {view.student.name}. Your answers have been recorded. Your project will be graded automatically and reviewed by the instructor.</p>
        <p className="muted">You can close this window now.</p>
      </div></div>
    )
  }

  const answered = view.mcq.filter((q) => mcq[q.id] !== undefined).length
  const cfg = view.session.config
  const lowTime = !untimed && Number.isFinite(left) && left < 5 * 60_000
  const hasMcq = view.mcq.length > 0
  const hasDef = cfg.definitionPoints > 0

  return (
    <div className="exam-room" lang="en">
      <header className="exam-bar">
        <div className="exam-bar-id">
          <b>{view.session.title}</b>
          <span>{view.student.no} · {view.student.name}</span>
        </div>
        {(hasMcq || hasDef) && (
          <nav className="exam-tabs" role="tablist">
            {hasMcq && <button role="tab" aria-selected={tab === 'mcq'} onClick={() => setTab('mcq')}>A · Multiple choice <small>{answered}/{view.mcq.length}</small></button>}
            {hasDef && <button role="tab" aria-selected={tab === 'definition'} onClick={() => setTab('definition')}>B · Definition <small>{definition.trim() ? '✓' : '–'}</small></button>}
            <button role="tab" aria-selected={tab === 'project'} onClick={() => setTab('project')}>C · Project <small>{cfg.projectPoints} pts</small></button>
          </nav>
        )}
        <div className="exam-bar-right">
          <span className={`exam-save exam-save-${save.state}`} title={save.msg}>
            {reloading ? 'Reloading saved work…' : save.state === 'saving' ? 'Saving…' : save.state === 'saved' ? `Saved ${save.at}` : save.state === 'error' ? save.msg : 'Autosave on'}
          </span>
          <span className={`exam-timer${lowTime ? ' low' : ''}`} aria-live="polite">{untimed ? 'No time limit' : Number.isFinite(left) ? fmt(left) : 'Syncing…'}</span>
          <button className="btn btn-primary" disabled={submitting || reloading} onClick={() => setConfirm(true)}>Submit</button>
        </div>
      </header>

      <div className="exam-body" inert={submitting || reloading}>
        {tab === 'mcq' && (
          <section className="exam-section">
            <h2>Part A · Multiple choice <small>{cfg.mcqPoints} pts each · no negative marking</small></h2>
            <ol className="exam-mcq">
              {view.mcq.map((q, i) => (
                <li key={q.id}>
                  <p className="exam-q"><span>{i + 1}.</span> <span className="exam-q-text">{q.q}</span></p>
                  <div className="exam-options">
                    {q.options.map((o, j) => (
                      <label key={o.value} className={mcq[q.id] === o.value ? 'on' : ''}>
                        <input type="radio" name={q.id} checked={mcq[q.id] === o.value} onChange={() => { const next = { ...answers.current.mcq, [q.id]: o.value }; answers.current.mcq = next; work.current.answers++; setMcq(next) }} />
                        <b>{'ABCD'[j]}</b> <span className="exam-q-text">{o.text}</span>
                      </label>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
            <div className="exam-next"><button className="btn btn-secondary" onClick={() => setTab('definition')}>Next: Part B →</button></div>
          </section>
        )}

        {tab === 'definition' && (
          <section className="exam-section">
            <h2>Part B · Definition <small>{view.definition.points} pts</small></h2>
            <p className="exam-def-prompt">{view.definition.prompt}</p>
            <textarea className="exam-def" value={definition} onChange={(e) => { answers.current.definition = e.target.value; work.current.answers++; setDefinition(e.target.value) }} maxLength={6000} rows={14}
              placeholder="Write your answer here. Define the concept precisely and give a concrete robotics example." spellCheck />
            <p className="muted exam-count">{definition.trim().split(/\s+/).filter(Boolean).length} words</p>
            <div className="exam-next"><button className="btn btn-secondary" onClick={() => setTab('project')}>Next: Part C →</button></div>
          </section>
        )}

        {/* Proje sekmesi gizlenince editör sökülmesin (benzetim ve geri alma geçmişi korunur) */}
        <section className="exam-section exam-project" hidden={tab !== 'project'}>
          <div className="exam-brief">
            <button className="exam-brief-toggle" onClick={() => setBriefOpen((o) => !o)} aria-expanded={briefOpen}>
              <h2>{hasMcq || hasDef ? 'Part C · ' : ''}{view.project.title}</h2><span>{briefOpen ? 'Hide task ▲' : 'Show task ▼'}</span>
            </button>
            {briefOpen && (
              <div className="exam-brief-body">
                <p className="exam-story">{view.project.story}</p>
                <div className="exam-brief-text">{view.project.brief}</div>
                <h3>Requirements (graded automatically)</h3>
                <ul className="exam-reqs">
                  {view.project.requirements.map((r) => <li key={r.id}><span className={`exam-kind exam-kind-${r.kind}`}>{r.kind}</span>{r.text}<b>{r.points}</b></li>)}
                </ul>
                <p className="muted">Build the circuit, write the code, press <b>Run</b> to test it in the simulator. Your circuit and code are saved automatically. The grader compiles your code and runs it on your circuit with its own test inputs. Code that does not compile gets no behaviour points.</p>
              </div>
            )}
          </div>
          <div className="exam-lab">
            {/* view is replaced only on initial load/reopening, never by status polling. */}
            <LabEditor key={view.deadlineAt} initial={view.circuit} initialCode={view.code} allowedParts={view.project.allowedParts} onChange={onLabChange} />
          </div>
        </section>
      </div>

      {confirm && (
        <div className="exam-modal" role="dialog" aria-modal="true" aria-labelledby="exam-confirm-title">
          <div className="exam-modal-card">
            <h2 id="exam-confirm-title">Submit the exam?</h2>
            <ul>
              {hasMcq && <li>Multiple choice: {answered} of {view.mcq.length} answered{answered < view.mcq.length ? ' ⚠' : ''}</li>}
              {hasDef && <li>Definition: {definition.trim() ? `${definition.trim().split(/\s+/).length} words` : 'empty ⚠'}</li>}
              <li>Project: your current circuit and code will be graded.</li>
            </ul>
            <p>You cannot change your answers after submitting.</p>
            <div className="exam-modal-actions">
              <button className="btn btn-secondary" onClick={() => setConfirm(false)} disabled={submitting}>Back to exam</button>
              <button className="btn btn-primary" onClick={() => void doSubmit()} disabled={submitting}>{submitting ? 'Submitting…' : 'Submit now'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
