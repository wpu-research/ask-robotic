'use client'
// Montaj adımı: parçayı tepsiden seç, patlatılmış görünümde (üst kat yukarıda, alt kat aşağıda; ön sağda) yuvasına koy.
import { useState } from 'react'
import { SLOTS, STEPS, bom, isComplete, nextStep, placeStep, type SlotId, type Text } from '@/lib/rover/assembly'
import { ASSEMBLY_STEPS, type AssemblyState, type AssemblyStepId } from '@/lib/rover/contract'
import type { RobotKit } from '@/lib/rover/kit'
import { KitMontaj } from './kit-montaj'
import './rover.css'

const W = 400, H = 530
/** Yuva kutuları: [merkez x, merkez y, en, boy]. */
const BOX: Record<SlotId, [number, number, number, number]> = {
  'alt-plaka': [200, 390, 260, 180],
  'motor-sol-on': [295, 318, 64, 26], 'motor-sag-on': [295, 462, 64, 26], 'motor-sol-arka': [105, 318, 64, 26], 'motor-sag-arka': [105, 462, 64, 26],
  'teker-sol-on': [295, 283, 66, 26], 'teker-sag-on': [295, 497, 66, 26], 'teker-sol-arka': [105, 283, 66, 26], 'teker-sag-arka': [105, 497, 66, 26],
  'pil-yuvasi': [148, 390, 90, 60],
  'ara-sol-on': [318, 345, 22, 22], 'ara-sag-on': [318, 435, 22, 22], 'ara-sol-arka': [82, 345, 22, 22], 'ara-sag-arka': [82, 435, 22, 22],
  'cizgi-sol': [280, 370, 30, 28], 'cizgi-sag': [280, 410, 30, 28],
  'renk-orta': [220, 390, 32, 32],
  'tampon-on': [342, 390, 20, 110],
  'ust-plaka': [200, 130, 260, 180],
  'arduino-yuva': [125, 125, 80, 66], 'imu-orta': [193, 125, 30, 30], 'surucu-yuva': [244, 125, 50, 52], 'servo-on': [302, 130, 40, 76],
  'ldr-sol': [308, 60, 28, 24], 'ldr-sag': [308, 200, 28, 24], 'buzzer-arka': [88, 195, 26, 26],
}
/** Tepsideki parçalar kurulum sırasında değil: sırayı öğrenci bulsun. */
const TRAY: AssemblyStepId[] = ['ldr', 'tekerler', 'arduino', 'alt-kat', 'tampon', 'pil', 'ust-kat', 'cizgi', 'buzzer', 'motorlar', 'servo-mesafe', 'ara-parca', 'imu', 'surucu', 'renk']

/** Takılı parçanın çizimi (yuva merkezine göre). */
function PartArt({ step, w, h }: { step: AssemblyStepId; w: number; h: number }) {
  const box = (cls: string, rx = 3) => <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={rx} className={cls} />
  switch (step) {
    case 'alt-kat': case 'ust-kat': return box('rv-plate', 18)
    case 'motorlar': return <>{box('rv-motor')}<rect x={-w / 2 + 8} y={-h / 2} width={8} height={h} className="rv-metal" /></>
    case 'tekerler': return <>{box('rv-wheel', 8)}<path d={`M${-w / 4} ${-h / 2}v${h}M0 ${-h / 2}v${h}M${w / 4} ${-h / 2}v${h}`} className="rv-tread" /></>
    case 'pil': return <>{box('rv-holder', 6)}<rect x={-38} y={-24} width={66} height={21} rx={9} className="rv-cell" /><rect x={-38} y={3} width={66} height={21} rx={9} className="rv-cell" /><rect x={32} y={-8} width={9} height={16} rx={2} className="rv-red" /></>
    case 'ara-parca': return <><circle r={9} className="rv-brass" /><circle r={3} className="rv-hole" /></>
    case 'arduino': return <>{box('rv-board-teal', 5)}<rect x={-w / 2 - 6} y={-22} width={20} height={18} className="rv-metal" /><rect x={-12} y={4} width={34} height={12} className="rv-chip" /><path d="M-24 -27H32M-24 27H32" className="rv-pins" /></>
    case 'surucu': return <>{box('rv-board-red')}<rect x={-12} y={-14} width={24} height={28} className="rv-chip" /><path d="M-12 -8h24M-12 0h24M-12 8h24" className="rv-fins" /></>
    case 'servo-mesafe': return <><rect x={-18} y={-14} width={26} height={28} rx={3} className="rv-servo" /><rect x={2} y={-36} width={16} height={72} rx={3} className="rv-board-blue" />{[-20, 20].map((y) => <g key={y}><circle cx={10} cy={y} r={11} className="rv-metal" /><circle cx={10} cy={y} r={5} className="rv-chip" /></g>)}</>
    case 'cizgi': return <>{box('rv-board-blue')}<circle cx={4} cy={-4} r={4} className="rv-chip" /><circle cx={4} cy={5} r={4} className="rv-red" /></>
    case 'renk': return <>{box('rv-board-teal')}<rect x={-6} y={-6} width={12} height={12} className="rv-glow" /></>
    case 'tampon': return <><rect x={-6} y={-h / 2} width={9} height={h} rx={4} className="rv-bumper" /><rect x={-10} y={-8} width={8} height={16} className="rv-chip" /></>
    case 'ldr': return <><circle r={9} className="rv-ldr" /><path d="M-5 -3h10M-5 0h10M-5 3h10" className="rv-fins" /></>
    case 'imu': return <>{box('rv-board-violet')}<rect x={-6} y={-6} width={12} height={12} className="rv-chip" /></>
    case 'buzzer': return <><circle r={12} className="rv-chip" /><circle r={3} className="rv-metal" /></>
  }
}

