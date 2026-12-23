'use client'
// Robot Atölyesi arenası: 3B (varsayılan, WebGL varsa) ya da üstten 2B görünüş. 2B'de 1 birim = 1 cm.
// Robot durumu DriveBase'ten okunur: 2B'yi `tick` yeniden çizdirir, 3B kendi kare döngüsüyle okur.
import dynamic from 'next/dynamic'
import type { Device } from '@/lib/mikro/device'
import { FLOOR_COLORS, type DriveBase, type LightColor } from '@/lib/mikro/robot'
import { CHASSIS, PARTS, PITCH, cellXY, deriveDesign } from '@/lib/mikro/tasarim'
import { useFullView, useView3D, ViewBar } from '../three/view-bar'
import { FLOOR_EN, PROFILE_EN, SCENE_EN, ZONE_EN } from '@/lib/mikro/en'
import { useI18n } from '@/i18n/client'

const RobotArena3D = dynamic(() => import('./robot-arena-3d').then((m) => m.RobotArena3D), { ssr: false, loading: () => <div className="rb-3d" /> })

const CM = 100
const LIGHT_CSS: Record<LightColor, string> = { kapali: '#475569', kirmizi: '#ef4444', yesil: '#22c55e', mavi: '#3b82f6', sari: '#facc15', beyaz: '#ffffff' }
const ZONE_CSS = { goal: '#16a34a', checkpoint: '#d97706', start: '#6366f1', penalty: '#dc2626' } as const

export function RobotArena({ robot, device, tick }: { robot: DriveBase; device: Device; tick: number }) {
  const v = useView3D()
  const [full, setFull] = useFullView()
  const { locale, t } = useI18n()
  const en = locale === 'en'
  const dist = robot.has('distance') ? robot.distanceCm : null
  const status = robot.collisions ? t('mikro.arena.collisions', { n: robot.collisions }) : t('mikro.arena.noCollisions')
  return (
    <figure className={`rb-arena${full ? ' rb-full' : ''}`} data-testid="robot-arena" data-tick={tick} data-view={v.is3d ? '3d' : '2d'}>
      <ViewBar v={v} full={full} onFull={setFull} />
      {v.is3d ? <RobotArena3D robot={robot} device={device} mode={v.mode} /> : <TopView robot={robot} en={en} label={t('mikro.arena.topView', { scene: en ? SCENE_EN[robot.scene.id] ?? robot.scene.title : robot.scene.title, robot: en && robot.profile.id !== 'ozel' ? PROFILE_EN[robot.profile.id].title : robot.profile.title })} />}
      <figcaption className="rb-readout" aria-live="off">
        {dist != null && <span>{t('mikro.arena.distance')} <b>{dist.toFixed(0)} cm</b></span>}
        {robot.has('color') && <span>{t('mikro.arena.color')} <b>{en ? FLOOR_EN[robot.color] : FLOOR_COLORS[robot.color].label}</b></span>}
        {robot.has('gripper') && <span>{t('mikro.arena.gripper')} <b>{robot.heldColor ? (en ? FLOOR_EN[robot.heldColor] : FLOOR_COLORS[robot.heldColor].label) : robot.gripClosed ? t('mikro.arena.gripClosed') : t('mikro.arena.gripOpen')}</b></span>}
        {robot.has('line') && <span>{t('mikro.arena.line')} <b>{robot.lineOn('left') ? '●' : '○'}{robot.lineOn('right') ? '●' : '○'}</b></span>}
        {robot.has('ldr') && <span>{en ? 'Light' : 'Işık'} <b>{robot.lightLevel('left')} / {robot.lightLevel('right')}</b></span>}
        {robot.has('servo') && <span>Servo <b>{robot.servoDeg}°</b></span>}
        <span>{t('mikro.arena.heading')} <b>{robot.headingDeg}°</b></span>
        <span>{t('mikro.arena.path')} <b>{(robot.distanceM * 100).toFixed(0)} cm</b></span>
        <span className={robot.collisions ? 'bad' : undefined}>{status}</span>
      </figcaption>
    </figure>
  )
}

