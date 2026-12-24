// Arenadaki rover: mekanik adımda kurulan kitin tam kurulu hali (parça modelleri `parts3d`, yerleri kitin montaj verisindeki yuvalar).
// Parçalar mm, sahne metre. +x ön, +z sağ (arenada theta = 0 → +X, sol = -Z): ek dönüş gerekmez. Yalnız görüntü.
import * as THREE from 'three'
import type { PartKind } from '@/lib/rover/bench3d'
import type { KitBench3D } from '@/lib/rover/kit3d'
import { ROVER_BENCH } from '@/lib/rover/kits/rover-3d'
import { mesh, std } from '../three/core'
import type { MobileModel } from '../three/models'
import { buildPart } from './parts3d'

/** Gerçek kit (teker izi 186 mm, burun 132 mm) fizik gövdesinden büyük; bu ölçekle ayak izi 0,10 m yarıçapa sığar. */
export const ROVER_KIT_SCALE = 0.675
/** mm → arena metresi. */
const K = ROVER_KIT_SCALE / 1000
/** Benzetimde ultrasonik ışının başladığı nokta: merkezin 6 cm önü (packages/sim/src/robot.ts). */
const US_ORIGIN_X = 0.06
/** Servo milinin parça içindeki x'i ve bu yüksekliğin üstündeki her şey servoyla döner (mm). */
const SHAFT_X = 5
const HEAD_FROM_Y = 26
/** Sensör gözlerinin parça içindeki yüksekliği (mm). */
const EYE_Y = 42

export interface RoverKitModel extends MobileModel {
  /** Arka tekerler: `wheelL`/`wheelR` (ön) ile aynı açıda döndürülür. */
  rearL: THREE.Group
  rearR: THREE.Group
  /** Görsel teker küçük olduğu için zeminde kaymasın diye teker açısı çarpanı. */
  spin: number
  /** Mesafe ışınının `servoHead` içindeki başlangıç x'i (m). */
  rayX: number
}

export interface RoverKitOptions {
  ultrasonic: boolean
  /** Benzetimin okuduğu çizgi sensörü noktaları (gövde çerçevesi, m). */
  lineSensors: ReadonlyArray<{ x: number; y: number }>
  bumpers: boolean
}

export function makeRoverKit(o: RoverKitOptions, bench: KitBench3D = ROVER_BENCH): RoverKitModel {
  const group = new THREE.Group()
  group.name = 'rover-kit'
  const lift = bench.bodyLift(['tekerler'])
  const wheels: Partial<Record<string, THREE.Group>> = {}
  let servoHead: THREE.Group | undefined
  let pivotX = 0

  for (const [id, seat] of Object.entries(bench.seats)) {
    const part = buildPart(seat.kind as PartKind)
    // kenar çizgileri tıklama/sürükleme ışınına takılmasın (çizgi eşiği dünya biriminde 1 m)
    part.traverse((c) => { if ((c as THREE.LineSegments).isLineSegments) c.raycast = () => {} })
    const holder = new THREE.Group()
    holder.name = id
    holder.position.set(seat.pos[0] * K, (seat.pos[1] + lift) * K, seat.pos[2] * K)
    holder.rotation.y = seat.rotY
    part.scale.setScalar(K)
    if (seat.kind === 'teker') {
      // teker kendi mili etrafında döneceği için doğrudan gruba konur
      part.position.copy(holder.position)
      part.name = id
      wheels[id] = part
      group.add(part)
      continue
    }
    holder.add(part)
    group.add(holder)
    if (seat.kind !== 'servo-mesafe') continue
    // gövde sabit kalır; kol, braket ve HC-SR04 mil ekseninde dönen başlığa taşınır
    // yükseklik parçanın kendi çerçevesinde (mm) ölçülür
    const solo = buildPart(seat.kind as PartKind)
    solo.updateMatrixWorld(true)
    const high = solo.children.map((c) => new THREE.Box3().setFromObject(c).getCenter(new THREE.Vector3()).y > HEAD_FROM_Y)
    const moving = part.children.filter((_, i) => high[i])
    // ışın başlığın 1 cm üstünden çizilir (arena-3d): başlığın kökü gözlerin 1 cm altında
    const originY = EYE_Y - 0.01 / K
    pivotX = (seat.pos[0] + SHAFT_X) * K
    const head = new THREE.Group()
    head.name = 'servo-head'
    head.position.set(pivotX, (seat.pos[1] + lift + originY) * K, seat.pos[2] * K)
    const headParts = new THREE.Group()
    headParts.scale.setScalar(K)
    headParts.position.set(-SHAFT_X * K, -originY * K, 0)
    headParts.add(...moving)
    head.add(headParts)
    group.add(head)
    if (o.ultrasonic) servoHead = head
  }

  const lineDots = o.lineSensors.map((s) => mesh(new THREE.BoxGeometry(0.007, 0.004, 0.007), std(0x64748b, { emissive: new THREE.Color(0x000000), emissiveIntensity: 2 }), [s.x, 0.004, -s.y]))
  if (lineDots.length) group.add(...lineDots)
  let bumpers: [THREE.Mesh, THREE.Mesh] | undefined
  if (o.bumpers) {
    // sol, sağ: alt katın ön kenarında iki şerit (basılınca turuncu)
    bumpers = [-1, 1].map((s) => mesh(new THREE.BoxGeometry(0.004, 0.008, 0.02), std(0x94a3b8), [125 * K + 0.002, (lift - 1.5) * K, s * 0.019])) as [THREE.Mesh, THREE.Mesh]
    group.add(...bumpers)
  }

  return {
    group,
    wheelL: wheels['teker-sol-on']!, wheelR: wheels['teker-sag-on']!,
    rearL: wheels['teker-sol-arka']!, rearR: wheels['teker-sag-arka']!,
    servoHead, lineDots, bumpers,
    spin: 1 / ROVER_KIT_SCALE,
    rayX: US_ORIGIN_X - pivotX,
  }
}
