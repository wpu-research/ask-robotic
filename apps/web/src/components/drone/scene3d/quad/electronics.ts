// Elektronik: FC + 4in1 ESC (PCB), LiPo (etiketli), kamera, VTX + anten, alıcı + T anten, XT60.
import * as THREE from 'three'
import type { BatterySpec, EscSpec, FcSpec, RxSpec, VtxSpec } from '@/lib/drone/garaj'
import { Bucket, MM, cableGeo, hole, lathe, mulberry, planarUV, plate, rrect, roundBox, xf } from './geo'
import { stackBoard } from './frame'
import type { Mats } from './mats'

const TAU = Math.PI * 2
const tag = (g: THREE.Group, name: string, part: string) => { g.name = name; g.userData.part = part; return g }

function componentsEsc(mats: Mats, bk: Bucket, B: number, top: number, rnd: () => number) {
  const ic = mats.ic(), solder = mats.solder(), gold = mats.gold(), capM = mats.std(0x101114, { roughness: 0.35, metalness: 0.2 }, 'cap')
  // MOSFET'ler: 4 kenarda sıra
  const n = B > 0.03 ? 5 : 4
  for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * B * 0.62, a = side * Math.PI / 2
    const x = Math.cos(a) * B * 0.3 - Math.sin(a) * t, z = Math.sin(a) * B * 0.3 + Math.cos(a) * t
    bk.add(ic, new THREE.BoxGeometry(0.0052, 0.0013, 0.0062), xf(x, top + 0.00065, z, 0, a, 0))
  }
  bk.add(ic, new THREE.BoxGeometry(0.007, 0.0014, 0.007), xf(0, top + 0.0007, 0))
  for (let i = 0; i < 6; i++) bk.add(mats.std(0x7a5a2c, { roughness: 0.5 }, 'mlcc'), new THREE.BoxGeometry(0.0032, 0.0016, 0.0016), xf((rnd() - 0.5) * B * 0.5, top + 0.0008, (rnd() - 0.5) * B * 0.5, 0, rnd() * 3, 0))
  // büyük elektrolitik kondansatör (arka kenarda), üstü gümüş
  const cx = -B / 2 + 0.0058, cr = Math.min(0.0054, B * 0.16), ch = 0.0115
  bk.add(capM, new THREE.CylinderGeometry(cr, cr, ch, 20), xf(cx, top + ch / 2, 0))
  bk.add(mats.alu(0xb9bec6, 1), new THREE.CylinderGeometry(cr * 0.97, cr * 0.97, 0.0004, 20), xf(cx, top + ch + 0.0002, 0))
  bk.add(mats.std(0xd9d9d9, { roughness: 0.4, metalness: 0.5 }, 'capband'), new THREE.CylinderGeometry(cr * 1.01, cr * 1.01, ch * 0.14, 20), xf(cx, top + ch * 0.82, 0))
  // lehim pedleri + lehim topları (BAT ve motor çıkışları)
  for (const [x, z, w] of [[-B / 2 + 0.003, -0.0085, 0.006], [-B / 2 + 0.003, 0.0085, 0.006]] as Array<[number, number, number]>) {
    bk.add(gold, new THREE.BoxGeometry(w, 0.0003, 0.0068), xf(x, top + 0.00015, z))
    bk.add(solder, new THREE.SphereGeometry(0.0028, 10, 6), xf(x, top + 0.0008, z, 0, 0, 0, [1, 0.45, 1]))
  }
  // motor pedleri: iki kenarda (ön ve arka) üçerli
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * B * 0.15, x = sx * (B / 2 - 0.0025)
    bk.add(gold, new THREE.BoxGeometry(0.0045, 0.0003, 0.0035), xf(x, top + 0.00015, z))
    bk.add(solder, new THREE.SphereGeometry(0.0017, 8, 5), xf(x, top + 0.0007, z, 0, 0, 0, [1, 0.5, 1]))
  }
}

