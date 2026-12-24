// 3B kablolama tezgâhı sahnesi (yalnız istemcide, dinamik import): açılmış rover parçaları, pinler ve kablolar.
// Devre React'tan gelir; sahne yalnız çizer ve "pinden pine sürüklendi" / "kabloya tıklandı" olaylarını bildirir.
// Sahne içi birim milimetre; kök grup 0,01 ölçekle sahne altyapısının ölçeğine iner (bench3d-scene ile aynı).
import * as THREE from 'three'
import { createP3Stage } from '@/components/ml/projeler/stage3d'
import type { Circuit, PartType, PinRef } from '@/lib/lab/contract'
import { canAddWire } from '@/lib/lab/ops'
import type { PartKind, Vec3 } from '@/lib/rover/bench3d'
import { PIN_LOCAL, PLACES, defaultWireColor, nearestPin, partBounds, pinWorld, wirePath, wireStacks } from '@/lib/rover/wiring3d'
import { buildPart } from './parts3d'

export interface WiringEvents {
  /** Bir pinden başka bir pine sürüklenip bırakıldı. */
  onConnect(a: PinRef, b: PinRef): void
  /** Kabloya tıklandı (null: boş yere tıklandı). */
  onSelectWire(id: string | null): void
  /** Pin üstündeyken gösterilecek etiket. */
  label(ref: PinRef): string
  /** Parça adı (tezgâha yazılır). */
  partName(partId: string): string
}

export interface WiringApi {
  sync(circuit: Circuit, selectedWireId: string | null): void
  setLocked(locked: boolean): void
  resetView(): void
  /** Pinin tuvaldeki konumu (istemci pikseli); testler ve klavye yardımı için. */
  pointOf(ref: PinRef): { x: number; y: number }
  dispose(): void
}

const SCALE = 0.01
const HIT_R = 5

const std = (color: number, roughness = 0.55, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })

function add(g: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, p: Vec3): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(...p)
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return m
}
const box = (g: THREE.Object3D, mat: THREE.Material, s: Vec3, p: Vec3) => add(g, new THREE.BoxGeometry(...s), mat, p)
function cyl(g: THREE.Object3D, mat: THREE.Material, r: number, h: number, p: Vec3, axis: 'x' | 'y' | 'z' = 'y') {
  const geo = new THREE.CylinderGeometry(r, r, h, 20)
  if (axis === 'x') geo.rotateZ(-Math.PI / 2)
  if (axis === 'z') geo.rotateX(Math.PI / 2)
  return add(g, geo, mat, p)
}

/** Kitin montaj modellerinden ölçeklenmiş olanlar: [model, ölçek, yükseltme (mm)]. */
const KIT: Partial<Record<PartType, [PartKind, number, number]>> = {
  uno: ['uno', 3, 0], l298n: ['l298n', 2.6, 0], battery: ['pil-yuva', 1.4, 0], dcmotor: ['tt-motor', 1.5, 0],
  irobstacle: ['ir-cizgi', 2.2, 30], button: ['tampon', 2, 6], mpu6050: ['mpu6050', 2.6, 0], buzzer: ['buzzer', 2.4, 7],
}

