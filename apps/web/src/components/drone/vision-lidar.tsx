'use client'
// Sanal lidar bölümü: 2B engel haritası, ışın dökümü ile 360° mesafe taraması, polar mesafe grafiği ve BendyRuler benzeri
// yerel planlayıcıyla hedefe kaçınarak gitme. Haritaya tıklayarak hedef taşınır ya da daire engel eklenir.
import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_PLANNER, DEFAULT_WORLD, clearance, hitPoints, lidarScan, planStep, type Obstacle, type PlannerParams } from '@/lib/drone/vision'
import { mkT, nf, type Lang } from './vision-ui'

const S = 58, MW = 10 * S, MH = 8 * S // px/m
const START = { x: 1, y: 4 }
const GOAL0 = { x: 9, y: 4 }
const DR = 0.2 // drone yarıçapı (m, varsayılan)
const PS = 300 // polar canvas
const mx = (x: number) => x * S, my = (y: number) => MH - y * S

interface Sim { x: number; y: number; hd: number | null; path: { x: number; y: number }[]; steps: number; collided: boolean; minC: number }
const fresh = (): Sim => ({ x: START.x, y: START.y, hd: null, path: [{ ...START }], steps: 0, collided: false, minC: Infinity })

export function VisionLidar({ lang }: { lang: Lang }) {
  const t = mkT(lang)
  const [obstacles, setObstacles] = useState<Obstacle[]>(DEFAULT_WORLD.obstacles)
  const [goal, setGoal] = useState(GOAL0)
  const [sim, setSim] = useState<Sim>(fresh)
  const [running, setRunning] = useState(false)
  const [mode, setMode] = useState<'goal' | 'obs'>('goal')
  const [rays, setRays] = useState(true)
  const [p, setP] = useState<PlannerParams>(DEFAULT_PLANNER)
  const live = useRef({ obstacles, goal, p })
  live.current = { obstacles, goal, p }
  const mapRef = useRef<HTMLCanvasElement>(null), polar = useRef<HTMLCanvasElement>(null)

  const world = useMemo(() => ({ w: 10, h: 8, obstacles }), [obstacles])
  const view = useMemo(() => {
    const scan = lidarScan(world, { x: sim.x, y: sim.y, yaw: 0 }, { n: 72, maxRange: 6 })
    return { scan, plan: planStep(scan, goal, sim.hd, p), pts: hitPoints(scan) }
  }, [world, sim.x, sim.y, sim.hd, goal, p])
  const dGoal = Math.hypot(goal.x - sim.x, goal.y - sim.y)
  const reached = dGoal < 0.25

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setSim((s) => {
        const { obstacles: ob, goal: g, p: pp } = live.current
        const w = { w: 10, h: 8, obstacles: ob }
        if (Math.hypot(g.x - s.x, g.y - s.y) < 0.25) return s
        const r = planStep(lidarScan(w, { x: s.x, y: s.y, yaw: 0 }, { n: 72, maxRange: 6 }), g, s.hd, pp)
        const x = s.x + Math.cos(r.heading) * r.speed * 0.1, y = s.y + Math.sin(r.heading) * r.speed * 0.1
        const c = clearance(w, x, y)
        return { x, y, hd: r.heading, path: [...s.path.slice(-600), { x, y }], steps: s.steps + 1, collided: s.collided || c < DR, minC: Math.min(s.minC, c) }
      })
    }, 100)
    return () => clearInterval(id)
  }, [running])
  useEffect(() => { if (reached) setRunning(false) }, [reached])

  useEffect(() => {
    const c = mapRef.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    c.width = MW; c.height = MH
    ctx.fillStyle = '#e9e9e4'; ctx.fillRect(0, 0, MW, MH)
    ctx.strokeStyle = 'rgba(0,0,0,.08)'
    for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(mx(i), 0); ctx.lineTo(mx(i), MH); ctx.stroke() }
    for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, my(i)); ctx.lineTo(MW, my(i)); ctx.stroke() }
    ctx.fillStyle = '#4b5563'
    for (const o of obstacles) {
      if (o.kind === 'circle') { ctx.beginPath(); ctx.arc(mx(o.x), my(o.y), o.r * S, 0, 7); ctx.fill() }
      else ctx.fillRect(mx(o.x), my(o.y + o.h), o.w * S, o.h * S)
    }
    if (rays) {
      ctx.strokeStyle = 'rgba(31,111,235,.28)'; ctx.lineWidth = 1
      ctx.beginPath()
      view.scan.angles.forEach((a, i) => { ctx.moveTo(mx(sim.x), my(sim.y)); ctx.lineTo(mx(sim.x + Math.cos(a) * view.scan.ranges[i]), my(sim.y + Math.sin(a) * view.scan.ranges[i])) })
      ctx.stroke()
      ctx.fillStyle = '#1f6feb'
      for (const q of view.pts) ctx.fillRect(mx(q.x) - 1.5, my(q.y) - 1.5, 3, 3)
    }
    for (const cd of view.plan.candidates) { // aday yönler: yeşil uygun, gri elenmiş
      ctx.strokeStyle = cd.feasible ? 'rgba(26,152,80,.55)' : 'rgba(150,150,150,.5)'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(mx(sim.x), my(sim.y)); ctx.lineTo(mx(sim.x + Math.cos(cd.ang) * cd.margin), my(sim.y + Math.sin(cd.ang) * cd.margin)); ctx.stroke()
    }
    if (view.plan.chosen >= 0) {
      ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx(sim.x), my(sim.y))
      ctx.lineTo(mx(sim.x + Math.cos(view.plan.heading) * 1.2), my(sim.y + Math.sin(view.plan.heading) * 1.2)); ctx.stroke()
    }
    ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 2; ctx.beginPath()
    sim.path.forEach((q, i) => (i ? ctx.lineTo(mx(q.x), my(q.y)) : ctx.moveTo(mx(q.x), my(q.y)))); ctx.stroke()
    ctx.setLineDash([4, 4]); ctx.strokeStyle = '#1a9850'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(mx(sim.x), my(sim.y), p.radius * S, 0, 7); ctx.stroke(); ctx.setLineDash([]) // planlayıcı güvenlik yarıçapı
    ctx.fillStyle = sim.collided ? '#d73027' : '#1f6feb'; ctx.beginPath(); ctx.arc(mx(sim.x), my(sim.y), DR * S, 0, 7); ctx.fill()
    ctx.strokeStyle = '#1a9850'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx(goal.x), my(goal.y), 0.25 * S, 0, 7); ctx.stroke()
    ctx.fillStyle = '#1a9850'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(t('HEDEF', 'GOAL'), mx(goal.x) - 20, my(goal.y) - 0.35 * S)
  }, [obstacles, view, sim, goal, rays, p.radius, t])

  // polar mesafe grafiği: açı (sağ = +x), yarıçap = mesafe
  useEffect(() => {
    const c = polar.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    c.width = PS; c.height = PS
    const cx = PS / 2, cy = PS / 2, k = (PS / 2 - 14) / 6
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, PS, PS)
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '10px monospace'; ctx.lineWidth = 1
    for (let r = 2; r <= 6; r += 2) { ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, 7); ctx.stroke(); ctx.fillText(`${r} m`, cx + 3, cy - r * k + 11) }
    ctx.beginPath(); ctx.moveTo(cx - 6 * k, cy); ctx.lineTo(cx + 6 * k, cy); ctx.moveTo(cx, cy - 6 * k); ctx.lineTo(cx, cy + 6 * k); ctx.stroke()
    ctx.strokeStyle = '#38bdf8'; ctx.fillStyle = 'rgba(56,189,248,.22)'; ctx.lineWidth = 2; ctx.beginPath()
    view.scan.angles.forEach((a, i) => { const r = view.scan.ranges[i] * k; const x = cx + Math.cos(a) * r, y = cy - Math.sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
    ctx.closePath(); ctx.fill(); ctx.stroke()
    for (const cd of view.plan.candidates) {
      ctx.strokeStyle = cd.feasible ? '#4ade80' : '#6b7280'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(cd.ang) * cd.margin * k, cy - Math.sin(cd.ang) * cd.margin * k); ctx.stroke()
    }
    const gb = Math.atan2(goal.y - sim.y, goal.x - sim.x)
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(gb) * 6 * k, cy - Math.sin(gb) * 6 * k); ctx.stroke(); ctx.setLineDash([])
    if (view.plan.chosen >= 0) { ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(view.plan.heading) * 5 * k, cy - Math.sin(view.plan.heading) * 5 * k); ctx.stroke() }
  }, [view, goal, sim.x, sim.y])

  const onMap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 10, y = 8 - ((e.clientY - r.top) / r.height) * 8
    if (mode === 'goal') setGoal({ x: Math.min(9.6, Math.max(0.4, x)), y: Math.min(7.6, Math.max(0.4, y)) })
    else setObstacles((o) => [...o, { kind: 'circle', x, y, r: 0.5 }])
  }
  const reset = () => { setRunning(false); setSim(fresh()) }
  const setPar = (k: keyof PlannerParams, v: number) => setP((q) => ({ ...q, [k]: v }))

  return (
    <div className="vs-lab">
      <div className="vs-lidar">
        <figure className="vs-fig vs-fig-map">
          <canvas ref={mapRef} onPointerDown={onMap} aria-label={t('2B engel haritası', '2D obstacle map')} data-testid="vs-lidar-map" />
          <figcaption>{t('Harita (10 × 8 m). Mavi çizgiler lidar ışınları; yeşil/gri çizgiler planlayıcının aday yönleri (uzunluk = boşluk); turuncu: seçilen yön.', 'Map (10 × 8 m). Blue lines are lidar rays; green/grey lines are the planner\'s candidate headings (length = free space); orange: chosen heading.')}</figcaption>
        </figure>
        <figure className="vs-fig vs-fig-polar">
          <canvas ref={polar} aria-label={t('Polar mesafe grafiği', 'Polar range plot')} />
          <figcaption>{t('Polar mesafe grafiği: her yönde en yakın engele uzaklık (sarı kesik: hedef yönü).', 'Polar range plot: distance to the nearest obstacle in each direction (yellow dashed: goal direction).')}</figcaption>
        </figure>
      </div>

      <div className="vs-panel vs-ctl">
        <span className="vs-chips">
          <button type="button" className="btn btn-primary" onClick={() => setRunning((r) => !r)} disabled={reached} data-testid="vs-lidar-run">{running ? t('Duraklat', 'Pause') : t('Hedefe git', 'Go to goal')}</button>
          <button type="button" className="btn btn-ghost" onClick={reset}>{t('Başa al', 'Restart')}</button>
          <button type="button" className={`btn ${mode === 'goal' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={mode === 'goal'} onClick={() => setMode('goal')}>{t('Tıkla: hedefi taşı', 'Click: move goal')}</button>
          <button type="button" className={`btn ${mode === 'obs' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={mode === 'obs'} onClick={() => setMode('obs')}>{t('Tıkla: engel ekle', 'Click: add obstacle')}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setObstacles(DEFAULT_WORLD.obstacles)}>{t('Engelleri sıfırla', 'Reset obstacles')}</button>
        </span>
        <label><input type="checkbox" checked={rays} onChange={(e) => setRays(e.target.checked)} /> {t('Işınları göster', 'Show rays')}</label>
      </div>
      <div className="vs-panel vs-ctl" role="group" aria-label={t('Planlayıcı ayarları', 'Planner settings')}>
        <label>{t('Güvenlik yarıçapı (m)', 'Safety radius (m)')} <input type="range" min={0.2} max={0.8} step={0.05} value={p.radius} onChange={(e) => setPar('radius', +e.target.value)} /><output>{nf(lang, p.radius)}</output></label>
        <label>{t('İleri bakış (m)', 'Lookahead (m)')} <input type="range" min={1} max={4} step={0.25} value={p.lookahead} onChange={(e) => setPar('lookahead', +e.target.value)} /><output>{nf(lang, p.lookahead)}</output></label>
        <label>{t('Hedef ağırlığı', 'Goal weight')} <input type="range" min={0} max={3} step={0.1} value={p.wGoal} onChange={(e) => setPar('wGoal', +e.target.value)} /><output>{nf(lang, p.wGoal, 1)}</output></label>
        <label>{t('Boşluk ağırlığı', 'Margin weight')} <input type="range" min={0} max={3} step={0.1} value={p.wMargin} onChange={(e) => setPar('wMargin', +e.target.value)} /><output>{nf(lang, p.wMargin, 1)}</output></label>
      </div>
      <p className="vs-note">{t('Varsayılanlar: güvenlik yarıçapı 0,35 m, ileri bakış 2,5 m, drone yarıçapı 0,2 m, lidar 72 ışın / 6 m menzil. Puan = boşluk × ağırlık + cos(hedefe sapma) × ağırlık + önceki yöne bağlılık. Küresel plan yoktur: U biçimli bir çıkmaza girerse takılabilir; engelleri deneyip görün.',
        'Defaults: safety radius 0.35 m, lookahead 2.5 m, drone radius 0.2 m, lidar 72 rays / 6 m range. Score = margin × weight + cos(deviation from goal) × weight + loyalty to the previous heading. There is no global plan: in a U-shaped dead end it can get stuck; try placing obstacles and see.')}</p>

      <div className="vs-stats" data-testid="vs-lidar-stats">
        <div><small>{t('HEDEFE KALAN (m)', 'TO GO (m)')}</small><b>{nf(lang, dGoal)}</b></div>
        <div><small>{t('SEÇİLEN YÖN (°)', 'CHOSEN HEADING (°)')}</small><b>{view.plan.chosen >= 0 ? nf(lang, (view.plan.heading * 180) / Math.PI, 0) : '–'}</b></div>
        <div><small>{t('BOŞLUK (m)', 'MARGIN (m)')}</small><b>{nf(lang, view.plan.margin)}</b></div>
        <div><small>{t('HIZ (m/s)', 'SPEED (m/s)')}</small><b>{nf(lang, view.plan.speed)}</b></div>
        <div><small>{t('EN YAKIN ENGEL (m)', 'NEAREST OBSTACLE (m)')}</small><b>{nf(lang, Math.min(...view.scan.ranges))}</b></div>
        <div><small>{t('DURUM', 'STATUS')}</small><b>{reached ? t('vardı', 'arrived') : sim.collided ? t('çarptı', 'collided') : view.plan.chosen < 0 ? t('sıkıştı', 'stuck') : running ? t('gidiyor', 'moving') : t('hazır', 'ready')}</b></div>
      </div>
    </div>
  )
}