function componentsFc(mats: Mats, bk: Bucket, B: number, top: number, mcu: string, rnd: () => number) {
  const ic = mats.ic(), solder = mats.solder(), gold = mats.gold(), white = mats.white()
  const ms = mcu === 'H7' ? 0.0125 : mcu === 'F7' ? 0.0105 : 0.0085
  bk.add(ic, new THREE.BoxGeometry(ms, 0.0014, ms), xf(0.002, top + 0.0007, -0.002))
  bk.add(mats.std(0x6b6f76, { roughness: 0.6 }, 'dot'), new THREE.CylinderGeometry(0.0009, 0.0009, 0.0003, 8), xf(0.002 - ms * 0.35, top + 0.0015, -0.002 - ms * 0.35))
  bk.add(ic, new THREE.BoxGeometry(0.0032, 0.0009, 0.0032), xf(-0.008, top + 0.0005, 0.007))
  bk.add(ic, new THREE.BoxGeometry(0.0045, 0.0011, 0.0035), xf(0.009, top + 0.0006, 0.008))
  bk.add(mats.alu(0xc5c9d0, 1), new THREE.BoxGeometry(0.0028, 0.0009, 0.0022), xf(-0.007, top + 0.0005, -0.009)) // kristal
  // USB-C (ön kenar), JST-SH konektörler, SD yuvası
  bk.add(mats.alu(0xcfd3da, 1), new THREE.BoxGeometry(0.0085, 0.0032, 0.0075), xf(B / 2 - 0.0035, top + 0.0016, 0.0))
  bk.add(ic, new THREE.BoxGeometry(0.0052, 0.0012, 0.0045), xf(B / 2 - 0.0035, top + 0.0033, 0))
  for (let i = 0; i < 3; i++) bk.add(white, new THREE.BoxGeometry(0.0058, 0.0035, 0.0105), xf(-B / 2 + 0.004, top + 0.0018, (i - 1) * 0.0125))
  if (mcu === 'H7') bk.add(mats.alu(0xbfc4cb, 1), new THREE.BoxGeometry(0.0125, 0.0018, 0.0145), xf(-0.002, top + 0.0009, 0.0))
  // LED'ler
  bk.add(mats.std(0x22c55e, { emissive: new THREE.Color(0x22c55e), emissiveIntensity: 1.2 }, 'ledG'), new THREE.BoxGeometry(0.0016, 0.0006, 0.0008), xf(0.01, top + 0.0003, -0.01))
  bk.add(mats.std(0x3b82f6, { emissive: new THREE.Color(0x3b82f6), emissiveIntensity: 1.2 }, 'ledB'), new THREE.BoxGeometry(0.0016, 0.0006, 0.0008), xf(0.0125, top + 0.0003, -0.01))
  // kenar pedleri
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) {
    const x = (i - 3.5) * B * 0.1
    bk.add(gold, new THREE.BoxGeometry(0.0024, 0.0003, 0.0034), xf(x, top + 0.00015, sx * (B / 2 - 0.0022)))
    if (rnd() > 0.45) bk.add(solder, new THREE.SphereGeometry(0.0012, 8, 5), xf(x, top + 0.0006, sx * (B / 2 - 0.0022), 0, 0, 0, [1, 0.5, 1]))
  }
  for (let i = 0; i < 10; i++) bk.add(mats.std(0x2a2118, { roughness: 0.5 }, 'res'), new THREE.BoxGeometry(0.0016, 0.0005, 0.0008), xf((rnd() - 0.5) * B * 0.7, top + 0.00025, (rnd() - 0.5) * B * 0.7, 0, rnd() > 0.5 ? 0 : 1.57, 0))
}

