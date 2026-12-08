'use client'
// Drone Lab ortak 3B sahnesi: atölye masası + öğrencinin drone'u. Mekanik, Elektronik ve Ayar aşamalarında SAHNE AYNI KALIR
// (tek WebGL bağlamı); aşama değişince yalnız kamera, parlayan yuvalar ve görünür parçalar değişir.
// Montaj lib/drone/lab/assembly.ts durumundan çizilir: model garaj modelidir (scene3d/quad), parça grupları userData.part/mount taşır.
// Parça yuvaya "oturur": yukarıdan iner, halka dalgası yayılır. Yuvaya tıkla ya da tepsiden sürükle-bırak.
import { useEffect, useRef, useState } from 'react'
import type * as THREE_T from 'three'
import { partById, type PartCategory } from '@/lib/drone/garaj'
import type { QuadParams } from '@/lib/drone/flight3d'
import type { Selection } from '@/lib/drone/garaj'
import type { Sample } from '@/lib/drone/pyodide/bridge'
import type { PadProfile } from '@/lib/drone/sim/input'
import type { FlightMode } from '@/lib/drone/sim/params'
import { TouchSticks } from '@/lib/drone/sim/touch-sticks'
import { FIELD, easeInOut, type SceneMode } from '@/lib/drone/lab/flight'
import type { FlightLayer, FlyCam, FlyHud, PlaybackInfo, TraceCam } from './flight-layer'
import { EXPECTED_SPIN, SLOT_MOTOR, accepts, isHeld, slotBlocker, renderSelection, type Assembly, type Held, type SlotId } from '@/lib/drone/lab/assembly'

export type Focus = 'body' | 'stack' | 'top'
export interface TestView { /** Pervaneler çıkarıldı. */ propsOff: boolean; /** Şu an dönen motorun yuva indeksi. */ spinSlot: number | null }
export interface LabSceneProps {
  lang: 'tr' | 'en'
  assembly: Assembly
  /** Parlayan (takılabilir) yuvalar. */ hot: SlotId[]
  /** Yanlış pervane yönü olan yuva indeksleri (kırmızı). */ bad: number[]
  focus: Focus
  test: TestView
  /** Sahne kipi: atölye (aşama 1-3), iz oynatma (4-5), serbest uçuş (6). Sahne ve drone aynı kalır; kamera, ortam ve nesneler değişir. */
  mode?: SceneMode
  /** Uçuşta kullanılan drone (öğrencinin kendi yapısı) ve fiziği; yoksa varsayılan 5" FPV. */
  flightParts?: Selection | null
  flightQuad?: QuadParams | null
  /** Dışarıya verilen komut arayüzü (iz yükle, oynat, kamera, uçuş kipi). */
  onApi?(a: LabSceneApi | null): void
  onHud?(h: FlyHud): void
  onPlayback?(p: PlaybackInfo): void
  onTraceCam?(c: TraceCam): void
  /** Yuva tıklandı ya da parça bırakıldı (held: bırakılan parça türü; slot null: boş yere bırakıldı). */
  onSlot(slot: SlotId | null, held: Held | null): void
}

/** Sahne komutları: katman henüz yüklenmediyse en son iz ve ayarlar yüklenince uygulanır. */
export interface LabSceneApi {
  loadTrace(traj: readonly Sample[], markers: ReadonlyArray<[number, number, number]>): void
  togglePlay(): void
  restart(): void
  seek(frac: number): void
  setSpeed(v: number): void
  setTraceCam(c: TraceCam): void
  setFlyCam(c: FlyCam): void
  setFlyMode(m: FlightMode): void
  setPadProfile(p: PadProfile): void
  resetFly(): void
  /** Dokunmatik sanal çubuklar: arayüz (TouchControls) besler, uçuş katmanı okur. */
  readonly touch: TouchSticks
}

export const DRAG_MIME = 'application/x-drone-lab-part'
type Pending = { obj: THREE_T.Object3D; base: THREE_T.Vector3; t: number }
interface Ctl { update(p: LabSceneProps): void; layer(): FlightLayer | null; dispose(): void }

