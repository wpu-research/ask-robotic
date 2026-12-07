// Seçilen parçalardan fotogerçekçiye yakın, tümüyle prosedürel bir quad kurar. Her parça adlandırılmış bir THREE.Group'tur:
// userData.part = kategori, userData.mount = bağlantı noktaları (parça yerel koordinatı). Montaj bağlantı noktalarına göre yapılır.
// Birim: metre, y yukarı, burun +x, sağ +z. Pervane sırası: [sağ ön, sol ön, sağ arka, sol arka] (QUAD_X_ROTOR ile uyumlu).
import * as THREE from 'three'
import { partById, type Selection } from '@/lib/drone/garaj'
import { Bucket, MM, INCH, cableGeo, hash, triCount } from './geo'
import { frameDims, frameMounts, buildFrame, type FrameDims, type Mount } from './frame'
import { buildMotor, buildProp } from './motor'
import { buildBattery, buildCamera, buildRx, buildRxAntenna, buildStack, buildVtx, buildVtxAntenna } from './electronics'
import type { Mats } from './mats'

export interface QuadModel {
  group: THREE.Group
  /** Pervane grupları: sağ ön, sol ön, sağ arka, sol arka. y ekseninde döndürülür. */ rotors: THREE.Group[]
  motorPos: THREE.Vector3[]
  /** Pervane diski dahil yarıçap (m). */ radius: number
  /** En alt nokta (m): zemin buraya konur. */ bottomY: number
  tris: number
  /** Dönüş hızı 0..1: bulanıklık diski ve kanat saydamlığı. */ setSpin(u: number): void
  parts: Record<string, THREE.Group>
  /** Parça başına üçgen sayısı (hata ayıklama / bütçe). */ partTris: Record<string, number>
}

const FRAME_ACCENT: Record<string, number> = { 'frame-3in-142': 0xec4899, 'frame-5in-225': 0xff6a00, 'frame-5in-210': 0x06b6d4, 'frame-7in-315': 0x84cc16, 'frame-x500': 0xf97316 }
const MOTOR_HEX: Record<string, number> = { 'motor-1404-3850': 0x8b5cf6, 'motor-2207-1750': 0xdc2626, 'motor-2306-2450': 0x2563eb, 'motor-2806-1300': 0xe0a014, 'motor-2216-920': 0x0ea5a0 }
export const PROP_HEX: Record<string, number> = { 'prop-3030': 0xf472b6, 'prop-5143': 0x7dd3fc, 'prop-5045-2': 0xfb923c, 'prop-7040': 0xa3e635, 'prop-1045': 0x94a3b8 }
const GROMMET = [0xff6a00, 0x22c55e, 0x38bdf8, 0xec4899, 0x1f2937]
const WIRE_COLORS = [0x15161a, 0x1c1e23, 0x15161a]
const CCW = [true, false, false, true]

