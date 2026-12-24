'use client'
// Elektronik adımı. Kitin 3B kablolama verisi (`kit.three.wiring`) varsa 3B tezgâhta pinden pine sürükleyerek kablola (wiring3d-scene, dinamik yüklenir).
// Verisi olmayan kitler, WebGL'siz cihazlar ya da "2B şema" seçilince devre tuvali (LabCanvas).
import { useEffect, useMemo, useRef, useState } from 'react'
import { LabCanvas, type Selection } from '@/components/lab/canvas'
import type { Circuit, PinRef } from '@/lib/lab/contract'
import { addWire, removeWire } from '@/lib/lab/ops'
import type { KitWiring, RobotId } from '@/lib/rover/kit'
import type { KitWiring3D } from '@/lib/rover/kit3d'
import { kitOf } from '@/lib/rover/kits'
import { CABLE_PALETTE, defaultWireColor } from '@/lib/rover/wiring3d'
import type { WiringApi } from './wiring3d-scene'
import './rover.css'
import './rover-proje.css'

function webglOk(): boolean {
  if (typeof document === 'undefined') return false
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

/** 3B tezgâh kutusu: sahneyi yalnız istemcide yükler, devreyi sahneye aktarır. */
function Wiring3D({ layout, circuit, selected, locked, en, onConnect, onSelectWire, onFail }: {
  layout: KitWiring3D; circuit: Circuit; selected: string | null; locked: boolean; en: boolean
  onConnect: (a: PinRef, b: PinRef) => void; onSelectWire: (id: string | null) => void; onFail: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<WiringApi | null>(null)
  const cb = useRef({ onConnect, onSelectWire, onFail })
  cb.current = { onConnect, onSelectWire, onFail }
  const st = useRef({ circuit, selected, locked })
  st.current = { circuit, selected, locked }
  const [ready, setReady] = useState(false)
  // parça adları sahneye yazıldığı için dil değişince sahne yeniden kurulur
  useEffect(() => {
    let dead = false
    const name = (id: string) => layout.places[id]?.[en ? 'en' : 'tr'] ?? id
    import('./wiring3d-scene').then(({ mountWiring }) => {
      if (dead || !host.current) return
      const a = mountWiring(host.current, {
        onConnect: (x, y) => cb.current.onConnect(x, y),
        onSelectWire: (id) => cb.current.onSelectWire(id),
        label: (r) => `${name(r.part)} · ${r.pin}`,
        partName: name,
      }, layout)
      api.current = a
      const s = st.current
      a.setLocked(s.locked); a.sync(s.circuit, s.selected)
      setReady(true)
    }).catch(() => cb.current.onFail())
    return () => { dead = true; api.current?.dispose(); api.current = null }
  }, [en, layout])
  useEffect(() => { api.current?.sync(circuit, selected) }, [circuit, selected])
  useEffect(() => { api.current?.setLocked(locked) }, [locked])
  const reset = en ? 'Reset view' : 'Görünümü sıfırla'
  return (
    <div className="rv-bench" ref={host} role="application" aria-label={en ? '3D wiring workbench' : '3B kablolama tezgâhı'} data-testid="rover-wiring3d" data-ready={ready || undefined}>
      <button type="button" className="rv-bench-reset" onClick={() => api.current?.resetView()} aria-label={reset} title={reset}>⟲</button>
    </div>
  )
}

export function ElektronikStep({ kitId, circuit, onCircuit, wiring, locked, en }: {
  kitId: RobotId; circuit: Circuit; onCircuit: (c: Circuit) => void; wiring: KitWiring; locked: boolean; en: boolean
}) {
  const L = (tr: string, e: string) => (en ? e : tr)
  const layout = kitOf(kitId).three?.wiring
  const [sel, setSel] = useState<Selection>(null)
  const lockedIds = useMemo(() => new Set(circuit.parts.map((p) => p.id)), [circuit])
  const empty = useMemo(() => new Set<string>(), [])
  const [mode, setMode] = useState<'3b' | '2b'>('3b')
  // adım yalnız istemcide, düğmeye basılınca açılır: ilk çizimde bakılabilir
  const [gl, setGl] = useState(() => !!layout && webglOk())
  /** Yeni kablonun rengi; null: pin adına göre. */
  const [color, setColor] = useState<string | null>(null)
  const three = !!layout && gl && mode === '3b'
  const selWire = sel?.kind === 'wire' && circuit.wires.some((w) => w.id === sel.id) ? sel.id : null

  function connect(a: PinRef, b: PinRef) {
    if (locked) return
    const r = addWire(circuit, a, b)
    if (!r) return
    const c = color ?? defaultWireColor(circuit, a, b)
    onCircuit({ ...r.circuit, wires: r.circuit.wires.map((w) => (w.id === r.wire.id ? { ...w, color: c } : w)) })
    setSel(null)
  }
  const remove = (id: string) => { onCircuit(removeWire(circuit, id)); setSel(null) }

  return (
    <section className="rv-card rv-elek">
      <p className="muted">{three ? L(
        'Parçalar tezgâhta açılmış halde duruyor. Bir pinden diğerine sürükleyerek kabloları sen bağla; pinin üstüne gelince adı görünür. Sağdaki kontrol listesi her bağlantıyı denetler. Yanlış kablolama simülasyonda da görünür: ters bağlanan motor ters döner, bağlanmayan sensör çalışmaz.',
        'The parts are laid out on the workbench. Drag from pin to pin to wire them yourself; hover a pin to see its name. The checklist on the right checks every connection. Wiring mistakes show up in the simulation too: a reversed motor spins backwards, an unconnected sensor does not work.') : L(
        'Parçalar tuvalde hazır. Bir pinden diğerine sürükleyerek kabloları sen bağla. Sağdaki kontrol listesi her bağlantıyı denetler. Yanlış kablolama simülasyonda da görünür: ters bağlanan motor ters döner, bağlanmayan sensör çalışmaz.',
        'The parts are on the canvas. Drag from pin to pin to wire them yourself. The checklist on the right checks every connection. Wiring mistakes show up in the simulation too: a reversed motor spins backwards, an unconnected sensor does not work.')}</p>
      <div className="rv-elek-grid">
        {three ? (
          <div className="rv-elek3d">
            <Wiring3D layout={layout} circuit={circuit} selected={selWire} locked={locked} en={en} onConnect={connect}
              onSelectWire={(id) => setSel(id ? { kind: 'wire', id } : null)} onFail={() => setGl(false)} />
            <div className="rv-benchbar">
              {!locked && (
                <span className="rv-swatches" role="group" aria-label={L('Yeni kablonun rengi', 'New wire colour')}>
                  <button type="button" className="rv-chipbtn" aria-pressed={color === null} onClick={() => setColor(null)}>{L('Otomatik', 'Auto')}</button>
                  {CABLE_PALETTE.map((p) => (
                    <button key={p.color} type="button" className="rv-swatch" style={{ background: p.color }} aria-pressed={color === p.color}
                      aria-label={L(p.tr, p.en)} title={L(p.tr, p.en)} onClick={() => setColor(p.color)} />
                  ))}
                </span>
              )}
              <span className="muted">{locked
                ? L('Döndürmek için sürükle, yakınlaştırmak için kaydır.', 'Drag to orbit, scroll to zoom.')
                : L('Silmek için kabloya tıkla. Döndürmek için boş alanı sürükle, yakınlaştırmak için kaydır.', 'Click a wire to delete it. Drag empty space to orbit, scroll to zoom.')}</span>
              {!locked && <button type="button" className="rv-chipbtn" disabled={!selWire} onClick={() => selWire && remove(selWire)} data-testid="rover-wire-delete">🗑 {L('Kabloyu sil', 'Delete wire')}</button>}
              <button type="button" className="rv-chipbtn" onClick={() => setMode('2b')} data-testid="rover-wiring-mode-2b">{L('2B şema', '2D diagram')}</button>
            </div>
          </div>
        ) : (
          <div className="rv-elek2d">
            {layout && gl && <div><button type="button" className="rv-chipbtn" onClick={() => setMode('3b')} data-testid="rover-wiring-mode-3b">{L('3B tezgâha dön', 'Back to 3D workbench')}</button></div>}
            <div className="rv-canvas">
              <LabCanvas circuit={circuit} onChange={onCircuit} lockedIds={lockedIds} editLocked={locked} runtime={null}
                selection={sel} onSelect={setSel} warnParts={empty} onPress={() => {}} height={560} fitKey="rover" />
              {!locked && sel?.kind === 'wire' && <button className="btn" onClick={() => remove(sel.id)}>🗑 {L('Kabloyu sil', 'Delete wire')}</button>}
            </div>
          </div>
        )}
        <aside className="rv-checks" data-testid="rover-wiring-checks">
          <h3>{L('Kontrol listesi', 'Checklist')} ({wiring.checks.filter((c) => c.ok).length}/{wiring.checks.length})</h3>
          <ul>{wiring.checks.map((c) => <li key={c.id} className={c.ok ? 'ok' : 'no'}>{c.ok ? '✅' : '⬜'} {en ? c.en : c.tr}</li>)}</ul>
          {!!(wiring.invertL || wiring.invertR) && <p className="rv-warn">↺ {L('Motorların biri ters bağlı: o taraf ters döner. İstersen kodda düzeltebilir ya da kabloları değiştirebilirsin.', 'One side is wired in reverse: it spins backwards. Fix it in code or swap the wires.')}</p>}
          <h3>{L('Pin haritan', 'Your pin map')}</h3>
          <table className="rv-pins"><tbody>
            {Object.entries(wiring.pins).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v ?? '—'}</td></tr>)}
          </tbody></table>
        </aside>
      </div>
    </section>
  )
}