/** FC + ESC: orijin alt plakanın üst yüzü. mount: kablo uçları. */
export function buildStack(mats: Mats, esc: EscSpec | null, fc: FcSpec | null, stackMm: number, o: { grommet: number; low?: boolean }): THREE.Group {
  const g = tag(new THREE.Group(), 'stack', 'stack'), B = stackBoard(stackMm), span = stackMm * MM
  const pcbT = 0.0016, gap = 0.0092, y0 = 0.0045
  const mount: Record<string, { pos: [number, number, number] }> = {}
  const bk = new Bucket(), gr = mats.rubber(o.grommet), steel = mats.steel()
  const board = (kind: string, mask: string, label: string, y: number) => {
    const s = rrect(B, B, 0.0035)
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) hole(s, a * span / 2, b * span / 2, 0.0016)
    const geo = plate(s, pcbT, 0.00015, 6); planarUV(geo, B, B)
    const m = new THREE.Mesh(geo, mats.pcb(kind, mask, B, span, label)); m.position.y = y + pcbT / 2; m.castShadow = true; m.receiveShadow = true
    g.add(m)
  }
  const yE = y0, yF = y0 + pcbT + gap
  const tops: number[] = []
  if (esc) {
    board('esc', '#16181c', `${esc.contA}A 4IN1`, yE)
    componentsEsc(mats, bk, B, yE + pcbT, mulberry(esc.contA * 31 + 7))
    mount.escTop = { pos: [0, yE + pcbT, 0] }
    tops.push(yE + pcbT)
  }
  if (fc) {
    const mask = fc.mcu === 'H7' ? '#171b2c' : fc.mcu === 'F7' ? '#0c5a34' : '#0e5f37'
    board('fc', mask, `${fc.mcu === 'F4' ? 'F405' : fc.mcu === 'F7' ? 'F722' : 'H743'} FC`, esc ? yF : yE)
    componentsFc(mats, bk, B, (esc ? yF : yE) + pcbT, fc.mcu, mulberry(fc.uarts * 17 + 3))
    mount.fcTop = { pos: [0, (esc ? yF : yE) + pcbT, 0] }
    tops.push((esc ? yF : yE) + pcbT)
  }
  const yTop = tops.length ? Math.max(...tops) : y0
  // grometler + saplama: dört deliğin hepsinde
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = a * span / 2, z = b * span / 2
    bk.add(steel, new THREE.CylinderGeometry(0.0015, 0.0015, yTop + 0.0045, 8), xf(x, (yTop + 0.0045) / 2, z))
    bk.add(mats.alu(0x8b9099, 0.9), new THREE.CylinderGeometry(0.0023, 0.0023, y0, 8), xf(x, y0 / 2, z)) // alt standoff
    const prof = (ya: number, yb: number): Array<[number, number]> => [[0.0016, ya], [0.0042, ya], [0.0042, ya + 0.0011], [0.0027, ya + 0.0014], [0.0027, yb - 0.0014], [0.0042, yb - 0.0011], [0.0042, yb], [0.0016, yb]]
    if (esc && fc) bk.add(gr, lathe(prof(yE + pcbT, yF), o.low ? 8 : 12), xf(x, 0, z))
    bk.add(gr, lathe([[0.0016, yTop], [0.0042, yTop], [0.0042, yTop + 0.0011], [0.0028, yTop + 0.0014], [0.0028, yTop + 0.003], [0.0016, yTop + 0.003]], o.low ? 8 : 12), xf(x, 0, z))
    bk.add(mats.std(0x1a1b1f, { roughness: 0.5 }, 'nylon'), new THREE.CylinderGeometry(0.0033, 0.0033, 0.0032, 6), xf(x, yTop + 0.0046, z))
    // alt grometler (ESC altı)
    bk.add(gr, lathe([[0.0016, 0.0], [0.0035, 0.0], [0.0035, 0.0008], [0.0023, 0.001], [0.0023, y0 - 0.001], [0.0038, y0 - 0.0008], [0.0038, y0], [0.0016, y0]], 10), xf(x, 0, z))
  }
  bk.into(g)
  const yw = esc ? yE + pcbT : yF + pcbT
  // kablo uçları: motor pedleri (ön/arka kenar), BAT pedi (arka), FC kenar pedleri
  mount.motor0 = { pos: [B / 2 - 0.0025, yw, B * 0.15 * 2.5] }
  mount.motor1 = { pos: [B / 2 - 0.0025, yw, -B * 0.15 * 2.5] }
  mount.motor2 = { pos: [-B / 2 + 0.0025, yw, B * 0.15 * 2.5] }
  mount.motor3 = { pos: [-B / 2 + 0.0025, yw, -B * 0.15 * 2.5] }
  mount.bat = { pos: [-B / 2 + 0.003, yw + 0.001, 0] }
  mount.fcFront = { pos: [B / 2 - 0.002, (esc ? yF : yE) + pcbT + 0.001, 0] }
  mount.fcRear = { pos: [-B / 2 + 0.004, (esc ? yF : yE) + pcbT + 0.001, 0.0] }
  g.userData.mount = mount
  g.userData.dims = { B, yTop, yE, yF }
  return g
}

