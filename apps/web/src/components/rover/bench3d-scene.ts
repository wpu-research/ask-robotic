// 3B montaj tezgâhı sahnesi (yalnız istemcide, dinamik import): kesim matı, mata serili parçalar, rover'ın kurulduğu alan
// ve sürükle-bırak. Durum (hangi adım tamam, hangi yuva dolu) React'tan gelir; sahne yalnız çizer ve bırakma olayını bildirir.
// Sahne içi birim milimetre; kök grup 0,01 ölçekle sahne altyapısının (ışık, gölge, kamera) ölçeğine iner.
import * as THREE from 'three'
import { createP3Stage } from '@/components/ml/projeler/stage3d'
import { nearestSlot, openSlots } from '@/lib/rover/bench3d'
import type { RobotKit } from '@/lib/rover/kit'
import type { BenchSeat, KitBench3D } from '@/lib/rover/kit3d'
import { PART_MODELS, type PartModels } from './kit-models'
import { applyEnvironment } from './parts3d'

export interface BenchEvents {
  /** Parça `target` yuvasına bırakıldı (yakında yuva yoksa null). true dönerse parça oraya oturur, yoksa mata geri döner. */
  onDrop(piece: string, target: string | null): boolean
  /** Parçaya tıklandı (sürüklenmeden): incelenen adım. */
  onInspect(step: string | null): void
}

export interface BenchApi {
  /** Tamamlanan adımlar ve sıradaki adımda şimdiden dolu yuvalar. */
  sync(done: readonly string[], partial: readonly string[]): void
  setLocked(locked: boolean): void
  /** Bu adımın parçalarını çerçeveyle vurgular (null: vurgu yok). */
  highlight(step: string | null): void
  explode(on: boolean): void
  resetView(): void
  /** Parçanın ya da yuvanın tuvaldeki konumu (istemci pikseli); testler ve klavye yardımı için. */
  pointOf(id: string, what: 'piece' | 'seat'): { x: number; y: number }
  dispose(): void
}

const SCALE = 0.01

interface Piece {
  id: string
  seat: BenchSeat
  obj: THREE.Group
  pick: THREE.Mesh
  frame: THREE.LineSegments
  /** Oturduğu yuva; null ise matta. */
  at: string | null
  dragging: boolean
  /** Reddedilince kısa sallanma (saniye). */
  shake: number
}

function matTexture({ w, d }: KitBench3D['mat']): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w * 2; c.height = d * 2
  const g = c.getContext('2d')!
  g.fillStyle = '#2f6f57'; g.fillRect(0, 0, c.width, c.height)
  const m = 20 // kenar boşluğu (mm)
  g.lineWidth = 1
  for (let x = m; x <= w - m; x += 10) {
    g.strokeStyle = (x - m) % 50 === 0 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.16)'
    g.beginPath(); g.moveTo(x * 2, m * 2); g.lineTo(x * 2, (d - m) * 2); g.stroke()
  }
  for (let y = m; y <= d - m; y += 10) {
    g.strokeStyle = (y - m) % 50 === 0 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.16)'
    g.beginPath(); g.moveTo(m * 2, y * 2); g.lineTo((w - m) * 2, y * 2); g.stroke()
  }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3
  g.strokeRect(m * 2, m * 2, (w - 2 * m) * 2, (d - 2 * m) * 2)
  g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '18px ui-sans-serif, system-ui, sans-serif'; g.textAlign = 'center'
  for (let x = m + 50; x < w - m; x += 50) { g.fillText(String((x - m) / 10), x * 2, m * 2 - 8); g.fillText(String((x - m) / 10), x * 2, (d - m) * 2 + 24) }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Yuvanın robot çerçevesindeki dönüşümü (patlatılmış görünüm payıyla). */
function seatPose(bench: KitBench3D, seat: BenchSeat, exploded: boolean): { pos: THREE.Vector3; quat: THREE.Quaternion } {
  const pos = new THREE.Vector3(...seat.pos)
  if (exploded) pos.add(new THREE.Vector3(...bench.explode(seat)))
  return { pos, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, seat.rotY, 0)) }
}

function matPose(seat: BenchSeat): { pos: THREE.Vector3; quat: THREE.Quaternion } {
  return {
    pos: new THREE.Vector3(seat.mat[0], seat.matY, seat.mat[1]),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(seat.matRotX ?? 0, seat.matRotY, 0, 'YXZ')),
  }
}