/** Garajdan gelen yapı yokken uçuşta görünen varsayılan 5" FPV. */
export const DEFAULT_FLIGHT_BUILD: Selection = { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' }

const v3 = (a: [number, number, number]) => new THREE.Vector3(...a)
const at = (m: Record<string, Mount>, k: string) => v3(m[k].pos)

export function buildQuad(sel: Selection, mats: Mats): QuadModel {
  const frame = partById('frame', sel.frame), motor = partById('motor', sel.motor), esc = partById('esc', sel.esc)
  const prop = partById('prop', sel.prop), bat = partById('battery', sel.battery), fc = partById('fc', sel.fc)
  const rx = partById('rx', sel.rx), vtx = partById('vtx', sel.vtx)
  const low = mats.q === 'low'
  const stackMm = fc?.stack ?? esc?.stack ?? (frame?.stacks.includes(30.5) ? 30.5 : frame?.stacks[0] ?? 30.5)
  const accent = frame ? (FRAME_ACCENT[frame.id] ?? 0xff6a00) : 0xff6a00
  const root = new THREE.Group(); root.name = 'quad'
  const parts: Record<string, THREE.Group> = {}
  const add = (g: THREE.Group, key: string, p?: THREE.Vector3, rot?: [number, number, number]) => {
    if (p) g.position.copy(p)
    if (rot) g.rotation.set(...rot)
    root.add(g); parts[key] = g
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.castShadow || !(m.material as THREE.Material).transparent; m.receiveShadow = true } })
    return g
  }
  const batL = bat ? bat.dimsMm[0] * MM : 0
  const d: FrameDims = frameDims(frame, stackMm, batL)
  let fg: THREE.Group
  if (frame) fg = buildFrame(mats, frame, { stackMm, accent, batL, mountMm: motor ? (motor.statorDiaMm <= 16 ? 9 : motor.statorDiaMm >= 27 ? 19 : 16) : 16, lowDetail: low })
  else { fg = new THREE.Group(); fg.name = 'frame'; fg.userData.part = 'frame'; fg.userData.mount = frameMounts(d, 5) }
  const M = fg.userData.mount as Record<string, Mount>
  if (frame) add(fg, 'frame')
  const { bodyL: L, bodyW: W, tb, topY, tt } = d
  let bottomY = d.bottomY

  // yığın (ESC + FC)
  let stackG: THREE.Group | null = null
  const stackPos = at(M, 'stack')
  if (esc || fc) { stackG = buildStack(mats, esc, fc, stackMm, { grommet: GROMMET[hash(frame?.id ?? 'x') % GROMMET.length], low }); add(stackG, 'stack', stackPos) }
  const SM = stackG?.userData.mount as Record<string, { pos: [number, number, number] }> | undefined

  // motorlar + pervaneler
  const rotors: THREE.Group[] = [], motorPos: THREE.Vector3[] = []
  const armT = (fg.userData.armT as number | undefined) ?? d.ta
  let motorTpl: THREE.Group | null = null
  const propTops: number[] = []
  if (motor) motorTpl = buildMotor(mats, motor, { hex: MOTOR_HEX[motor.id] ?? 0xdc2626, armT, mountSpan: d.mountSpan, low })
  const mTop = motorTpl ? (motorTpl.userData.mount.prop.pos[1] as number) : 0.012
  const propTpl = prop ? [buildProp(mats, prop, { hex: PROP_HEX[prop.id] ?? 0x7dd3fc, ccw: true, low }), buildProp(mats, prop, { hex: PROP_HEX[prop.id] ?? 0x7dd3fc, ccw: false, low })] : null
  for (let i = 0; i < 4; i++) {
    const mp = at(M, `motor${i}`); motorPos.push(mp.clone())
    if (motorTpl) { const m = motorTpl.clone(true); m.name = `motor-${i}`; add(m, `motor-${i}`, mp) }
    if (propTpl) {
      const p = propTpl[CCW[i] ? 0 : 1].clone(true); p.name = `prop-${i}`
      p.userData.spin = CCW[i] ? 1 : -1
      p.position.set(mp.x, mp.y + mTop, mp.z)
      add(p, `prop-${i}`); rotors.push(p)
      propTops.push(mp.y + mTop)
    }
  }
  if (!propTpl) for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.copy(motorPos[i]); rotors.push(g) }

  // batarya
  let batG: THREE.Group | null = null
  const batPos = at(M, 'battery')
  if (bat) {
    batG = buildBattery(mats, bat, { strapDown: tt + 0.0035, plateW: W * 0.98, accent: '#' + accent.toString(16).padStart(6, '0'), low })
    add(batG, 'battery', batPos)
  }
  // kamera + VTX + antenler + alıcı
  let camG: THREE.Group | null = null, vtxG: THREE.Group | null = null, vAnt: THREE.Group | null = null, rxG: THREE.Group | null = null, rAnt: THREE.Group | null = null
  if (vtx) {
    camG = buildCamera(mats, vtx)
    add(camG, 'camera', at(M, 'camera'), M.camera.rot)
    vtxG = buildVtx(mats, vtx)
    const sz = (vtxG.userData.dims.sz as number) || 0
    if (sz > 0) {
      const space = L / 2 - d.stackB / 2 - 0.003
      if (space >= sz * 0.9) add(vtxG, 'vtx', new THREE.Vector3(-L / 2 + sz / 2 + 0.003, tb / 2 + 0.0035, 0))
      else { add(vtxG, 'vtx', new THREE.Vector3(-d.stackB / 2 - sz / 2 + 0.002, -tb / 2 - 0.004, 0), [Math.PI, 0, 0]); bottomY = Math.min(bottomY, -tb / 2 - 0.0095) }
    }
    vAnt = buildVtxAntenna(mats, vtx, accent, { len: frame ? Math.max(0.045, d.wb * 0.2) : 0.05 })
    add(vAnt, 'vtx-antenna', at(M, 'rear'))
  }
  if (rx) {
    rxG = buildRx(mats, rx, accent)
    const rl = (rxG.userData.dims.L as number)
    add(rxG, 'rx', new THREE.Vector3(L / 2 - 0.012 - rl / 2 + 0.002, tb / 2 + 0.0035, -(W / 2 - 0.0095)))
    rAnt = buildRxAntenna(mats, rx, accent)
    add(rAnt, 'rx-antenna', at(M, 'rearSide'))
  }

  // kablolar (TubeGeometry): dünya koordinatında, kök grup birimi
  root.updateMatrixWorld(true)
  const W3 = (g: THREE.Object3D, p: [number, number, number]) => g.localToWorld(v3(p))
  const cb = new Bucket(), cables = new THREE.Group(); cables.name = 'cables'; cables.userData.part = 'wiring'
  const wire = (pts: THREE.Vector3[], r: number, col: number, tub = 16, rad = 5) => cb.add(mats.wire(col), cableGeo(pts.map((p) => [p.x, p.y, p.z] as [number, number, number]), r, tub, rad))
  const wig = (a: THREE.Vector3, b: THREE.Vector3, k: number, amp = 0.0008): THREE.Vector3 => new THREE.Vector3().lerpVectors(a, b, k).add(new THREE.Vector3((Math.sin(k * 9) * amp), 0, Math.cos(k * 7) * amp))
  if (motorTpl && SM) {
    const Ro = (motorTpl.userData.dims.Ro as number)
    for (let i = 0; i < 4; i++) {
      const mp = motorPos[i], toC = new THREE.Vector3(-mp.x, 0, -mp.z).normalize()
      const sgn = mp.z >= 0 ? 1 : -1, fwd = mp.x >= 0 ? 1 : -1
      for (let j = 0; j < 3; j++) {
        const side = new THREE.Vector3(-toC.z, 0, toC.x).multiplyScalar((j - 1) * 0.0021)
        const S = mp.clone().addScaledVector(toC, Ro * 0.93).add(side); S.y = d.armTop + 0.0016
        const pad = SM[`motor${i}`].pos
        const E = new THREE.Vector3(stackPos.x + pad[0], stackPos.y + pad[1] + 0.0006, stackPos.z + sgn * d.stackB * (0.075 + 0.15 * j))
        const A = new THREE.Vector3().lerpVectors(S, E, 0.3).add(side.clone().multiplyScalar(0.6)); A.y = d.armTop + 0.0024
        const B = wig(S, E, 0.62); B.y = Math.max(d.armTop + 0.004, (S.y + E.y) / 2 + 0.002)
        const C = new THREE.Vector3(E.x + fwd * 0.004, E.y + 0.0035, E.z)
        wire([S, A, B, C, E], 0.0011, WIRE_COLORS[j], low ? 10 : 18, 5)
      }
    }
  }
  if (stackG && batG && SM) {
    const bm = batG.userData.mount as Record<string, { pos: [number, number, number] }>
    const X = W3(batG, bm.xt60.pos), bp = SM.bat?.pos
    if (bp) for (const [z, col] of [[0.0085, 0xc81f25], [-0.0085, 0x0e0f12]] as Array<[number, number]>) {
      const S = new THREE.Vector3(stackPos.x + bp[0], stackPos.y + bp[1], stackPos.z + z)
      const B = new THREE.Vector3(-L / 2 + 0.004, tb / 2 + 0.003, z * 0.7), C = new THREE.Vector3(-L / 2 - 0.012, tb / 2 + 0.003, z * 0.5)
      wire([S, new THREE.Vector3(S.x - 0.006, S.y + 0.0015, z), B, C, new THREE.Vector3(X.x + 0.004, X.y, z * 0.5)], 0.0019, col, 18, 6)
    }
  }
  if (camG && SM && (fc || esc)) {
    const cs = W3(camG, (camG.userData.mount as Record<string, { pos: [number, number, number] }>).cable.pos)
    const E0 = new THREE.Vector3(stackPos.x + SM.fcFront?.pos[0] - 0.0, stackPos.y + SM.fcFront?.pos[1], stackPos.z)
    ;[0xc81f25, 0x0e0f12, 0xf5c518].forEach((col, j) => {
      const z = (j - 1) * 0.0016, S = cs.clone().add(new THREE.Vector3(0, 0, z)), E = E0.clone().add(new THREE.Vector3(0, 0, z * 1.6))
      wire([S, new THREE.Vector3(S.x - 0.004, S.y + 0.0012, z * 1.5), wig(S, E, 0.55), new THREE.Vector3(E.x + 0.003, E.y + 0.002, E.z), E], 0.0006, col, 12, 4)
    })
  }
  if (vtxG && SM && (fc || esc)) {
    const sz = (vtxG.userData.dims.sz as number) || 0
    if (sz > 0) {
      const S0 = W3(vtxG, (vtxG.userData.mount as Record<string, { pos: [number, number, number] }>).wire.pos)
      ;[0xc81f25, 0x0e0f12, 0xf2f2ee].forEach((col, j) => {
        const z = (j - 1) * 0.0018, S = S0.clone().add(new THREE.Vector3(0, 0, z)), E = new THREE.Vector3(stackPos.x + SM.fcRear.pos[0], stackPos.y + SM.fcRear.pos[1], stackPos.z + z * 1.5)
        wire([S, new THREE.Vector3(S.x + 0.002, S.y + 0.003, z), wig(S, E, 0.6), E], 0.0006, col, 12, 4)
      })
      // u.fl koaksiyel → anten tabanı
      if (vAnt) {
        const U = W3(vtxG, (vtxG.userData.mount as Record<string, { pos: [number, number, number] }>).ufl.pos), A = W3(vAnt, [0, 0.0055, 0])
        wire([U, new THREE.Vector3(U.x - 0.004, U.y + 0.004, U.z), new THREE.Vector3((U.x + A.x) / 2, U.y + 0.012, (U.z + A.z) / 2), new THREE.Vector3(A.x + 0.002, A.y - 0.004, A.z), A], 0.0006, 0x1a1b1f, 18, 5)
      }
    }
  }
  if (rxG && rAnt) {
    const S = W3(rxG, (rxG.userData.mount as Record<string, { pos: [number, number, number] }>).feed.pos), A = W3(rAnt, [0, 0.003, 0])
    const sideZ = -W / 2 - 0.003
    wire([S, new THREE.Vector3(S.x - 0.006, S.y + 0.002, S.z - 0.004), new THREE.Vector3(S.x - 0.02, S.y + 0.004, sideZ), new THREE.Vector3(-L * 0.2, topY - 0.002, sideZ), new THREE.Vector3(-L / 2 + 0.002, topY + 0.004, A.z), A], 0.0007, 0x1a1b1f, 24, 5)
    if (SM && fc) {
      const S0 = W3(rxG, (rxG.userData.mount as Record<string, { pos: [number, number, number] }>).wire.pos)
      ;[0xc81f25, 0x0e0f12, 0xf2f2ee].forEach((col, j) => {
        const E = new THREE.Vector3(stackPos.x - 0.002 + j * 0.004, stackPos.y + SM.fcTop.pos[1] + 0.0006, stackPos.z - d.stackB / 2 + 0.002)
        const S2 = S0.clone().add(new THREE.Vector3(0, 0, (j - 1) * 0.0015))
        wire([S2, new THREE.Vector3(S2.x - 0.003, S2.y + 0.006, (S2.z + E.z) / 2), E], 0.0006, col, 12, 4)
      })
    }
  }
  cb.into(cables, { cast: true }); root.add(cables); parts.cables = cables

  const radius = Math.max(0.12, d.wb / 2 + (prop ? prop.diameterInch * INCH / 2 : 0.06))
  const blurs: THREE.Object3D[] = [], polys = new Set<THREE.Material>()
  rotors.forEach((r) => r.traverse((o) => { if (o.name === 'blur') blurs.push(o); const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).transparent && !blurs.includes(o)) polys.add(m.material as THREE.Material) }))
  const setSpin = (u: number) => {
    const k = Math.max(0, Math.min(1, u))
    for (const b of blurs) { (b as THREE.Mesh).visible = k > 0.06; ((b as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.4 * Math.min(1, k * 1.6) }
    for (const m of polys) if ((m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) (m as THREE.MeshPhysicalMaterial).opacity = 0.8 - 0.4 * k
  }
  root.userData.parts = Object.keys(parts)
  const partTris = Object.fromEntries(Object.entries(parts).map(([k, g]) => [k, triCount(g)]))
  return { group: root, rotors, motorPos, radius, bottomY, tris: triCount(root), setSpin, parts, partTris }
}