/** Batarya: orijin alt yüz merkezi, uzun eksen x. Etiket üstte; XT60 + balans kablosu arka uçta; kayış. */
export function buildBattery(mats: Mats, b: BatterySpec, o: { strapDown: number; plateW: number; accent: string; low?: boolean }): THREE.Group {
  const g = tag(new THREE.Group(), 'battery', 'battery')
  const [L, W, H] = b.dimsMm.map((v) => v * MM) as [number, number, number]
  const bev = 0.0016
  const wrap = b.chem === 'Li-ion' ? 0x33425c : 0x171a21
  const bk = new Bucket()
  const body = plate(rrect(L - 2 * bev, W - 2 * bev, 0.003), H - 2 * bev, bev, 4)
  bk.add(mats.std(wrap, { roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 }, 'bat'), body, xf(0, H / 2, 0))
  bk.into(g)
  const label = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.6, Math.min(W * 0.86, L * 0.3)), mats.batteryLabel(`${b.cells}S ${b.mAh}mAh ${b.cRating}C`, `${(b.cells * (b.chem === 'Li-ion' ? 3.6 : 3.7)).toFixed(1)} V · ${(b.cells * 3.7 * b.mAh / 1000).toFixed(1)} Wh · ${b.chem}`, o.accent, b.chem === 'LiPo'))
  label.rotation.x = -Math.PI / 2; label.position.y = H + 0.0002; label.receiveShadow = true
  g.add(label)
  // kayış: pil + üst plakayı saran halka (iki adet)
  const sw = Math.max(W, o.plateW) + 0.003, sh = H + o.strapDown + 0.003, st = 0.0013, sd = 0.0105
  const outer = rrect(sw + 2 * st, sh + 2 * st, 0.004)
  const inner = new THREE.Path(); const ir = rrect(sw, sh, 0.003).getPoints(6); inner.setFromPoints(ir.reverse() as THREE.Vector2[]); outer.holes.push(inner)
  const sgeo = new THREE.ExtrudeGeometry(outer, { depth: sd, bevelEnabled: false, curveSegments: 5 })
  sgeo.rotateY(Math.PI / 2); sgeo.translate(-sd / 2, (H - o.strapDown) / 2, 0)
  const strap = mats.rubber(0x0e0f12), bk2 = new Bucket()
  for (const x of [-L * 0.36, L * 0.36]) {
    bk2.add(strap, sgeo, xf(x, 0, 0))
    bk2.add(mats.alu(0x9aa0aa, 1), new THREE.BoxGeometry(0.006, 0.0012, 0.012), xf(x, H + 0.0033, W * 0.2)) // tokalar
  }
  bk2.into(g)
  // arka uçta çıkışlar
  const wr = mats.wire(0xc81f25), wb = mats.wire(0x0e0f12)
  const yL = H * 0.55, xe = -L / 2, xt = -L / 2 - 0.062
  const bk3 = new Bucket()
  bk3.add(wr, cableGeo([[xe, yL, 0.004], [xe - 0.014, yL, 0.0055], [xe - 0.038, yL - 0.008, 0.004], [xt + 0.012, yL - 0.014, 0.0045]], 0.0019, 16, 6))
  bk3.add(wb, cableGeo([[xe, yL, -0.004], [xe - 0.014, yL, -0.0055], [xe - 0.038, yL - 0.008, -0.004], [xt + 0.012, yL - 0.014, -0.0045]], 0.0019, 16, 6))
  // XT60 (sarı, pahlı)
  const xs = new THREE.Shape(); const w = 0.0155, h = 0.008, c = 0.0022
  xs.moveTo(-w / 2, -h / 2 + c); xs.lineTo(-w / 2 + c, -h / 2); xs.lineTo(w / 2 - c, -h / 2); xs.lineTo(w / 2, -h / 2 + c); xs.lineTo(w / 2, h / 2); xs.lineTo(-w / 2, h / 2); xs.lineTo(-w / 2, -h / 2 + c)
  const xg = new THREE.ExtrudeGeometry(xs, { depth: 0.0165, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 1, curveSegments: 2 })
  xg.rotateY(-Math.PI / 2) // uzunluk x'e
  bk3.add(mats.std(0xf2c200, { roughness: 0.4, clearcoat: 0.4 }, 'xt60'), xg, xf(xt + 0.0165, yL - 0.014, 0))
  for (const z of [-0.0043, 0.0043]) bk3.add(mats.alu(0xd8b24a, 1), new THREE.CylinderGeometry(0.0017, 0.0017, 0.004, 8), xf(xt - 0.002 + 0.0, yL - 0.014, z, 0, 0, Math.PI / 2))
  // balans kablosu: hücre+1 ince tel + beyaz XH
  const n = b.cells + 1, cols = [0x0e0f12, 0xc81f25, 0xf2f2ee, 0xf5c518, 0x2f6fe0, 0x0e0f12, 0xc81f25]
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * 0.0009 + L * 0 + 0.0
    bk3.add(mats.wire(cols[i % cols.length]), cableGeo([[xe, 0.006, z + W * 0.3], [xe - 0.016, 0.004, z + W * 0.34], [xe - 0.034, 0.002, z + W * 0.36], [xe - 0.05, 0.0, z + W * 0.37]], 0.00055, 10, 4))
  }
  bk3.add(mats.white(), new THREE.BoxGeometry(0.0074, 0.006, n * 0.0025 + 0.002), xf(xe - 0.054, -0.0006, W * 0.37))
  bk3.into(g)
  g.userData.mount = { xt60: { pos: [xt + 0.0165, yL - 0.014, 0] }, lead: { pos: [xe - 0.004, yL, 0] } }
  g.userData.dims = { L, W, H }
  return g
}

