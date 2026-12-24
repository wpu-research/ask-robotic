// Elektronik kartlar ve küçük elemanlar, gerçek ölçüleriyle (mm). +x ileri, +y yukarı, +z sağ; y=0 oturma yüzeyi.
// Pin/klemens/bacak yerleri lib/rover/wiring3d PIN_MM'den gelir: elektronik sahnesindeki hedeflerle birebir aynı.
import * as THREE from 'three'
import { PCA_CH, PIN_MM } from '@/lib/rover/wiring3d'
import { M, box, capacitor, chip, cyl, dome, geo, lead, mesh, pcb, pins, plastic, plate, rod, silk, smd, socket, std, trimpot, type Silk } from './parts3d-ortak'

const xz = (type: 'irobstacle' | 'l298n', names: string[]): Array<[number, number]> =>
  names.map((n) => [PIN_MM[type]![n][0], PIN_MM[type]![n][2]])

/** PCB altındaki küçük ayaklar. */
function feet(g: THREE.Group, dx: number, dz: number, h: number) {
  for (const x of [-dx, dx]) for (const z of [-dz, dz]) cyl(g, M.white, 1.6, h, [x, h / 2, z], 'y', 12)
}

/** Delik çevresindeki metal halka. */
const ringAt = (s: Silk, x: number, z: number, r = 2.6) => { s.circle(x, z, r, '#c9ced6', true); s.circle(x, z, r * 0.55, '#2a2d31', true) }

// ---------- Arduino UNO R3 (68,6 × 53,4) ----------
const UNO_HOLES: Array<[number, number]> = [[-20.3, -24.1], [-19, 24.1], [31.8, -8.9], [31.8, 19]]

function unoSilk(s: Silk) {
  // bakır yollar
  for (let i = 0; i < 8; i++) {
    const x = -4 + i * 3.6
    s.line([[x, -21], [x, -14 + i], [x + 5, -9 + i], [x + 5, 0]], 0.35)
    s.line([[x + 2, 21], [x + 2, 16], [x - 3, 11]], 0.35)
  }
  for (const [x, z] of UNO_HOLES) ringAt(s, x, z, 2.4)
  // pin adları (başlığın iç yanında, gerçek karttaki gibi yana yatık)
  const label = (name: string, x: number, z: number) => s.text(name, x, z, 1.75, -Math.PI / 2)
  const digital: Record<string, string> = { GND3: 'GND', D11: '~11', D10: '~10', D9: '~9', D6: '~6', D5: '~5', D3: '~3', D1: 'TX→1', D0: 'RX←0' }
  for (const [name, [x, , z]] of Object.entries(PIN_MM.uno!)) {
    if (z < 0) label(digital[name] ?? name.slice(1), x, -20.3)
    else label(name.startsWith('GND') ? 'GND' : name, x, 20.3)
  }
  for (const [n, x] of [['AREF', -10.41], ['SDA', -12.95], ['SCL', -15.49]] as const) label(n, x, -20.3)
  for (const [n, x] of [['IOREF', -3.81], ['RESET', -1.27]] as const) label(n, x, 20.3)
  s.text('DIGITAL (PWM~)', 10, -15.8, 2.2)
  s.text('POWER', 4, 16, 2.2); s.line([[-7, 17.6], [12.5, 17.6]], 0.25, '#eef3f6')
  s.text('ANALOG IN', 23, 16, 2.2); s.line([[15.5, 17.6], [31, 17.6]], 0.25, '#eef3f6')
  s.text('UNO', 13, -8.2, 6.6); s.rect(24.5, -8.6, 7, 5); s.text('R3', 24.5, -8.6, 3.2)
  for (const [n, z] of [['L', -12.6], ['TX', -8.2], ['RX', -5.6]] as const) s.text(n, -5.6, z, 1.7)
  s.text('ON', 22, -1.8, 1.8)
  s.text('RESET', -26, -16.6, 1.7); s.text('ICSP', 29.5, -4.2, 1.6); s.text('16.000', -5.5, 3.4, 1.5)
}