export function LabScene(props: LabSceneProps) {
  const host = useRef<HTMLDivElement>(null)
  const ctl = useRef<Ctl | null>(null)
  const [gl, setGl] = useState<'wait' | 'ok' | 'none'>('wait')
  const live = useRef(props)
  live.current = props
  const drag = useRef<{ over: boolean }>({ over: false })
  const [dropOn, setDropOn] = useState(false)
  const cmdQ = useRef<{ trace?: [readonly Sample[], ReadonlyArray<[number, number, number]>]; speed?: number; traceCam?: TraceCam; flyCam?: FlyCam; flyMode?: FlightMode; profile?: PadProfile }>({})
  const [touchSticks] = useState(() => new TouchSticks())
  const api = useRef<LabSceneApi>({
    loadTrace: (t, m) => { cmdQ.current.trace = [t, m]; ctl.current?.layer()?.loadTrace(t, m) },
    togglePlay: () => ctl.current?.layer()?.togglePlay(),
    restart: () => ctl.current?.layer()?.restart(),
    seek: (f) => ctl.current?.layer()?.seek(f),
    setSpeed: (v) => { cmdQ.current.speed = v; ctl.current?.layer()?.setSpeed(v) },
    setTraceCam: (c) => { cmdQ.current.traceCam = c; ctl.current?.layer()?.setTraceCam(c) },
    setFlyCam: (c) => { cmdQ.current.flyCam = c; ctl.current?.layer()?.setFlyCam(c) },
    setFlyMode: (m) => { cmdQ.current.flyMode = m; ctl.current?.layer()?.setFlyMode(m) },
    setPadProfile: (p) => { cmdQ.current.profile = p; ctl.current?.layer()?.setPadProfile(p) },
    resetFly: () => ctl.current?.layer()?.resetFly(),
    touch: touchSticks,
  }).current
  useEffect(() => { live.current.onApi?.(api); return () => live.current.onApi?.(null) }, [api])
  const slotScreen = useRef<((x: number, y: number, held: Held) => SlotId | null) | null>(null)

  useEffect(() => {
    let disposed = false
    ;(async () => {
      const [THREE, { createP3Stage, webglOk }, { buildGarajGroup, disposeGroup }, { applyLook }, { makeStudioFloor }, { buildProp }, { PROP_HEX }, kit, { INCH }] = await Promise.all([
        import('three'), import('@/components/ml/projeler/stage3d'), import('../scene3d/garaj'), import('../scene3d/quad/mats'), import('../scene3d/quad/studio'),
        import('../scene3d/quad/motor'), import('../scene3d/quad/quad'), import('../scene3d/kit'), import('../scene3d/quad/geo'),
      ])
      if (disposed || !host.current) return
      if (!webglOk()) { setGl('none'); return }
      const el = host.current
      const stage = createP3Stage(el, { shadows: false })
      stage.scene.background = new THREE.Color(0xdde3ea)
      stage.camera.near = 0.01; stage.camera.far = 40; stage.camera.updateProjectionMatrix()
      stage.controls.enablePan = false

      // ---- atölye masası: ahşap tabla, yeşil kesme matı (ızgara), duvar rengi arka plan
      const room = new THREE.Group(); room.name = 'workshop'
      const wood = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.3), new THREE.MeshStandardMaterial({ color: 0xb48a5c, roughness: 0.82 }))
      wood.position.y = -0.031; wood.receiveShadow = true
      const cv = document.createElement('canvas'); cv.width = cv.height = 256
      const cx = cv.getContext('2d')!
      cx.fillStyle = '#2f5d50'; cx.fillRect(0, 0, 256, 256)
      cx.strokeStyle = 'rgba(255,255,255,.16)'; cx.lineWidth = 2
      for (let i = 0; i <= 8; i++) { cx.beginPath(); cx.moveTo(i * 32, 0); cx.lineTo(i * 32, 256); cx.moveTo(0, i * 32); cx.lineTo(256, i * 32); cx.stroke() }
      const matTex = new THREE.CanvasTexture(cv); matTex.wrapS = matTex.wrapT = THREE.RepeatWrapping; matTex.repeat.set(3, 2); matTex.colorSpace = THREE.SRGBColorSpace
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.58), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.9 }))
      mat.rotation.x = -Math.PI / 2; mat.position.y = 0.0004; mat.receiveShadow = true
      const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0xc9d1db, roughness: 1 }))
      floorPlane.rotation.x = -Math.PI / 2; floorPlane.position.y = -0.72
      room.add(wood, mat, floorPlane)
      stage.scene.add(room)
      const look = applyLook({ renderer: stage.renderer, scene: stage.scene, shadowRadius: 0.45, ground: [wood, mat] })
      el.dataset.quality = look.quality

      const world = new THREE.Group(); world.name = 'lab-world'; stage.scene.add(world)
      const marks = new THREE.Group(); marks.name = 'slot-marks'; stage.scene.add(marks)
      const fx = new THREE.Group(); fx.name = 'fx'; stage.scene.add(fx)
      const ray = new THREE.Raycaster(), ptr = new THREE.Vector2()

      let model: ReturnType<typeof buildGarajGroup> | null = null
      let key = '', ghost = false, radius = 0.25
      let prev: Assembly | null = null
      let cur: LabSceneProps = live.current
      const propG: Array<THREE_T.Group | null> = [null, null, null, null]
      const propSpin: Array<'cw' | 'ccw' | null> = [null, null, null, null]
      const spinAng = [0, 0, 0, 0]
      let strap: THREE_T.Group | null = null
      const pend: Pending[] = []
      const rings: Array<{ m: THREE_T.Mesh; t: number }> = []
      let markKey = ''
      const markObjs: Array<{ slot: SlotId; mesh: THREE_T.Mesh; ring: THREE_T.Mesh }> = []
      let indicator: { g: THREE_T.Group; arrow: THREE_T.Group; label: ReturnType<typeof kit.makeLabel>; slot: number } | null = null
      let camGoal: { pos: THREE_T.Vector3; target: THREE_T.Vector3 } | null = null
      let lastFocus: Focus | null = null, lastR = 0
      let layer: FlightLayer | null = null, layerLoading = false, returning = false
      // ---- aşama geçişi: masadaki drone piste uçar (kalkış, yay, iniş); geri dönüşte tersi. u: 0 masa … 1 pist.
      const LEG_S = 2.6
      let leg: { u: number; dir: 1 | -1; final: number } | null = null
      const born = performance.now()
      let camRate = 4.5
      const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const canLeg = () => !!model && !ghost && !reduced() && performance.now() - born > 1500
      const restPos = () => new THREE.Vector3(0, model ? -model.bottomY + 0.0008 : 0, 0)
      const legApply = (u: number, fin: number) => {
        if (!model) return
        const g = model.group, S = restPos(), Ty = FIELD.floorY + FIELD.padLift
        const ph = Math.min(1, Math.max(0, (u - 0.12) / 0.76)), eH = easeInOut(ph), bell = Math.sin(Math.PI * ph)
        g.position.set(FIELD.x * eH, S.y + (Ty - S.y) * eH + 0.9 * Math.sin(Math.PI * u), FIELD.z * eH)
        g.scale.setScalar(1 + (fin - 1) * eH)
        const travel = Math.atan2(-FIELD.x, -FIELD.z), dir = leg?.dir ?? 1
        const yawT = dir > 0 ? travel : Math.atan2(Math.sin(travel + Math.PI), Math.cos(travel + Math.PI))
        const sm = (a: number, b: number, x: number) => { const c = Math.min(1, Math.max(0, (x - a) / (b - a))); return c * c * (3 - 2 * c) }
        g.rotation.order = 'YXZ'
        g.rotation.y = yawT * sm(0.1, 0.3, u) * (1 - sm(0.7, 0.9, u))
        g.rotation.x = -0.3 * bell
      }
      const legReset = () => {
        if (!model) return
        const g = model.group
        g.position.copy(restPos()); g.scale.setScalar(1); g.rotation.set(0, 0, 0)
        for (const pg of propG) if (pg) pg.rotation.y = 0
      }
      const legStep = (dt: number) => {
        if (!leg) return
        if (!model) { leg = null; return }
        leg.u = Math.min(1, Math.max(0, leg.u + leg.dir * dt / LEG_S))
        legApply(leg.u, leg.final)
        el.dataset.leg = `${leg.dir > 0 ? 'out' : 'back'}:${leg.u.toFixed(2)}`
        for (let i = 0; i < 4; i++) { const pg = propG[i]; if (pg) { spinAng[i] += (propSpin[i] === 'ccw' ? 1 : -1) * dt * 55; pg.rotation.y = spinAng[i] } }
        if ((leg.dir > 0 && leg.u >= 1) || (leg.dir < 0 && leg.u <= 0)) { const out = leg.dir > 0; leg = null; legReset(); el.dataset.leg = ''; if (out) world.visible = false }
      }
      const restoreLimits = () => { stage.controls.minDistance = radius * 0.45; stage.controls.maxDistance = radius * 7 }
      const ensureLayer = () => {
        if (layer || layerLoading) return
        layerLoading = true
        import('./flight-layer').then((m) => {
          if (disposed) return
          layer = m.createFlightLayer({
            stage, look, hideInFlight: [floorPlane], lang: live.current.lang, touch: touchSticks,
            events: { onHud: (h) => live.current.onHud?.(h), onPlayback: (pb) => live.current.onPlayback?.(pb), onTraceCam: (c) => live.current.onTraceCam?.(c) },
          })
          const q = cmdQ.current
          if (q.speed) layer.setSpeed(q.speed)
          if (q.traceCam) layer.setTraceCam(q.traceCam)
          if (q.flyCam) layer.setFlyCam(q.flyCam)
          if (q.flyMode) layer.setFlyMode(q.flyMode)
          if (q.profile) layer.setPadProfile(q.profile)
          update(live.current)
          if (q.trace) layer.loadTrace(q.trace[0], q.trace[1])
        })
      }

      const mount = (k: string): THREE_T.Vector3 | null => {
        const m = (model?.model.parts.frame?.userData.mount ?? null) as Record<string, { pos: [number, number, number] }> | null
        const p = m?.[k]?.pos
        return p ? new THREE.Vector3(...p) : null
      }
      const motorTop = () => ((model?.model.parts['motor-0']?.userData.mount as { prop?: { pos: number[] } } | undefined)?.prop?.pos[1] ?? 0.012)
      /** Yuvanın dünya koordinatındaki yeri (işaret küresi). */
      const slotPos = (s: SlotId): THREE_T.Vector3 | null => {
        if (!model) return null
        const o = new THREE.Vector3()
        if (s.startsWith('motor')) { const p = model.model.motorPos[Number(s[5])]; if (!p) return null; o.copy(p); o.y += 0.008 }
        else if (s.startsWith('prop')) { const p = model.model.motorPos[Number(s[4])]; if (!p) return null; o.copy(p); o.y += motorTop() + 0.008 }
        else {
          const t = ({ strap: 'battery', battery: 'battery', esc: 'stack', fc: 'stack', rx: 'rearSide', vtx: 'camera' } as Record<string, string>)[s]
          const p = t ? mount(t) : null; if (!p) return null
          o.copy(p)
          if (s === 'esc') o.y += 0.008; else if (s === 'fc') o.y += 0.02; else if (s === 'strap' || s === 'battery') o.y += 0.012; else o.y += 0.01
        }
        return model.group.localToWorld(o)
      }

      const ease = (x: number) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2) }
      const drop = (obj: THREE_T.Object3D) => {
        const base = obj.position.clone()
        obj.position.y += Math.max(0.05, radius * 0.5)
        pend.push({ obj, base, t: 0 })
        const p = obj.getWorldPosition(new THREE.Vector3()); p.y = base.y + (model?.group.position.y ?? 0)
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 32), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false }))
        ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, p.y, p.z); ring.renderOrder = 6; ring.scale.setScalar(0.001)
        fx.add(ring); rings.push({ m: ring, t: 0 })
      }

      const clearModel = () => {
        if (model) { world.remove(model.group); disposeGroup(model.group); model = null }
        for (let i = 0; i < 4; i++) { propG[i] = null; propSpin[i] = null }
        strap = null
      }

      const makeStrap = (): THREE_T.Group => {
        const g = new THREE.Group(); g.name = 'strap'
        const mt = mount('battery')!
        const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.7 })
        const acc = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
        const len = radius * 0.55, w = 0.014
        const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0016, len), dark); top.position.set(0, 0.0012, 0)
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(w * 1.5, 0.003, 0.008), acc); buckle.position.set(0, 0.0028, len * 0.18)
        const hang = (z: number) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, 0.0016), dark); h.position.set(0, -0.008, z); return h }
        g.add(top, buckle, hang(len / 2), hang(-len / 2))
        g.position.copy(mt); g.position.y += 0.0004
        g.traverse((o) => { (o as THREE_T.Mesh).castShadow = true })
        return g
      }

      const applyAssembly = (a: Assembly, first: boolean) => {
        if (!model) return
        const P = model.model.parts
        const was = prev
        const placedNow = (k: string, nowOn: boolean, wasOn: boolean | undefined, obj?: THREE_T.Object3D | null) => { if (obj) { obj.visible = nowOn; if (nowOn && !wasOn && !first) drop(obj) } void k }
        if (P.frame) { P.frame.visible = true }
        for (let i = 0; i < 4; i++) placedNow(`motor${i}`, a.motors[i], was?.motors[i], P[`motor-${i}`])
        placedNow('battery', a.battery, was?.battery, P.battery)
        placedNow('rx', a.rx, was?.rx, P.rx); if (P['rx-antenna']) P['rx-antenna'].visible = a.rx
        placedNow('vtx', a.vtx, was?.vtx, P.camera); if (P.vtx) P.vtx.visible = a.vtx; if (P['vtx-antenna']) P['vtx-antenna'].visible = a.vtx
        if (P.cables) P.cables.visible = a.wired
        // askı: batarya takılınca bataryanın kendi kayışı görünür; ayrı askı gizlenir
        if (a.strap && !strap) { strap = makeStrap(); model.group.add(strap); if (!first) drop(strap) }
        if (strap) strap.visible = a.strap && !a.battery
        if (!a.strap && strap) { model.group.remove(strap); strap = null }
        // pervaneler: yönü öğrenci seçer (kanat eğimi buna göre çizilir)
        const prop = partById('prop', a.chosen.prop)
        for (let i = 0; i < 4; i++) {
          const want = a.props[i]
          if (propSpin[i] !== want) {
            if (propG[i]) { model.group.remove(propG[i]!); propG[i]!.traverse((o) => { const m = o as THREE_T.Mesh; m.geometry?.dispose() }); propG[i] = null }
            propSpin[i] = want
            if (want && prop) {
              const g = buildProp(look.mats, prop, { hex: PROP_HEX[prop.id] ?? 0x7dd3fc, ccw: want === 'ccw', low: look.quality === 'low' })
              g.name = `lab-prop-${i}`
              const mp = model.model.motorPos[i]
              g.position.set(mp.x, mp.y + motorTop(), mp.z)
              model.group.add(g); propG[i] = g
              if (!first) drop(g)
            }
          }
          if (propG[i]) propG[i]!.visible = !cur.test.propsOff
        }
      }

      const rebuild = (p: LabSceneProps) => {
        const a = p.assembly
        // niyet seçilmeden: hayalet çerçeve ("boş gövde"); seçildikten sonra gerçek model
        const sel = a.intent ? renderSelection(a) : { frame: 'frame-5in-225' }
        const k = JSON.stringify(sel)
        if (k === key && model) return false
        const firstEver = !model
        const hadFrame = key.includes('"frame":"')
        key = k
        clearModel()
        model = buildGarajGroup(sel, look.mats)
        ghost = !a.intent
        if (ghost) model.group.traverse((o) => { const m = o as THREE_T.Mesh; if (m.isMesh) { const c = (m.material as THREE_T.Material).clone(); c.userData = {}; c.transparent = true; c.opacity = 0.2; c.depthWrite = false; m.material = c } })
        const prop = partById('prop', a.chosen.prop)
        radius = Math.max(0.12, model.radius + (prop ? prop.diameterInch * INCH / 2 - 0.06 : 0))
        world.add(model.group)
        model.group.position.y = -model.bottomY + 0.0008
        if (a.intent && !hadFrame && !firstEver) { const f = model.model.parts.frame; if (f) drop(f) }
        if (a.intent && !firstEver && !prev?.intent) { const f = model.model.parts.frame; if (f && !pend.some((x) => x.obj === f)) drop(f) }
        // yığın yeniden kurulduysa: yeni takılan ESC/FC'yi indir
        const st = model.model.parts.stack
        if (st && prev && !firstEver && ((a.esc && !prev.esc) || (a.fc && !prev.fc))) drop(st)
        for (let i = 0; i < 4; i++) { propSpin[i] = null }
        stage.controls.minDistance = radius * 0.45; stage.controls.maxDistance = radius * 7
        el.dataset.tris = String(model.tris)
        return true
      }

      const buildMarks = (p: LabSceneProps) => {
        const k = JSON.stringify([p.hot, p.bad, key, ghost])
        if (k === markKey) return
        markKey = k
        for (const o of markObjs) { o.mesh.geometry.dispose(); (o.mesh.material as THREE_T.Material).dispose(); o.ring.geometry.dispose(); (o.ring.material as THREE_T.Material).dispose() }
        markObjs.length = 0; marks.clear()
        if (!model || ghost) return
        const rad = Math.max(0.011, radius * 0.07)
        const mk = (s: SlotId, color: number) => {
          const pos = slotPos(s); if (!pos) return
          const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthTest: false }))
          m.position.copy(pos); m.renderOrder = 7; m.userData.slot = s
          const r = new THREE.Mesh(new THREE.RingGeometry(rad * 1.25, rad * 1.5, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false }))
          r.position.copy(pos); r.rotation.x = -Math.PI / 2; r.renderOrder = 7
          marks.add(m, r); markObjs.push({ slot: s, mesh: m, ring: r })
        }
        for (const s of p.hot) mk(s, 0xf97316)
        for (const i of p.bad) { const s = `prop${i}` as SlotId; if (!p.hot.includes(s)) mk(s, 0xdc2626) }
      }

      const setIndicator = (p: LabSceneProps) => {
        const want = p.test.spinSlot
        if (indicator && indicator.slot !== want) {
          model?.group.remove(indicator.g); indicator.g.traverse((o) => { const m = o as THREE_T.Mesh; m.geometry?.dispose() }); indicator = null
        }
        if (want === null || want === undefined || !model || indicator) return
        const g = new THREE.Group(), arrow = new THREE.Group()
        const R = Math.max(0.03, radius * 0.22)
        const col = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.95, depthTest: false })
        const arc = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.07, 6, 40, Math.PI * 1.5), col); arc.rotation.x = Math.PI / 2; arc.renderOrder = 8
        const cone = new THREE.Mesh(new THREE.ConeGeometry(R * 0.22, R * 0.5, 10), col); cone.renderOrder = 8
        cone.position.set(R, 0, 0)
        arrow.add(arc, cone); g.add(arrow)
        const mp = model.model.motorPos[want]
        g.position.set(mp.x, mp.y + motorTop() + 0.012, mp.z)
        const lab = kit.makeLabel(`M${SLOT_MOTOR[want]} · ${EXPECTED_SPIN[want].toUpperCase()}`, { size: Math.max(0.035, radius * 0.16) })
        lab.sprite.position.set(0, R * 1.5, 0); g.add(lab.sprite)
        model.group.add(g); indicator = { g, arrow, label: lab, slot: want }
      }

      const goal = (f: Focus) => {
        const r = radius
        const st = mount('stack') ?? new THREE.Vector3()
        const base = model ? model.group.position.y : 0
        if (f === 'stack') return { pos: new THREE.Vector3(r * 0.85, base + r * 0.8, r * 1.0), target: new THREE.Vector3(0, base + st.y + 0.02, 0) }
        if (f === 'top') return { pos: new THREE.Vector3(0.001, base + r * 2.7, r * 0.55), target: new THREE.Vector3(0, base, 0) }
        return { pos: new THREE.Vector3(r * 0.95, base + r * 0.85, r * 1.15), target: new THREE.Vector3(0, base + 0.01, 0) }
      }

      const update = (p: LabSceneProps) => {
        cur = p
        const sm = p.mode ?? 'workshop'
        const finalScale = sm === 'trace' ? FIELD.traceScale : 1
        if (sm !== 'workshop') {
          ensureLayer()
          if (layer) {
            layer.setBuild(p.flightParts ?? null, p.flightQuad ?? null)
            if (leg) { leg.dir = 1; leg.final = finalScale }
            else if (layer.mode === 'workshop' && canLeg()) { leg = { u: 0, dir: 1, final: finalScale }; world.visible = true }
            layer.setMode(sm, { intro: leg ? LEG_S * (1 - leg.u) : 0 })
            world.visible = !!leg; marks.visible = false; fx.visible = false
            return
          }
        } else if (layer && (layer.mode !== 'workshop' || leg?.dir === 1)) {
          const from = layer.mode
          if (leg) leg.dir = -1
          else if (from !== 'workshop' && canLeg()) { leg = { u: 1, dir: -1, final: from === 'trace' ? FIELD.traceScale : 1 }; legApply(1, leg.final) }
          layer.setMode('workshop', { linger: leg ? LEG_S * leg.u * 0.6 : 0 })
          returning = true
          world.visible = true; marks.visible = true; fx.visible = true
          restoreLimits(); lastFocus = null
        }
        const rebuilt = rebuild(p)
        if (!model) return
        applyAssembly(p.assembly, rebuilt && !prev)
        buildMarks(p)
        setIndicator(p)
        prev = JSON.parse(JSON.stringify(p.assembly)) as Assembly
        if (lastFocus !== p.focus || Math.abs(lastR - radius) > 0.01) {
          const g = goal(p.focus)
          if (lastFocus === null && !returning) { stage.view([g.pos.x, g.pos.y, g.pos.z], [g.target.x, g.target.y, g.target.z]); camGoal = null } else camGoal = g
          lastFocus = p.focus; lastR = radius; returning = false
        }
        el.dataset.slots = JSON.stringify(p.hot)
        el.dataset.placed = JSON.stringify({ m: p.assembly.motors, p: p.assembly.props, s: p.assembly.strap })
      }

      // ---- giriş: tıkla (sürüklemeden) ve bırak
      let down: { x: number; y: number; t: number } | null = null
      const ndc = (x: number, y: number) => { const r = el.getBoundingClientRect(); ptr.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1) }
      const hit = (x: number, y: number): SlotId | null => {
        ndc(x, y); ray.setFromCamera(ptr, stage.camera)
        const h = ray.intersectObjects(markObjs.map((o) => o.mesh), false)[0]
        return h ? (h.object.userData.slot as SlotId) : null
      }
      const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, t: performance.now() } }
      const onUp = (e: PointerEvent) => {
        const d = down; down = null
        if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 600) return
        const s = hit(e.clientX, e.clientY)
        if (s) live.current.onSlot(s, null)
      }
      const onMove = (e: PointerEvent) => { if (!down) el.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : '' }
      const canvas = stage.renderer.domElement
      canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointermove', onMove)
      stage.controls.addEventListener('start', () => { camGoal = null })

      // sürükle-bırak: ekrana en yakın uygun yuva
      slotScreen.current = (x, y, held) => {
        ndc(x, y)
        let best: SlotId | null = null, bd = 0.28
        for (const o of markObjs) {
          if (!accepts(o.slot, held) || slotBlocker(live.current.assembly, o.slot)) continue
          const v = o.mesh.position.clone().project(stage.camera)
          const d = Math.hypot(v.x - ptr.x, (v.y - ptr.y) * (el.clientHeight / el.clientWidth))
          if (d < bd) { bd = d; best = o.slot }
        }
        return best
      }

      const tmp = new THREE.Vector3()
      stage.onFrame = (dt) => {
        legStep(dt)
        if (layer) { layer.frame(dt); if (layer.mode !== 'workshop') return }
        camRate = leg ? 2.2 : 4.5
        for (let i = pend.length - 1; i >= 0; i--) {
          const q = pend[i]; q.t += dt / 0.55
          const e = ease(Math.min(1, q.t))
          q.obj.position.y = q.base.y + (1 - e) * Math.max(0.05, radius * 0.5)
          if (q.t >= 1) { q.obj.position.copy(q.base); pend.splice(i, 1) }
        }
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i]; r.t += dt / 0.6
          const s = Math.max(0.001, r.t) * radius * 0.28
          r.m.scale.setScalar(s); (r.m.material as THREE_T.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - r.t))
          if (r.t >= 1) { fx.remove(r.m); r.m.geometry.dispose(); (r.m.material as THREE_T.Material).dispose(); rings.splice(i, 1) }
        }
        const tt = performance.now() / 1000
        for (const o of markObjs) { const k = 1 + 0.16 * Math.sin(tt * 4); o.mesh.scale.setScalar(k); o.ring.scale.setScalar(1 + 0.25 * Math.sin(tt * 4 + 1)) }
        if (indicator) {
          const dir = EXPECTED_SPIN[indicator.slot] === 'ccw' ? 1 : -1
          indicator.arrow.rotation.y += dir * dt * 7
          indicator.label.sprite.getWorldPosition(tmp)
        }
        if (camGoal) {
          const k = Math.min(1, dt * camRate)
          stage.camera.position.lerp(camGoal.pos, k); stage.controls.target.lerp(camGoal.target, k)
          if (stage.camera.position.distanceTo(camGoal.pos) < 0.002) camGoal = null
        }
      }

      // sahne ekran dışındayken çizim durur, ama iz oynatma saati ilerlemeye devam eder (mantık saati)
      let lastTick = performance.now()
      const ticker = setInterval(() => {
        const n = performance.now(), dt = Math.min(2, (n - lastTick) / 1000); lastTick = n
        if (!stage.active()) layer?.tickLogic(dt)
      }, 250)

      ctl.current = {
        update,
        layer: () => layer,
        dispose() {
          clearInterval(ticker); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointermove', onMove)
          layer?.dispose(); clearModel(); marks.clear(); fx.clear(); matTex.dispose(); look.dispose(); stage.dispose()
        },
      }
      update(live.current)
      setGl('ok')
    })()
    return () => { disposed = true; ctl.current?.dispose(); ctl.current = null; slotScreen.current = null }
  }, [])

  const p = props
  useEffect(() => { ctl.current?.update(p) }, [p.assembly, p.hot, p.bad, p.focus, p.test.propsOff, p.test.spinSlot, p.mode, p.flightParts, p.flightQuad]) // eslint-disable-line react-hooks/exhaustive-deps
  void isHeld

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDropOn(false)
    const raw = e.dataTransfer.getData(DRAG_MIME)
    if (!isHeld(raw)) return
    const slot = slotScreen.current?.(e.clientX, e.clientY, raw) ?? null
    live.current.onSlot(slot, raw)
  }

  return (
    <div className="lab-scene" data-testid="lab-scene" data-gl={gl} data-drop={dropOn || undefined}
      onDragOver={(e) => { if (e.dataTransfer.types.includes(DRAG_MIME)) { e.preventDefault(); if (!drag.current.over) { drag.current.over = true; setDropOn(true) } } }}
      onDragLeave={() => { drag.current.over = false; setDropOn(false) }}
      onDrop={(e) => { drag.current.over = false; onDrop(e) }}>
      <div className="lab-scene-view" ref={host}>
        {gl === 'wait' && <p className="dr-3d-msg">{p.lang === 'en' ? 'Loading the 3D workshop…' : '3B atölye yükleniyor…'}</p>}
        {gl === 'none' && <p className="dr-3d-msg">{p.lang === 'en' ? '3D needs WebGL; use the part list on the right to assemble.' : '3B için WebGL gerekli; sağdaki listeden de montaj yapabilirsin.'}</p>}
      </div>
    </div>
  )
}

export type { PartCategory }
