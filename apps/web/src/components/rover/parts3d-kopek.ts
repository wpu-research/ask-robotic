// Robot köpeğin parçaları (mm): iki katlı gövde, yatık kalça servoları, uyluk + diz servosu + alt bacak, HC-SR04'lü baş
// ve gövde altına asılan buck regülatör.
import * as THREE from 'three'
import { DIM_KOPEK as D } from '@/lib/rover/kits/kopek-3d'
import * as K from './parts3d-kart'
import * as Mk from './parts3d-mek'
import { M, box, cyl, geo, mesh, plastic, roundHole, roundedOutline } from './parts3d-ortak'

export const PARTS_KOPEK = ['kopek-govde', 'kalca-servo', 'kalca-servo-ters', 'bacak-sol', 'bacak-sag', 'buck-alt', 'kopek-bas'] as const
export type KopekKind = (typeof PARTS_KOPEK)[number]

const KENAR = new THREE.LineBasicMaterial({ color: 0x9fb8c2 })
const PLASTIK = plastic(0xf0701c), KOYU = plastic(0x2b2f36)

/** XY'de çizilen, z'de `depth` kalınlığında (z 0'dan başlar), hafif pahlı levha. */
function levha(key: string, make: () => THREE.Shape, depth: number): THREE.BufferGeometry {
  return geo(key, () => new THREE.ExtrudeGeometry(make(), { depth: depth - 0.8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, 0.4))
}

function govde(g: THREE.Group) {
  const shape = geo('kopek-plaka', () => {
    const s = roundedOutline(D.len / 2, D.wid / 2, 12)
    for (const [x, z] of D.posts) s.holes.push(roundHole(x, z, 1.7))
    // kablo yarığı ve sıra delikler
    const slot = new THREE.Path()
    slot.moveTo(-16, 12); slot.lineTo(-16, 20); slot.lineTo(16, 20); slot.lineTo(16, 12); slot.closePath()
    s.holes.push(slot)
    for (const x of [-30, 30]) for (const z of [-34, 34]) s.holes.push(roundHole(x, z, 1.5))
    const e = new THREE.ExtrudeGeometry(s, { depth: D.thick, bevelEnabled: false, curveSegments: 8 })
    return e.rotateX(-Math.PI / 2).translate(0, -D.thick, 0)
  })
  const edges = geo('kopek-plaka-kenar', () => new THREE.EdgesGeometry(shape, 30))
  for (const y of [0, -D.thick - D.gap]) {
    mesh(g, shape, M.acrylic, [0, y, 0])
    const e = new THREE.LineSegments(edges, KENAR)
    e.position.y = y
    e.updateMatrix(); // `assemble` çizgileri kopyalar: konum korunur
    g.add(e)
  }
  for (const [x, z] of D.posts) {
    cyl(g, M.brass, 2.6, D.gap, [x, -D.thick - D.gap / 2, z], 'y', 6)
    for (const y of [0.7, -2 * D.thick - D.gap - 0.7]) cyl(g, M.silver, 2.5, 1.4, [x, y, z], 'y', 18)
  }
}

/** Yatık SG90: yerel başlangıç gövde tabanının ortasındaki mil ekseni, mil +z'ye. `s` +1: gövde -x'e, -1: +x'e uzanır. */
function yatikServo(g: THREE.Group, s: 1 | -1) {
  const b = new THREE.Group()
  Mk.sg90Body(b, null)
  // y (mil) → z; x → s·x (z ekseni etrafında yarım dönüş, ayna değil)
  b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(s, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -s, 0)))
  b.position.x = -5 * s
  g.add(b)
}

