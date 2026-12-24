// 3B montaj tezgâhı sahnesi (yalnız istemcide, dinamik import): kesim matı, mata serili parçalar, rover'ın kurulduğu alan
// ve sürükle-bırak. Durum (hangi adım tamam, hangi yuva dolu) React'tan gelir; sahne yalnız çizer ve bırakma olayını bildirir.
// Sahne içi birim milimetre; kök grup 0,01 ölçekle sahne altyapısının (ışık, gölge, kamera) ölçeğine iner.
import * as THREE from 'three'
import { createP3Stage } from '@/components/ml/projeler/stage3d'
import type { SlotId } from '@/lib/rover/assembly'
import type { AssemblyStepId } from '@/lib/rover/contract'
import { ASSEMBLY_AT, DIM, SEATS, SLOT_IDS, bodyLift, nearestSlot, openSlots, slotsOf, type Seat } from '@/lib/rover/bench3d'
import { PART_BOX, buildPart } from './parts3d'

export interface BenchEvents {
  /** Parça `target` yuvasına bırakıldı (yakında yuva yoksa null). true dönerse parça oraya oturur, yoksa mata geri döner. */
  onDrop(piece: SlotId, target: SlotId | null): boolean
  /** Parçaya tıklandı (sürüklenmeden): incelenen adım. */
  onInspect(step: AssemblyStepId | null): void
}

export interface BenchApi {
  /** Tamamlanan adımlar ve sıradaki adımda şimdiden dolu yuvalar. */
  sync(done: readonly string[], partial: readonly SlotId[]): void
  setLocked(locked: boolean): void
  /** Bu adımın parçalarını çerçeveyle vurgular (null: vurgu yok). */
  highlight(step: AssemblyStepId | null): void
  explode(on: boolean): void
  resetView(): void
  /** Parçanın ya da yuvanın tuvaldeki konumu (istemci pikseli); testler ve klavye yardımı için. */
  pointOf(id: SlotId, what: 'piece' | 'seat'): { x: number; y: number }
  dispose(): void
}

const SCALE = 0.01
const EXPLODE_UP = 70

interface Piece {
  id: SlotId
  seat: Seat
  obj: THREE.Group
  pick: THREE.Mesh
  frame: THREE.LineSegments
  /** Oturduğu yuva; null ise matta. */
  at: SlotId | null
  dragging: boolean
  /** Reddedilince kısa sallanma (saniye). */
  shake: number
}

function matTexture(): THREE.CanvasTexture {
  const { w, d } = DIM.mat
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

/** Yuvanın rover çerçevesindeki dönüşümü (patlatılmış görünüm payıyla). */
function seatPose(seat: Seat, exploded: boolean): { pos: THREE.Vector3; quat: THREE.Quaternion } {
  const pos = new THREE.Vector3(...seat.pos)
  if (exploded) {
    if (seat.pos[1] >= DIM.upperTop) pos.y += EXPLODE_UP + (seat.kind === 'deck-ust' ? 0 : 28)
    else if (seat.kind === 'teker') pos.z += Math.sign(seat.pos[2]) * 42
    else if (seat.pos[1] < 0) pos.y -= 14
    else if (seat.kind === 'ara-parca') pos.y += 22
    else if (seat.kind !== 'deck-alt') pos.y += 12
  }
  return { pos, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, seat.rotY, 0)) }
}

function matPose(seat: Seat): { pos: THREE.Vector3; quat: THREE.Quaternion } {
  return {
    pos: new THREE.Vector3(seat.mat[0], seat.matY, seat.mat[1]),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(seat.matRotX ?? 0, seat.matRotY, 0, 'YXZ')),
  }
}

function boxOf(kind: Seat['kind'], pad = 0, minSize = 0) {
  const b = PART_BOX[kind]
  const size = new THREE.Vector3(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2])
  const center = new THREE.Vector3((b.max[0] + b.min[0]) / 2, (b.max[1] + b.min[1]) / 2, (b.max[2] + b.min[2]) / 2)
  size.set(Math.max(size.x + pad, minSize), Math.max(size.y + pad, minSize), Math.max(size.z + pad, minSize))
  return { size, center }
}

