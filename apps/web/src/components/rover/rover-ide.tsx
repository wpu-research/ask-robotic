'use client'
// Rover yazılım adımı: Arduino IDE'si. Öğrenci gerçek Arduino C++ yazar; kod derlenir (/api/compile), sanal Arduino'da
// (avr8js) çalışır ve rover kişisel görev sahnesinde sürülür. Pinler öğrencinin kendi kablolamasından gelir.
// "Resmi deneme" de buradadır: sonuç projeye kaydedilir, öğretmen ve rapor bunu görür.
import { useMemo, useRef, useState } from 'react'
import { ArenaEditor } from '@/components/arena/arena-editor'
import { roverArenaGoals, roverArenaScene } from '@/lib/rover/arena-task'
import type { RoverPins, ScenarioResult, WiringResult } from '@/lib/rover/contract'
import type { RoverMission } from '@/lib/rover/missions'

interface Props {
  en: boolean
  mission: RoverMission
  wiring: WiringResult
  pins: RoverPins
  /** Sunucudaki kod; yoksa boş Arduino taslağı gösterilir. */
  sketch: string | null
  locked: boolean
  results: ScenarioResult[]
  onSketch: (code: string) => void
  onResult: (r: ScenarioResult) => void
}

/** Arduino IDE'nin yeni taslağı: kodun tamamını öğrenci yazar (pinler de dahil; pin haritası elektronik adımında). */
export const BLANK_SKETCH = 'void setup() {\n  \n}\n\nvoid loop() {\n  \n}\n'

interface Last { status: Array<{ id: string; text: string; done: boolean }>; timeS: number; collisions: number }

export function RoverIde({ en, mission, wiring, sketch, locked, results, onSketch, onResult }: Props) {
  const L = (tr: string, e: string) => (en ? e : tr)
  // kablolama her çizimde yeni nesne olabilir: içerik değişmedikçe sahne aynı kalmalı (yoksa editör sıfırlanır)
  const wkey = JSON.stringify([wiring.pins, wiring.sensors, wiring.invertL, wiring.invertR, wiring.checks.map((c) => c.ok)])
  /* eslint-disable react-hooks/exhaustive-deps */
  const scene = useMemo(() => roverArenaScene(mission, wiring, en), [mission, wkey, en])
  const goals = useMemo(() => roverArenaGoals(mission, en), [mission, en])
  /* eslint-enable react-hooks/exhaustive-deps */
  const [resetKey, setResetKey] = useState(0)
  const initial = useRef(sketch ?? BLANK_SKETCH)
  const current = useRef(initial.current)
  const [last, setLast] = useState<Last | null>(null)
  const mine = results.filter((r) => r.missionId === mission.id)

  const official = useMemo(() => (locked ? undefined : {
    label: L('Resmi deneme', 'Official run'),
    onResult: ({ status, snap }: { status: Array<{ id: string; text: string; done: boolean }>; snap: { kind: string; timeS: number; collisions?: number } }) => {
      const collisions = snap.kind === 'rover' ? snap.collisions ?? 0 : 0
      setLast({ status, timeS: snap.timeS, collisions })
      onResult({ missionId: mission.id, done: status.filter((s) => s.done).length, total: status.length, timeMs: Math.round(snap.timeS * 1000), collisions, at: new Date().toISOString() })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [locked, mission.id, en])

  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([current.current], { type: 'text/plain' }))
    a.download = 'rover.ino'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const reset = () => {
    if (!window.confirm(L('Yazdığın kod silinir ve boş taslak gelir. Emin misin?', 'Your code will be deleted and replaced by an empty sketch. Are you sure?'))) return
    initial.current = BLANK_SKETCH; current.current = BLANK_SKETCH
    onSketch(BLANK_SKETCH)
    setResetKey((k) => k + 1)
  }

  return (
    <section className="rv-card rv-ide" data-testid="rover-ide">
      <p className="muted">{L(
        'Burası Arduino IDE\'n: kodu Arduino C++ ile yaz, ▶ ile derle ve çalıştır. Kod gerçek bir Arduino Uno\'da çalışır gibi sanal kartta çalışır; rover kendi görev sahnende, senin kablolamandaki pinlerle sürülür. Hazır olunca "Resmi deneme"ye bas: sonuç kaydedilir ve öğretmenin görür.',
        'This is your Arduino IDE: write Arduino C++, press ▶ to compile and run. The code runs on a virtual board just like on a real Arduino Uno; the rover drives in your own task scene with the pins from your wiring. When ready, press "Official run": the result is saved and your teacher sees it.')}</p>
      {!wiring.driveOk && <p className="rv-warn">⚠ {L('Kablolaman henüz tam değil: bazı motorlar dönmeyebilir. Elektronik adımındaki kontrol listesine bak.', 'Your wiring is not complete: some motors may not turn. See the checklist in the Electronics step.')}</p>}
      <ArenaEditor key={resetKey} scene={scene} goals={goals} initialCode={initial.current} fileName="rover.ino" plainCode
        onCodeChange={(c) => { current.current = c; onSketch(c) }} official={official} />
      <div className="rv-picker">
        <button type="button" onClick={download} data-testid="rover-ino-download">⬇ {L('rover.ino indir', 'Download rover.ino')}</button>
        {!locked && <button type="button" onClick={reset} data-testid="rover-ino-reset">↺ {L('Kodu temizle', 'Clear code')}</button>}
      </div>
      {last && (
        <div className="rv-result" data-testid="rover-official-result">
          <b>{L('Resmi deneme sonucu', 'Official run result')}</b>
          <ul>{last.status.map((s) => <li key={s.id}>{s.done ? '✅' : '❌'} {s.text}</li>)}</ul>
          <p className="muted">{L('Süre', 'Time')}: {last.timeS.toFixed(1)} s · {L('Çarpışma', 'Collisions')}: {last.collisions}</p>
        </div>
      )}
      <h3>{L('Deneme geçmişi', 'Run history')}</h3>
      {mine.length === 0 ? <p className="muted">{L('Henüz resmi deneme yok.', 'No official runs yet.')}</p> : (
        <table className="rv-table"><thead><tr><th>#</th><th>{L('Hedef', 'Goals')}</th><th>{L('Süre', 'Time')}</th><th>{L('Çarpışma', 'Collisions')}</th><th>{L('Tarih', 'Date')}</th></tr></thead>
          <tbody>{mine.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.done}/{r.total}</td><td>{(r.timeMs / 1000).toFixed(1)} s</td><td>{r.collisions}</td><td>{new Date(r.at).toLocaleString(en ? 'en-GB' : 'tr-TR')}</td></tr>)}</tbody>
        </table>
      )}
    </section>
  )
}