function boxOf(b: PartModels['box'][string], pad = 0, minSize = 0) {
  const size = new THREE.Vector3(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2])
  const center = new THREE.Vector3((b.max[0] + b.min[0]) / 2, (b.max[1] + b.min[1]) / 2, (b.max[2] + b.min[2]) / 2)
  size.set(Math.max(size.x + pad, minSize), Math.max(size.y + pad, minSize), Math.max(size.z + pad, minSize))
  return { size, center }
}

export function mountBench(host: HTMLElement, ev: BenchEvents, kit: RobotKit): BenchApi {
  // çağıran `kit.three.assembly` varlığını denetler; modeller kit-models.ts'te aynı kit kimliğiyle kayıtlıdır
  const bench = kit.three!.assembly!
  const models = PART_MODELS[kit.id]!
  const { seats, mat: matSize, assemblyAt } = bench
  const slotIds = Object.keys(seats)
  const stepOrder = kit.assembly.order
  const slotsOf = (step: string) => kit.assembly.steps[step].slots
  const stage = createP3Stage(host, { background: 0xf3efe6, shadows: true })
  const { scene, camera, controls, renderer } = stage
  const disposeEnv = applyEnvironment(renderer, scene)
  const el = renderer.domElement
  controls.minDistance = 1.2
  controls.maxDistance = 14
  controls.enablePan = true
  // dar kutuda mat ve kurulum alanı birlikte görünsün diye kamera en-boy oranına göre uzaklaşır
  const home = () => { const f = Math.max(1, 1.6 / (Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight))); const k = f * Math.max(0.75, bench.mat.w / 820); stage.view([0, 5.6 * k, 6.0 * k], [0, 0, 0.3 * k]) }
  home()

  const root = new THREE.Group()
  root.scale.setScalar(SCALE)
  scene.add(root)

  // masa + kesim matı
  const table = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0xefe9dc, roughness: 1 }))
  table.rotation.x = -Math.PI / 2; table.position.y = -4; table.receiveShadow = true
  root.add(table)
  const grid = new THREE.GridHelper(6000, 60, 0xd9d0bd, 0xe4ddcd)
  grid.position.y = -3.8
  root.add(grid)
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(matSize.w, 3, matSize.d),
    [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i === 2 ? { map: matTexture(matSize), roughness: 0.9 } : { color: 0x25584a, roughness: 0.9 })),
  )
  mat.position.y = -1.5; mat.receiveShadow = true
  root.add(mat)

  // robotun kurulduğu grup
  const asm = new THREE.Group()
  asm.position.set(assemblyAt[0], bench.bodyLift([]), assemblyAt[1])
  root.add(asm)

  const frameMat = new THREE.LineBasicMaterial({ color: 0xff8a1f })
  const nextMat = new THREE.LineBasicMaterial({ color: 0x16a34a, transparent: true })
  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  const pieces = new Map<string, Piece>()
  for (const id of slotIds) {
    const seat = seats[id]
    const obj = models.build(seat.kind)
    const hit = boxOf(models.box[seat.kind], 6, 16)
    const pick = new THREE.Mesh(new THREE.BoxGeometry(hit.size.x, hit.size.y, hit.size.z), pickMat)
    pick.position.copy(hit.center)
    pick.userData.piece = id
    obj.add(pick)
    const fb = boxOf(models.box[seat.kind], 4)
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(fb.size.x, fb.size.y, fb.size.z)), frameMat)
    frame.position.copy(fb.center); frame.visible = false
    obj.add(frame)
    const mp = matPose(seat)
    obj.position.copy(mp.pos); obj.quaternion.copy(mp.quat)
    root.add(obj)
    pieces.set(id, { id, seat, obj, pick, frame, at: null, dragging: false, shake: 0 })
  }

  // hedef işaretleri: seçilen parçanın gideceği yer(ler) yeşil yanar
  const markMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false })
  const markHot = new THREE.MeshBasicMaterial({ color: 0x16a34a, transparent: true, opacity: 0.75, depthWrite: false, depthTest: false })
  const markEdge = new THREE.LineBasicMaterial({ color: 0x15803d, depthTest: false })
  const marks = new Map<string, THREE.Mesh>()
  for (const id of slotIds) {
    const seat = seats[id]
    const b = boxOf(models.box[seat.kind], 3, 10)
    const geo = new THREE.BoxGeometry(b.size.x, b.size.y, b.size.z)
    const m = new THREE.Mesh(geo, markMat)
    m.renderOrder = 5; m.userData.slot = id
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), markEdge)
    edge.renderOrder = 6; m.add(edge)
    const holder = new THREE.Group()
    holder.position.set(...seat.pos); holder.rotation.y = seat.rotY
    m.position.copy(b.center)
    holder.add(m); holder.visible = false
    asm.add(holder)
    marks.set(id, m)
  }

  let done: readonly string[] = [], partial: readonly string[] = [], locked = false, exploded = false, hi: string | null = null
  let drag: { piece: Piece; x: number; y: number; moved: boolean; hot: string | null; open: string[] } | null = null
  /** Seçili parça: gideceği yer yeşil yanar; sürüklenebilir ya da yeşil yere tıklanarak takılır. */
  let selected: Piece | null = null, shown: string[] = [], pulse = 0
  const nextStep = () => stepOrder.find((id) => !done.includes(id)) ?? null
  /** Parçanın şu an takılabileceği yuvalar (yalnız sıradaki adımın boş yuvaları; ayna parçalarda kendi tarafı). */
  const targetsOf = (p: Piece): string[] => (p.seat.step === nextStep() ? slotsOf(p.seat.step).filter((sl) => seats[sl].kind === p.seat.kind && (openSlots(done, partial, bench) as string[]).includes(sl)) : [])
  const select = (p: Piece | null) => { selected = p; shown = p ? targetsOf(p) : []; showMarks(shown, null) }
  const tryPlace = (p: Piece, slot: string) => { if (ev.onDrop(p.id, slot)) { seat(p, slot); select(null) } }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3()
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

  const setNdc = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    return r
  }
  const pieceAt = (e: PointerEvent): Piece | null => {
    setNdc(e)
    const hits = ray.intersectObjects([...pieces.values()].map((p) => p.pick), false)
    return hits.length ? pieces.get(hits[0].object.userData.piece as string) ?? null : null
  }
  const showMarks = (open: string[] | null, hot: string | null) => {
    for (const [id, m] of marks) {
      m.parent!.visible = !!open?.includes(id)
      m.material = id === hot ? markHot : markMat
    }
  }
  const screenPoints = (open: string[], rect: DOMRect) => open.map((slot) => {
    marks.get(slot)!.getWorldPosition(tmp).project(camera)
    return { slot, x: (tmp.x * 0.5 + 0.5) * rect.width, y: (-tmp.y * 0.5 + 0.5) * rect.height }
  })

  function down(e: PointerEvent) {
    if (e.button !== 0) return
    const p = pieceAt(e)
    // seçili parça varken yeşil hedefe tıklama: oraya tak
    if (selected && !locked && (!p || p.at !== null)) {
      const hit = ray.intersectObjects(shown.map((sl) => marks.get(sl)!), false)[0]
      if (hit) { tryPlace(selected, hit.object.userData.slot as string); return }
    }
    if (!p) return
    drag = { piece: p, x: e.clientX, y: e.clientY, moved: false, hot: null, open: [] }
    if (p.at !== null || locked) return
    ev.onInspect(p.seat.step)
    const t = targetsOf(p)
    if (!t.length) {
      // sırası gelmemiş parça: React "önce şunu tak" notunu gösterir; parça yerinde kalır
      ev.onDrop(p.id, slotsOf(p.seat.step)[0])
      p.shake = 0.35; select(null)
      drag.moved = true; drag.open = []; controls.enabled = false // bu hareket kamerayı döndürmesin
      return
    }
    select(p)
    drag.open = t
    controls.enabled = false
    try { el.setPointerCapture(e.pointerId) } catch { /* yapay olay: yakalama yok */ }
  }
  function move(e: PointerEvent) {
    if (!drag) { el.style.cursor = pieceAt(e) ? (locked ? 'pointer' : 'grab') : ''; return }
    const p = drag.piece
    if (!p.dragging && drag.moved) return // reddedilen parça: hareket yok sayılır
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
      drag.moved = true
      if (p.at !== null || locked) { drag = null; return } // oturmuş parça sürüklenmez: kamera döner
      p.dragging = true
      el.style.cursor = 'grabbing'
    }
    const rect = setNdc(e)
    // parça işaretçinin altında, matın üstünde süzülür
    dragPlane.constant = -bench.carryHeight * SCALE
    if (ray.ray.intersectPlane(dragPlane, tmp)) {
      root.worldToLocal(tmp)
      p.obj.position.lerp(tmp, 0.6)
    }
    drag.hot = nearestSlot(screenPoints(drag.open, rect), e.clientX - rect.left, e.clientY - rect.top, 130)
    showMarks(drag.open, drag.hot)
  }
  function up(e: PointerEvent) {
    if (!drag) return
    const d = drag
    drag = null
    controls.enabled = true
    try { if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId) } catch { /* yok say */ }
    el.style.cursor = ''
    const p = d.piece
    if (!d.moved) { if (p.at !== null || locked) ev.onInspect(p.seat.step); return } // tıklama: parça seçili kalır, hedef yanar
    if (!p.dragging) return
    p.dragging = false
    if (d.hot) tryPlace(p, d.hot)
    else showMarks(shown, null) // boşa bırakıldı: mata döner, seçili kalır
  }
  function seat(p: Piece, slot: string) {
    p.at = slot
    asm.attach(p.obj) // dünya dönüşümü korunur, sonra yuvaya süzülür
  }
  function unseat(p: Piece) {
    p.at = null
    root.attach(p.obj)
  }

  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)

  stage.onFrame = (dt) => {
    const k = 1 - Math.exp(-dt * 11)
    pulse += dt
    const wave = 0.5 + 0.5 * Math.sin(pulse * 5)
    markMat.opacity = 0.25 + 0.3 * wave
    nextMat.opacity = 0.45 + 0.55 * wave
    const nx = nextStep()
    const lift = bench.bodyLift(done) + (exploded ? 30 : 0)
    asm.position.y += (lift - asm.position.y) * k
    for (const p of pieces.values()) {
      if (p.dragging) continue
      const t = p.at ? seatPose(bench, seats[p.at], exploded) : matPose(p.seat)
      p.obj.position.lerp(t.pos, k)
      p.obj.quaternion.slerp(t.quat, k)
      p.frame.material = hi !== null && p.seat.step === hi ? frameMat : nextMat
      p.frame.visible = (hi !== null && p.seat.step === hi) || (!locked && p.at === null && p !== selected && p.seat.step === nx)
      if (p.shake > 0) { p.shake = Math.max(0, p.shake - dt); p.obj.position.x += Math.sin(p.shake * 60) * 3 * (p.shake / 0.35) }
    }
  }

  return {
    sync(d, part) {
      done = d; partial = part
      if (selected && (selected.at !== null || !targetsOf(selected).length)) select(null)
      else if (selected) select(selected)
      for (const step of new Set(slotIds.map((s) => seats[s].step))) {
        const slots = slotsOf(step)
        const mine = slots.map((s) => pieces.get(s)!)
        const want = d.includes(step) ? slots : slots.filter((s) => part.includes(s))
        for (const p of mine) if (p.at && !want.includes(p.at)) unseat(p)
        const taken = new Set(mine.map((p) => p.at).filter(Boolean))
        for (const s of want) {
          if (taken.has(s)) continue
          const free = mine.find((p) => p.at === null && p.id === s) ?? mine.find((p) => p.at === null && p.seat.kind === seats[s].kind) ?? mine.find((p) => p.at === null)
          if (free) { seat(free, s); taken.add(s) }
        }
      }
    },
    setLocked(l) { locked = l; if (l) select(null) },
    highlight(step) { hi = step },
    explode(on) { exploded = on },
    resetView: home,
    pointOf(id, what) {
      const r = el.getBoundingClientRect()
      const o = what === 'piece' ? pieces.get(id)!.pick : marks.get(id)!
      scene.updateMatrixWorld(true)
      o.getWorldPosition(tmp).project(camera)
      return { x: r.left + (tmp.x * 0.5 + 0.5) * r.width, y: r.top + (-tmp.y * 0.5 + 0.5) * r.height }
    },
    dispose() {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      disposeEnv()
      stage.dispose()
    },
  }
}
