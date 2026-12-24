'use client'
// Genel montaj ekranı (3B montaj verisi olmayan kitler): parçayı tepsiden seç, gövde şemasındaki yuvasına koy.
import { useMemo, useState } from 'react'
import { kitAssemblyComplete, kitBom, kitNextStep, kitPlaceStep, type RobotKit, type Text } from '@/lib/rover/kit'
import type { AssemblyState } from '@/lib/rover/contract'
import './rover.css'

const W = 400, H = 530

/** Kutular verilmemişse yuvaları ızgaraya dizer. */
export function autoBoxes(slots: string[]): Record<string, [number, number, number, number]> {
  const cols = 3, cw = W / cols, rows = Math.ceil(slots.length / cols), rh = Math.min(90, (H - 20) / Math.max(rows, 1))
  return Object.fromEntries(slots.map((id, i) => [id, [cw * (i % cols) + cw / 2, 20 + rh * Math.floor(i / cols) + rh / 2, cw - 16, rh - 14]]))
}

/** Tepsi verilmemişse parçaları kurulum sırasından farklı dizer. */
export const autoTray = (order: readonly string[]): readonly string[] => [...order].sort((a, b) => (a.length * 7 + a.charCodeAt(0)) % 11 - (b.length * 7 + b.charCodeAt(0)) % 11)

export function KitMontaj({ kit, value, onChange, en, locked }: { kit: RobotKit; value: AssemblyState; onChange: (s: AssemblyState) => void; en: boolean; locked: boolean }) {
  const L = (x: Text) => (en ? x.en : x.tr)
  const s = (tr: string, e: string) => (en ? e : tr)
  const A = kit.assembly
  const boxes = useMemo(() => A.boxes ?? autoBoxes(Object.keys(A.slots)), [A])
  const tray = useMemo(() => A.tray ?? autoTray(A.order), [A])
  const [picked, setPicked] = useState<string | null>(null)
  const [partial, setPartial] = useState<{ step: string; slots: string[] } | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: Text } | null>(null)
  const done = value.done as string[]
  const next = kitNextStep(kit, value)
  const complete = kitAssemblyComplete(kit, value)
  const sel = !locked && picked && !done.includes(picked) ? picked : null
  const filled = new Map<string, string>()
  for (const id of A.order) if (done.includes(id)) for (const slot of A.steps[id].slots) filled.set(slot, id)
  if (partial) for (const slot of partial.slots) filled.set(slot, partial.step)

  const place = (slot: string) => {
    if (!sel || filled.has(slot)) return
    const step = A.steps[sel]
    if (step.slots.length > 1 && step.slots.includes(slot) && next === sel) {
      const got = [...(partial?.step === sel ? partial.slots : []), slot]
      if (got.length < step.slots.length) { setPartial({ step: sel, slots: got }); setNote({ ok: true, text: { tr: `${step.slots.length - got.length} tane daha`, en: `${step.slots.length - got.length} more` } }); return }
    }
    const r = kitPlaceStep(kit, value, sel, slot)
    if (r.ok) { setPartial(null); setPicked(null); setNote({ ok: true, text: { tr: `${step.title.tr} takıldı.`, en: `${step.title.en} mounted.` } }) }
    else setNote({ ok: false, text: r.why! })
    onChange(r.state)
  }

  return (
    <section className="rv-card" data-testid="kit-montaj">
      <div className="kit-montaj">
        <div>
          <h3>{s('Parça tepsisi', 'Parts tray')}</h3>
          <ul className="rv-tray">
            {tray.map((id) => {
              const st = A.steps[id]
              const isDone = done.includes(id)
              return (
                <li key={id}>
                  <button className="rv-chipbtn" aria-pressed={sel === id} disabled={locked || isDone} onClick={() => { setPicked(id); setPartial(null); setNote(null) }} data-testid={`kit-tray-${id}`}>
                    {isDone ? '✓ ' : ''}{L(st.title)}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="kit-svg" role="img" aria-label={s('Gövde şeması', 'Body diagram')}>
          <rect x={4} y={4} width={W - 8} height={H / 2 - 8} rx={16} className="rv-plate" opacity={0.25} />
          <rect x={4} y={H / 2 + 4} width={W - 8} height={H / 2 - 8} rx={16} className="rv-plate" opacity={0.15} />
          <text x={W - 10} y={H / 2} textAnchor="end" className="rv-label">{s('ön →', 'front →')}</text>
          {Object.entries(boxes).map(([slot, [cx, cy, w, h]]) => {
            const f = filled.get(slot)
            return (
              <g key={slot} transform={`translate(${cx} ${cy})`} onClick={() => place(slot)} style={{ cursor: sel && !f ? 'pointer' : 'default' }} data-testid={`kit-slot-${slot}`}>
                <title>{L(A.slots[slot] ?? { tr: slot, en: slot })}</title>
                <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} className={f ? 'rv-board-teal' : 'rv-slot'} strokeDasharray={f ? undefined : '4 3'} fill={f ? undefined : 'transparent'} stroke="currentColor" />
                {(() => { const label = f ? L(A.steps[f].title) : L(A.slots[slot] ?? { tr: slot, en: slot }); const max = Math.max(3, Math.floor(w / 6)); return <text textAnchor="middle" dy="0.35em" fontSize={9} className="kit-slot-label" data-full={f ? '' : undefined}>{label.length > max ? label.slice(0, max - 1) + '…' : label}</text> })()}
              </g>
            )
          })}
        </svg>
        <div>
          {complete ? <p className="rv-ok">✅ {s('Montaj tamam!', 'Assembly complete!')}</p> : next && (
            <>
              <h3>{s('Şimdi', 'Now')}: {L(A.steps[next].title)}</h3>
              <p className="muted">{L(A.steps[next].desc)}</p>
            </>
          )}
          {note && <p className={note.ok ? 'rv-ok' : 'rv-warn'} role="status">{L(note.text)}</p>}
          <progress className="rv-progress" max={A.order.length} value={done.length} aria-label={s('İlerleme', 'Progress')} />
          <p className="rv-stats">{done.length}/{A.order.length} · {s('yanlış deneme', 'wrong tries')}: <b>{value.mistakes}</b></p>
          <h3>{s('Gerekenler', 'Bill of materials')}</h3>
          <ul className="rv-bom kit-bom">{kitBom(kit).map((p, i) => <li key={`${p.id}-${i}`}><b>{p.qty}×</b> {L(p.name)}<br /><small className="muted">{L(p.note)}</small></li>)}</ul>
        </div>
      </div>
    </section>
  )
}
