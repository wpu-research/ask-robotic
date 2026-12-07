'use client'
// Bloklarla drone uçur: solda Blockly, sağda 3B sahne (CodeDrone3D), altta "Python'u göster". Blok programı macx_drone Python
// koduna derlenir (lib/drone/blocks/python.ts) ve kod laboratuvarıyla AYNI hattan çalışır: DroneRunner (Pyodide worker) → iz → 3B oynatma.
// Bağımsız bileşen: ileride tek ekran (/lab) içine gömülür. Props: lang, initialProgram (hazır program kimliği ya da Blockly JSON), taskId.
import { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { DroneRunner, type RunStage } from '@/lib/drone/pyodide/client'
import type { RunOutcome } from '@/lib/drone/pyodide/protocol'
import { taskById, type Check } from '@/lib/drone/pyodide/tasks'
import { generatePython } from '@/lib/drone/blocks/python'
import { PRESETS, gateReport, presetById, type Preset } from '@/lib/drone/blocks/presets'
import type { ProgramState } from '@/lib/drone/blocks/types'
import type { QuadParams } from '@/lib/drone/flight3d'
import type { Selection } from '@/lib/drone/garaj'
import { CodeDrone3D } from './code-3d'
import type { LabSceneApi } from './lab/lab-scene'
import './drone-blocks.css'

const DroneBlockly = dynamic(() => import('./drone-blockly').then((m) => m.DroneBlockly), { ssr: false, loading: () => <div className="db-ws" /> })

type Lang = 'tr' | 'en'
type Line = { text: string; stream: 'stdout' | 'stderr' }
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

/** parts/quad: Drone Lab'de öğrencinin kendi drone'u (3B model ve fizik); onResult: çalıştırma değerlendirmesi (hazır program kimliği, geçti mi). */
export function DroneBlocksLab({ lang, initialProgram, taskId, parts, quad, scene, onResult }: { lang: Lang; initialProgram?: string | ProgramState; taskId?: string; parts?: Selection; quad?: Partial<QuadParams>; /** Drone Lab ortak sahnesi: verilirse (null: henüz hazır değil) iz orada oynar, kendi 3B kutusu çizilmez. */ scene?: LabSceneApi | null; onResult?: (r: { presetId: string; passed: boolean }) => void }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const startPreset: Preset = useMemo(() => {
    if (typeof initialProgram === 'string') return presetById(initialProgram) ?? PRESETS[0]
    return (taskId && PRESETS.find((p) => p.taskId === taskId)) || PRESETS[0]
  }, [initialProgram, taskId])
  const [presetId, setPresetId] = useState(startPreset.id)
  const preset = presetById(presetId) ?? startPreset
  const [program, setProgram] = useState<ProgramState>(() => (initialProgram && typeof initialProgram === 'object' ? clone(initialProgram) : clone(startPreset.state)))
  const [loadKey, setLoadKey] = useState('0')
  const task = taskById(taskId ?? preset.taskId ?? '')

  const [out, setOut] = useState<Line[]>([])
  const [stage, setStage] = useState<RunStage>('idle')
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  const [checks, setChecks] = useState<{ score: number; passed: boolean; items: Check[] } | null>(null)
  const [gate, setGate] = useState<{ passed: boolean } | null>(null)
  const runner = useRef<DroneRunner | null>(null)
  useEffect(() => () => runner.current?.dispose(), [])

  const gen = useMemo(() => generatePython(program, lang), [program, lang])
  const hasBlocks = (program.blocks?.blocks.length ?? 0) > 0

  const reset = () => { runner.current?.cancel(); setOut([]); setOutcome(null); setChecks(null); setGate(null); setStage('idle') }
  const pick = (p: Preset) => { reset(); setPresetId(p.id); setProgram(clone(p.state)); setLoadKey(`${p.id}:${Date.now()}`) }

  const busy = stage === 'loading-runtime' || stage === 'running'
  const run = async () => {
    const r = runner.current ?? (runner.current = new DroneRunner())
    setOut([]); setOutcome(null); setChecks(null); setGate(null)
    const o = await r.run(gen.code, { level: 1, scenario: { ...(task?.scenario ?? { maxSimTime: 90 }), ...(quad ? { quad } : {}) } }, { onLine: (text, stream) => setOut((l) => [...l, { text, stream }]), onStage: setStage })
    if (o.ended === 'stopped') { setStage('stopped'); return }
    setOutcome(o)
    if (task) {
      const e = task.evaluate({ trajectory: o.trajectory, calls: o.calls, crashed: o.crashed, error: o.error })
      setChecks({ score: e.score, passed: e.passed, items: e.checks })
      onResult?.({ presetId: preset.id, passed: e.passed })
    } else if (preset.id === 'kapi' && !o.error) { const g = gateReport(o.trajectory); setGate(g); onResult?.({ presetId: preset.id, passed: g.passed }) }
    if (o.error) setOut((l) => [...l, { text: o.error!, stream: 'stderr' }])
  }

  const status = stage === 'loading-runtime' ? t('Python yükleniyor (ilk seferde birkaç saniye)…', 'Loading Python (a few seconds the first time)…')
    : stage === 'running' ? t('Çalışıyor…', 'Running…')
    : stage === 'done' ? t(`Bitti (${(outcome?.simTime ?? 0).toFixed(1)} s benzetim)`, `Done (${(outcome?.simTime ?? 0).toFixed(1)} s simulated)`)
    : stage === 'error' ? t('Hata ile bitti', 'Finished with an error')
    : stage === 'timeout' ? t('Zaman aşımı: durduruldu', 'Timed out: stopped')
    : stage === 'stopped' ? t('Durduruldu', 'Stopped') : ''
  const traj = useMemo(() => outcome?.trajectory ?? [], [outcome])
  const markers = useMemo(() => task?.markers ?? preset.markers ?? [], [task, preset])
  const embedded = scene !== undefined
  useEffect(() => { if (scene) scene.loadTrace(traj, markers) }, [scene, traj, markers])

  return (
    <div className="db-lab" data-testid="drone-blocks-lab">
      <div className="db-presets" role="group" aria-label={t('Hazır programlar', 'Ready-made programs')}>
        <b>{t('Hazır program', 'Ready-made')}:</b>
        <div className="dr-seg" style={{ flexWrap: 'wrap' }}>
          {PRESETS.map((p) => <button key={p.id} type="button" aria-pressed={p.id === presetId} onClick={() => pick(p)} data-testid={`blocks-preset-${p.id}`}>{p.title[lang]}</button>)}
        </div>
      </div>
      <p className="db-hint">{preset.hint[lang]} {task && <small>({t('Görev', 'Task')}: {task.title[lang]})</small>}</p>

      <div className={`db-split ${embedded ? 'db-solo' : ''}`}>
        <DroneBlockly lang={lang} program={program} loadKey={loadKey} onChange={setProgram} />
        <div className="db-side">
          {!embedded && <CodeDrone3D traj={traj} markers={markers} lang={lang} parts={parts} />}
          <div className="db-ctl">
            <button type="button" className="dr-btn go" onClick={run} disabled={busy || !hasBlocks} data-testid="drone-run">{t('Çalıştır ve izle', 'Run and watch')}</button>
            <button type="button" className="dr-btn ghost" onClick={() => runner.current?.cancel()} disabled={!busy}>{t('Durdur', 'Stop')}</button>
            <button type="button" className="dr-btn ghost" onClick={() => pick(preset)}>{t('Programı sıfırla', 'Reset program')}</button>
            <span className="dr-code-status" aria-live="polite" data-testid="drone-status">{status}</span>
          </div>
        </div>
      </div>

      <details className="db-py" data-testid="blocks-python-panel">
        <summary>{t('Python’u göster', 'Show Python')}</summary>
        <pre data-testid="blocks-python" aria-label={t('Blokların Python karşılığı (salt okunur)', 'Python version of the blocks (read-only)')}>{gen.code}</pre>
      </details>

      <div className="dr-code-out-wrap">
        <p className="dr-code-out-h">{t('Çıktı', 'Output')}</p>
        <pre className="dr-code-out" aria-live="polite" data-testid="drone-out">
          {out.length ? out.map((l, i) => <span key={i} className={l.stream === 'stderr' ? 'dr-code-err' : undefined}>{l.text}{'\n'}</span>) : <span className="dr-code-info">{t('Henüz çıktı yok.', 'No output yet.')}</span>}
        </pre>
      </div>

      {checks && task && (
        <section className="card" data-testid="drone-result" data-passed={checks.passed} style={{ padding: 16 }} aria-live="polite">
          <h3 style={{ marginTop: 0 }}>{checks.passed ? t('Görev tamam', 'Task complete') : t('Sonuç', 'Result')}: {checks.score}/100</h3>
          <ul className="db-steps">
            {checks.items.map((c) => <li key={c.id}><span className={c.ok ? 'ok' : 'no'} aria-hidden="true">{c.ok ? '✓' : '✗'}</span><span>{c.msg[lang]} <small className="muted">({Math.round(c.points)}/{c.max})</small></span></li>)}
          </ul>
        </section>
      )}
      {gate && (
        <section className="card" data-testid="drone-result" data-passed={gate.passed} style={{ padding: 16 }} aria-live="polite">
          <b>{gate.passed ? t('Kapıdan geçtin!', 'You flew through the gate!') : t('Kapıyı ıskaladın: kapı 4 m ileride, 1,5 m yüksekte.', 'You missed the gate: it is 4 m ahead at 1.5 m height.')}</b>
        </section>
      )}
    </div>
  )
}
