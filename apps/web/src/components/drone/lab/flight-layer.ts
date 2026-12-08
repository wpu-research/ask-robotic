// Drone Lab uçuş katmanı: atölye sahnesine (lab-scene) takılan pist + drone + iz oynatma + kumandayla uçuş.
// Aynı WebGL bağlamı, aynı dünya: masa orijinde, pist (ped) masanın doğusunda (FIELD). Kip değişince yalnız kamera, ortam ve
// görünür nesneler değişir; kamera masadan piste animasyonla gider. Öğrencinin kendi DroneBuild'i (parts + quad) kullanılır.
//   trace: blok / Python sonucunun yörüngesi oynatılır (takip, üstten, serbest kamera; zaman çubuğu).
//   fly  : lib/drone/sim/FpvSim fiziğiyle kumanda (klavye ya da Gamepad), Angle irtifa tutma, kapı parkuru, HUD.
// Bu modül three.js'i doğrudan içe aktarır; yalnız lab-scene tarafından dinamik import ile yüklenir.
import * as THREE from 'three'
import type { P3Stage } from '@/components/ml/projeler/stage3d'
import { QUAD_X_ROTOR } from '@/components/ml/projeler/scenes/drone-model'
import { DEG, QUAD_X } from '@/lib/drone/physics'
import { buildCourse, buildTrainingCourse, courseInit } from '@/lib/drone/sim/course'
import type { QuadParams } from '@/lib/drone/flight3d'
import type { Selection } from '@/lib/drone/garaj'
import type { Sample } from '@/lib/drone/pyodide/bridge'
import { FpvSim } from '@/lib/drone/sim/fpv-sim'
import { CONTROL_KEYS, KeyboardSticks, padToSticks, type PadProfile } from '@/lib/drone/sim/input'
import { TouchSticks } from '@/lib/drone/sim/touch-sticks'
import type { FlightMode } from '@/lib/drone/sim/params'
import {
  CAMERA_FLIGHT_S, FIELD, advancePlayback, angleDiff, chaseOffset, easeInOut, isTypingTarget, sampleTrace, togglePlayback, traceEnd, type Playback, type SceneMode,
} from '@/lib/drone/lab/flight'
import * as kit from '../scene3d/kit'
import type { Look } from '../scene3d/quad/mats'
import { DEFAULT_FLIGHT_BUILD, buildQuad, type QuadModel } from '../scene3d/quad/quad'

export type TraceCam = 'chase' | 'top' | 'free'
export type FlyCam = 'chase' | 'fpv'
export interface FlyHud {
  time: number; passed: number; total: number; speed: number; alt: number; thr: number; msg: string; best: number | null; crashes: number; pad: string
  mode: FlightMode; cam: FlyCam; flown: boolean; finished: boolean
  /** 'training': pist üstünde 3 kolay kapı; 'full': tam parkur (eğitim geçilince). */ phase: 'training' | 'full'
}
export interface PlaybackInfo { pos: number; playing: boolean; end: number; speed: number; hud: string }
export interface LayerEvents {
  onHud?(h: FlyHud): void
  onPlayback?(p: PlaybackInfo): void
  /** Kullanıcı sürükleyince kamera serbest kipe geçti. */ onTraceCam?(c: TraceCam): void
}
export interface LayerEnv {
  stage: P3Stage
  look: Look
  /** Flight kipinde gizlenecek atölye nesneleri (kapalı oda zemini). */ hideInFlight: THREE.Object3D[]
  lang: 'tr' | 'en'
  events: LayerEvents
  /** Dokunmatik çubuklar (arayüz besler, katman okur); verilmezse katman kendi örneğini kullanır. */ touch?: TouchSticks
}
export interface FlightLayer {
  readonly mode: SceneMode
  /** true: kamerayı ve çizimi bu katman yönetiyor (atölye kipi dışında). */ readonly active: boolean
  /** intro: atölyeden gelen drone'un uçuş süresi (s), bu sürede pistteki drone gizli kalır; linger: atölyeye dönerken pist ortamının kalma süresi (s). */
  setMode(m: SceneMode, o?: { intro?: number; linger?: number }): void
  /** Sahne ekran dışındayken (çizim durmuşken) iz oynatma saatini ilerletir. */
  tickLogic(dt: number): void
  setBuild(parts: Selection | null, quad: QuadParams | null): void
  loadTrace(traj: readonly Sample[], markers: ReadonlyArray<[number, number, number]>, autoplay?: boolean): void
  togglePlay(): void
  restart(): void
  seek(frac: number): void
  setSpeed(v: number): void
  setTraceCam(c: TraceCam): void
  setFlyCam(c: FlyCam): void
  setFlyMode(m: FlightMode): void
  setPadProfile(p: PadProfile): void
  resetFly(): void
  frame(dt: number): void
  dispose(): void
}