export function mountBench(host: HTMLElement, ev: BenchEvents): BenchApi {
  const stage = createP3Stage(host, { background: 0xf3efe6, shadows: true })
  const { scene, camera, controls, renderer } = stage
  const el = renderer.domElement
  controls.minDistance = 1.2
  controls.maxDistance = 14
  controls.enablePan = true
  const home = () => stage.view([0.2, 5.6, 6.0], [0.2, 0, 0.3])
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
    new THREE.BoxGeometry(DIM.mat.w, 3, DIM.mat.d),
    [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i === 2 ? { map: matTexture(), roughness: 0.9 } : { color: 0x25584a, roughness: 0.9 })),
  )
  mat.position.y = -1.5; mat.receiveShadow = true
  root.add(mat)

  // rover'ın kurulduğu grup
  const asm = new THREE.Group()
  asm.position.set(ASSEMBLY_AT[0], bodyLift([]), ASSEMBLY_AT[1])
  root.add(asm)

  const frameMat = new THREE.LineBasicMaterial({ color: 0xff8a1f })
  const pickMat = new THREE.MeshBasicMaterial({ visible: false })
  const pieces = new Map<SlotId, Piece>()
  for (const id of SLOT_IDS) {
    const seat = SEATS[id]
    const obj = buildPart(seat.kind)
    const hit = boxOf(seat.kind, 6, 16)
    const pick = new THREE.Mesh(new THREE.BoxGeometry(hit.size.x, hit.size.y, hit.size.z), pickMat)
    pick.position.copy(hit.center)
    pick.userData.piece = id
    obj.add(pick)
    const fb = boxOf(seat.kind, 4)
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(fb.size.x, fb.size.y, fb.size.z)), frameMat)
    frame.position.copy(fb.center); frame.visible = false
    obj.add(frame)
    const mp = matPose(seat)
    obj.position.copy(mp.pos); obj.quaternion.copy(mp.quat)
    root.add(obj)
    pieces.set(id, { id, seat, obj, pick, frame, at: null, dragging: false, shake: 0 })
  }

  // yuva işaretleri (yalnız sürüklerken görünür; doğru/yanlış ayrımı yapmaz)
  const markMat = new THREE.MeshBasicMaterial({ color: 0x2f7cf6, transparent: true, opacity: 0.16, depthWrite: false })
  const markHot = new THREE.MeshBasicMaterial({ color: 0x2f7cf6, transparent: true, opacity: 0.5, depthWrite: false })
  const marks = new Map<SlotId, THREE.Mesh>()
  for (const id of SLOT_IDS) {
    const seat = SEATS[id]
    const b = boxOf(seat.kind, 2, 6)
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.size.x, b.size.y, b.size.z), markMat)
    const holder = new THREE.Group()
    holder.position.set(...seat.pos); holder.rotation.y = seat.rotY
    m.position.copy(b.center)
    holder.add(m); holder.visible = false
    asm.add(holder)
    marks.set(id, m)
  }

  let done: readonly string[] = [], partial: readonly SlotId[] = [], locked = false, exploded = false
  let drag: { piece: Piece; x: number; y: number; moved: boolean; hot: SlotId | null; open: SlotId[] } | null = null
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
    return hits.length ? pieces.get(hits[0].object.userData.piece as SlotId) ?? null : null
  }
  const showMarks = (open: SlotId[] | null, hot: SlotId | null) => {
    for (const [id, m] of marks) {
      m.parent!.visible = !!open?.includes(id)
      m.material = id === hot ? markHot : markMat
    }
  }
  const screenPoints = (open: SlotId[], rect: DOMRect) => open.map((slot) => {
    marks.get(slot)!.getWorldPosition(tmp).project(camera)
    return { slot, x: (tmp.x * 0.5 + 0.5) * rect.width, y: (-tmp.y * 0.5 + 0.5) * rect.height }
  })

  function down(e: PointerEvent) {
    if (e.button !== 0) return
    const p = pieceAt(e)
    if (!p) return
    drag = { piece: p, x: e.clientX, y: e.clientY, moved: false, hot: null, open: [] }
    if (p.at === null && !locked) { controls.enabled = false; try { el.setPointerCapture(e.pointerId) } catch { /* yapay olay: yakalama yok */ } }
  }
  function move(e: PointerEvent) {
    if (!drag) { el.style.cursor = pieceAt(e) ? (locked ? 'pointer' : 'grab') : ''; return }
    const p = drag.piece
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
      drag.moved = true
      if (p.at !== null || locked) { drag = null; return } // oturmuş parça sürüklenmez: kamera döner
      p.dragging = true
      drag.open = openSlots(done, partial)
      el.style.cursor = 'grabbing'
    }
    const rect = setNdc(e)
    // parça işaretçinin altında, matın üstünde süzülür
    dragPlane.constant = -(DIM.upperTop + 60) * SCALE
    if (ray.ray.intersectPlane(dragPlane, tmp)) {
      root.worldToLocal(tmp)
      p.obj.position.lerp(tmp, 0.6)
    }
    drag.hot = nearestSlot(screenPoints(drag.open, rect), e.clientX - rect.left, e.clientY - rect.top)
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
    if (!d.moved) { ev.onInspect(p.seat.step); return }
    p.dragging = false
    showMarks(null, null)
    if (ev.onDrop(p.id, d.hot) && d.hot) seat(p, d.hot)
    else if (d.hot) p.shake = 0.35
  }
  function seat(p: Piece, slot: SlotId) {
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
    const lift = bodyLift(done) + (exploded ? 30 : 0)
    asm.position.y += (lift - asm.position.y) * k
    for (const p of pieces.values()) {
      if (p.dragging) continue
      const t = p.at ? seatPose(SEATS[p.at], exploded) : matPose(p.seat)
      p.obj.position.lerp(t.pos, k)
      p.obj.quaternion.slerp(t.quat, k)
      if (p.shake > 0) { p.shake = Math.max(0, p.shake - dt); p.obj.position.x += Math.sin(p.shake * 60) * 3 * (p.shake / 0.35) }
    }
  }

  return {
    sync(d, part) {
      done = d; partial = part
      for (const step of new Set(SLOT_IDS.map((s) => SEATS[s].step))) {
        const slots = slotsOf(step)
        const mine = slots.map((s) => pieces.get(s)!)
        const want = d.includes(step) ? slots : slots.filter((s) => part.includes(s))
        for (const p of mine) if (p.at && !want.includes(p.at)) unseat(p)
        const taken = new Set(mine.map((p) => p.at).filter(Boolean))
        for (const s of want) {
          if (taken.has(s)) continue
          const free = mine.find((p) => p.at === null && p.id === s) ?? mine.find((p) => p.at === null)
          if (free) { seat(free, s); taken.add(s) }
        }
      }
    },
    setLocked(l) { locked = l },
    highlight(step) { for (const p of pieces.values()) p.frame.visible = step !== null && p.seat.step === step },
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
      stage.dispose()
    },
  }
}
