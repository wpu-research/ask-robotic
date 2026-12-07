'use client'
// Drone Akademisi kod laboratuvarı: görev seç, Python yaz (macx_drone), çalıştır → worker'da Pyodide + fizik → iz 3B'de oynar,
// değerlendirici puan ve geri bildirim verir. Düzenleyici CodeMirror 6 (Python vurgusu, satır no, ≥16 satır); Pyodide ilk çalıştırmada yüklenir.
// Drone Lab'de `scene` verilirse kendi 3B oynatıcısını çizmez: iz ortak lab sahnesine gönderilir (sahne API'si).
import { useEffect, useMemo, useRef, useState } from 'react'
import { DroneRunner, type RunStage } from '@/lib/drone/pyodide/client'
import type { RunOutcome } from '@/lib/drone/pyodide/protocol'
import { DRONE_TASKS, taskById, type Evaluation } from '@/lib/drone/pyodide/tasks'
import type { QuadParams } from '@/lib/drone/flight3d'
import type { Selection } from '@/lib/drone/garaj'
import { friendlyPyError } from '@/lib/drone/pyodide/errors'
import { CodeDrone3D } from './code-3d'
import type { LabSceneApi } from './lab/lab-scene'
import { PyEditor } from './lab/py-editor'

type Lang = 'tr' | 'en'
type Line = { text: string; stream: 'stdout' | 'stderr' }

const API_DOC: Array<{ level: number; sig: string; tr: string; en: string }> = [
  { level: 1, sig: 'takeoff(h)', tr: 'h metreye kalkar', en: 'climb to h metres' },
  { level: 1, sig: 'goto(x, y, z)', tr: 'noktaya git (x doğu, y kuzey, z yukarı, m)', en: 'fly to a point (x east, y north, z up, m)' },
  { level: 1, sig: 'land()', tr: 'in ve motorları durdur', en: 'land and stop the motors' },
  { level: 1, sig: 'turn_to(deg)', tr: 'gövdeyi yöne çevir (0 kuzey, 90 doğu)', en: 'turn the body to a heading (0 north, 90 east)' },
  { level: 1, sig: 'position() / wait(s)', tr: 'konum oku / s saniye bekle', en: 'read position / wait s seconds' },
  { level: 2, sig: 'set_attitude(roll, pitch, yaw_rate, thrust)', tr: 'açı (derece) ve gaz (0..1); step() ile ilerlet', en: 'angles (deg) and throttle (0..1); advance with step()' },
  { level: 2, sig: 'set_velocity(vx, vy, vz)', tr: 'hız hedefi, m/s; step() ya da wait()', en: 'velocity target, m/s; step() or wait()' },
  { level: 3, sig: 'set_motors([m1, m2, m3, m4])', tr: 'ham motor komutu 0..1', en: 'raw motor command 0..1' },
  { level: 3, sig: 'imu() / baro() / attitude()', tr: 'gyro+ivmeölçer / irtifa / yönelim', en: 'gyro+accel / altitude / attitude' },
  { level: 3, sig: 'step(), now(), DT, HOVER', tr: '0.01 s ilerle · benzetim zamanı · adım · askıda gaz', en: 'advance 0.01 s · sim time · step size · hover throttle' },
]