/** Kamera: orijin gövde merkezi; lens +x'e bakar. */
export function buildCamera(mats: Mats, v: VtxSpec): THREE.Group {
  const g = tag(new THREE.Group(), 'camera', 'vtx')
  const big = v.system === 'dji' || v.system === 'walksnail'
  const aio = v.id === 'vtx-analog-aio'
  const s = big ? 1.45 : aio ? 1 : 1.0, bk = new Bucket()
  const w = 0.0185 * s, hgt = 0.0185 * s, d = 0.016 * s
  const body = mats.std(0x15171b, { roughness: 0.42, metalness: 0.25, clearcoat: 0.3 }, 'cambody')
  bk.add(body, roundBox(d, hgt, w, 0.002, 0.0006), xf(0, 0, 0))
  bk.into(g)
  const barrelR = 0.0065 * s, barrelL = 0.0075 * s
  const alu = mats.alu(big ? 0x2a2c31 : 0x4a4e57, 0.9)
  const barrel = new THREE.Mesh(lathe([[0.0048 * s, 0], [barrelR, 0], [barrelR, barrelL], [barrelR * 0.88, barrelL + 0.001], [barrelR * 0.8, barrelL + 0.001], [0.0044 * s, barrelL - 0.0011], [0.0044 * s, 0]], 24), alu)
  barrel.rotation.z = -Math.PI / 2; barrel.position.x = d / 2
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.0043 * s, 20, 10, 0, TAU, 0, Math.PI / 2), mats.glass())
  glass.rotation.z = -Math.PI / 2; glass.position.x = d / 2 + barrelL - 0.0012; glass.scale.set(0.5, 1, 1)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(barrelR * 0.98, 0.0005, 6, 24), mats.std(big ? 0xc81f25 : 0x2e3036, { roughness: 0.4, metalness: 0.8 }, 'camring'))
  ring.rotation.y = Math.PI / 2; ring.position.x = d / 2 + 0.0012
  for (const m of [barrel, glass, ring]) { m.castShadow = true; g.add(m) }
  // arka: devre kartı + konnektör
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.0012, hgt * 0.92, w * 0.92), mats.std(0x0f3f2a, { roughness: 0.5 }, 'campcb'))
  pcb.position.x = -d / 2 - 0.0006; g.add(pcb)
  const pins = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0025, 0.007), mats.white()); pins.position.set(-d / 2 - 0.002, -hgt * 0.3, 0); g.add(pins)
  g.userData.mount = { cable: { pos: [-d / 2 - 0.004, -hgt * 0.3, 0] } }
  g.userData.dims = { d, w, hgt }
  return g
}