function TopView({ robot, en, label }: { robot: DriveBase; en: boolean; label: string }) {
  const s = robot.scene
  const W = s.width * CM, H = s.height * CM
  const X = (x: number) => x * CM, Y = (y: number) => (s.height - y) * CM
  const p = robot.profile
  const R = p.radius * CM
  const deg = (-robot.theta * 180) / Math.PI
  const trail = robot.trail.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('') + `L${X(robot.x).toFixed(1)} ${Y(robot.y).toFixed(1)}`
  const dist = robot.has('distance') ? robot.distanceCm : null
  const ray = dist != null ? Math.min(dist, 250) + R * 0.8 : 0
  const light = LIGHT_CSS[robot.lights]

  return (
      <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} role="img" aria-label={label}>
        <rect x={0} y={0} width={W} height={H} className="rb-floor" />
        {s.patches.map((q, i) => (
          <rect key={i} x={X(Math.min(q.x1, q.x2))} y={Y(Math.max(q.y1, q.y2))} width={Math.abs(q.x2 - q.x1) * CM} height={Math.abs(q.y2 - q.y1) * CM} fill={FLOOR_COLORS[q.color].css} rx={2} />
        ))}
        {s.lines.map((l, i) => <polyline key={i} points={l.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} className="rb-line" strokeWidth={(s.lineWidth ?? 0.02) * CM} />)}
        {s.zones.map((z) => (
          <g key={z.id} data-zone={z.id} data-visited={robot.visited.has(z.id) || undefined}>
            <circle cx={X(z.x)} cy={Y(z.y)} r={z.r * CM} fill={ZONE_CSS[z.kind]} fillOpacity={robot.visited.has(z.id) ? 0.3 : 0.12} stroke={ZONE_CSS[z.kind]} strokeDasharray="4 3" />
            {z.label && <text x={X(z.x)} y={Y(z.y) + 3} textAnchor="middle" className="rb-ztext">{en ? ZONE_EN[z.label] ?? z.label : z.label}</text>}
          </g>
        ))}
        {s.lamp && (
          <g data-testid="arena-lamp">
            <circle cx={X(s.lamp.x)} cy={Y(s.lamp.y)} r={18} fill="#fde047" fillOpacity={0.25} />
            <circle cx={X(s.lamp.x)} cy={Y(s.lamp.y)} r={5} fill="#facc15" stroke="#a16207" />
          </g>
        )}
        {s.walls.map(([x1, y1, x2, y2], i) => <line key={i} x1={X(x1)} y1={Y(y1)} x2={X(x2)} y2={Y(y2)} className="rb-wall" />)}
        {robot.objects.map((o) => (
          <rect key={o.id} data-cube={o.id} data-held={robot.held === o.id || undefined} x={X(o.x - o.half)} y={Y(o.y + o.half)} width={o.half * 2 * CM} height={o.half * 2 * CM} rx={1}
            fill={FLOOR_COLORS[o.color].css} className="rb-cube" transform={robot.held === o.id ? `rotate(${deg} ${X(o.x)} ${Y(o.y)})` : undefined} />
        ))}
        <path d={trail} className="rb-trail" />
        <g transform={`translate(${X(robot.x)} ${Y(robot.y)}) rotate(${deg})`} data-testid="robot-body">
          {dist != null && (p.mounts?.distance
            ? <line x1={p.mounts.distance.x * CM} y1={-p.mounts.distance.y * CM} x2={p.mounts.distance.x * CM + Math.cos((p.mounts.distance.rot ?? 0) + robot.servoDeg * Math.PI / 180) * Math.min(dist, 250)} y2={-p.mounts.distance.y * CM - Math.sin((p.mounts.distance.rot ?? 0) + robot.servoDeg * Math.PI / 180) * Math.min(dist, 250)} className="rb-ray" />
            : <line x1={R * 0.8} y1={0} x2={ray} y2={0} className="rb-ray" />)}
          {p.design ? <DesignTop robot={robot} light={light} /> : p.id === 'kiskac' ? (
            <>
              <rect x={-R * 0.9} y={-R * 0.85} width={R * 1.7} height={R * 1.7} rx={3} className="rb-body kiskac" />
              <rect x={-R * 0.55} y={-R - 1} width={R * 1.1} height={4} rx={1} className="rb-wheel" />
              <rect x={-R * 0.55} y={R - 3} width={R * 1.1} height={4} rx={1} className="rb-wheel" />
              <rect x={-R * 0.35} y={-R * 0.35} width={R * 0.7} height={R * 0.7} rx={2} fill={light} className="rb-hub" />
              {[-1, 1].map((sd) => <rect key={sd} x={R * 0.75} y={sd * (robot.gripClosed ? 3 : 4.8) - 1} width={R * 0.75} height={2} rx={1} className="rb-jaw" />)}
            </>
          ) : p.id === 'rover' ? (
            <>
              <rect x={-R * 0.95} y={-R * 0.62} width={R * 1.9} height={R * 1.24} rx={3} className="rb-body rover" fill="#1e3a5f" />
              {[-1, 1].flatMap((fx) => [-1, 1].map((sy) => <rect key={`${fx}${sy}`} x={fx * R * 0.55 - R * 0.3} y={sy > 0 ? R * 0.62 : -R * 0.62 - 5} width={R * 0.6} height={5} rx={1} className="rb-wheel" />))}
              <rect x={-R * 0.6} y={-R * 0.35} width={R * 0.8} height={R * 0.7} rx={1.5} fill="#0e7490" />
              <rect x={R * 0.95} y={-R * 0.5} width={3} height={R} rx={1} className="rb-bumper" data-pressed={robot.pressed || undefined} />
              <g transform={`translate(${R * 0.8} 0) rotate(${-robot.servoDeg})`}><rect x={-2} y={-5} width={4} height={10} rx={1} fill="#94a3b8" /><circle cx={2} cy={-2.5} r={1.6} fill="#e2e8f0" /><circle cx={2} cy={2.5} r={1.6} fill="#e2e8f0" /></g>
              <circle cx={R * 0.7} cy={-R * 0.45} r={1.8} fill={light} className="rb-eye" />
              <circle cx={R * 0.7} cy={R * 0.45} r={1.8} fill={light} className="rb-eye" />
            </>
          ) : p.id === 'blok' ? (
            <>
              <rect x={-R * 0.9} y={-R * 0.85} width={R * 1.8} height={R * 1.7} rx={3} className="rb-body blok" />
              <rect x={-R * 0.55} y={-R - 1} width={R * 1.1} height={4} rx={1} className="rb-wheel" />
              <rect x={-R * 0.55} y={R - 3} width={R * 1.1} height={4} rx={1} className="rb-wheel" />
              <rect x={-R * 0.35} y={-R * 0.35} width={R * 0.7} height={R * 0.7} rx={2} fill={light} className="rb-hub" />
              <rect x={R * 0.75} y={-R * 0.45} width={4} height={R * 0.9} rx={1} className="rb-bumper" data-pressed={robot.pressed || undefined} />
            </>
          ) : (
            <>
              <circle r={R} className="rb-body gezgin" />
              <rect x={-R * 0.45} y={-R - 1} width={R * 0.9} height={3.5} rx={1} className="rb-wheel" />
              <rect x={-R * 0.45} y={R - 2.5} width={R * 0.9} height={3.5} rx={1} className="rb-wheel" />
              <circle cx={R * 0.62} cy={-R * 0.35} r={1.8} fill={light} className="rb-eye" />
              <circle cx={R * 0.62} cy={R * 0.35} r={1.8} fill={light} className="rb-eye" />
            </>
          )}
          {robot.has('color') && !p.design && <circle cx={R * 0.5} cy={0} r={1.4} className="rb-sensor" fill={FLOOR_COLORS[robot.color].css} />}
          {robot.has('line') && !p.design && (['left', 'right'] as const).map((side) => (
            <circle key={side} cx={R * 0.6} cy={side === 'left' ? -1.5 : 1.5} r={0.9} className="rb-sensor" fill={robot.lineOn(side) ? '#f97316' : '#94a3b8'} />
          ))}
          <path d={`M${-R * 0.2} -3L${R * 0.25} 0L${-R * 0.2} 3`} className="rb-arrow" />
        </g>
      </svg>
  )
}