/** Drone Lab: initialTaskId, parts (3B model), quad (fizik), onResult (görev değerlendirmesi). */
export function DroneCodeLab({ lang, initialTaskId, parts, quad, scene, onResult }: { lang: Lang; initialTaskId?: string; parts?: Selection; quad?: Partial<QuadParams>; /** Drone Lab ortak sahnesi: verilirse (null: henüz hazır değil) iz orada oynar. */ scene?: LabSceneApi | null; onResult?: (r: { taskId: string; passed: boolean }) => void }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [taskId, setTaskId] = useState(taskById(initialTaskId ?? '') ? initialTaskId! : DRONE_TASKS[0].id)
  const task = taskById(taskId)!
  const [src, setSrc] = useState(task.starter[lang])
  const [out, setOut] = useState<Line[]>([])
  const [stage, setStage] = useState<RunStage>('idle')
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  const [evalr, setEvalr] = useState<Evaluation | null>(null)
  const runner = useRef<DroneRunner | null>(null)
  const starter = task.starter[lang]

  useEffect(() => () => runner.current?.dispose(), [])
  useEffect(() => { setSrc(starter); setOut([]); setOutcome(null); setEvalr(null); setStage('idle'); runner.current?.cancel() }, [starter, taskId])

  const busy = stage === 'loading-runtime' || stage === 'running'
  const run = async () => {
    const r = runner.current ?? (runner.current = new DroneRunner())
    setOut([]); setOutcome(null); setEvalr(null)
    const o = await r.run(src, quad ? { ...task, scenario: { ...task.scenario, quad } } : task, { onLine: (text, stream) => setOut((l) => [...l, { text, stream }]), onStage: setStage })
    if (o.ended === 'stopped') { setStage('stopped'); return }
    setOutcome(o)
    const ev = task.evaluate({ trajectory: o.trajectory, calls: o.calls, crashed: o.crashed, error: o.error })
    setEvalr(ev)
    onResult?.({ taskId: task.id, passed: ev.passed })
    if (o.error) { const fe = friendlyPyError(o.error, lang); setOut((l) => [...l, ...(fe ? [{ text: fe.message, stream: 'stderr' as const }] : []), { text: o.error!, stream: 'stderr' as const }]) }
  }
  const stop = () => runner.current?.cancel()

  const status = stage === 'loading-runtime' ? t('Python yükleniyor (ilk seferde birkaç saniye)…', 'Loading Python (a few seconds the first time)…')
    : stage === 'running' ? t('Çalışıyor…', 'Running…')
    : stage === 'done' ? t(`Bitti (${((outcome?.ms ?? 0) / 1000).toFixed(1)} s gerçek, ${(outcome?.simTime ?? 0).toFixed(1)} s benzetim)`, `Done (${((outcome?.ms ?? 0) / 1000).toFixed(1)} s real, ${(outcome?.simTime ?? 0).toFixed(1)} s simulated)`)
    : stage === 'error' ? t('Hata ile bitti', 'Finished with an error')
    : stage === 'timeout' ? t('Zaman aşımı: durduruldu', 'Timed out: stopped')
    : stage === 'stopped' ? t('Durduruldu', 'Stopped') : ''
  const feedback = evalr?.feedback[lang].split('\n') ?? []
  const traj = useMemo(() => outcome?.trajectory ?? [], [outcome])
  const friendly = useMemo(() => friendlyPyError(outcome?.error, lang), [outcome, lang])
  const embedded = scene !== undefined
  useEffect(() => { if (scene) scene.loadTrace(traj, task.markers) }, [scene, traj, task])

  return (
    <div className="dr-code" data-testid="drone-code-lab" style={{ display: 'grid', gap: 16 }}>
      <div className="dr-seg" role="group" aria-label={t('Görev', 'Task')} style={{ flexWrap: 'wrap' }}>
        {DRONE_TASKS.map((k) => <button key={k.id} type="button" aria-pressed={k.id === taskId} onClick={() => setTaskId(k.id)} data-testid={`drone-task-${k.id}`}>{k.title[lang]}</button>)}
      </div>
      <p style={{ margin: 0 }}><b>{t('Görev', 'Task')}:</b> {task.brief[lang]} <small className="muted">({t('seviye', 'level')} {task.level})</small></p>

      {!embedded && <CodeDrone3D traj={traj} markers={task.markers} lang={lang} parts={parts} />}

      <div className="dr-code-box">
        <div className="dr-code-head"><span className="dr-dots" aria-hidden="true"><i /><i /><i /></span><b>ucus.py</b><small>python</small></div>
        <PyEditor value={src} onChange={setSrc} label={t('Python kodu', 'Python code')} errorLine={friendly?.line ?? null} errorMessage={friendly ? friendly.message.replace(/^(Satır|Line) \d+: /, '') : null} />
      </div>
      <div className="dr-code-ctl">
        <button type="button" className="dr-btn go" onClick={run} disabled={busy} data-testid="drone-run">{t('Çalıştır ve izle', 'Run and watch')}</button>
        <button type="button" className="dr-btn ghost" onClick={stop} disabled={!busy}>{t('Durdur', 'Stop')}</button>
        <button type="button" className="dr-btn ghost" onClick={() => setSrc(starter)} disabled={src === starter}>{t('Kodu sıfırla', 'Reset code')}</button>
        <span className="dr-code-status" aria-live="polite" data-testid="drone-status">{status}</span>
      </div>

      <div className="dr-code-out-wrap">
        <p className="dr-code-out-h">{t('Çıktı', 'Output')}</p>
        <pre className="dr-code-out" aria-live="polite" data-testid="drone-out">
          {out.length ? out.map((l, i) => <span key={i} className={l.stream === 'stderr' ? 'dr-code-err' : undefined}>{l.text}{'\n'}</span>) : <span className="dr-code-info">{t('Henüz çıktı yok.', 'No output yet.')}</span>}
        </pre>
      </div>

      {evalr && (
        <section className="card" data-testid="drone-result" data-passed={evalr.passed} style={{ padding: 16 }} aria-live="polite">
          <h3 style={{ marginTop: 0 }}>{evalr.passed ? t('Görev tamam', 'Task complete') : t('Sonuç', 'Result')}: {evalr.score}/100</h3>
          <div style={{ height: 8, background: 'var(--surface-2)', borderRadius: 4, overflow: 'hidden', marginBottom: 10 }}>
            <div style={{ width: `${evalr.score}%`, height: '100%', background: evalr.passed ? '#16a34a' : '#f59e0b' }} />
          </div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {feedback.slice(1).map((l, i) => <li key={i} style={{ listStyle: 'none', marginLeft: -18 }}>{l}</li>)}
          </ul>
        </section>
      )}

      <details>
        <summary><b>{t('macx_drone API başvurusu', 'macx_drone API reference')}</b></summary>
        <ul style={{ paddingLeft: 18 }}>
          {API_DOC.map((a) => <li key={a.sig}><code>{a.sig}</code> · <small>{t('seviye', 'level')} {a.level}</small> — {lang === 'en' ? a.en : a.tr}</li>)}
        </ul>
        <p className="muted"><small>{t('Eksenler: x doğu, y kuzey, z yukarı. roll > 0 sağa yatış, pitch > 0 burun yukarı. Gaz 0..1, HOVER ≈ 0,5.', 'Axes: x east, y north, z up. roll > 0 tilts right, pitch > 0 nose up. Throttle 0..1, HOVER ≈ 0.5.')}</small></p>
      </details>
    </div>
  )
}