/** VTX kartı (orijin merkez, alt yüz y=0). u.fl soketi arkada. AIO'da yalnız küçük kart çizilir. */
export function buildVtx(mats: Mats, v: VtxSpec): THREE.Group {
  const g = tag(new THREE.Group(), 'vtx', 'vtx')
  const bk = new Bucket()
  const digital = v.system !== 'analog'
  const aio = v.id === 'vtx-analog-aio'
  const sz = aio ? 0 : digital ? 0.0295 : 0.0255
  if (sz > 0) {
    const mask = v.system === 'dji' ? '#15181d' : v.system === 'walksnail' ? '#101a2e' : v.system === 'hdzero' ? '#16301f' : '#14181d'
    const geo = plate(rrect(sz, sz, 0.0025), 0.0016, 0.00015, 4); planarUV(geo, sz, sz)
    const m = new THREE.Mesh(geo, mats.pcb('vtx', mask, sz, 0.0, v.system === 'analog' ? '5.8G VTX' : v.system.toUpperCase())); m.position.y = 0.0008; g.add(m)
    // metal kalkan (RF) ve ısı emici
    bk.add(mats.alu(0xb4b9c2, 1), roundBox(sz * 0.6, 0.0022, sz * 0.5, 0.001, 0.0003), xf(-sz * 0.05, 0.0027, 0))
    if (digital) {
      const hs = mats.alu(v.system === 'dji' ? 0x1f2024 : 0x2b2f38, 0.85)
      bk.add(hs, roundBox(sz * 0.9, 0.0028, sz * 0.9, 0.002, 0.0004), xf(0, 0.0036, 0))
      for (let i = -3; i <= 3; i++) bk.add(hs, new THREE.BoxGeometry(sz * 0.86, 0.0045, 0.0009), xf(0, 0.0076, i * sz * 0.13))
    }
    bk.add(mats.gold(), new THREE.CylinderGeometry(0.0016, 0.0016, 0.0016, 10), xf(-sz / 2 + 0.0022, 0.0022, sz * 0.3)) // u.fl soketi
    bk.add(mats.alu(0xb4b9c2, 1), new THREE.CylinderGeometry(0.0013, 0.0013, 0.0016, 10), xf(-sz / 2 + 0.0022, 0.0034, sz * 0.3))
    for (let i = 0; i < 4; i++) bk.add(mats.gold(), new THREE.BoxGeometry(0.0028, 0.0003, 0.0022), xf(sz / 2 - 0.0016, 0.0017, (i - 1.5) * 0.0042))
  }
  bk.into(g)
  g.userData.mount = { ufl: { pos: [-sz / 2 + 0.0022, 0.0036, sz * 0.3] }, wire: { pos: [sz / 2 - 0.0016, 0.0019, 0] } }
  g.userData.dims = { sz }
  return g
}

/** Dairesel polarize (lolipop / üç yapraklı) anten: orijin tutucu tabanı, yukarı. */
export function buildVtxAntenna(mats: Mats, v: VtxSpec, accent: number, o: { len?: number } = {}): THREE.Group {
  const g = tag(new THREE.Group(), 'vtx-antenna', 'vtx'), bk = new Bucket()
  const len = o.len ?? 0.052
  const sleeve = mats.wire(0x1a1b1f), tip = mats.std(v.system === 'analog' ? 0xe5e7eb : 0xf4f4f0, { roughness: 0.35, clearcoat: 0.6 }, 'tipw')
  bk.add(mats.tpu(accent), roundBox(0.011, 0.0055, 0.011, 0.002, 0.0004), xf(0, 0.00275, 0))
  bk.add(sleeve, new THREE.CylinderGeometry(0.0014, 0.0014, len, 10), xf(0, 0.0055 + len / 2, 0))
  bk.add(mats.alu(0xc5c9d0, 1), new THREE.CylinderGeometry(0.0023, 0.0023, 0.0045, 10), xf(0, 0.0055 + 0.002, 0)) // SMA gövde
  // üç yapraklı (cloverleaf) kafa: üç diskimsi yaprak, birbirine 120° dönük, hafif eğimli
  const yh = 0.0055 + len + 0.002
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3
    const leaf = new THREE.SphereGeometry(0.0046, 14, 8); leaf.scale(1, 0.18, 0.62)
    bk.add(tip, leaf, xf(Math.cos(a) * 0.0042, yh, Math.sin(a) * 0.0042, 0, -a, 0.15))
  }
  bk.add(sleeve, new THREE.CylinderGeometry(0.0021, 0.0021, 0.005, 10), xf(0, yh - 0.002, 0))
  bk.into(g)
  g.userData.mount = { base: { pos: [0, 0.0055, 0] }, feed: { pos: [0, 0.0055, 0] } }
  g.userData.height = yh + 0.005
  return g
}