export function uno(g: THREE.Group) {
  plate(g, pcb(0x0d6f7c), 68.6, 53.4, 1.6, 1.6, 5.6)
  silk(g, 'uno', 68.2, 53, 5.63, 0x0e7c8a, unoSilk)
  feet(g, 28, 20, 4)
  // USB-B soketi: metal kılıf, ağzı -x'te, içinde beyaz dil
  box(g, M.silver, [16, 11, 12], [-30.4, 11.1, -12.7])
  box(g, M.black, [0.3, 8, 9], [-38.45, 11.3, -12.7])
  box(g, M.white, [0.5, 3.2, 5.6], [-38.5, 11.2, -12.7])
  for (const z of [-15.5, -9.9]) box(g, M.steel, [7, 0.2, 1.6], [-29, 16.65, z])
  // güç jakı
  box(g, M.black, [14, 11, 9], [-31, 11.1, 17])
  cyl(g, std(0x030304, 1), 3.2, 0.3, [-38.1, 11.8, 17], 'x')
  cyl(g, M.silver, 1, 1, [-38.1, 11.8, 17], 'x', 12)
  // dişi başlıklar: üstte 10 + 8, altta 8 + 6 (pinler gerçek aralıkta)
  socket(g, -15.49, 10, -24.13, 5.6)
  socket(g, 11.43, 8, -24.13, 5.6)
  socket(g, -6.35, 8, 24.13, 5.6)
  socket(g, 16.51, 6, 24.13, 5.6)
  // ATmega328P DIP-28 soketinde
  box(g, M.black, [36, 3, 9.8], [10.5, 7.1, 8.5])
  box(g, M.chip, [35, 3.6, 7], [10.5, 10.4, 8.5])
  cyl(g, std(0x07070a, 0.7), 1.3, 0.1, [-6.9, 12.22, 8.5], 'y', 16)
  silk(g, 'atmega', 30, 5.4, 12.23, 0x1d1e22, (s) => { s.text('ATMEGA328P-PU', 0, -0.9, 2.1, 0, '#b9bec6'); s.text('2451', 0, 1.6, 1.6, 0, '#8b9098') }, [11.5, 8.5])
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) {
    const x = -6 + i * 2.54
    box(g, M.silver, [1.3, 0.35, 1.3], [x, 9.6, 8.5 + s * 4])
    box(g, M.silver, [0.55, 2.4, 0.35], [x, 8.4, 8.5 + s * 4.6])
  }
  // 16 MHz kristal (oval metal)
  box(g, M.silver, [6.5, 3.4, 4.4], [-5.5, 7.3, -0.4])
  for (const x of [-8.75, -2.25]) cyl(g, M.silver, 2.2, 3.4, [x, 7.3, -0.4], 'y', 20)
  // USB köprüsü ATmega16U2 (dört yanlı) ve kristali
  chip(g, -16, 5.6, -5, 7, 7, 0.9, 8, true)
  box(g, M.silver, [3.4, 1.2, 2.2], [-22, 6.2, -7])
  // reset düğmesi: metal taban, kırmızı tuş
  box(g, M.silver, [6.2, 2.6, 6.2], [-26.5, 6.9, -21.5])
  cyl(g, M.red, 1.7, 1.6, [-26.5, 9, -21.5], 'y', 16)
  // regülatör (SOT-223), elektrolitikler, sigorta
  box(g, M.chip, [6.6, 1.8, 3.6], [-19, 6.5, 12])
  box(g, M.silver, [3, 0.4, 2], [-19, 5.9, 9.4])
  for (const x of [-21.3, -19, -16.7]) box(g, M.silver, [0.8, 0.4, 2], [x, 5.9, 14.6])
  capacitor(g, -19, 5.6, 20.5, 3.1, 6)
  capacitor(g, -11.5, 5.6, 20.5, 3.1, 6)
  box(g, std(0xc99a1e, 0.6), [3.4, 0.9, 4.6], [-24, 6.05, -4])
  // ICSP (2×3) iki adet
  pins(g, [0, 1, 2].flatMap((i) => [0, 1].map((j) => [27.4 + j * 2.54, -0.9 + i * 2.54] as [number, number])), 5.6, 5)
  pins(g, [0, 1, 2].flatMap((i) => [0, 1].map((j) => [-19.5 + i * 2.54, -13.5 + j * 2.54] as [number, number])), 5.6, 5)
  // LED'ler: L, TX, RX (sarı), ON (yeşil)
  for (const z of [-12.6, -8.2, -5.6]) box(g, std(0xf2d24a, 0.3), [1.8, 0.8, 1.1], [-2.4, 6, z])
  box(g, std(0x4be06a, 0.3), [1.8, 0.8, 1.1], [22, 6, 0.6])
  for (const [x, z, a] of [[1, -12.6, 'x'], [1, -5.6, 'x'], [-25, 6, 'z'], [-22, 1, 'x'], [-10, 2, 'z'], [18, 1, 'x'], [-26, -10, 'z'], [-12, -3, 'x']] as const) smd(g, x, 5.6, z, a)
}