/** Rover kendi çizimli montajını kullanır; diğer kitler genel montaj ekranını. */
export function MontajStep({ kit, ...p }: { kit: RobotKit; value: AssemblyState; onChange: (s: AssemblyState) => void; en: boolean; locked: boolean }) {
  return kit.id === 'rover' ? <RoverMontaj {...p} /> : <KitMontaj kit={kit} {...p} />
}

function RoverMontaj({ value, onChange, en, locked }: { value: AssemblyState; onChange: (s: AssemblyState) => void; en: boolean; locked: boolean }) {
  const [picked, setPicked] = useState<AssemblyStepId | null>(null)
  /** Çok parçalı adımda o ana kadar konanlar (adım bitmeden kaydedilmez). */
  const [partial, setPartial] = useState<{ step: AssemblyStepId; slots: SlotId[] } | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: Text } | null>(null)
  const [fresh, setFresh] = useState<SlotId | null>(null)
  const L = (x: Text) => (en ? x.en : x.tr)
  const s = (tr: string, enText: string) => (en ? enText : tr)

  const next = nextStep(value)
  const done = isComplete(value)
  const count = ASSEMBLY_STEPS.filter((id) => value.done.includes(id)).length
  const sel = !locked && picked && !value.done.includes(picked) ? picked : null
  const filled = new Map<SlotId, AssemblyStepId>()
  for (const id of ASSEMBLY_STEPS) if (value.done.includes(id)) for (const slot of STEPS[id].slots) filled.set(slot, id)
  if (partial && partial.step === next) for (const slot of partial.slots) filled.set(slot, partial.step)

  function click(slot: SlotId) {
    if (locked) return
    if (!sel) return setNote({ ok: false, text: { tr: 'Önce tepsiden bir parça seç.', en: 'Pick a part from the tray first.' } })
    const r = placeStep(value, sel, slot)
    if (!r.ok) {
      setNote({ ok: false, text: r.why! })
      if (r.state !== value) onChange(r.state)
      return
    }
    setFresh(slot)
    const placed = partial?.step === sel ? [...partial.slots, slot] : [slot]
    const left = STEPS[sel].slots.length - placed.length
    if (left > 0) {
      setPartial({ step: sel, slots: placed })
      return setNote({ ok: true, text: { tr: `Güzel! ${left} tane daha yerleştir.`, en: `Nice! ${left} more to place.` } })
    }
    setPartial(null)
    setPicked(null)
    const title = STEPS[sel].title
    setNote({ ok: true, text: { tr: `${title.tr}: takıldı.`, en: `${title.en}: mounted.` } })
    onChange(r.state)
  }

  // Büyük plaka yuvaları önce çizilir; küçükler üstte kalıp tıklanabilsin.
  const slots = (Object.keys(BOX) as SlotId[]).sort((a, b) => BOX[b][2] * BOX[b][3] - BOX[a][2] * BOX[a][3])
  const info = next ? STEPS[next] : null

  return (
    <div className="rv-montaj" data-testid="rover-montaj">
      <nav className="rv-panel" aria-label={s('Montaj adımları', 'Assembly steps')}>
        <ol className="rv-steps">
          {ASSEMBLY_STEPS.map((id, i) => {
            const ok = value.done.includes(id)
            return (
              <li key={id} data-testid={`rover-montaj-step-${id}`} data-done={ok || undefined} aria-current={id === next ? 'step' : undefined}>
                <span className="rv-mark" aria-label={ok ? s('tamamlandı', 'done') : undefined}>{ok ? '✓' : i + 1}</span>
                {L(STEPS[id].title)}
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="rv-main">
        {info && !locked && (
          <p className="rv-desc"><b>{s('Sıradaki', 'Next')}: {L(info.title)}.</b> {L(info.desc)}</p>
        )}
        <div className="rv-stage" style={{ aspectRatio: `${W} / ${H}` }}>
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <text x={14} y={22} className="rv-label">{s('ÜST KAT', 'UPPER DECK')}</text>
            <text x={14} y={258} className="rv-label">{s('ALT KAT', 'LOWER DECK')}</text>
            <text x={386} y={258} textAnchor="end" className="rv-label">{s('ÖN →', 'FRONT →')}</text>
            {[82, 318].map((x) => <path key={x} d={`M${x} 222V332`} className="rv-guide" />)}
            {slots.map((slot) => {
              const step = filled.get(slot)
              if (!step) return null
              const [x, y, w, h] = BOX[slot]
              return (
                <g key={slot} transform={`translate(${x} ${y})`}>
                  <g className={slot === fresh ? 'rv-drop' : undefined}><PartArt step={step} w={w} h={h} /></g>
                </g>
              )
            })}
          </svg>
          {slots.map((slot) => {
            const [x, y, w, h] = BOX[slot]
            const full = filled.has(slot)
            const label = L(SLOTS[slot]) + (full ? s(' (dolu)', ' (filled)') : '')
            return (
              <button key={slot} type="button" className="rv-slot" data-testid={`rover-slot-${slot}`} data-full={full || undefined}
                aria-label={label} title={label} disabled={full || locked} onClick={() => click(slot)}
                style={{ left: `${((x - w / 2) / W) * 100}%`, top: `${((y - h / 2) / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }} />
            )
          })}
        </div>

        <p className="rv-note" role="status" data-ok={note?.ok || undefined}>{note ? L(note.text) : ''}</p>

        {!done && !locked && (
          <div className="rv-tray" role="group" aria-label={s('Parça tepsisi', 'Part tray')}>
            {TRAY.filter((id) => !value.done.includes(id)).map((id) => (
              <button key={id} type="button" className="rv-chipbtn" data-testid={`rover-part-${id}`} aria-pressed={sel === id}
                onClick={() => { setPicked(id); setNote(null) }}>
                {L(STEPS[id].title)}
              </button>
            ))}
          </div>
        )}

        {done && (
          <div className="rv-complete" data-testid="rover-montaj-complete">
            <b>{s('Montaj tamam 🎉', 'Assembly complete 🎉')}</b>
            <span>{s(`Rover hazır. Yanlış deneme: ${value.mistakes}. Sırada kablolama var.`, `Your rover is built. Wrong tries: ${value.mistakes}. Wiring is next.`)}</span>
          </div>
        )}
      </div>

      <aside className="rv-panel">
        <h3>{s('İlerleme', 'Progress')}</h3>
        <progress className="rv-progress" max={ASSEMBLY_STEPS.length} value={count} aria-label={s('İlerleme', 'Progress')} />
        <p className="rv-stats">{count}/{ASSEMBLY_STEPS.length} · {s('yanlış deneme', 'wrong tries')}: <b data-testid="rover-montaj-mistakes">{value.mistakes}</b></p>
        <h3>{s('Gerekenler', 'You will need')}</h3>
        <ul className="rv-bom" data-testid="rover-bom">
          {bom().map((p) => (
            <li key={p.id}>
              <b>{p.qty}×</b>
              <span>{L(p.name)}<small>{L(p.note)}</small></span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
