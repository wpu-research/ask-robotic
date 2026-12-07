// Seyrüsefer laboratuvarı için küçük SVG grafikler (bağımlılık yok, sunucuda da çizilir).
import type { ReactNode } from 'react'

export interface Series { id: string; xs: number[]; ys: number[]; cls: 'a' | 'b' | 'c' | 'd' | 'e'; dots?: boolean; label: string }

const ext = (v: number[]) => { let lo = Infinity, hi = -Infinity; for (const x of v) { if (x < lo) lo = x; if (x > hi) hi = x } return [lo, hi] as const }

/** Zaman serisi grafiği. yMax verilirse eksen üstten kırpılır. */
export function NvLine({ series, w = 560, h = 200, xLabel, yLabel, yMin, yMax, title, children }: { series: Series[]; w?: number; h?: number; xLabel: string; yLabel: string; yMin?: number; yMax?: number; title: string; children?: ReactNode }) {
  const pad = { l: 44, r: 10, t: 8, b: 28 }
  let xs0 = Infinity, xs1 = -Infinity, ys0 = Infinity, ys1 = -Infinity
  for (const s of series) { const [a, b] = ext(s.xs); const [c, d] = ext(s.ys); xs0 = Math.min(xs0, a); xs1 = Math.max(xs1, b); ys0 = Math.min(ys0, c); ys1 = Math.max(ys1, d) }
  if (yMin !== undefined) ys0 = yMin
  if (yMax !== undefined) ys1 = yMax
  if (!(ys1 > ys0)) ys1 = ys0 + 1
  const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b
  const X = (x: number) => pad.l + ((x - xs0) / (xs1 - xs0 || 1)) * pw
  const Y = (y: number) => pad.t + ph - ((Math.min(Math.max(y, ys0), ys1) - ys0) / (ys1 - ys0)) * ph
  const yt = Array.from({ length: 5 }, (_, i) => ys0 + ((ys1 - ys0) * i) / 4)
  const xt = Array.from({ length: 5 }, (_, i) => xs0 + ((xs1 - xs0) * i) / 4)
  const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2))
  return (
    <figure className="nv-fig">
      <svg viewBox={`0 0 ${w} ${h}`} className="nv-svg" role="img" aria-label={title}>
        <title>{title}</title>
        {yt.map((v, i) => <g key={i}><line x1={pad.l} x2={w - pad.r} y1={Y(v)} y2={Y(v)} className="nv-grid" /><text x={pad.l - 4} y={Y(v) + 3} className="nv-tick" textAnchor="end">{fmt(v)}</text></g>)}
        {xt.map((v, i) => <text key={i} x={X(v)} y={h - pad.b + 14} className="nv-tick" textAnchor="middle">{fmt(v)}</text>)}
        <text x={pad.l + pw / 2} y={h - 3} className="nv-axis" textAnchor="middle">{xLabel}</text>
        <text x={10} y={pad.t + ph / 2} className="nv-axis" textAnchor="middle" transform={`rotate(-90 10 ${pad.t + ph / 2})`}>{yLabel}</text>
        {children}
        {series.map((s) => s.dots
          ? <g key={s.id} className={`nv-dots nv-s-${s.cls}`}>{s.xs.map((x, i) => <circle suppressHydrationWarning key={i} cx={X(x)} cy={Y(s.ys[i])} r={1.6} />)}</g>
          : <polyline suppressHydrationWarning key={s.id} className={`nv-line nv-s-${s.cls}`} fill="none" points={s.xs.map((x, i) => `${X(x).toFixed(1)},${Y(s.ys[i]).toFixed(1)}`).join(' ')} />)}
      </svg>
      <figcaption className="nv-legend">{series.map((s) => <span key={s.id}><i className={`nv-sw nv-s-${s.cls}`} />{s.label}</span>)}</figcaption>
    </figure>
  )
}

export interface XYSeries { id: string; pts: { x: number; y: number }[]; cls: Series['cls']; dots?: boolean; label: string }

/** Eşit ölçekli üstten harita grafiği (izler). */
export function NvXY({ series, w = 560, h = 340, title, unit, bounds }: { series: XYSeries[]; w?: number; h?: number; title: string; unit: string; bounds: { x0: number; x1: number; y0: number; y1: number } }) {
  const sx = w / (bounds.x1 - bounds.x0), sy = h / (bounds.y1 - bounds.y0), s = Math.min(sx, sy)
  const ox = (w - (bounds.x1 - bounds.x0) * s) / 2, oy = (h - (bounds.y1 - bounds.y0) * s) / 2
  const X = (x: number) => ox + (x - bounds.x0) * s
  const Y = (y: number) => h - oy - (y - bounds.y0) * s
  const clipId = `nvclip-${title.length}-${w}`
  return (
    <figure className="nv-fig">
      <svg viewBox={`0 0 ${w} ${h}`} className="nv-svg nv-xy" role="img" aria-label={title}>
        <title>{title}</title>
        <defs><clipPath id={clipId}><rect x={0} y={0} width={w} height={h} /></clipPath></defs>
        <rect x={0} y={0} width={w} height={h} className="nv-bg" />
        <g clipPath={`url(#${clipId})`}>
          {series.map((q) => q.dots
            ? <g key={q.id} className={`nv-dots nv-s-${q.cls}`}>{q.pts.map((p, i) => <circle suppressHydrationWarning key={i} cx={X(p.x)} cy={Y(p.y)} r={2} />)}</g>
            : <polyline suppressHydrationWarning key={q.id} className={`nv-line nv-s-${q.cls}`} fill="none" points={q.pts.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')} />)}
        </g>
        <text x={8} y={h - 8} className="nv-axis">{unit}</text>
      </svg>
      <figcaption className="nv-legend">{series.map((q) => <span key={q.id}><i className={`nv-sw nv-s-${q.cls}`} />{q.label}</span>)}</figcaption>
    </figure>
  )
}