// ---------- L298N sürücü modülü (43 × 43) ----------
/** Vidalı klemens: mavi gövde, üstte vida, kablo ağzı `face` yönünde. */
function terminal(g: THREE.Group, at: Array<[number, number]>, face: [number, number]) {
  const [fx, fz] = face, alongX = fz !== 0
  const xs = at.map((p) => p[0]), zs = at.map((p) => p[1])
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2
  const len = at.length * 5, blue = plastic(0x1a72d8)
  box(g, blue, alongX ? [len, 7, 8] : [8, 7, len], [cx, 8.1, cz])
  box(g, blue, alongX ? [len, 3, 6] : [6, 3, len], [cx - fx * 0.8, 13.1, cz - fz * 0.8])
  for (const [x, z] of at) {
    cyl(g, M.steel, 1.9, 0.4, [x, 14.65, z], 'y', 16)
    box(g, M.black, [3, 0.15, 0.6], [x, 14.86, z])
    box(g, std(0x0a0d12, 1), alongX ? [3.4, 3.2, 0.3] : [0.3, 3.2, 3.4], [x + fx * 4, 7.6, z + fz * 4])
    box(g, M.silver, alongX ? [2.6, 0.5, 0.4] : [0.4, 0.5, 2.6], [x + fx * 4.05, 6.6, z + fz * 4.05])
  }
}