const SKY = 0xbcd4ea
const HOME_OFF: [number, number, number] = [2.6, 1.6, 3.6]
const TRACE_TARGET_Y = 0.8
const buildKey = (p: Selection | null) => (p ? JSON.stringify(p) : '')

export function createFlightLayer(env: LayerEnv): FlightLayer {
  const { stage, look } = env
  const t = (tr: string, en: string) => (env.lang === 'en' ? en : tr)
  const camera = stage.camera, controls = stage.controls
  const realUpdate = controls.update.bind(controls)
  const base = { fov: camera.fov, near: camera.near, far: camera.far, min: controls.minDistance, max: controls.maxDistance, bg: stage.scene.background, fog: stage.scene.fog }

  // ---- pist: zemin, ped, kapılar (yalnız uçuşta), iz çizgisi ve hedef halkaları (yalnız iz kipinde)
  const field = new THREE.Group(); field.name = 'flight-field'
  field.position.set(FIELD.x, FIELD.floorY, FIELD.z); field.visible = false
  stage.scene.add(field)
  field.add(kit.makeGround(500, 5, { color: 0x9db38f }))
  const pad = kit.makePad(FIELD.padSize); field.add(pad.group)
  const gateGroup = new THREE.Group(); gateGroup.name = 'gates'; field.add(gateGroup)
  const markGroup = new THREE.Group(); markGroup.name = 'markers'; field.add(markGroup)
  const holder = new THREE.Group(); holder.name = 'flight-drone'; field.add(holder)
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3, depthWrite: false })
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), dropMat); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.075; field.add(blob)
  const trailMat = new THREE.LineBasicMaterial({ color: 0xf97316 })
  let trail: THREE.Line | null = null

  // kapılar: kapı geometrisi parkura bağlıdır, sürücüden bağımsız
  let sim: FpvSim | null = null
  let simQuadKey = ''
  const gateMats: THREE.MeshStandardMaterial[] = []
  let phase: 'training' | 'full' = 'training'
  const rebuildGates = () => {
    gateGroup.traverse((o) => { (o as THREE.Mesh).geometry?.dispose() })
    gateGroup.clear(); gateMats.length = 0
    if (sim) buildGates(sim)
    paintedNext = -2
  }
  const buildGates = (s: FpvSim) => {
    s.gates.forEach((g, i) => {
      const grp = new THREE.Group()
      const mat = kit.std(0xf97316, { emissive: new THREE.Color(0x7c2d12), emissiveIntensity: 0.4 })
      gateMats.push(mat)
      const H = g.half, F = g.frame, W = 2 * (H + F)
      const bar = (w: number, h: number, x: number, y: number) => grp.add(kit.mesh(new THREE.BoxGeometry(w, h, F), mat, [x, y, 0], false))
      bar(W, F, 0, H + F / 2); bar(W, F, 0, -H - F / 2); bar(F, 2 * H, -H - F / 2, 0); bar(F, 2 * H, H + F / 2, 0)
      const h0 = -g.pos[2]
      grp.add(kit.mesh(new THREE.CylinderGeometry(0.035, 0.035, h0 - H - F, 8), kit.std(0x475569), [0, -(h0 + H + F) / 2, 0], false))
      const lab = kit.makeLabel(String(i + 1), { size: 0.3 }); lab.sprite.position.set(0, H + F + 0.45, 0); grp.add(lab.sprite)
      grp.position.copy(kit.nedTo(g.pos)); grp.rotation.y = -g.yaw
      gateGroup.add(grp)
    })
  }
  const paintGates = () => {
    if (!sim) return
    gateMats.forEach((m, i) => {
      const done = i < sim!.course.next, nxt = i === sim!.course.next && !sim!.course.finished
      const idle = phase === 'training' ? 0x38bdf8 : 0xf97316
      m.color.set(done ? 0x64748b : nxt ? 0x22c55e : idle)
      m.emissive.set(done ? 0x1e293b : nxt ? 0x15803d : phase === 'training' ? 0x075985 : 0x7c2d12)
      m.emissiveIntensity = nxt ? 0.9 : 0.35
    })
  }
  let paintedNext = -2

  // ---- drone modeli (öğrencinin kendi yapısı; yoksa varsayılan 5" FPV)
  let model: QuadModel | null = null
  let mKey = '\u0000'
  let wantParts: Selection | null = null
  let wantQuad: QuadParams | null = null
  const rotAng = [0, 0, 0, 0]
  const disposeModel = () => {
    if (!model) return
    holder.remove(model.group)
    model.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose() })
    model = null
  }
  const ensureModel = () => {
    const k = buildKey(wantParts)
    if (model && k === mKey) return
    disposeModel()
    mKey = k
    model = buildQuad(wantParts ?? DEFAULT_FLIGHT_BUILD, look.mats)
    holder.add(model.group)
  }
  const ensureSim = () => {
    const k = wantQuad ? JSON.stringify(wantQuad) : ''
    if (sim && k === simQuadKey) return
    const prev = sim
    sim = new FpvSim(wantQuad ?? undefined); simQuadKey = k
    if (prev) { sim.setMode(prev.mode); sim.bestTime = prev.bestTime }
    sim.gates = phase === 'training' ? buildTrainingCourse() : buildCourse()
    rebuildGates()
  }
  /** Eğitim kapıları geçildi: tam parkura geç (drone yerinde kalır, kapı sayacı ve süre sıfırlanır). */
  const startFullCourse = (s: FpvSim) => {
    phase = 'full'
    s.gates = buildCourse(); s.course = courseInit(); s.time = 0; s.running = false
    rebuildGates()
  }

  // ---- iz oynatma
  let traj: readonly Sample[] = []
  let pb: Playback = { time: 0, end: 0, playing: false, speed: 1 }
  let pbHud = ''
  let lastEmit = 0
  const rig = new kit.CamRig(stage, 2.6, 1.1)
  let traceCam: TraceCam = 'free'
  rig.onUser = () => { traceCam = 'free'; env.events.onTraceCam?.('free') }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), v = new THREE.Vector3()
  const emitPlayback = () => env.events.onPlayback?.({ pos: pb.end > 0 ? pb.time / pb.end : 0, playing: pb.playing, end: pb.end, speed: pb.speed, hud: pbHud })

  const clearMarkers = () => { markGroup.traverse((o) => { (o as THREE.Mesh).geometry?.dispose() }); markGroup.clear() }
  const poseTrace = () => {
    const s = sampleTrace(traj, pb.time)
    if (!s) { holder.position.set(0, FIELD.padLift, 0); holder.quaternion.identity(); blob.position.set(0, 0.075, 0); return }
    const { a, b, k } = s
    const L = (p: number, q: number) => p + (q - p) * k
    kit.enTo(L(a.x, b.x), L(a.y, b.y), L(a.z, b.z), v)
    holder.position.copy(v); holder.position.y += FIELD.padLift
    kit.attQuat([L(a.roll, b.roll) * DEG, L(a.pitch, b.pitch) * DEG, L(a.yaw, b.yaw) * DEG], holder.quaternion)
    blob.position.set(v.x, 0.075, v.z); blob.scale.setScalar(Math.max(0.3, 1 - v.y / 8) * FIELD.traceScale * 0.6)
    dropMat.opacity = 0.3 * Math.max(0.2, 1 - v.y / 8)
    if (model) model.rotors.forEach((r, ri) => {
      const mi = QUAD_X_ROTOR.indexOf(ri as 0 | 1 | 2 | 3), u = a.m[mi] ?? 0
      rotAng[ri] += (mi === 0 || mi === 1 ? 1 : -1) * (u > 0.005 ? 12 + 60 * Math.sqrt(u) : 0) * 0.016
      r.rotation.y = rotAng[ri]
    })
    if (trail) trail.geometry.setDrawRange(0, s.i + 2)
    const sm = a
    pbHud = `t ${sm.t.toFixed(1)} s\nx ${sm.x.toFixed(2)}  y ${sm.y.toFixed(2)}  z ${sm.z.toFixed(2)} m\nroll ${sm.roll.toFixed(0)}°  pitch ${sm.pitch.toFixed(0)}°`
  }

  // ---- kumandayla uçuş
  const kb = new KeyboardSticks()
  const touch = env.touch ?? new TouchSticks()
  let padProfile: PadProfile = 'standard'
  let padUsed = false, padBase: number[] | null = null, prevBtn: boolean[] = []
  let flyCam: FlyCam = 'chase'
  let msg = '', msgUntil = 0, lastHud = 0, flownFlag = false, smoothYaw = 0, camInit = false
  const aq = new THREE.Quaternion(), tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 25 * Math.PI / 180), yawFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)
  const say = (m: string, sec = 1.6) => { msg = m; msgUntil = performance.now() + sec * 1000 }
  const hudNow = (padName: string, thr: number): FlyHud => ({
    time: sim?.time ?? 0, passed: sim?.course.passed ?? 0, total: sim?.gates.length ?? 10, speed: sim?.speed() ?? 0, alt: sim?.altitude() ?? 0, thr, msg: performance.now() < msgUntil ? msg : '',
    best: sim?.bestTime ?? null, crashes: sim?.crashes ?? 0, pad: padUsed ? padName : '', mode: sim?.mode ?? 'angle', cam: flyCam, flown: flownFlag,
    finished: !!sim && sim.course.finished, phase,
  })
  const setFlyModeInner = (m: FlightMode) => { ensureSim(); sim!.setMode(m) }
  const toggleMode = () => setFlyModeInner(sim?.mode === 'angle' ? 'acro' : 'angle')
  const setFlyCamInner = (c: FlyCam) => {
    flyCam = c
    camera.fov = c === 'fpv' ? 105 : 62; camera.updateProjectionMatrix()
    if (model) model.group.visible = c !== 'fpv'
    camInit = false
  }
  const resetFlyInner = () => { sim?.reset(); kb.resetThrottle(); touch.reset() }
  const onKeyDown = (e: KeyboardEvent) => {
    if (mode !== 'fly' || !CONTROL_KEYS.has(e.code) || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target as HTMLElement | null)) return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyR' || e.code === 'Space') resetFlyInner()
    else if (e.code === 'KeyM') toggleMode()
    else if (e.code === 'KeyC') setFlyCamInner(flyCam === 'chase' ? 'fpv' : 'chase')
    else { padUsed = false; touch.reset(); kb.press(e.code) }
  }
  const onKeyUp = (e: KeyboardEvent) => kb.release(e.code)
  const onBlur = () => kb.clear()
  window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur)

  const poseFly = (dt: number, sticks: { throttle: number }) => {
    if (!sim || !model) return
    const q = sim.q
    kit.nedTo(q.pos, holder.position); holder.position.y += FIELD.padLift
    kit.attQuat(q.att, holder.quaternion)
    if (q.q) { // takla sırasında Euler yerine kuaterniyondan: gövde → dünya (NED/FRD) → three
      const [w, x, y, z] = q.q
      const R = rot(w, x, y, z), m = new THREE.Matrix4()
      const CR = [R[1], R[2].map((n) => -n), R[0].map((n) => -n)], Q = CR.map((r) => [r[0], -r[2], r[1]])
      m.set(Q[0][0], Q[0][1], Q[0][2], 0, Q[1][0], Q[1][1], Q[1][2], 0, Q[2][0], Q[2][1], Q[2][2], 0, 0, 0, 0, 1)
      holder.quaternion.setFromRotationMatrix(m)
    }
    model.rotors.forEach((r, ri) => {
      const mi = QUAD_X_ROTOR.indexOf(ri as 0 | 1 | 2 | 3), u = q.cmd[mi] ?? 0
      rotAng[ri] += (QUAD_X[mi].spin === 'ccw' ? 1 : -1) * dt * (u > 0.005 ? 30 + 150 * Math.sqrt(u) : 0)
      r.rotation.y = rotAng[ri]
    })
    model.setSpin(q.cmd.reduce((a, c) => a + Math.max(0, c), 0) / Math.max(1, q.cmd.length))
    blob.position.set(holder.position.x, 0.075, holder.position.z); blob.scale.setScalar(Math.max(0.3, 1 - Math.max(0, holder.position.y) / 8) * 0.6)
    void sticks
  }

  // ---- kip ve kamera geçişi
  let mode: SceneMode = 'workshop'
  let introT = 0, lingerT = 0, transDur = CAMERA_FLIGHT_S
  let trans: { t: number; pos: THREE.Vector3; target: THREE.Vector3; fov: number } | null = null
  let bgFrom = new THREE.Color(), bgTo = new THREE.Color(), bgT = 1
  const bgNow = new THREE.Color()
  const startTransition = (dur = CAMERA_FLIGHT_S) => { transDur = Math.max(dur, introT, CAMERA_FLIGHT_S); trans = { t: 0, pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov }; camInit = false }
  const droneWorld = (out: THREE.Vector3) => holder.getWorldPosition(out)

  /** Kip değişiminde kamera hedefi (dünya): iz kipinde serbest/takip/üstten, uçuşta arkadan takip. */
  const goalCam = (): { pos: THREE.Vector3; target: THREE.Vector3 } => {
    const d = droneWorld(new THREE.Vector3())
    if (mode === 'fly') {
      const yaw = sim?.q.att[2] ?? 0, o = chaseOffset(yaw, 1.5, 0.6)
      return { pos: new THREE.Vector3(d.x + o[0], Math.max(d.y + 0.6, FIELD.floorY + 0.4), d.z + o[2]), target: new THREE.Vector3(d.x + Math.sin(yaw) * 2, d.y + 0.1, d.z - Math.cos(yaw) * 2) }
    }
    const heading = (sampleTrace(traj, pb.time)?.a.yaw ?? 0) * DEG
    if (traceCam === 'chase') { const o = chaseOffset(heading, 2.6, 1.1); return { pos: new THREE.Vector3(d.x + o[0], d.y + o[1], d.z + o[2]), target: d } }
    if (traceCam === 'top') return { pos: new THREE.Vector3(d.x + 0.001, d.y + 2.6 * 2.2, d.z + 0.001), target: d }
    const c = new THREE.Vector3(FIELD.x, FIELD.floorY + TRACE_TARGET_Y, FIELD.z)
    return { pos: new THREE.Vector3(c.x + HOME_OFF[0], c.y + HOME_OFF[1], c.z + HOME_OFF[2]), target: c }
  }

  const applyEnv = (m: SceneMode) => {
    const flight = m !== 'workshop'
    field.visible = flight
    gateGroup.visible = m === 'fly'
    markGroup.visible = trailVisible(m); if (trail) trail.visible = m === 'trace'
    for (const o of env.hideInFlight) o.visible = !flight
    bgFrom.copy(stage.scene.background as THREE.Color); bgTo.set(flight ? SKY : (base.bg as THREE.Color).getHex()); bgT = 0
    stage.scene.fog = flight ? new THREE.Fog(SKY, 80, 260) : base.fog
    camera.near = flight ? 0.05 : base.near; camera.far = flight ? 400 : base.far
    controls.minDistance = flight ? 0.3 : base.min; controls.maxDistance = flight ? 80 : base.max
    controls.maxPolarAngle = Math.PI / 2 - 0.03
    if (!flight) { camera.fov = base.fov; controls.enabled = true; controls.update = realUpdate }
    camera.updateProjectionMatrix()
  }
  const trailVisible = (m: SceneMode) => m === 'trace'

  const setMode = (m: SceneMode, o?: { intro?: number; linger?: number }) => {
    if (m === mode) return
    const prev = mode
    mode = m
    if (m === 'workshop') {
      trans = null; look.followShadow(new THREE.Vector3(0, 0, 0)); introT = 0
      if (o?.linger) {
        // drone pistten masaya uçarken pist ortamı kalır; kamera kontrolü atölyeye döner
        lingerT = o.linger; holder.visible = false
        controls.enabled = true; controls.update = realUpdate; camera.fov = base.fov; camera.updateProjectionMatrix()
      } else { lingerT = 0; applyEnv(m) }
      return
    }
    lingerT = 0; introT = o?.intro ?? 0; transDur = Math.max(CAMERA_FLIGHT_S, introT)
    applyEnv(m)
    ensureModel()
    holder.visible = introT <= 0
    holder.scale.setScalar(m === 'trace' ? FIELD.traceScale : 1)
    if (m === 'fly') {
      ensureSim()
      resetFlyInner()
      flownFlag = false; padUsed = false
      controls.enabled = false; controls.update = () => false
      setFlyCamInner(flyCam)
      model!.group.visible = flyCam !== 'fpv'
      poseFly(0, { throttle: 0 })
    } else {
      controls.enabled = true; controls.update = realUpdate
      camera.fov = base.fov; camera.updateProjectionMatrix()
      model!.group.visible = true
      poseTrace()
      emitPlayback()
    }
    if (prev === 'workshop' || prev !== m) startTransition(introT)
    if (m === 'trace') { rig.setMode(traceCam) }
  }

  // ---- kare
  const frame = (dt: number) => {
    if (bgT < 1) { bgT = Math.min(1, bgT + dt / 0.9); bgNow.copy(bgFrom).lerp(bgTo, easeInOut(bgT)); (stage.scene.background as THREE.Color).copy(bgNow); if (stage.scene.fog) (stage.scene.fog as THREE.Fog).color.copy(bgNow) }
    if (mode === 'workshop') {
      if (lingerT > 0) { lingerT -= dt; if (lingerT <= 0) { lingerT = 0; applyEnv('workshop') } }
      return
    }
    if (introT > 0) { introT -= dt; if (introT <= 0) { introT = 0; holder.visible = true } }
    const now = performance.now()
    if (mode === 'trace') {
      pb = advancePlayback(pb, dt)
      poseTrace()
      droneWorld(tmp)
      look.followShadow(tmp)
      if (now - lastEmit > 120 || (!pb.playing && lastEmit >= 0 && pbWasPlaying)) { lastEmit = now; emitPlayback() }
      pbWasPlaying = pb.playing
      if (trans) {
        trans.t += dt
        const e = easeInOut(trans.t / transDur), g = goalCam()
        camera.position.lerpVectors(trans.pos, g.pos, e); controls.target.lerpVectors(trans.target, g.target, e)
        camera.fov = trans.fov + (base.fov - trans.fov) * e; camera.updateProjectionMatrix()
        if (trans.t >= transDur) {
          trans = null
          if (traceCam === 'free') rig.home(HOME_OFF, tmp.set(FIELD.x, FIELD.floorY + TRACE_TARGET_Y, FIELD.z))
          rig.setMode(traceCam)
          if (traceCam === 'free') rig.update(droneWorld(tmp2), 0, dt) // gerçek hedefe göre konumlanma izlemeye başlar
        }
        return
      }
      rig.update(droneWorld(tmp2), (sampleTrace(traj, pb.time)?.a.yaw ?? 0) * DEG, dt)
      return
    }

    // ---- fly
    ensureSim()
    let sticks = kb.read(dt), padName = ''
    if (introT > 0) sticks = { throttle: 0, roll: 0, pitch: 0, yaw: 0 }
    const pads = navigator.getGamepads?.() ?? []
    const gp = Array.from(pads).find((p) => p && p.connected)
    if (gp) {
      padName = gp.id.slice(0, 28)
      if (!padBase) padBase = gp.axes.slice()
      if (gp.axes.some((a, i) => Math.abs(a - (padBase![i] ?? 0)) > 0.2)) padUsed = true
      const b = gp.buttons.map((x) => x.pressed)
      if (b[0] && !prevBtn[0]) toggleMode()
      if (b[3] && !prevBtn[3]) setFlyCamInner(flyCam === 'chase' ? 'fpv' : 'chase')
      if ((b[9] && !prevBtn[9]) || (b[8] && !prevBtn[8])) resetFlyInner()
      prevBtn = b
      if (padUsed) sticks = padToSticks(gp, padProfile)
    } else { padBase = null; padUsed = false }
    if (!padUsed && introT <= 0 && touch.active) sticks = touch.read(dt, { alt: sim!.altitude() })
    const s = sim!
    // geçiş sırasında kumanda kilitli değil; yalnız kamera animasyonu sürer
    const bestBefore = s.bestTime
    const evs = s.advance(dt, sticks)
    for (const e of evs) {
      if (e === 'pass') say(t(`Kapı ${s.course.passed}/${s.gates.length}`, `Gate ${s.course.passed}/${s.gates.length}`), 0.8)
      else if (e === 'finish' && phase === 'training') { s.bestTime = bestBefore; startFullCourse(s); say(t('Eğitim tamam! Şimdi tam parkur: 10 kapı', 'Training done! Now the full course: 10 gates'), 4) }
      else if (e === 'finish') say(t(`Parkur bitti: ${s.time.toFixed(2)} s`, `Course complete: ${s.time.toFixed(2)} s`), 6)
      else if (e === 'crash-gate') say(t('Kapıya çarptın: sıfırlandı', 'Hit a gate: reset'), 2)
      else if (e === 'crash-ground') say(t('Sert iniş: sıfırlandı', 'Crash landing: reset'), 2)
      else if (e === 'crash-bounds') say(t('Alan dışına çıktın: sıfırlandı', 'Out of bounds: reset'), 2)
      if (e === 'reset') { kb.resetThrottle(); touch.reset() }
    }
    const key = s.course.next + (s.course.finished ? 100 : 0)
    if (paintedNext !== key) { paintedNext = key; paintGates() }
    poseFly(dt, sticks)
    droneWorld(tmp)
    look.followShadow(tmp)
    // kamera
    const q = s.q
    let wantPos: THREE.Vector3, wantLook: THREE.Vector3 | null = null
    if (flyCam === 'fpv') {
      aq.copy(holder.quaternion).multiply(yawFix).multiply(tilt)
      wantPos = tmp2.copy(tmp).addScaledVector(v.set(0, 0, -1).applyQuaternion(aq), 0.05).clone()
      if (trans) { const e = easeInOut((trans.t += dt) / transDur); camera.position.lerpVectors(trans.pos, wantPos, e); camera.quaternion.slerp(aq, e); camera.fov = trans.fov + (105 - trans.fov) * e; camera.updateProjectionMatrix(); if (trans.t >= transDur) trans = null }
      else { camera.position.copy(wantPos); camera.quaternion.copy(aq) }
    } else {
      const psi = q.att[2]
      smoothYaw = camInit ? smoothYaw + angleDiff(psi, smoothYaw) * Math.min(1, dt * 3) : psi
      const o = chaseOffset(smoothYaw, 1.5, 0)
      wantPos = new THREE.Vector3(tmp.x + o[0], Math.max(FIELD.floorY + 0.4, tmp.y + 0.6), tmp.z + o[2])
      wantLook = new THREE.Vector3(tmp.x + Math.sin(smoothYaw) * 2, tmp.y + 0.1, tmp.z - Math.cos(smoothYaw) * 2)
      if (trans) {
        trans.t += dt
        const e = easeInOut(trans.t / transDur)
        camera.position.lerpVectors(trans.pos, wantPos, e)
        controls.target.lerpVectors(trans.target, wantLook, e)
        camera.lookAt(controls.target)
        camera.fov = trans.fov + (62 - trans.fov) * e; camera.updateProjectionMatrix()
        if (trans.t >= transDur) { trans = null; camInit = false }
      } else {
        if (camInit) camera.position.lerp(wantPos, Math.min(1, dt * 6)); else camera.position.copy(wantPos)
        camera.lookAt(wantLook)
        camInit = true
      }
    }
    if (!flownFlag && (s.altitude() > 0.4 || sticks.throttle > 0.7)) flownFlag = true
    if (now - lastHud > 100) { lastHud = now; env.events.onHud?.(hudNow(padName, sticks.throttle)) }
  }
  let pbWasPlaying = false

  return {
    get mode() { return mode },
    get active() { return mode !== 'workshop' || lingerT > 0 || bgT < 1 },
    setMode,
    tickLogic(dt) {
      if (mode !== 'trace' || !pb.playing) return
      pb = advancePlayback(pb, dt)
      if (!pb.playing) { pbWasPlaying = false; emitPlayback() } else if (performance.now() - lastEmit > 500) { lastEmit = performance.now(); emitPlayback() }
    },
    setBuild(parts, quad) {
      const pk = buildKey(parts), qk = quad ? JSON.stringify(quad) : ''
      const changed = pk !== buildKey(wantParts) || qk !== (wantQuad ? JSON.stringify(wantQuad) : '')
      wantParts = parts; wantQuad = quad
      if (!changed) return
      if (mode !== 'workshop') { ensureModel(); if (mode === 'fly') { ensureSim(); poseFly(0, { throttle: 0 }) } else poseTrace(); model!.group.visible = !(mode === 'fly' && flyCam === 'fpv') }
    },
    loadTrace(tr, markers, autoplay = true) {
      traj = tr
      pb = { ...pb, time: 0, end: traceEnd(tr), playing: false }
      if (trail) { field.remove(trail); trail.geometry.dispose(); trail = null }
      if (tr.length > 1) {
        trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(tr.map((s) => kit.enTo(s.x, s.y, s.z + FIELD.padLift / FIELD.traceScale * 0))), trailMat)
        trail.position.y = FIELD.padLift; trail.visible = mode === 'trace'; field.add(trail)
      }
      clearMarkers()
      for (const [x, y, z] of markers) {
        const m = kit.mesh(new THREE.TorusGeometry(0.25, 0.015, 6, 32), kit.std(0x22c55e, { transparent: true, opacity: 0.8 }), [0, 0, 0], false)
        m.rotation.x = Math.PI / 2; kit.enTo(x, y, z, m.position); m.position.y += FIELD.padLift; markGroup.add(m)
      }
      if (mode === 'trace') poseTrace()
      if (autoplay && tr.length > 1 && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) pb = { ...pb, playing: true }
      pbWasPlaying = pb.playing
      emitPlayback()
    },
    togglePlay() { pb = togglePlayback(pb); pbWasPlaying = pb.playing; emitPlayback() },
    restart() { pb = { ...pb, time: 0, playing: pb.end > 0 }; pbWasPlaying = pb.playing; if (mode === 'trace') poseTrace(); emitPlayback() },
    seek(frac) { pb = { ...pb, time: Math.min(pb.end, Math.max(0, frac * pb.end)) }; if (mode === 'trace') poseTrace(); emitPlayback() },
    setSpeed(vv) { pb = { ...pb, speed: vv }; emitPlayback() },
    setTraceCam(c) { traceCam = c; rig.setMode(c); if (mode === 'trace' && !trans) startTransition() },
    setFlyCam(c) { setFlyCamInner(c); if (mode === 'fly') startTransition() },
    setFlyMode(m) { setFlyModeInner(m) },
    setPadProfile(p) { padProfile = p },
    resetFly: resetFlyInner,
    frame,
    dispose() {
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur)
      controls.update = realUpdate
      disposeModel(); clearMarkers()
      if (trail) { trail.geometry.dispose(); trail = null }
    },
  }
}

/** Birim kuaterniyon [w, x, y, z] → 3×3 dönüş matrisi (satır sıralı). */
function rot(w: number, x: number, y: number, z: number): number[][] {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ]
}