/** Montajda ayrı modeli olmayan parçalar: sade ama tanınır. */
function simplePart(type: PartType): THREE.Group {
  const g = new THREE.Group()
  if (type === 'servo') {
    const blue = std(0x2563c9, 0.4), white = std(0xf1eee4)
    box(g, blue, [30, 34, 22], [5, 17, 0])
    box(g, blue, [40, 3, 22], [2, 26, 0])
    cyl(g, blue, 9, 6, [11, 37, 0])
    cyl(g, white, 4, 5, [11, 42, 0])
    box(g, white, [8, 2.5, 36], [11, 45, 0])
    box(g, std(0x16171a), [6, 7, 34], [-20, 4, 0])
  } else if (type === 'hcsr04') {
    const silver = std(0xc9ced6, 0.35, 0.6), black = std(0x16171a)
    box(g, std(0x1f5fbf), [3, 34, 70], [3, 27, 0])
    for (const z of [-19, 19]) {
      cyl(g, silver, 13, 16, [12, 29, z], 'x')
      cyl(g, black, 10, 1, [20.5, 29, z], 'x')
    }
    box(g, silver, [4, 5, 10], [5.5, 41, 0])
    box(g, black, [6, 7, 44], [-19, 3, 0])
  } else if (type === 'ldr') {
    box(g, std(0xd8c29a), [26, 3, 18], [0, 1.5, 0])
    cyl(g, std(0xd98a3a, 0.4), 8, 5, [0, 19, 0])
    const trace = std(0x4a2a12, 0.7)
    for (let i = -2; i <= 2; i++) box(g, trace, [1.2, 0.5, i % 2 === 0 ? 11 : 9], [i * 2.4, 21.8, 0])
    const leg = std(0xc9ced6, 0.35, 0.7)
    for (const x of [-4, 4]) cyl(g, leg, 0.9, 16, [x, 9, 0])
    for (const x of [-7.5, 7.5]) box(g, leg, [7, 1.4, 1.4], [x, 10, 0])
  } else if (type === 'resistor') {
    const leg = std(0xc9ced6, 0.35, 0.7)
    cyl(g, leg, 1, 44, [0, 10, 0], 'x')
    cyl(g, std(0xd8c29a), 5.5, 22, [0, 10, 0], 'x')
    ;[0x7c3f12, 0x111827, 0x7c3f12, 0xd4a017].forEach((c, i) => cyl(g, std(c), 5.7, 2, [-7 + i * 4 + (i === 3 ? 2 : 0), 10, 0], 'x'))
  } else if (type === 'led') {
    const red = new THREE.MeshStandardMaterial({ color: 0xff4438, emissive: 0x4a0a05, roughness: 0.2, transparent: true, opacity: 0.85 })
    cyl(g, red, 6, 10, [0, 21, 0])
    add(g, new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), red, [0, 26, 0])
    cyl(g, red, 7, 2, [0, 16, 0])
    const leg = std(0xc9ced6, 0.35, 0.7)
    for (const x of [-3, 3]) cyl(g, leg, 0.9, 9, [x, 12, 0])
    for (const x of [-6, 6]) box(g, leg, [7, 1.4, 1.4], [x, 8.5, 0])
  }
  return g
}

/** Yazı dokusu: düz duran etiket (w×h mm). */
function textPlane(text: string, h: number, color: string, background: string | null): THREE.Mesh {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  const font = '600 44px ui-sans-serif, system-ui, sans-serif'
  g.font = font
  c.width = Math.ceil(g.measureText(text).width) + 16
  c.height = 56
  if (background) { g.fillStyle = background; g.fillRect(0, 0, c.width, c.height) }
  g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, c.width / 2, c.height / 2 + 2)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const geo = new THREE.PlaneGeometry((h * c.width) / c.height, h)
  geo.rotateX(-Math.PI / 2)
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
}

const keyOf = (r: PinRef) => `${r.part}.${r.pin}`
const refEq = (a: PinRef | null, b: PinRef | null) => a?.part === b?.part && a?.pin === b?.pin

