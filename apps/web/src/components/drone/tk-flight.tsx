'use client'
// TEKNOFEST parkurlarını elle uç: Liseler Arası/Uluslararası döner kanat (Görev 1-2), Drone Şampiyonası (3 temsili parkur) ve
// Avcı Drone (hedef uçak, vuruş alanı, kilit kutusu, kilit sayacı). Fizik ve giriş fpv-flight ile aynıdır (TkSim = FpvSim + hakem).
// three.js yalnız istemcide, dinamik import ile yüklenir; kaldırılınca her şey serbest bırakılır.
import { useEffect, useRef, useState } from 'react'
import type { FlightMode } from '@/lib/drone/sim/params'
import { TouchSticks } from '@/lib/drone/sim/touch-sticks'
import { TouchControls, useTouchDevice } from './touch-controls'
import type { TkMode } from '@/lib/drone/teknofest/sim'
import type { CourseId } from '@/lib/drone/teknofest/sampiyona'
import type { Category, ScoreResult } from '@/lib/drone/teknofest/lise'
import type { RouteKind } from '@/lib/drone/teknofest/avci'

type Lang = 'tr' | 'en'
type CamKind = 'chase' | 'fpv'
type PadProfile = 'standard' | 'rc'
interface Hud { time: number; speed: number; alt: number; msg: string; crashes: number; rows: Array<[string, string]>; lock: number; pad: string }
export interface TkFlightProps { lang: Lang; mode: TkMode; course?: CourseId; category?: Category; seed?: number; route?: RouteKind }

const nf = (lang: Lang, v: number, d = 1) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })

export function TkFlight({ lang, mode, course = 'kare', category = 'lise', seed = 1, route = 'circle' }: TkFlightProps) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const host = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const lockRef = useRef<HTMLDivElement>(null)
  const [gl, setGl] = useState<'wait' | 'ok' | 'none'>('wait')
  const [fm, setFm] = useState<FlightMode>('angle')
  const [cam, setCam] = useState<CamKind>(mode === 'avci' ? 'fpv' : 'chase')
  const [profile, setProfile] = useState<PadProfile>('standard')
  const touch = useTouchDevice()
  const [touchSticks] = useState(() => new TouchSticks())
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [hud, setHud] = useState<Hud>({ time: 0, speed: 0, alt: 0, msg: '', crashes: 0, rows: [], lock: 0, pad: '' })
  const api = useRef<{ setMode(m: FlightMode): void; setCam(c: CamKind): void; reset(): void; drop(): void } | null>(null)
  const live = useRef({ profile })
  live.current = { profile }

  useEffect(() => {
    let disposed = false, cleanup: (() => void) | null = null
    setResult(null)
    ;(async () => {
      const [THREE, { createP3Stage, webglOk }, { makeQuadModel, QUAD_X_ROTOR }, kit, { TkSim }, { KeyboardSticks, CONTROL_KEYS, padToSticks }, { QUAD_X }, lise, avci] = await Promise.all([
        import('three'), import('@/components/ml/projeler/stage3d'), import('@/components/ml/projeler/scenes/drone-model'), import('./scene3d/kit'),
        import('@/lib/drone/teknofest/sim'), import('@/lib/drone/sim/input'), import('@/lib/drone/physics'),
        import('@/lib/drone/teknofest/lise'), import('@/lib/drone/teknofest/avci'),
      ])
      if (disposed || !host.current) return
      if (!webglOk()) { setGl('none'); return }
      const stage = createP3Stage(host.current, { shadows: false })
      stage.controls.enabled = false
      stage.controls.update = () => false
      const sc = stage.scene, camera = stage.camera
      sc.background = new THREE.Color(0xbcd4ea)
      sc.fog = new THREE.Fog(0xbcd4ea, 120, mode === 'sampiyona' ? 300 : 520)
      sc.add(kit.makeGround(mode === 'sampiyona' ? 500 : 800, mode === 'sampiyona' ? 5 : 20, { color: 0x9db38f }))
      const sim = new TkSim({ mode, course, category, seed, route })
      const startGround = kit.enTo(sim.start[1], sim.start[0], 0)
      const pad = kit.makePad(1.2); pad.group.position.copy(startGround); sc.add(pad.group)

      const line = (pts: Array<[number, number]>, color: number, h = 0.06) => {
        const g = new THREE.BufferGeometry().setFromPoints(pts.map(([e, n]) => kit.enTo(e, n, h)))
        sc.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color })))
      }
      const flat = (geo: import('three').BufferGeometry, color: number, e: number, n: number, h = 0.04, opacity = 1) => {
        const m = kit.mesh(geo, kit.std(color, { transparent: opacity < 1, opacity, roughness: 1 }), [e, h, -n], false)
        m.rotation.x = -Math.PI / 2
        sc.add(m); return m
      }
      const gateMats: import('three').MeshStandardMaterial[] = []
      let dropShown = 0
      const balls: import('three').Object3D[] = []
      let targetGroup: import('three').Group | null = null

      if (mode === 'lise1' || mode === 'lise2') {
        const { FIELD_E, FIELD_N, POLE1, POLE2, SCAN_E, SCAN_N, LISE_DEFAULTS } = lise
        line([[FIELD_E[0], FIELD_N[0]], [FIELD_E[1], FIELD_N[0]], [FIELD_E[1], FIELD_N[1]], [FIELD_E[0], FIELD_N[1]], [FIELD_E[0], FIELD_N[0]]], 0xffffff)
        const sl = LISE_DEFAULTS.startLineHalf
        flat(new THREE.PlaneGeometry(2 * sl, 0.6), 0xffffff, 0, 0)
        ;([[POLE1, '1'], [POLE2, '2']] as const).forEach(([p, n]) => {
          const h = LISE_DEFAULTS.poleHeightM
          const pole = kit.mesh(new THREE.CylinderGeometry(LISE_DEFAULTS.poleDiameterM / 2, LISE_DEFAULTS.poleDiameterM / 2, h, 12), kit.std(n === '1' ? 0xf8fafc : 0xef4444), [p[1], h / 2, -p[0]], false)
          sc.add(pole)
          const lab = kit.makeLabel(t(`Direk ${n}`, `Pole ${n}`), { size: 1.6 }); lab.sprite.position.set(p[1], h + 2, -p[0]); sc.add(lab.sprite)
        })
        line([[0, POLE1[0]], [0, POLE2[0]]], 0xfacc15, 0.08)
        if (mode === 'lise2') {
          flat(new THREE.PlaneGeometry(SCAN_E[1] - SCAN_E[0], SCAN_N[1] - SCAN_N[0]), 0xfacc15, 0, (SCAN_N[0] + SCAN_N[1]) / 2, 0.02, 0.25)
          for (const tg of sim.targets) {
            const col = tg.color === 'blue' ? 0x2563eb : tg.color === 'red' ? 0xdc2626 : 0x6b7280
            const geo = tg.kind === 'blue-hex' ? new THREE.CircleGeometry(tg.size, 6) : tg.kind === 'red-tri' ? new THREE.CircleGeometry(tg.size / Math.sqrt(3), 3) : new THREE.PlaneGeometry(tg.size, tg.size)
            flat(geo, col, tg.center[1], tg.center[0], 0.05)
          }
        }
      } else if (mode === 'sampiyona') {
        sim.gates.forEach((g, i) => {
          const grp = new THREE.Group()
          const mat = kit.std(0xf97316, { emissive: new THREE.Color(0x7c2d12), emissiveIntensity: 0.4 })
          gateMats.push(mat)
          const H = g.half, F = g.frame, W = 2 * (H + F)
          const bar = (w: number, h: number, x: number, y: number) => grp.add(kit.mesh(new THREE.BoxGeometry(w, h, F), mat, [x, y, 0], false))
          bar(W, F, 0, H + F / 2); bar(W, F, 0, -H - F / 2); bar(F, 2 * H, -H - F / 2, 0); bar(F, 2 * H, H + F / 2, 0)
          const h0 = -g.pos[2]
          grp.add(kit.mesh(new THREE.CylinderGeometry(0.035, 0.035, h0 - H - F, 8), kit.std(0x475569), [0, -(h0 + H + F) / 2, 0], false))
          const lab = kit.makeLabel(i === 0 ? t('Başla/Bitir', 'Start/Finish') : String(i + 1), { size: 0.3 })
          lab.sprite.position.set(0, H + F + 0.45, 0); grp.add(lab.sprite)
          grp.position.copy(kit.nedTo(g.pos)); grp.rotation.y = -g.yaw
          sc.add(grp)
        })
      } else {
        const half = avci.AVCI_DEFAULTS.arenaM / 2
        line([[-half, -half], [half, -half], [half, half], [-half, half], [-half, -half]], 0xef4444, 0.2)
        const cfg = sim.avci!.cfg
        const pts: Array<[number, number]> = []
        for (let k = 0; k <= 120; k++) { const s = avci.targetState((k / 120) * (2 * Math.PI * cfg.radiusM) / cfg.speedMs, cfg).pos; pts.push([s[1], s[0]]) }
        const g = new THREE.BufferGeometry().setFromPoints(pts.map(([e, n]) => kit.enTo(e, n, cfg.altM)))
        sc.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.4 })))
        targetGroup = new THREE.Group()
        const body = kit.mesh(new THREE.CylinderGeometry(0.07, 0.05, avci.AVCI_DEFAULTS.targetLengthM, 10), kit.std(0xf8fafc), [0, 0, 0], false)
        body.rotation.z = Math.PI / 2
        targetGroup.add(body)
        targetGroup.add(kit.mesh(new THREE.BoxGeometry(0.22, 0.03, avci.AVCI_RULES.targetSpanM), kit.std(0xe11d48), [0.05, 0, 0], false))
        targetGroup.add(kit.mesh(new THREE.BoxGeometry(0.12, 0.02, 0.5), kit.std(0xe11d48), [-0.5, 0.02, 0], false))
        targetGroup.add(kit.mesh(new THREE.BoxGeometry(0.1, 0.2, 0.02), kit.std(0xe11d48), [-0.5, 0.1, 0], false))
        const lab = kit.makeLabel(t('Hedef', 'Target'), { size: 2.2 }); lab.sprite.position.set(0, 4, 0); targetGroup.add(lab.sprite)
        sc.add(targetGroup)
      }
      const paint = () => {
        const nx = sim.race?.next ?? 0
        gateMats.forEach((m, i) => {
          const done = sim.race!.started && i > 0 && i < nx, nxt = (!sim.race!.started && i === 0) || (sim.race!.started && (i === nx || (nx >= gateMats.length && i === 0)))
          m.color.set(done ? 0x64748b : nxt ? 0x22c55e : 0xf97316)
          m.emissive.set(done ? 0x1e293b : nxt ? 0x15803d : 0x7c2d12)
          m.emissiveIntensity = nxt ? 0.9 : 0.35
        })
      }
      let paintKey = ''

      // drone
      const model = makeQuadModel()
      model.group.scale.setScalar(0.2)
      const holder = new THREE.Group(); holder.add(model.group); sc.add(holder)
      const rotAng = model.rotors.map(() => 0)

      // giriş
      const kb = new KeyboardSticks()
      const ts = touchSticks
      let padUsed = false, padBase: number[] | null = null, prevBtn: boolean[] = []
      const doReset = () => { sim.reset(); kb.resetThrottle(); ts.reset(); setResult(null) }
      const doDrop = () => { if (sim.drop().length) say(t('Yük bırakıldı', 'Payload released'), 1.2) }
      const onDown = (e: KeyboardEvent) => {
        const ours = CONTROL_KEYS.has(e.code) || e.code === 'KeyB'
        if (!ours || e.metaKey || e.ctrlKey || e.altKey) return
        e.preventDefault()
        if (!e.repeat) {
          if (e.code === 'KeyR' || e.code === 'Space') doReset()
          else if (e.code === 'KeyM') toggleMode()
          else if (e.code === 'KeyC') toggleCam()
          else if (e.code === 'KeyB') doDrop()
          else { padUsed = false; ts.reset(); kb.press(e.code) }
        }
      }
      const onUp = (e: KeyboardEvent) => kb.release(e.code)
      const onBlur = () => kb.clear()
      window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp); window.addEventListener('blur', onBlur)

      let camKind: CamKind = mode === 'avci' ? 'fpv' : 'chase'
      const applyCam = () => {
        const aspect = camera.aspect || 16 / 9
        // Avcı: kamera FOV'u 125° yatay (şartname); öteki modlarda 105° FPV
        camera.fov = camKind === 'fpv' ? (mode === 'avci' ? (2 * Math.atan(Math.tan((avci.AVCI_RULES.fovDeg * Math.PI) / 360) / aspect) * 180) / Math.PI : 105) : 62
        camera.updateProjectionMatrix()
        model.group.visible = camKind !== 'fpv'
      }
      const toggleMode = () => { const m: FlightMode = sim.flightMode === 'angle' ? 'acro' : 'angle'; sim.setMode(m); setFm(m) }
      const setCamKind = (c: CamKind) => { camKind = c; setCam(c); applyCam() }
      const toggleCam = () => setCamKind(camKind === 'chase' ? 'fpv' : 'chase')
      api.current = { setMode: (m) => { sim.setMode(m); setFm(m) }, setCam: setCamKind, reset: doReset, drop: doDrop }
      applyCam()

      const tilt = new THREE.Quaternion(), yawFix = new THREE.Quaternion()
      yawFix.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)
      tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 25 * Math.PI / 180)
      const tmp = new THREE.Vector3(), look = new THREE.Vector3()
      let smoothYaw = 0, camInit = false, lastAspect = 0

      let msg = '', msgUntil = 0, lastHud = 0
      const say = (m: string, sec = 1.6) => { msg = m; msgUntil = performance.now() + sec * 1000 }
      const MSG: Record<string, [string, string, number]> = {
        pole2: ['Direk 2 dışarıdan alındı', 'Pole 2 rounded from outside', 1.6],
        inside: ['Direk içeriden alındı: −10', 'Pole taken from inside: −10', 2.4],
        invalid: ['İkinci içeriden alma: uçuş geçersiz', 'Second inside take: flight void', 2.6],
        finish: ['Başlangıç çizgisi: süre durdu. Şimdi iki direk arasına in.', 'Start line: time stopped. Now land between the poles.', 5],
        timeout: ['Süre doldu', 'Time is up', 4],
        landed: ['İniş tamam', 'Landed', 3],
        'crash-ground-zone': ['İki direk arasının dışına indin', 'You landed outside the zone between the poles', 3],
        lap: ['Tur tamam', 'Lap complete', 1.4], 'lap-invalid': ['Tur geçersiz: atlanan kapı', 'Lap void: skipped gate', 2.4], skip: ['Kapı atlandı: geri dön', 'Gate skipped: go back', 2.4], recover: ['Atlanan kapı alındı', 'Skipped gate recovered', 1.4], start: ['Zaman başladı', 'Timer started', 1.2],
        cruise: ['Hedef bölgeye ulaştın', 'You reached the target area', 2], lock: ['KİLİTLENDİN', 'LOCKED', 2.5], hit: ['VURUŞ', 'HIT', 5], bounds: ['Sınır dışı: −200', 'Out of bounds: −200', 2.4],
        'crash-gate': ['Kapıya çarptın: sıfırlandı', 'Hit a gate: reset', 2], 'crash-pole': ['Direğe çarptın: sıfırlandı', 'Hit a pole: reset', 2], 'crash-ground': ['Sert iniş: sıfırlandı', 'Crash landing: reset', 2],
        'crash-bounds': ['Alan dışına çıktın: sıfırlandı', 'Out of bounds: reset', 2], 'crash-target': ['Kilitlenmeden hedefe çarptın: sıfırlandı', 'Hit the target without a lock: reset', 2.4],
      }

      stage.onFrame = (dt) => {
        let sticks = kb.read(dt), padName = ''
        const pads = navigator.getGamepads?.() ?? []
        const gp = Array.from(pads).find((p) => p && p.connected)
        if (gp) {
          padName = gp.id.slice(0, 28)
          if (!padBase) padBase = gp.axes.slice()
          if (gp.axes.some((a, i) => Math.abs(a - (padBase![i] ?? 0)) > 0.2)) padUsed = true
          const b = gp.buttons.map((x) => x.pressed)
          if (b[0] && !prevBtn[0]) toggleMode()
          if (b[1] && !prevBtn[1]) doDrop()
          if (b[3] && !prevBtn[3]) toggleCam()
          if ((b[9] && !prevBtn[9]) || (b[8] && !prevBtn[8])) doReset()
          prevBtn = b
          if (padUsed) sticks = padToSticks(gp, live.current.profile)
        } else { padBase = null; padUsed = false }
        if (!padUsed && ts.active) sticks = ts.read(dt, { alt: sim.altitude() })

        if (mode === 'avci' && Math.abs(camera.aspect - lastAspect) > 1e-3) { lastAspect = camera.aspect; sim.avci!.cam.aspect = camera.aspect; applyCam() }
        const evs = sim.advance(dt, sticks)
        for (const e of evs) {
          const m = MSG[e]
          if (m) say(t(m[0], m[1]), m[2])
          if (e === 'reset') { kb.resetThrottle(); ts.reset(); setResult(null) }
          if ((e === 'finish' || e === 'timeout' || e === 'hit') || (e === 'landed')) { const s = sim.score(); if (s) setResult(s) }
          if (e === 'pass') say(t(`Kapı ${sim.race!.next - 1}/${sim.gates.length}`, `Gate ${sim.race!.next - 1}/${sim.gates.length}`), 0.7)
        }
        if (sim.race) { const k = `${sim.race.next}${sim.race.started}`; if (k !== paintKey) { paintKey = k; paint() } }
        if (sim.drops.length === 0 && balls.length) { balls.splice(0).forEach((b) => sc.remove(b)); dropShown = 0 }
        while (dropShown < sim.drops.length) {
          const d = sim.drops[dropShown++]
          const ball = kit.mesh(new THREE.SphereGeometry(0.35, 12, 12), kit.std(d.payload === 'red' ? 0xef4444 : 0x3b82f6), [d.land.e, 0.35, -d.land.n], false)
          sc.add(ball); balls.push(ball)
          say(t(`Yük ${dropShown}: hedef merkezine ${nf(lang, d.distance, 1)} m${d.distance > 10 ? ' (10 m üstü: 0 puan)' : ''}`, `Payload ${dropShown}: ${nf(lang, d.distance, 1)} m from the target centre${d.distance > 10 ? ' (above 10 m: 0 points)' : ''}`), 4)
        }
        if (dropShown > sim.drops.length) dropShown = sim.drops.length

        // sahne
        const q = sim.q
        kit.nedTo(q.pos, holder.position)
        kit.attQuat(q.att, holder.quaternion)
        if (q.q) {
          const [w, x, y, z] = q.q
          const m = new THREE.Matrix4(), R = rot(w, x, y, z)
          const CR = [R[1], R[2].map((v) => -v), R[0].map((v) => -v)], Q = CR.map((r) => [r[0], -r[2], r[1]])
          m.set(Q[0][0], Q[0][1], Q[0][2], 0, Q[1][0], Q[1][1], Q[1][2], 0, Q[2][0], Q[2][1], Q[2][2], 0, 0, 0, 0, 1)
          holder.quaternion.setFromRotationMatrix(m)
        }
        model.rotors.forEach((r, ri) => {
          const mi = QUAD_X_ROTOR.indexOf(ri as 0 | 1 | 2 | 3), u = q.cmd[mi] ?? 0
          rotAng[ri] += (QUAD_X[mi].spin === 'ccw' ? 1 : -1) * dt * (u > 0.005 ? 30 + 150 * Math.sqrt(u) : 0)
          r.rotation.y = rotAng[ri]
        })
        if (targetGroup && sim.avci) {
          const tg = sim.avci.target(sim.time)
          kit.nedTo(tg.pos, targetGroup.position)
          targetGroup.rotation.y = Math.PI / 2 - tg.heading
        }
        if (camKind === 'fpv') {
          camera.position.copy(holder.position)
          camera.quaternion.copy(holder.quaternion).multiply(yawFix).multiply(tilt)
          camera.position.addScaledVector(tmp.set(0, 0, -1).applyQuaternion(camera.quaternion), 0.05)
          camInit = false
        } else {
          const ψ = q.att[2]
          let dy = ψ - smoothYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy))
          smoothYaw = camInit ? smoothYaw + dy * Math.min(1, dt * 3) : ψ
          const fx = Math.sin(smoothYaw), fz = -Math.cos(smoothYaw), back = mode === 'sampiyona' ? 3.2 : 8
          tmp.set(holder.position.x - fx * back, Math.max(0.5, holder.position.y + back * 0.35), holder.position.z - fz * back)
          if (camInit) camera.position.lerp(tmp, Math.min(1, dt * 6)); else camera.position.copy(tmp)
          look.set(holder.position.x + fx * 2, holder.position.y + 0.2, holder.position.z + fz * 2)
          camera.lookAt(look)
          camInit = true
        }

        // Avcı kutuları (ekran uzayı, yüzde)
        const showBoxes = mode === 'avci' && camKind === 'fpv' && sim.avci
        const place = (el: HTMLDivElement | null, b: { x0: number; y0: number; x1: number; y1: number } | null | undefined) => {
          if (!el) return
          if (!b) { el.style.display = 'none'; return }
          el.style.display = 'block'
          el.style.left = `${b.x0 * 100}%`; el.style.top = `${b.y0 * 100}%`; el.style.width = `${(b.x1 - b.x0) * 100}%`; el.style.height = `${(b.y1 - b.y0) * 100}%`
        }
        place(boxRef.current, showBoxes ? sim.avci!.lastBox : null)
        place(lockRef.current, showBoxes && sim.avci!.lastCheck?.valid ? sim.avci!.lastLock : null)

        const now = performance.now()
        if (now - lastHud > 100) {
          lastHud = now
          setHud({ time: sim.time, speed: sim.speed(), alt: sim.altitude(), msg: now < msgUntil ? msg : '', crashes: sim.crashes, rows: rowsOf(), lock: sim.avci ? Math.min(1, sim.avci.lockSeconds / avci.AVCI_RULES.lockNeedS) : 0, pad: padUsed ? padName : '' })
        }
      }
      const rowsOf = (): Array<[string, string]> => {
        const rows: Array<[string, string]> = []
        if (sim.lise) {
          const r = sim.lise
          rows.push([t('Rota', 'Route'), `${Math.min(r.idx, r.seq.length)}/${r.seq.length}`], [t('∞ turu', '∞ laps'), `${r.lapsDone}/${r.laps}`], [t('Ceza', 'Penalty'), `${r.penalty ? '−' : ''}${r.penalty}`], [t('Kalan', 'Left'), `${nf(lang, Math.max(0, r.timeLimit - sim.time), 0)} s`])
          if (mode === 'lise2') rows.push([t('Yük', 'Payload'), `${sim.payloadsLeft()}`], ['d1 / d2', sim.drops.map((d) => nf(lang, d.distance, 1)).join(' / ') || '–'])
          if (r.finished) rows.push([t('Süre', 'Time'), `${nf(lang, r.finishTime ?? 0, 1)} s`])
        } else if (sim.race) {
          const r = sim.race, n = sim.gates.length
          rows.push([t('Kapı', 'Gate'), `${r.started ? Math.min(r.next, n) : 0}/${n}`], [t('Tur', 'Laps'), `${r.laps.filter((l) => l.valid).length}`], [t('Son tur', 'Last lap'), r.laps.length ? `${nf(lang, r.laps[r.laps.length - 1].time, 2)} s${r.laps[r.laps.length - 1].valid ? '' : ' ✗'}` : '–'])
          const b3 = r.summary(sim.q.pos).best3
          rows.push([t('En iyi 3 ardışık', 'Best 3 consecutive'), b3 === null ? '–' : `${nf(lang, b3, 2)} s`])
        } else if (sim.avci) {
          const a = sim.avci, g = a.gnssAt(sim.time), q = sim.q
          let gs = t('KAYIP', 'LOST')
          if (g.fix && g.pos) gs = `${nf(lang, Math.hypot(g.pos[0] - q.pos[0], g.pos[1] - q.pos[1]), 0)} m · ${nf(lang, ((Math.atan2(g.pos[1] - q.pos[1], g.pos[0] - q.pos[0]) * 180) / Math.PI + 360) % 360, 0)}°`
          rows.push([t('GNSS hedef (bozuk)', 'GNSS target (corrupted)'), gs], [t('Kilit', 'Lock'), `${nf(lang, Math.min(a.lockSeconds, 5), 1)} / 5 s${a.lockAchieved ? ' ✓' : ''}`], [t('Kalan', 'Left'), `${nf(lang, Math.max(0, 600 - sim.time), 0)} s`], [t('Puan', 'Score'), `${nf(lang, a.score().total, 0)}`])
          if (a.boundsViolations) rows.push([t('Sınır ihlali', 'Bounds'), `${a.boundsViolations}`])
        }
        return rows
      }
      setGl('ok')
      cleanup = () => {
        window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur)
        api.current = null
        stage.dispose()
      }
    })()
    return () => { disposed = true; cleanup?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, mode, course, category, seed, route])

  const kmh = hud.speed * 3.6
  return (
    <div className="dr-fpv" data-testid="tk-flight" data-gl={gl} data-mode={mode}>
      <div className="dr-fpv-stage">
        <div className="dr-3d-view dr-fpv-view" ref={host}>
          {gl === 'wait' && <p className="dr-3d-msg">{t('3B sahne yükleniyor…', 'Loading the 3D scene…')}</p>}
          {gl === 'none' && <p className="dr-3d-msg">{t('Uçuş simülatörü için WebGL gerekli.', 'The flight simulator needs WebGL.')}</p>}
        </div>
        {gl === 'ok' && mode === 'avci' && cam === 'fpv' && (
          <div className="tk-overlay" aria-hidden="true">
            <div className="tk-hitarea" />
            <div className="tk-tbox" ref={boxRef} />
            <div className="tk-lockbox" ref={lockRef} data-testid="tk-lockbox" />
          </div>
        )}
        {gl === 'ok' && (
          <>
            <div className="dr-fpv-hud" aria-live="off" data-testid="tk-hud">
              <div><small>{t('Süre', 'Time')}</small><b>{nf(lang, hud.time, 1)} s</b></div>
              <div><small>{t('Hız', 'Speed')}</small><b>{nf(lang, kmh, 0)} km/h</b></div>
              <div><small>{t('İrtifa', 'Alt')}</small><b>{nf(lang, hud.alt, 1)} m</b></div>
              {hud.rows.map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}
            </div>
            {mode === 'avci' && <div className="tk-lockbar" data-testid="tk-lockbar"><i style={{ width: `${Math.round(hud.lock * 100)}%` }} /></div>}
            {hud.msg && <p className="dr-fpv-msg" role="status">{hud.msg}</p>}
            <TouchControls lang={lang} sticks={touchSticks} show={touch} />
          </>
        )}
      </div>
      {gl === 'ok' && (
        <div className="dr-3d-bar">
          <div className="dr-seg" role="group" aria-label={t('Uçuş kipi', 'Flight mode')}>
            <button type="button" aria-pressed={fm === 'angle'} onClick={() => api.current?.setMode('angle')}>Angle</button>
            <button type="button" aria-pressed={fm === 'acro'} onClick={() => api.current?.setMode('acro')}>Acro</button>
          </div>
          <div className="dr-seg" role="group" aria-label={t('Kamera', 'Camera')}>
            <button type="button" aria-pressed={cam === 'chase'} onClick={() => api.current?.setCam('chase')}>{t('Takip', 'Chase')}</button>
            <button type="button" aria-pressed={cam === 'fpv'} onClick={() => api.current?.setCam('fpv')}>FPV</button>
          </div>
          <button type="button" className="dr-btn ghost" onClick={() => api.current?.reset()}>{t('Sıfırla (R)', 'Reset (R)')}</button>
          {mode === 'lise2' && <button type="button" className="dr-btn" onClick={() => api.current?.drop()} data-testid="tk-drop">{t('Yük bırak (B)', 'Drop payload (B)')}</button>}
          <label className="dr-3d-sel">
            <span>{t('Kumanda eşlemesi', 'Controller map')}</span>
            <select value={profile} onChange={(e) => setProfile(e.target.value as PadProfile)}>
              <option value="standard">{t('Gamepad (standart)', 'Gamepad (standard)')}</option>
              <option value="rc">{t('USB kumanda (AETR)', 'USB radio (AETR)')}</option>
            </select>
          </label>
          <span className="dr-3d-hint">{t(`${hud.crashes} çarpma`, `${hud.crashes} crashes`)}{hud.pad && ` · 🎮 ${hud.pad}`}</span>
        </div>
      )}
      {result && (
        <div className="tk-result" data-testid="tk-result">
          <b>{t('Sonuç', 'Result')}: {nf(lang, result.total, 1)} {t('puan', 'points')}</b>
          {result.c !== 1 && <small> · {t(`otonomi katsayısı c = ${nf(lang, result.c, 1)} (elle uçuş)`, `autonomy coefficient c = ${nf(lang, result.c, 1)} (hand flown)`)}</small>}
          <ul>{result.parts.map((p) => <li key={p.id}>{p.label[lang]}: {nf(lang, p.points, 1)} / {nf(lang, p.max, 1)}</li>)}</ul>
          {result.penalty > 0 && <p>{t('Ceza', 'Penalty')}: −{result.penalty}</p>}
        </div>
      )}
      <ul className="dr-fpv-help">
        <li><kbd>W</kbd>/<kbd>S</kbd> {t('gaz (tutulur; Angle: ortası irtifa sabit, yukarı tırman, aşağı in)', 'throttle (held; Angle: mid holds altitude, up climbs, down descends)')} · <kbd>A</kbd>/<kbd>D</kbd> {t('sapma', 'yaw')} · <kbd>↑</kbd><kbd>↓</kbd> {t('yunuslama', 'pitch')} · <kbd>←</kbd><kbd>→</kbd> {t('yuvarlanma', 'roll')}</li>
        <li><kbd>M</kbd> Angle/Acro · <kbd>C</kbd> {t('kamera', 'camera')} · <kbd>R</kbd>/<kbd>Space</kbd> {t('sıfırla', 'reset')} · <kbd>X</kbd> {t('gazı kes', 'cut throttle')}{mode === 'lise2' && <> · <kbd>B</kbd> {t('yük bırak', 'drop payload')}</>}</li>
      </ul>
    </div>
  )
}

function rot(w: number, x: number, y: number, z: number): number[][] {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ]
}