function l298nSilk(s: Silk) {
  for (const x of [-18.5, 18.5]) for (const z of [-18.5, 18.5]) ringAt(s, x, z, 2.3)
  s.text('L298N', -3.5, 15.4, 3.6)
  s.text('Motor Drive', -3.5, 19, 1.8)
  for (const n of ['12V', 'GND', '5V']) s.text(n, -11.4, PIN_MM.l298n![n][2], 1.9)
  for (const n of ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB']) s.text(n, -15.2, PIN_MM.l298n![n][2], 1.5)
  for (const n of ['OUT1', 'OUT2', 'OUT3', 'OUT4']) s.text(n, PIN_MM.l298n![n][0] + (n === 'OUT1' || n === 'OUT3' ? -1 : 1) * 1.3, Math.sign(PIN_MM.l298n![n][2]) * 12, 1.5)
  for (let i = 0; i < 4; i++) s.line([[-10, -10 + i * 2], [-2, -10 + i * 2], [2, -5 + i * 2], [8, -5 + i * 2]], 0.6)
}

export function l298n(g: THREE.Group) {
  plate(g, pcb(0xb3202a), 43, 43, 1.6, 1.2, 4.6, [[-18.5, -18.5, 1.6], [-18.5, 18.5, 1.6], [18.5, -18.5, 1.6], [18.5, 18.5, 1.6]])
  silk(g, 'l298n', 42.6, 42.6, 4.63, 0xb3202a, l298nSilk)
  feet(g, 18.5, 18.5, 3)
  // L298 (Multiwatt15) + siyah eloksallı alüminyum soğutucu (dikey kanatlar)
  const alu = std(0x26272d, 0.34, 0.55)
  box(g, M.chip, [4.6, 16, 19.6], [5.6, 14, 0])
  silk(g, 'l298-chip', 4.4, 19, 22.03, 0x1d1e22, (s) => s.text('L298N', 0, 0, 3, -Math.PI / 2, '#c6cbd2'), [5.6, 0])
  for (let i = -7; i <= 7; i++) box(g, M.silver, [0.5, 2.4, 0.7], [3.4 - (i % 2 ? 1.1 : 0), 5.7, i * 1.27])
  box(g, alu, [3.4, 25, 23], [9.6, 17.1, 0])
  for (let i = 0; i < 7; i++) box(g, alu, [9.6, 25, 1.3], [16, 17.1, -10.8 + i * 3.6])
  cyl(g, M.steel, 1.6, 0.5, [7.7, 24, 0], 'x', 14)
  // klemensler
  terminal(g, xz('l298n', ['12V', 'GND', '5V']), [-1, 0])
  terminal(g, xz('l298n', ['OUT1', 'OUT2']), [0, -1])
  terminal(g, xz('l298n', ['OUT3', 'OUT4']), [0, 1])
  // denetim başlığı (ENA..ENB)
  pins(g, xz('l298n', ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB']), 4.6)
  // kondansatörler, 78M05, koruma diyotları, güç LED'i, 5V atlama teli
  capacitor(g, -4, 4.6, -7, 3.2, 8.5)
  capacitor(g, 10, 4.6, -17, 3.2, 8.5)
  box(g, M.chip, [6, 2.2, 6.4], [-4, 6.1, 4])
  box(g, M.silver, [2.4, 0.6, 5.4], [-0.2, 5, 4])
  for (const d of [-2.3, 2.3]) box(g, M.silver, [2.6, 0.4, 0.8], [-8, 4.9, 4 + d])
  for (let i = 0; i < 4; i++) for (const z of [-11, 10]) {
    const x = -7 + i * 2.6 + (z > 0 ? 0 : 3.4)
    box(g, M.chip, [1.8, 1.6, 3.6], [x, 5.4, z])
    box(g, M.silver, [1.8, 0.2, 0.6], [x, 6.25, z - 1])
  }
  box(g, std(0xff5a4a, 0.3), [1.1, 0.8, 1.8], [-9, 5, -12])
  pins(g, [[-10, -4], [-10, -1.46]], 4.6, 3)
  box(g, plastic(0xf4b41a), [2.6, 3, 5.2], [-10, 8.8, -2.73])
}

// ---------- IR çizgi/engel modülü (32 × 14) ----------
export function irModule(g: THREE.Group, pinLen = 4) {
  plate(g, pcb(0x1b5fc4), 32, 14, 1.6, 1, 3.6, [[1.5, 4.5, 1.4]])
  silk(g, 'ir', 31.6, 13.6, 3.62, 0x1b5fc4, (s) => {
    ringAt(s, 1.5, 4.5, 2.1)
    for (const n of ['VCC', 'OUT', 'GND', 'AO']) s.text(n, -10.2, PIN_MM.irobstacle![n][2], 1.7)
    s.text('IR', 5.5, -4.8, 2.4); s.text('TCRT5000', 9, 5.2, 1.7)
  })
  // TCRT5000: siyah gövde, içinde verici (mavimsi) ve alıcı (koyu) mercek
  box(g, M.black, [10.2, 6, 5.8], [10.5, 6.6, 0])
  box(g, std(0x050506, 1), [0.4, 0.2, 5.8], [10.5, 9.65, 0])
  dome(g, M.lens, 1.7, [8, 9.4, 0])
  dome(g, plastic(0x241626), 1.7, [13, 9.4, 0])
  trimpot(g, -1.5, 3.6, -2.4)
  chip(g, -2.5, 3.6, 3.6, 4.8, 3.6, 1.4, 4)
  for (const z of [-4.6, 0]) box(g, std(0x6cf07c, 0.3), [1.6, 0.8, 1.1], [3.6, 4, z])
  for (const [x, z] of [[2.5, -2], [-7, 5], [3.5, -5.8]] as const) smd(g, x, 3.6, z, 'z')
  // 4'lü başlık
  const at = xz('irobstacle', ['VCC', 'OUT', 'GND', 'AO'])
  box(g, M.black, [2.5, 2.5, 10.2], [at[0][0], 4.85, 0])
  for (const [x, z] of at) box(g, M.gold, [0.66, pinLen, 0.66], [x, 6.1 + pinLen / 2, z])
}

// ---------- TCS34725 renk sensörü kartı (20 × 20), bileşenler üstte ----------
export function tcsBoard(g: THREE.Group) {
  plate(g, pcb(0x2a2f86), 20, 20, 1.6, 2, 1.6, [[6.8, -6.8, 1.5], [6.8, 6.8, 1.5]])
  silk(g, 'tcs', 19.6, 19.6, 1.62, 0x2a2f86, (s) => {
    for (const z of [-6.8, 6.8]) ringAt(s, 6.8, z, 2.2)
    ;['LED', 'INT', 'SDA', 'SCL', '3V3', 'GND', 'VIN'].forEach((n, i) => s.text(n, -4.8, (i - 3) * 2.54, 1.5))
    s.text('TCS34725', 3, 0, 1.8, -Math.PI / 2)
  })
  box(g, std(0x3a3226, 0.4), [2.4, 0.8, 2.4], [0, 2, 0])
  box(g, M.lens, [1.2, 0.2, 1.2], [0, 2.5, 0])
  box(g, M.white, [3, 0.8, 3], [5.5, 2, 0])
  cyl(g, std(0xf6e58a, 0.3), 1.1, 0.3, [5.5, 2.5, 0], 'y', 14)
  chip(g, -0.5, 1.6, 6, 3, 2.4, 1, 3)
  for (const z of [-7, -4.5, 4]) smd(g, 1.5, 1.6, z)
  for (let i = 0; i < 7; i++) {
    cyl(g, M.gold, 1, 0.3, [-8, 1.75, (i - 3) * 2.54], 'y', 12)
    cyl(g, std(0x101114, 1), 0.45, 0.35, [-8, 1.78, (i - 3) * 2.54], 'y', 10)
  }
}

// ---------- GY-521 MPU6050 (21 × 16) ----------
export function mpu6050(g: THREE.Group) {
  plate(g, pcb(0x14489e), 21, 16, 1.6, 1, 3.6, [[-8, 5, 1.5], [8, 5, 1.5]])
  silk(g, 'mpu', 20.6, 15.6, 3.62, 0x14489e, (s) => {
    for (const x of [-8, 8]) ringAt(s, x, 5, 2.2)
    ;['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'].forEach((n, i) => s.text(n, -8.89 + i * 2.54, -3, 1.55, -Math.PI / 2))
    s.text('ITG/MPU', 0, 6.4, 1.7); s.text('X→', 6.5, 1.6, 1.6); s.text('Y↑', -6.5, 1.6, 1.6)
  })
  feet(g, 8.5, 5.5, 2)
  chip(g, 0, 3.6, 2.2, 4, 4, 0.9, 6, true)
  for (const [x, z, a] of [[-4.5, 1, 'z'], [4.5, 1, 'z'], [4, 5, 'x'], [-4, 5, 'x']] as const) smd(g, x, 3.6, z, a)
  box(g, M.chip, [2.8, 1.1, 1.6], [6.5, 4.2, -0.8])
  box(g, std(0x6cf07c, 0.3), [1.6, 0.7, 1], [-6.5, 4, -0.8])
  pins(g, Array.from({ length: 8 }, (_, i) => [-8.89 + i * 2.54, -6.5] as [number, number]), 3.6)
}

// ---------- PCA9685 16 kanal servo sürücü (62,5 × 25,4) ----------
export function pca9685(g: THREE.Group) {
  const pinAt = PIN_MM.pca9685!
  plate(g, pcb(0x1550a8), 62.5, 25.4, 1.6, 2, 3.6, [[-28.6, -10, 1.6], [28.6, -10, 1.6], [-28.6, 10, 1.6], [28.6, 10, 1.6]])
  silk(g, 'pca9685', 62, 25, 3.62, 0x1550a8, (s) => {
    for (const x of [-28.6, 28.6]) for (const z of [-10, 10]) ringAt(s, x, z, 2.2)
    ;['GND', 'OE', 'SCL', 'SDA', 'VCC', 'V+'].forEach((n, i) => s.text(n, -25.4, -6.35 + i * 2.54, 1.5))
    s.text('PCA9685', 9, -9.6, 2); s.text('16 KANAL PWM · 0x40', 13, 0.6, 1.5)
    s.text('V+  GND', 0, -3.4, 1.6)
    for (let i = 0; i < 16; i++) s.text(String(i), PCA_CH(i), 1.9, 1.5)
  })
  feet(g, 28.6, 10, 2)
  chip(g, -12, 3.6, -3.2, 9.6, 4.4, 1.1, 14)
  capacitor(g, 20, 3.6, -5.5, 4, 9)
  for (const x of [-14.5, -11.5, -8.5]) smd(g, x, 3.6, -8.6, 'z')
  box(g, std(0x6cf07c, 0.3), [1.6, 0.7, 1], [12, 4, -4.6])
  // iki uçta I2C başlığı (öbür uçtaki zincirleme içindir); OE ve V+ pinleri de çizilir
  for (const x of [-29.8, 29.8]) pins(g, Array.from({ length: 6 }, (_, i) => [x, -6.35 + i * 2.54] as [number, number]), 3.6)
  // servo besleme klemensi (yeşil)
  box(g, plastic(0x1f9d55), [10.4, 8.6, 7.6], [0, 7.9, -8.6])
  for (const n of ['V+', 'GND2']) {
    const [x, , z] = pinAt[n]
    cyl(g, M.silver, 1.7, 0.4, [x, 12.3, z + 1], 'y', 18)
    box(g, M.black, [2.6, 0.15, 0.5], [x, 12.55, z + 1])
    box(g, M.black, [3, 3.4, 0.3], [x, 6.6, -12.45])
  }
  // 16 × 3 kanal başlığı: sarı sinyal, kırmızı V+, siyah GND
  for (const [z, c] of [[4.4, 0xf2c21a], [6.94, 0xc62828], [9.48, 0x17181b]] as const) for (let i = 0; i < 16; i++) {
    box(g, plastic(c), [2.45, 2.5, 2.45], [PCA_CH(i), 4.85, z])
    box(g, M.gold, [0.66, 6, 0.66], [PCA_CH(i), 9.1, z])
  }
}

// ---------- LM2596 buck modülü (43 × 21) ----------
export function buckModul(g: THREE.Group) {
  plate(g, pcb(0x1d4fb4), 43, 21, 1.6, 1, 3.6, [[-15.5, -8.2, 1.5], [15.5, 8.2, 1.5]])
  silk(g, 'buck', 42.6, 20.6, 3.62, 0x1d4fb4, (s) => {
    s.text('IN+', -15.2, -6, 1.7); s.text('IN-', -17, 5.4, 1.7); s.text('OUT+', 15.4, -6, 1.7); s.text('OUT-', 15.4, 5.2, 1.7)
    s.text('LM2596', 0, 9, 1.7)
  })
  feet(g, 15.5, 8.2, 2)
  for (const x of [-19.4, 19.4]) for (const z of [-8, 8]) {
    cyl(g, M.gold, 1.5, 0.3, [x, 3.7, z], 'y', 18)
    cyl(g, M.gold, 0.55, 5, [x, 6, z], 'y', 10)
  }
  // toroid bobin, iki kondansatör, trimpot, TO-263 regülatör
  box(g, M.black, [11.5, 6.6, 11.5], [2.4, 6.9, 2.6])
  mesh(g, geo('buck-bobin', () => new THREE.TorusGeometry(3.6, 1.2, 10, 28).rotateX(Math.PI / 2)), M.copper, [2.4, 10, 2.6])
  capacitor(g, -11.6, 3.6, 1.6, 4, 9)
  capacitor(g, 14, 3.6, -0.6, 4, 9)
  box(g, M.chip, [8.6, 3.6, 7.4], [-2.8, 5.5, -6.4])
  box(g, M.silver, [8.6, 0.6, 1.8], [-2.8, 4, -9.6])
  box(g, plastic(0x2a75e6), [9.4, 5.6, 4.2], [7.6, 6.4, -7.8])
  cyl(g, M.brass, 1.1, 1, [11, 9.6, -7.8], 'y', 14)
}

// ---------- HC-SR04 (45 × 20): dik duran kart, dönüştürücüler +x'e bakar; y 2..22 ----------
/** `rearPins`: braketteki kartta pinler arkaya bükülü; yoksa alt kenardan aşağı uzanır (gerçek kart gibi). */
export function hcsr04(g: THREE.Group, rearPins = true) {
  box(g, pcb(0x1d63b8), [1.4, 20, 45], [0, 12, 0])
  // ön yüz serigrafisi: yatay çizilen doku dik yüze çevrilir
  const face = new THREE.Group()
  face.position.set(0.73, 12, 0)
  face.rotation.y = Math.PI / 2
  const flat = new THREE.Group()
  flat.rotation.x = Math.PI / 2
  silk(flat, 'hcsr04', 44.6, 19.6, 0, 0x1d63b8, (s) => {
    s.text('HC-SR04', 0, -7.4, 3.2)
    s.text('T', -3.4, -1.6, 2.8); s.text('R', 3.4, -1.6, 2.8)
    ;['VCC', 'Trig', 'Echo', 'Gnd'].forEach((n, i) => s.text(n, -3.81 + i * 2.54, 5.6, 1.7, -Math.PI / 2))
    for (const x of [-20.5, 20.5]) for (const z of [-8, 8]) ringAt(s, x, z, 1.5)
  })
  face.add(flat)
  g.add(face)
  // iki gümüş dönüştürücü: taban, kılıf, ağız halkası, tel örgü
  for (const z of [-13, 13]) {
    cyl(g, M.black, 8.4, 2, [1.6, 12, z], 'x', 32)
    cyl(g, M.silver, 8, 11, [7.6, 12, z], 'x', 32)
    mesh(g, geo('us-ring', () => new THREE.TorusGeometry(6.9, 0.9, 10, 32).rotateY(Math.PI / 2)), M.silver, [13.1, 12, z])
    cyl(g, std(0x232428, 0.8), 6.2, 0.4, [13.1, 12, z], 'x', 32)
    for (let i = -2; i <= 2; i++) {
      const half = Math.sqrt(36 - (i * 2.2) ** 2)
      box(g, M.steel, [0.2, 0.3, half * 2], [13.35, 12 + i * 2.2, z])
      box(g, M.steel, [0.2, half * 2, 0.3], [13.35, 12, z + i * 2.2])
    }
  }
  // 4 MHz kristal
  box(g, M.silver, [3.2, 4.4, 7], [2.3, 19, 0])
  for (const z of [-3.5, 3.5]) cyl(g, M.silver, 2.2, 3.2, [2.3, 19, z], 'x', 16)
  // arka yüzdeki entegreler
  for (const z of [-10, 1, 12]) {
    box(g, M.chip, [1.4, 4, 9], [-1.4, 13, z])
    for (let i = -3; i <= 3; i++) for (const y of [10.6, 15.4]) box(g, M.silver, [0.3, 0.8, 0.4], [-0.9, y, z + i * 1.27])
  }
  // dik açılı 4'lü pin
  if (rearPins) {
    box(g, M.black, [2.5, 2.5, 10.2], [-1.9, 4, 0])
    for (let i = 0; i < 4; i++) lead(g, M.gold, [[-7, 4, (i - 1.5) * 2.54], [0, 4, (i - 1.5) * 2.54]], 0.33)
  } else {
    box(g, M.black, [2.5, 2.5, 10.2], [0, 0.8, 0])
    for (let i = 0; i < 4; i++) box(g, M.gold, [0.66, 6, 0.66], [0, -2, (i - 1.5) * 2.54])
  }
}

/** Tezgâhta sırtüstü yatan HC-SR04: dönüştürücüler yukarı, pinler -x'e. */
export function hcsr04Flat(g: THREE.Group) {
  const upright = new THREE.Group()
  hcsr04(upright, false)
  upright.rotation.z = Math.PI / 2
  const turn = new THREE.Group()
  turn.add(upright)
  turn.rotation.y = Math.PI
  turn.position.set(-12, 2.8, 0)
  g.add(turn)
}

// ---------- LDR (5 mm foto direnç) ----------
/** Disk: seramik üstünde yılankavi iz; y0 diskin altı. */
function ldrDisc(g: THREE.Group, y0: number) {
  cyl(g, std(0xe7ddc4, 0.5), 2.6, 1.6, [0, y0 + 0.8, 0])
  cyl(g, std(0xe08a35, 0.35), 2.35, 0.2, [0, y0 + 1.7, 0])
  const trace = std(0x5a2410, 0.5)
  for (let i = -3; i <= 3; i++) box(g, trace, [0.28, 0.08, Math.abs(i) === 3 ? 2.6 : 3.3], [i * 0.55, y0 + 1.84, 0])
  for (let i = -3; i < 3; i++) box(g, trace, [0.55, 0.08, 0.28], [i * 0.55 + 0.27, y0 + 1.84, (i & 1 ? -1 : 1) * 1.5])
  for (const x of [-2.05, 2.05]) box(g, M.silver, [0.45, 0.12, 2.4], [x, y0 + 1.84, 0])
}

/** Çıplak LDR, bacakları iki yana bükülmüş. */
export function ldrCip(g: THREE.Group) {
  for (const [x, y] of Object.values(PIN_MM.ldr!)) {
    const s = Math.sign(x)
    lead(g, M.silver, [[s * 1.6, 7.2, 0], [s * 2.2, y, 0], [x, y, 0]], 0.28)
  }
  ldrDisc(g, 7)
}

/** Montajdaki ışık sensörü kartı: LDR + 10 kΩ. */
export function ldrModul(g: THREE.Group) {
  plate(g, pcb(0x1b5fc4), 14, 10, 1.6, 1, 3.6)
  feet(g, 4.5, 2.5, 2)
  for (const z of [-1.2, 1.2]) box(g, M.silver, [0.45, 5.2, 0.45], [-1.5, 6.2, z])
  const head = new THREE.Group()
  head.position.x = -1.5
  ldrDisc(head, 8.8)
  g.add(head)
  const r = new THREE.Group()
  r.position.set(4.5, 4.6, 0)
  r.rotation.y = Math.PI / 2
  resistorBody(r, 10_000, 0)
  for (const x of [-4, 4]) rod(r, M.silver, [x, 0, 0], [x, -1.2, 0], 0.25)
  rod(r, M.silver, [-4, 0, 0], [4, 0, 0], 0.25)
  g.add(r)
}

// ---------- 1/4 W direnç ----------
const BAND = [0x111111, 0x7a3f16, 0xd32f2f, 0xf57c00, 0xfdd835, 0x2e7d32, 0x1565c0, 0x7b1fa2, 0x757575, 0xf5f5f5]

/** Gövde x boyunca, merkez (0, y, 0): uçları şişkin, renk bantlı. */
function resistorBody(g: THREE.Group, ohms: number, y: number) {
  const body = std(0xd9bd8b, 0.45)
  cyl(g, body, 0.95, 4.2, [0, y, 0], 'x', 16)
  for (const s of [-1, 1]) {
    cyl(g, body, 1.2, 1.5, [s * 2.4, y, 0], 'x', 16)
    mesh(g, geo('r-end', () => new THREE.SphereGeometry(1.2, 16, 10).scale(0.5, 1, 1)), body, [s * 3.15, y, 0])
  }
  const exp = Math.floor(Math.log10(ohms)) - 1
  const two = Math.round(ohms / 10 ** exp)
  const bands: Array<[number, number, number]> = [[-2.4, 1.23, BAND[Math.floor(two / 10)]], [-1.15, 0.98, BAND[two % 10]], [0.05, 0.98, BAND[exp]], [2.4, 1.23, 0xc9a227]]
  for (const [x, rr, c] of bands) cyl(g, std(c, 0.45), rr, 0.6, [x, y, 0], 'x', 16)
}

export function resistor(g: THREE.Group, ohms: number) {
  const [[x1, y], [x2]] = Object.values(PIN_MM.resistor!)
  rod(g, M.silver, [x1, y, 0], [x2, y, 0], 0.3)
  resistorBody(g, ohms, y)
}

// ---------- 5 mm LED ----------
export function led(g: THREE.Group) {
  for (const [x, y] of Object.values(PIN_MM.led!)) {
    const s = Math.sign(x)
    lead(g, M.silver, [[s * 1.27, 8.2, 0], [s * 1.27, y, 0], [x, y, 0]], 0.28)
  }
  // gövde: flanşta katot tarafı (+x) düz kesik
  mesh(g, geo('led-flange', () => new THREE.CylinderGeometry(2.95, 2.95, 1, 32, 1, false, Math.PI / 2 + 0.55, Math.PI * 2 - 1.1)), M.ledRed, [0, 8.5, 0])
  cyl(g, M.ledRed, 2.5, 5, [0, 11.5, 0])
  dome(g, M.ledRed, 2.5, [0, 14, 0])
  box(g, M.silver, [1.5, 1.4, 0.5], [0.6, 11.4, 0])
  box(g, M.silver, [0.5, 2.6, 0.5], [-1, 10.3, 0])
}

/** Montajdaki durum LED'i kartı: 5 mm LED + seri direnç. */
export function ledKart(g: THREE.Group) {
  plate(g, pcb(0x14489e), 14, 10, 1.6, 1, 3.6)
  feet(g, 4.5, 2.5, 2)
  const head = new THREE.Group()
  head.position.set(-1.5, 0.6, 0)
  led(head)
  g.add(head)
  const r = new THREE.Group()
  r.position.set(4.5, 4.6, 0)
  r.rotation.y = Math.PI / 2
  resistorBody(r, 220, 0)
  rod(r, M.silver, [-4, 0, 0], [4, 0, 0], 0.25)
  g.add(r)
}

// ---------- Aktif buzzer (12 mm) ----------
export function buzzer(g: THREE.Group, legs: 'down' | 'out') {
  const lift = legs === 'out' ? 2.6 : 0
  mesh(g, geo('buzzer-body', () => new THREE.LatheGeometry([[0, 0], [5.6, 0], [6, 0.5], [6, 9], [5.5, 9.5], [1.6, 9.5], [1.5, 9.1]].map(([x, y]) => new THREE.Vector2(x, y)), 32)), plastic(0x141518), [0, lift, 0])
  cyl(g, std(0x030303, 1), 1.55, 0.2, [0, lift + 9.1, 0], 'y', 16)
  // + işareti, + bacağının üstünde
  const side = legs === 'out' ? -1 : 1
  box(g, M.white, [2.2, 0.1, 0.55], [side * 3.5, lift + 9.55, 0])
  box(g, M.white, [0.55, 0.1, 2.2], [side * 3.5, lift + 9.55, 0])
  if (legs === 'down') for (const x of [-3.2, 3.2]) box(g, M.silver, [0.6, 3, 0.6], [x, -1.5, 0])
  else for (const [x, y] of Object.values(PIN_MM.buzzer!)) lead(g, M.silver, [[Math.sign(x) * 3.2, lift, 0], [Math.sign(x) * 3.8, y, 0], [x, y, 0]], 0.32)
}