export function mountWiring(host: HTMLElement, ev: WiringEvents): WiringApi {
  const stage = createP3Stage(host, { background: 0xf3efe6, shadows: true })
  const { scene, camera, controls, renderer } = stage
  const el = renderer.domElement
  controls.minDistance = 1.2
  controls.maxDistance = 14
  controls.enablePan = true
  // dar kutuda bütün tezgâh görünsün diye kamera en-boy oranına göre uzaklaşır
  const home = () => { const f = Math.max(1, 1.45 / (Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight))); stage.view([0, 5.7 * f, 3.3 * f], [0, 0, 0.32]) }
  home()

  const root = new THREE.Group()
  root.scale.setScalar(SCALE)
  scene.add(root)
  const table = add(root, new THREE.PlaneGeometry(6000, 6000), std(0xefe9dc, 1), [0, -12, 0])
  table.rotation.x = -Math.PI / 2; table.castShadow = false
  box(root, std(0x2f6f57, 0.9), [700, 6, 480], [0, -9, 0])

  const tip = document.createElement('div')
  tip.className = 'rv-wtip'
  tip.hidden = true
  host.appendChild(tip)

  // ---------- parçalar ve pinler ----------
  const hitMat = new THREE.MeshBasicMaterial({ visible: false })
  const brass = std(0xc9a227, 0.35, 0.8)
  const socket = std(0x16171a)
  const pinGeo = new THREE.CylinderGeometry(1.7, 1.7, 7, 12)
  const baseGeo = new THREE.BoxGeometry(6.5, 4, 6.5)
  const hitGeo = new THREE.SphereGeometry(HIT_R, 10, 8)
  const hits: THREE.Mesh[] = []
  const pins = new Map<string, { ref: PinRef; pos: THREE.Vector3 }>()

  function buildParts(c: Circuit) {
    for (const part of c.parts) {
      const place = PLACES[part.id]
      const local = PIN_LOCAL[part.type]
      if (!place || !local || place.type !== part.type) continue
      const g = new THREE.Group()
      g.position.set(place.x, -6, place.z)
      g.rotation.y = place.rotY
      const kit = KIT[part.type]
      const model = kit ? buildPart(kit[0]) : simplePart(part.type)
      if (kit) { model.scale.setScalar(kit[1]); model.position.y = kit[2] }
      // pinler tezgâh yüzeyine göre yerleştiği için model de aynı hizada
      model.position.y += 6
      g.add(model)
      for (const [pin, [x, y, z]] of Object.entries(local)) {
        const ref = { part: part.id, pin }
        add(g, pinGeo, brass, [x, y + 6 - 3.5, z])
        add(g, baseGeo, socket, [x, y + 6 - 8, z])
        const hit = new THREE.Mesh(hitGeo, hitMat)
        hit.position.set(x, y + 6, z)
        hit.userData.pin = keyOf(ref)
        g.add(hit)
        hits.push(hit)
        const w = pinWorld(part.id, pin)!
        pins.set(keyOf(ref), { ref, pos: new THREE.Vector3(...w) })
        // pin adı: pin sırasına dik yönde; içe (parça ortasına); L298N ve servoda gövde kapatmasın diye dışa
        const all = Object.values(local)
        const alongX = all.filter((q) => q[2] === z).length, alongZ = all.filter((q) => q[0] === x).length
        const onZ = alongX > alongZ || (alongX === alongZ && Math.abs(z) > Math.abs(x))
        const text = textPlane(pin, 5.2, '#ffffff', 'rgba(17,24,39,.82)')
        const len = (text.geometry as THREE.PlaneGeometry).parameters.width
        const side = part.type === 'l298n' || part.type === 'servo' ? 1 : -1
        // iki uçlu parçalarda (z = 0) ad pinin önüne düz yazılır
        if (onZ && z === 0) text.position.set(x, y + 6 - 5.8, 9)
        else if (onZ) {
          text.position.set(x, y + 6 - 1, z + side * Math.sign(z) * (4.5 + len / 2))
          text.rotation.y = Math.PI / 2
        } else text.position.set(x + side * Math.sign(x) * (4.5 + len / 2), y + 6 - 1, z)
        g.add(text)
      }
      root.add(g)
      const [minX, maxX, , maxZ] = partBounds(part.id)!
      const name = textPlane(ev.partName(part.id), 11, '#ffffff', null)
      name.position.set((minX + maxX) / 2, -5.6, maxZ + 8)
      root.add(name)
    }
  }

  // ---------- kablolar ----------
  const wireRoot = new THREE.Group()
  root.add(wireRoot)
  const wireMats = new Map<string, THREE.MeshStandardMaterial>()
  const wireMat = (color: string) => {
    let m = wireMats.get(color)
    if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.45 }); wireMats.set(color, m) }
    return m
  }
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.55, depthWrite: false })
  const tube = (path: Vec3[], radius: number) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), 40, radius, 8, false)
  const clearGroup = (g: THREE.Group) => {
    for (const o of [...g.children]) { (o as THREE.Mesh).geometry.dispose(); g.remove(o) }
  }

  let circuit: Circuit = { parts: [], wires: [] }
  let selected: string | null = null, drawn = '', built = false, locked = false
  let wireHits: THREE.Mesh[] = []

  function drawWires() {
    clearGroup(wireRoot)
    wireHits = []
    const stacks = wireStacks(circuit.wires)
    circuit.wires.forEach((w, i) => {
      const a = pinWorld(w.a.part, w.a.pin), b = pinWorld(w.b.part, w.b.pin)
      if (!a || !b) return
      const path = wirePath(a, b, ...stacks[i])
      const sel = w.id === selected
      add(wireRoot, tube(path, sel ? 2.8 : 1.9), wireMat(w.color ?? defaultWireColor(circuit, w.a, w.b)), [0, 0, 0])
      if (sel) add(wireRoot, tube(path, 5), glowMat, [0, 0, 0]).castShadow = false
      const hit = add(wireRoot, tube(path, 4.5), hitMat, [0, 0, 0])
      hit.userData.wire = w.id
      wireHits.push(hit)
    })
  }

  // ---------- sürükleme ----------
  const markGeo = new THREE.SphereGeometry(6, 16, 10)
  const mark = (color: number) => {
    const m = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthTest: false }))
    m.renderOrder = 5; m.visible = false
    root.add(m)
    return m
  }
  const fromMark = mark(0xff8a1f), overMark = mark(0x38bdf8)
  const preview = new THREE.Group()
  root.add(preview)

  let drag: { from: PinRef; over: PinRef | null } | null = null
  let press: { x: number; y: number; wire: string | null } | null = null
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

  const setNdc = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    return r
  }
  const screenOf = (pos: THREE.Vector3, rect: DOMRect) => {
    tmp.copy(pos).applyMatrix4(root.matrixWorld).project(camera)
    return { x: (tmp.x * 0.5 + 0.5) * rect.width, y: (-tmp.y * 0.5 + 0.5) * rect.height }
  }
  /** İşaretçinin altındaki pin: önce isabet küresi, yoksa ekranda en yakın pin. */
  const pinAt = (e: PointerEvent): PinRef | null => {
    const rect = setNdc(e)
    const h = ray.intersectObjects(hits, false)[0]
    if (h) return pins.get(h.object.userData.pin as string)!.ref
    const points = [...pins.values()].map((p) => ({ ref: p.ref, ...screenOf(p.pos, rect) }))
    return nearestPin(points, e.clientX - rect.left, e.clientY - rect.top, e.pointerType === 'touch' ? 22 : 12)
  }
  const wireAt = (e: PointerEvent): string | null => {
    setNdc(e)
    return (ray.intersectObjects(wireHits, false)[0]?.object.userData.wire as string | undefined) ?? null
  }
  const showTip = (ref: PinRef | null) => {
    tip.hidden = !ref
    if (!ref) return
    const s = screenOf(pins.get(keyOf(ref))!.pos, el.getBoundingClientRect())
    tip.textContent = ev.label(ref)
    tip.style.left = `${s.x}px`
    tip.style.top = `${s.y}px`
  }
  const place = (m: THREE.Mesh, ref: PinRef | null) => {
    m.visible = !!ref
    if (ref) m.position.copy(pins.get(keyOf(ref))!.pos)
  }
  const endDrag = () => {
    drag = null
    controls.enabled = true
    clearGroup(preview)
    place(fromMark, null); place(overMark, null)
    el.style.cursor = ''
  }

  function down(e: PointerEvent) {
    if (e.button !== 0 || drag) return
    const pin = pinAt(e)
    press = { x: e.clientX, y: e.clientY, wire: pin ? null : wireAt(e) }
    if (!pin || locked) return
    drag = { from: pin, over: null }
    controls.enabled = false // yakalama aşamasında: kamera bu hareketi görmez
    place(fromMark, pin)
    showTip(pin)
    try { el.setPointerCapture(e.pointerId) } catch { /* yapay olay: yakalama yok */ }
  }
  function move(e: PointerEvent) {
    const pin = pinAt(e)
    if (!drag) {
      place(overMark, pin)
      ;(overMark.material as THREE.MeshBasicMaterial).color.set(0x38bdf8)
      showTip(pin)
      el.style.cursor = pin ? (locked ? 'help' : 'crosshair') : wireAt(e) ? 'pointer' : ''
      return
    }
    const over = pin && !refEq(pin, drag.from) ? pin : null
    const ok = !!over && canAddWire(circuit, drag.from, over).ok
    drag.over = ok ? over : null
    place(overMark, over)
    ;(overMark.material as THREE.MeshBasicMaterial).color.set(ok ? 0x22c55e : 0xef4444)
    showTip(over)
    el.style.cursor = over && !ok ? 'not-allowed' : 'grabbing'
    // önizleme kablosu: geçerli hedefe yapışır, yoksa işaretçiyi izler
    const a = pins.get(keyOf(drag.from))!.pos
    let b: Vec3
    if (drag.over) b = pins.get(keyOf(drag.over))!.pos.toArray() as Vec3
    else {
      setNdc(e)
      plane.constant = -a.y * SCALE
      if (!ray.ray.intersectPlane(plane, tmp)) return
      root.worldToLocal(tmp)
      b = [tmp.x, tmp.y, tmp.z]
    }
    clearGroup(preview)
    const color = drag.over ? defaultWireColor(circuit, drag.from, drag.over) : '#9ca3af'
    add(preview, tube(wirePath(a.toArray() as Vec3, b), 1.9), wireMat(color), [0, 0, 0])
  }
  function up(e: PointerEvent) {
    const p = press
    press = null
    const d = drag
    if (d) {
      endDrag()
      try { if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId) } catch { /* yok say */ }
      if (d.over && !locked) ev.onConnect(d.from, d.over)
      return
    }
    // sürüklemeden bırakma = tıklama (kamera döndürme seçimi bozmaz)
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) ev.onSelectWire(p.wire)
  }
  const cancel = () => { press = null; endDrag() }
  const leave = () => { if (!drag) { place(overMark, null); showTip(null) } }

  el.addEventListener('pointerdown', down, true)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', cancel)
  el.addEventListener('pointerleave', leave)

  return {
    sync(c, sel) {
      circuit = c
      selected = sel
      if (!built && c.parts.length) { buildParts(c); built = true }
      const sig = JSON.stringify([c.wires, sel])
      if (sig !== drawn) { drawn = sig; drawWires() }
    },
    setLocked(l) { locked = l; if (l) endDrag() },
    resetView: home,
    pointOf(ref) {
      const r = el.getBoundingClientRect()
      const pin = pins.get(keyOf(ref))
      if (!pin) return { x: NaN, y: NaN }
      scene.updateMatrixWorld(true)
      camera.updateMatrixWorld(true)
      const s = screenOf(pin.pos, r)
      return { x: r.left + s.x, y: r.top + s.y }
    },
    dispose() {
      el.removeEventListener('pointerdown', down, true)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
      el.removeEventListener('pointerleave', leave)
      tip.remove()
      // sahnede o an olmayan paylaşılan kaynaklar; gerisini stage.dispose temizler
      for (const m of wireMats.values()) m.dispose()
      glowMat.dispose(); hitMat.dispose()
      stage.dispose()
    },
  }
}