/** Gövde boyunca uzanan iki ucu yuvarlak kol (XY'de, a → b), isteğe bağlı hafifletme yarığı. */
function kolSekli(a: [number, number], b: [number, number], ra: number, rb: number, yarik: boolean): THREE.Shape {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.PI / 2
  const s = new THREE.Shape()
  s.absarc(a[0], a[1], ra, t + n, t - n, false)
  s.absarc(b[0], b[1], rb, t - n, t + n, false)
  s.closePath()
  if (yarik) {
    const at = (k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
    const p = new THREE.Path(), [c, d] = [at(0.32), at(0.68)]
    p.absarc(c[0], c[1], 2, t + n, t - n, false); p.absarc(d[0], d[1], 2, t - n, t + n, false); p.closePath()
    s.holes.push(p)
  }
  return s
}

/** Uyluk + diz servosu + alt bacak + kauçuk ayak. Yerel başlangıç: kalça ekseni, uyluğun iç yüzü; `s` +1 sağ (dış +z), -1 sol. */
function bacak(g: THREE.Group, s: 1 | -1) {
  const k: [number, number] = [...D.knee], f: [number, number] = [...D.foot]
  // XY levhası z 0..depth; sol bacakta dışa (−z) kaydırılır
  const at = (z: number, depth: number) => (s > 0 ? z : -z - depth)
  mesh(g, levha('kopek-uyluk', () => kolSekli([0, 0], k, 9, 9, true), 4), PLASTIK, [0, 0, at(0, 4)])
  mesh(g, levha('kopek-baldir', () => kolSekli(k, f, 8, 4.5, true), 4), KOYU, [0, 0, at(5, 4)])
  // kalça kornası ve iki mil vidası
  cyl(g, M.white, 6, 1, [0, 0, s * 4.5], 'z', 28)
  cyl(g, M.silver, 2.2, 1.2, [0, 0, s * 5.5], 'z', 16)
  cyl(g, M.silver, 2.4, 1.4, [k[0], k[1], s * 9.6], 'z', 16)
  // diz servosu uyluğun iç yüzünde, uyluk boyunca yatar; mili alt bacağı çevirir
  const servo = new THREE.Group()
  Mk.sg90Body(servo, null)
  const u = new THREE.Vector3(k[0], k[1], 0).normalize(), w = new THREE.Vector3(0, 0, s)
  servo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, w, new THREE.Vector3().crossVectors(u, w)))
  servo.position.set(k[0] - u.x * 5, k[1] - u.y * 5, -s * 23)
  g.add(servo)
  // flanş ile uyluk arasındaki ayırıcılar
  for (const d of [-14, 14]) cyl(g, M.brass, 2, 4.6, [servo.position.x + u.x * d, servo.position.y + u.y * d, -s * 2.3], 'z', 6)
  // kauçuk ayak
  cyl(g, M.rubber, D.footR, 9, [f[0], f[1], s * 7], 'z', 28)
  cyl(g, M.silver, 1.8, 9.6, [f[0], f[1], s * 7], 'z', 12)
}

/** Köpek başı: boyun braketi, gözleri HC-SR04 olan yüz, burun ve kulaklar. Yerel başlangıç gövdenin ön kenarının üstü. */
function bas(g: THREE.Group) {
  const x = 12, y = 14
  box(g, KOYU, [16, 2, 30], [0, 1, 0])
  for (const z of [-11, 11]) {
    box(g, KOYU, [4, 22, 4], [5, 12, z])
    cyl(g, M.silver, 2.4, 1.2, [-4, 2.6, z], 'y', 16)
  }
  const head = new THREE.Group()
  head.position.set(x, y, 0)
  K.hcsr04(head, false)
  // arka kabuk: yuvarlak köşeli kutu (z genişliği, y yüksekliği), derinliği -x'e
  mesh(head, geo('kopek-kafa', () => {
    const s = roundedOutline(26, 13.5, 6)
    return new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 3, curveSegments: 10 }).rotateY(-Math.PI / 2).translate(-3.8, 13, 0)
  }), PLASTIK)
  // burun: iki gözün arasında, ucu siyah
  box(head, PLASTIK, [13, 6.5, 8], [7.4, 6.2, 0])
  cyl(head, M.black, 2.6, 5.4, [14.4, 8.2, 0], 'z', 20)
  // kulaklar
  const ear = geo('kopek-kulak', () => {
    const s = new THREE.Shape()
    s.moveTo(-7, 0); s.lineTo(7, 0); s.quadraticCurveTo(5, 13, 0, 18); s.quadraticCurveTo(-6, 11, -7, 0)
    return new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 2 }).rotateY(-Math.PI / 2).translate(-8, 0, 0)
  })
  for (const s of [-1, 1]) mesh(head, ear, KOYU, [0, 26, s * 17]).rotation.x = s * 0.18
  g.add(head)
}

/** Gövde altına asılan buck modülü (yerel başlangıç plakanın alt yüzü), uzun kenarı z boyunca. */
function buckAlt(g: THREE.Group) {
  const b = new THREE.Group()
  K.buckModul(b)
  b.quaternion.setFromEuler(new THREE.Euler(Math.PI, Math.PI / 2, 0))
  g.add(b)
}

export const KOPEK_BUILDERS: Record<KopekKind, (g: THREE.Group) => void> = {
  'kopek-govde': govde,
  'kalca-servo': (g) => yatikServo(g, 1),
  'kalca-servo-ters': (g) => yatikServo(g, -1),
  'bacak-sol': (g) => bacak(g, -1),
  'bacak-sag': (g) => bacak(g, 1),
  'buck-alt': buckAlt,
  'kopek-bas': bas,
}
