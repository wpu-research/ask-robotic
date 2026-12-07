// Ara nokta görevi: noktasal kütle drone, geofence çokgeni, RTL (pil / bağlantı kaybı / çit ihlali) ve iniş durum makinesi.
// 2B (üstten görünüm); irtifa yok. Birimler m, s, %. Sayılar varsayımsaldır.
export interface V2 { x: number; y: number }

export type Mode = 'idle' | 'mission' | 'rtl' | 'land' | 'landed'
export type Reason = 'complete' | 'battery' | 'link' | 'geofence' | 'battery-critical'

export interface MissionCfg {
  home: V2
  waypoints: V2[]
  fence: V2[] // kapalı çokgen (son köşe ilkine bağlanır); boş = çit yok
  vmax: number // m/s
  amax: number // m/s²
  accept: number // varış yarıçapı, m
  drainBase: number // %/s (asılı)
  drainV2: number // %/s per (m/s)²
  drainScale: number // test için hızlandırma
  rtlPct: number // bu seviyenin altında RTL
  critPct: number // bu seviyenin altında olduğu yerde iniş
  linkTimeout: number // s; bağlantı bu kadar kesilirse RTL (simülasyon varsayılanı; ArduCopter FS_GCS_TIMEOUT varsayılanı 5 s)
  landTime: number // s
}

export const MISSION_DEFAULT: Omit<MissionCfg, 'home' | 'waypoints' | 'fence'> = {
  vmax: 8, amax: 3, accept: 2, drainBase: 0.04, drainV2: 0.004, drainScale: 1, rtlPct: 25, critPct: 10, linkTimeout: 3, landTime: 3,
}

export interface MissionEvent { t: number; code: 'start' | 'wp' | 'rtl' | 'land' | 'landed'; reason?: Reason; idx?: number }

export interface MissionState {
  t: number
  pos: V2
  vel: V2
  battery: number // %
  mode: Mode
  reason: Reason | null
  wp: number // sıradaki ara nokta
  linkLostFor: number // s (şu an kesikse artar)
  linkUp: boolean
  landLeft: number
  events: MissionEvent[]
  trail: V2[]
}

export function initState(cfg: MissionCfg, battery = 100): MissionState {
  return { t: 0, pos: { ...cfg.home }, vel: { x: 0, y: 0 }, battery, mode: 'idle', reason: null, wp: 0, linkLostFor: 0, linkUp: true, landLeft: cfg.landTime, events: [], trail: [{ ...cfg.home }] }
}