/** Tasarlanan robotun üstten görünüşü (gövde koordinatı: ileri +x, svg'de aşağı = sağ). */
function DesignTop({ robot, light }: { robot: DriveBase; light: string }) {
  const p = robot.profile
  const d = deriveDesign(p.design!)
  const ch = CHASSIS[p.design!.chassis]
  const L = ch.cols * PITCH * CM, W = ch.rows * PITCH * CM
  const ox = -d.originX * CM
  const wd = p.wheelDiameter * CM
  const m = p.mounts ?? {}
  return (
    <>
      <rect x={ox - L / 2} y={-W / 2} width={L} height={W} rx={2} className="rb-body blok" />
      {[...d.left.wheels, ...d.right.wheels].map((w) => {
        const [x] = cellXY(ch, w.c, w.r)
        const len = (PARTS[w.type].wheel?.contact ?? 0) * CM || wd
        return <rect key={w.id} x={x * CM + ox - len / 2} y={w.r === 0 ? -W / 2 - 3.5 : W / 2 - 0.5} width={len} height={4} rx={1} className="rb-wheel" />
      })}
      <rect x={-3} y={-3} width={6} height={6} rx={1.5} fill={light} className="rb-hub" />
      {m.force && <rect x={m.force.x * CM - 1} y={-m.force.y * CM - 5} width={3} height={10} rx={1} className="rb-bumper" data-pressed={robot.pressed || undefined} />}
      {m.gripper && [-1, 1].map((sd) => <rect key={sd} x={m.gripper!.x * CM - 1} y={-m.gripper!.y * CM + sd * (robot.gripClosed ? 3 : 4.8) - 1} width={5} height={2} rx={1} className="rb-jaw" />)}
      {robot.has('color') && m.color && <circle cx={m.color.x * CM} cy={-m.color.y * CM} r={1.4} className="rb-sensor" fill={FLOOR_COLORS[robot.color].css} />}
      {robot.has('line') && m.line && (['left', 'right'] as const).map((side) => (
        <circle key={side} cx={m.line!.x * CM} cy={-m.line!.y * CM + (side === 'left' ? -1.5 : 1.5)} r={0.9} className="rb-sensor" fill={robot.lineOn(side) ? '#f97316' : '#94a3b8'} />
      ))}
    </>
  )
}