/** Alıcı (ELRS nano / R-XSR) + T anten. Orijin kart merkezi, alt yüz y=0. */
export function buildRx(mats: Mats, r: RxSpec, accent: number): THREE.Group {
  const g = tag(new THREE.Group(), 'rx', 'rx'), bk = new Bucket()
  const elrs = r.protocol === 'CRSF' && !/Crossfire/i.test(r.name)
  const L = elrs ? 0.0155 : 0.0195, W = elrs ? 0.011 : 0.0125
  if (r.id === 'rx-sbus') {
    bk.add(mats.std(0x1a1c20, { roughness: 0.45, metalness: 0.1, clearcoat: 0.3 }, 'rxbox'), roundBox(L, 0.0055, W, 0.0015, 0.0005), xf(0, 0.00275, 0))
    bk.add(mats.alu(0xcfd3da, 1), new THREE.BoxGeometry(0.004, 0.0012, 0.003), xf(-L / 2 + 0.003, 0.0058, 0))
  } else {
    const geo = plate(rrect(L, W, 0.0015), 0.0012, 0.0001, 3); planarUV(geo, L, W)
    const m = new THREE.Mesh(geo, mats.pcb('rx', elrs ? '#14181f' : '#101820', Math.max(L, W), 0, r.band.startsWith('2.4') ? 'ELRS 2.4' : 'RX')); m.position.y = 0.0006; g.add(m)
    bk.add(mats.ic(), new THREE.BoxGeometry(0.0048, 0.0011, 0.0048), xf(0.0008, 0.0017, 0))
    bk.add(mats.std(0xbfa670, { roughness: 0.4, metalness: 0.3 }, 'ceramic'), new THREE.BoxGeometry(0.0032, 0.0009, 0.0016), xf(L / 2 - 0.003, 0.0017, -W / 2 + 0.002))
    for (let i = 0; i < 4; i++) bk.add(mats.gold(), new THREE.BoxGeometry(0.0016, 0.0003, 0.0016), xf(-L / 2 + 0.0015, 0.0013, (i - 1.5) * 0.0024))
    bk.add(mats.std(0x7a3b2f, { roughness: 0.6, transparent: true, opacity: 0.55 }, 'shrink'), roundBox(L * 0.8, 0.0042, W * 0.9, 0.002, 0.0006), xf(0.0004, 0.0033, 0)) // ısıl büzme
  }
  bk.into(g)
  g.userData.mount = { feed: { pos: [-L / 2, 0.003, 0] }, wire: { pos: [-L / 2 + 0.0015, 0.0014, 0] } }
  g.userData.dims = { L, W }
  void accent
  return g
}

/** T anten: orijin tutucu tabanı; dikey koaksiyel + üstte yatay dipol. */
export function buildRxAntenna(mats: Mats, r: RxSpec, accent: number): THREE.Group {
  const g = tag(new THREE.Group(), 'rx-antenna', 'rx'), bk = new Bucket()
  const low = !r.band.startsWith('2.4'), bar = low ? 0.085 : 0.031, h = low ? 0.032 : 0.026
  bk.add(mats.tpu(accent), roundBox(0.008, 0.006, 0.008, 0.0015, 0.0004), xf(0, 0.003, 0))
  const sleeve = mats.wire(0x1a1b1f), white = mats.std(0xf4f4f0, { roughness: 0.4, clearcoat: 0.4 }, 'tipw')
  bk.add(sleeve, new THREE.CylinderGeometry(0.0009, 0.0009, h, 8), xf(0, 0.006 + h / 2, 0))
  const barG = new THREE.CylinderGeometry(0.0015, 0.0015, bar, 10); barG.rotateX(Math.PI / 2)
  bk.add(white, barG, xf(0, 0.006 + h, 0))
  bk.add(mats.alu(0xc5c9d0, 1), new THREE.CylinderGeometry(0.0019, 0.0019, 0.0035, 10), xf(0, 0.006 + h, 0))
  bk.into(g)
  g.userData.mount = { feed: { pos: [0, 0.003, 0] } }
  return g
}
