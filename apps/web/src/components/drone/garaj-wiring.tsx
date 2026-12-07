'use client'
// Kablo şeması: lib/drone/garaj/wiring.ts çıktısını SVG + numaralı açıklama listesi olarak çizer.
import { wiringFor, type NodeId, type Selection } from '@/lib/drone/garaj'

const W = 130, H = 36
const POS: Record<NodeId, [number, number]> = {
  battery: [10, 150], esc: [200, 210], fc: [200, 70],
  m1: [420, 180], m2: [420, 222], m3: [420, 264], m4: [420, 306],
  rx: [420, 20], vtx: [420, 90],
}
const COLOR = { power: '#dc2626', phase: '#d97706', signal: '#2563eb', uart: '#16a34a' }

function edge(a: NodeId, b: NodeId) {
  const [ax, ay] = POS[a], [bx, by] = POS[b]
  const acx = ax + W / 2, acy = ay + H / 2, bcx = bx + W / 2, bcy = by + H / 2
  // Yatay ayrıksa yan kenarlardan, değilse üst/alt kenarlardan bağla.
  if (Math.abs(acx - bcx) > W) {
    const [l, r] = acx < bcx ? [[ax + W, acy], [bx, bcy]] : [[ax, acy], [bx + W, bcy]]
    return { x1: l[0], y1: l[1], x2: r[0], y2: r[1] }
  }
  return acy < bcy ? { x1: acx, y1: ay + H, x2: bcx, y2: by } : { x1: acx, y1: ay, x2: bcx, y2: by + H }
}

export function GarajWiring({ sel, lang }: { sel: Selection; lang: 'tr' | 'en' }) {
  const en = lang === 'en'
  const w = wiringFor(sel)
  const short = (s: string) => (s.length > 18 ? s.slice(0, 17) + '…' : s)
  return (
    <section className="gr-wiring" aria-labelledby="gr-wiring-h" data-testid="garaj-wiring">
      <h2 id="gr-wiring-h">{en ? 'Wiring diagram' : 'Kablo şeması'}
        {w.uartsFree > 0 && <span className={`gr-badge ${w.uartsUsed > w.uartsFree ? 'bad' : 'ok'}`}>UART {w.uartsUsed}/{w.uartsFree}</span>}
      </h2>
      <svg viewBox="0 0 560 350" role="img" aria-label={en ? 'Wiring diagram' : 'Kablo şeması'}>
        {w.wires.map((x, i) => {
          const e = edge(x.from, x.to)
          const off = x.kind === 'uart' && x.from === 'esc' ? 8 : 0
          return (
            <g key={i}>
              <line x1={e.x1 + off} y1={e.y1} x2={e.x2 + off} y2={e.y2} stroke={x.error ? '#7f1d1d' : COLOR[x.kind]} strokeWidth={x.kind === 'power' ? 4 : 2.5} strokeDasharray={x.error ? '6 4' : undefined} />
              <circle cx={(e.x1 + e.x2) / 2 + off} cy={(e.y1 + e.y2) / 2} r={9} fill="var(--surface, #fff)" stroke={COLOR[x.kind]} />
              <text x={(e.x1 + e.x2) / 2 + off} y={(e.y1 + e.y2) / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700">{i + 1}</text>
            </g>
          )
        })}
        {w.nodes.map((n) => (
          <g key={n.id} opacity={n.present ? 1 : 0.35}>
            <rect x={POS[n.id][0]} y={POS[n.id][1]} width={W} height={H} rx={7} fill="var(--surface, #fff)" stroke="currentColor" strokeDasharray={n.present ? undefined : '4 3'} />
            <text x={POS[n.id][0] + W / 2} y={POS[n.id][1] + H / 2 + 4} textAnchor="middle" fontSize="11">{short(n.label)}</text>
          </g>
        ))}
      </svg>
      {w.wires.length === 0
        ? <p className="gr-none">{en ? 'Pick a battery, ESC and FC to see the wires.' : 'Kabloları görmek için batarya, ESC ve FC seç.'}</p>
        : <ol className="gr-wire-list">{w.wires.map((x, i) => <li key={i} className={x.error ? 'bad' : x.kind}><i style={{ background: COLOR[x.kind] }} />{en ? x.en : x.tr}{x.error ? (en ? ' — no free UART!' : ' — boş UART yok!') : ''}</li>)}</ol>}
      <p className="gr-legend">
        {(['power', 'phase', 'signal', 'uart'] as const).map((k) => <span key={k}><i style={{ background: COLOR[k] }} />{({ power: en ? 'power' : 'güç', phase: en ? 'motor phase' : 'motor fazı', signal: en ? 'signal' : 'sinyal', uart: 'UART' })[k]}</span>)}
      </p>
    </section>
  )
}
