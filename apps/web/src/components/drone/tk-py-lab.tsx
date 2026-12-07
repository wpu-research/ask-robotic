'use client'
// TEKNOFEST otonom Python görevleri (Avcı Drone, Sürü İHA): editör, Pyodide çalıştırıcı, şartname ölçeğinde puan ve üstten görünüm.
import { useEffect, useMemo, useRef, useState } from 'react'
import { DroneRunner, type RunStage } from '@/lib/drone/pyodide/client'
import type { RunOutcome } from '@/lib/drone/pyodide/protocol'
import { targetState, defaultTarget } from '@/lib/drone/teknofest/avci'
import { TK_PY_TASKS, pyTaskById, type PyEvaluation } from '@/lib/drone/teknofest/py-tasks'
import { AREAS, QR_GRAPH } from '@/lib/drone/teknofest/swarm'

type Lang = 'tr' | 'en'
const COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c']

export function TkPyLab({ lang, taskId }: { lang: Lang; taskId: 'hunter' | 'swarm' | 'swarm2' }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  // Sürü İHA'da Görev 1 / Görev 2 seçici (yalnız bu laboratuvarın içinde)
  const [sel, setSel] = useState(taskId)
  useEffect(() => setSel(taskId), [taskId])
  const task = pyTaskById(sel) ?? TK_PY_TASKS[0]
  const [code, setCode] = useState(task.starter[lang])
  const [stage, setStage] = useState<RunStage>('idle')
  const [out, setOut] = useState<string[]>([])
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  const [ev, setEv] = useState<PyEvaluation | null>(null)
  const runner = useRef<DroneRunner | null>(null)
  useEffect(() => () => { runner.current?.dispose(); runner.current = null }, [])
  useEffect(() => { setCode(task.starter[lang]); setOut([]); setOutcome(null); setEv(null); setStage('idle') }, [task, lang])

  const run = async () => {
    const r = runner.current ?? (runner.current = new DroneRunner())
    setOut([]); setEv(null); setOutcome(null)
    const o = await r.run(code, task, { onLine: (text) => setOut((l) => [...l.slice(-199), text]), onStage: setStage })
    setOutcome(o)
    if (o.ended === 'stopped') return
    setEv(task.evaluate({ trajectory: o.trajectory, calls: o.calls, crashed: o.crashed, error: o.error, extra: o.extra }))
  }
  const busy = stage === 'loading-runtime' || stage === 'running'

  // üstten görünüm: [x doğu, y kuzey] izleri
  const view = useMemo(() => {
    const tracks: Array<Array<[number, number]>> = []
    const marks: Array<{ x: number; y: number; label: string; color: string }> = []
    if (task.id === 'hunter') {
      if (outcome) tracks.push(outcome.trajectory.map((s) => [s.x, s.y] as [number, number]))
      const cfg = defaultTarget(), per = (2 * Math.PI * cfg.radiusM) / cfg.speedMs
      const ring: Array<[number, number]> = []
      for (let k = 0; k <= 60; k++) { const p = targetState((k / 60) * per, cfg).pos; ring.push([p[1], p[0]]) }
      tracks.push(ring)
      return { tracks, marks, box: [-220, 220, -220, 220] as const }
    }
    const tr = (outcome?.extra as { track?: Array<{ p: Array<[number, number, number]> }> } | undefined)?.track ?? []
    for (let i = 0; i < 3; i++) tracks.push(tr.map((s) => [s.p[i]?.[0] ?? 0, s.p[i]?.[1] ?? 0] as [number, number]))
    if (task.id === 'swarm') for (const [id, q] of Object.entries(QR_GRAPH)) marks.push({ x: q.pos[0], y: q.pos[1], label: `QR${id}`, color: '#0f172a' })
    if (task.id === 'swarm') marks.push({ x: AREAS.red[0], y: AREAS.red[1], label: t('kırmızı', 'red'), color: '#dc2626' }, { x: AREAS.blue[0], y: AREAS.blue[1], label: t('mavi', 'blue'), color: '#2563eb' })
    return { tracks, marks, box: [-20, 120, -40, 100] as const }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome, task, lang])
  const [x0, x1, y0, y1] = view.box
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * 400, sy = (y: number) => 400 - ((y - y0) / (y1 - y0)) * 400

  return (
    <div className="tk-pylab" data-testid={`tk-py-${task.id}`}>
      {sel !== 'hunter' && (
        <p className="rb-actions" role="group" aria-label={t('Sürü İHA görevi', 'Swarm UAV task')}>
          <button type="button" className="btn btn-ghost" aria-pressed={sel === 'swarm'} disabled={busy} onClick={() => setSel('swarm')} data-testid="tk-py-pick-swarm">{t('Görev 1: dinamik sürü', 'Task 1: dynamic swarm')}</button>
          <button type="button" className="btn btn-ghost" aria-pressed={sel === 'swarm2'} disabled={busy} onClick={() => setSel('swarm2')} data-testid="tk-py-pick-swarm2">{t('Görev 2: yarı otonom', 'Task 2: semi-autonomous')}</button>
        </p>
      )}
      <h3>{task.title[lang]}</h3>
      <p>{task.brief[lang]}</p>
      <textarea className="tk-code" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} aria-label={t('Python kodu', 'Python code')} rows={18} />
      <p className="rb-actions">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={run} data-testid="tk-py-run">{busy ? t('Çalışıyor…', 'Running…') : t('Çalıştır', 'Run')}</button>
        {busy && <button type="button" className="btn btn-ghost" onClick={() => runner.current?.cancel()}>{t('Durdur', 'Stop')}</button>}
        <button type="button" className="btn btn-ghost" onClick={() => setCode(task.starter[lang])}>{t('Başlangıç kodu', 'Starter code')}</button>
        <small>{stage === 'loading-runtime' ? t('Python çalışma zamanı yükleniyor (ilk seferde birkaç saniye)…', 'Loading the Python runtime (a few seconds the first time)…') : ''}</small>
      </p>
      <div className="tk-pyrow">
        <svg viewBox="0 0 400 400" className="tk-top" role="img" aria-label={t('Üstten görünüm', 'Top view')}>
          <rect width="400" height="400" fill="#f1f5f9" />
          {task.id === 'hunter' && <rect x={sx(-200)} y={sy(200)} width={sx(200) - sx(-200)} height={sy(-200) - sy(200)} fill="none" stroke="#ef4444" strokeDasharray="6 4" />}
          {view.tracks.map((tr, i) => <polyline key={i} fill="none" stroke={task.id === 'hunter' ? (i === 0 && outcome ? '#2563eb' : '#facc15') : COLORS[i % COLORS.length]} strokeWidth="2" points={tr.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ')} />)}
          {view.marks.map((m) => <g key={m.label}><circle cx={sx(m.x)} cy={sy(m.y)} r="5" fill={m.color} /><text x={sx(m.x) + 7} y={sy(m.y) + 4} fontSize="11" fill="#334155">{m.label}</text></g>)}
        </svg>
        <div className="tk-pyout">
          {ev && (
            <div data-testid="tk-py-result" className={ev.passed ? 'tk-pass' : 'tk-fail'}>
              <pre>{ev.feedback[lang]}</pre>
            </div>
          )}
          {outcome?.error && <pre className="tk-err">{outcome.error}</pre>}
          {out.length > 0 && <pre className="tk-stdout">{out.join('\n')}</pre>}
        </div>
      </div>
    </div>
  )
}