/** Işın atma yöntemiyle nokta çokgenin içinde mi? Boş çokgen = sınırsız. */
export function pointInPolygon(p: V2, poly: V2[]): boolean {
  if (poly.length < 3) return true
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Ara nokta çit içinde mi (yeni nokta eklenirken doğrulama). */
export function validateWaypoint(p: V2, cfg: Pick<MissionCfg, 'fence'>): boolean { return pointInPolygon(p, cfg.fence) }

/** İki nokta arasındaki doğru parçası çitin dışına çıkıyor mu (örnekleyerek). İlk ihlal noktasını döndürür. */
export function segmentBreach(a: V2, b: V2, fence: V2[], steps = 60): V2 | null {
  for (let i = 0; i <= steps; i++) {
    const f = i / steps
    const p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
    if (!pointInPolygon(p, fence)) return p
  }
  return null
}

const dist = (a: V2, b: V2) => Math.hypot(a.x - b.x, a.y - b.y)

export function drainRate(speed: number, cfg: MissionCfg): number { return (cfg.drainBase + cfg.drainV2 * speed * speed) * cfg.drainScale }

/** Eve dönüşün tahmini pil maliyeti (%): mesafe / vmax sürede, vmax'taki tüketimle (kaba üst sınır). */
export function returnCostPct(pos: V2, cfg: MissionCfg): number {
  return (dist(pos, cfg.home) / cfg.vmax) * drainRate(cfg.vmax, cfg)
}

function steer(s: MissionState, target: V2, cfg: MissionCfg, dt: number): void {
  const dx = target.x - s.pos.x, dy = target.y - s.pos.y
  const d = Math.hypot(dx, dy)
  // frenleme mesafesine göre hız: v = sqrt(2 a d), vmax ile sınırlı
  const vd = Math.min(cfg.vmax, Math.sqrt(2 * cfg.amax * 0.7 * d))
  const wx = d > 1e-9 ? (dx / d) * vd : 0, wy = d > 1e-9 ? (dy / d) * vd : 0
  let ax = wx - s.vel.x, ay = wy - s.vel.y
  const am = Math.hypot(ax, ay), lim = cfg.amax * dt
  if (am > lim) { ax *= lim / am; ay *= lim / am }
  s.vel.x += ax; s.vel.y += ay
  s.pos.x += s.vel.x * dt; s.pos.y += s.vel.y * dt
}

function trigger(s: MissionState, mode: 'rtl' | 'land', reason: Reason): void {
  s.mode = mode; s.reason = reason
  s.events.push({ t: s.t, code: mode, reason })
}

/** Görevi başlat (idle → mission). Ara nokta yoksa doğrudan RTL. */
export function startMission(s: MissionState, cfg: MissionCfg): void {
  if (s.mode !== 'idle') return
  s.events.push({ t: s.t, code: 'start' })
  if (cfg.waypoints.length === 0) trigger(s, 'rtl', 'complete')
  else s.mode = 'mission'
}

/** dt süre ilerlet. Durumu yerinde değiştirir ve döndürür. */
export function stepMission(s: MissionState, cfg: MissionCfg, dt: number): MissionState {
  if (s.mode === 'idle' || s.mode === 'landed') return s
  s.t += dt
  if (!s.linkUp) s.linkLostFor += dt; else s.linkLostFor = 0
  const flying = s.mode === 'mission' || s.mode === 'rtl'
  // failsafe tetikleyicileri (öncelik: kritik pil > diğerleri); RTL'deyken tekrar tetiklenmez
  if (s.mode !== 'land') {
    if (s.battery <= cfg.critPct) trigger(s, 'land', 'battery-critical')
    else if (s.mode === 'mission') {
      if (s.battery <= cfg.rtlPct) trigger(s, 'rtl', 'battery')
      else if (s.linkLostFor >= cfg.linkTimeout) trigger(s, 'rtl', 'link')
      else if (!pointInPolygon(s.pos, cfg.fence)) trigger(s, 'rtl', 'geofence')
    }
  }
  if (s.mode === 'mission') {
    const target = cfg.waypoints[s.wp]
    steer(s, target, cfg, dt)
    if (dist(s.pos, target) <= cfg.accept) {
      s.events.push({ t: s.t, code: 'wp', idx: s.wp })
      s.wp++
      if (s.wp >= cfg.waypoints.length) trigger(s, 'rtl', 'complete')
    }
  } else if (s.mode === 'rtl') {
    steer(s, cfg.home, cfg, dt)
    if (dist(s.pos, cfg.home) <= cfg.accept * 0.5 && Math.hypot(s.vel.x, s.vel.y) < 0.5) { s.mode = 'land'; s.events.push({ t: s.t, code: 'land', reason: s.reason ?? undefined }) }
  } else if (s.mode === 'land') {
    s.vel.x *= Math.max(0, 1 - 3 * dt); s.vel.y *= Math.max(0, 1 - 3 * dt)
    s.pos.x += s.vel.x * dt; s.pos.y += s.vel.y * dt
    s.landLeft -= dt
    if (s.landLeft <= 0) { s.mode = 'landed'; s.vel = { x: 0, y: 0 }; s.events.push({ t: s.t, code: 'landed', reason: s.reason ?? undefined }) }
  }
  if (flying || s.mode === 'land') s.battery = Math.max(0, s.battery - drainRate(Math.hypot(s.vel.x, s.vel.y), cfg) * dt)
  const last = s.trail[s.trail.length - 1]
  if (dist(last, s.pos) > 0.5) s.trail.push({ x: s.pos.x, y: s.pos.y })
  return s
}

/** Başsız çalıştır (test ve ön izleme). linkLossAt: bu saniyede bağlantı kesilir ve geri gelmez. */
export function runMission(cfg: MissionCfg, opt: { battery?: number; linkLossAt?: number | null; tmax?: number; dt?: number } = {}): MissionState {
  const dt = opt.dt ?? 0.05, tmax = opt.tmax ?? 900
  const s = initState(cfg, opt.battery ?? 100)
  startMission(s, cfg)
  while (s.mode !== 'landed' && s.t < tmax) {
    if (opt.linkLossAt != null && s.t >= opt.linkLossAt) s.linkUp = false
    stepMission(s, cfg, dt)
  }
  return s
}

export const FENCES: Record<'rect' | 'ell' | 'tri', V2[]> = {
  rect: [{ x: 10, y: 10 }, { x: 190, y: 10 }, { x: 190, y: 130 }, { x: 10, y: 130 }],
  ell: [{ x: 10, y: 10 }, { x: 190, y: 10 }, { x: 190, y: 60 }, { x: 90, y: 60 }, { x: 90, y: 130 }, { x: 10, y: 130 }],
  tri: [{ x: 10, y: 10 }, { x: 190, y: 10 }, { x: 100, y: 130 }],
}
