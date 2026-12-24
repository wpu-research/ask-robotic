// Parça geometrisi: boyutlar, parça-yerel pin koordinatları, döndürme dönüşümü, kablo yolu. Saf (DOM yok).
import type { PartInstance, PartType } from './contract'

export interface Pt { x: number; y: number }
export interface PartDef {
  name: string
  w: number
  h: number
  /** Parça-yerel pin koordinatları (döndürülmemiş). */
  pins: Record<string, Pt>
  /** true: parça çizimi pin etiketlerini kendisi çizer (sık yerleşimli çipler); tuval ayrıca etiket çizmez. */
  ownLabels?: boolean
}

const row = (names: string[], x0: number, step: number, y: number): Record<string, Pt> =>
  Object.fromEntries(names.map((n, i) => [n, { x: x0 + i * step, y }]))
const col = (names: string[], x: number, y0: number, step: number): Record<string, Pt> =>
  Object.fromEntries(names.map((n, i) => [n, { x, y: y0 + i * step }]))

const DIP_X = (i: number) => 14 + i * 16 // 16 bacaklı DIP: üst/alt sıra, 8'er bacak, 16 px aralık
const dipRow = (names: (string | null)[], y: number): Record<string, Pt> =>
  Object.fromEntries(names.flatMap((n, i) => (n ? [[n, { x: DIP_X(i), y }]] : [])))
const PINS_LCD = ['VSS', 'VDD', 'V0', 'RS', 'RW', 'E', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'A', 'K']
const LCD_X = (i: number) => 36 + i * 14

/** Başlık (header) pinleri: `names` ortalanmış, `step` aralıklı, alt kenara yakın (y). */
const hdr = (names: string[], w: number, y: number, step = 16): Record<string, Pt> => row(names, (w - (names.length - 1) * step) / 2, step, y)

export const PART_DEFS: Record<PartType, PartDef> = {
  uno: {
    name: 'Arduino Uno', w: 290, h: 150,
    pins: {
      GND2: { x: 36, y: 12 },
      ...row(['D13', 'D12', 'D11', 'D10', 'D9', 'D8'], 52, 16, 12),
      ...row(['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], 152, 16, 12),
      ...row(['3V3', '5V', 'GND', 'GND3', 'VIN'], 60, 16, 138),
      ...row(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 164, 16, 138),
    },
  },
  led: { name: 'LED', w: 40, h: 64, pins: { A: { x: 12, y: 60 }, K: { x: 28, y: 60 } } },
  resistor: { name: 'Direnç', w: 80, h: 24, pins: { '1': { x: 4, y: 12 }, '2': { x: 76, y: 12 } } },
  button: { name: 'Buton', w: 50, h: 50, pins: { A: { x: 4, y: 25 }, B: { x: 46, y: 25 } } },
  pot: { name: 'Potansiyometre', w: 60, h: 70, pins: { VCC: { x: 10, y: 66 }, SIG: { x: 30, y: 66 }, GND: { x: 50, y: 66 } } },
  ldr: { name: 'LDR (ışık sensörü)', w: 60, h: 32, pins: { '1': { x: 4, y: 16 }, '2': { x: 56, y: 16 } } },
  ntc: { name: 'NTC (sıcaklık sensörü)', w: 60, h: 32, pins: { '1': { x: 4, y: 16 }, '2': { x: 56, y: 16 } } },
  buzzer: { name: 'Buzzer', w: 50, h: 64, pins: { '+': { x: 14, y: 60 }, '-': { x: 36, y: 60 } } },
  rgbled: { name: 'RGB LED', w: 62, h: 70, pins: { R: { x: 10, y: 66 }, G: { x: 24, y: 66 }, B: { x: 38, y: 66 }, COM: { x: 52, y: 66 } } },
  servo: { name: 'Servo', w: 100, h: 64, pins: { SIG: { x: 4, y: 16 }, VCC: { x: 4, y: 32 }, GND: { x: 4, y: 48 } } },
  diode: { name: 'Diyot', w: 80, h: 24, pins: { A: { x: 4, y: 12 }, K: { x: 76, y: 12 } } },
  npn: { name: 'NPN transistör', w: 54, h: 76, pins: { B: { x: 12, y: 72 }, C: { x: 27, y: 72 }, E: { x: 42, y: 72 } } },
  mosfet: { name: 'MOSFET', w: 70, h: 100, pins: { G: { x: 17, y: 96 }, D: { x: 35, y: 96 }, S: { x: 53, y: 96 } } },
  dcmotor: { name: 'DC motor', w: 130, h: 64, pins: { M1: { x: 6, y: 22 }, M2: { x: 6, y: 42 } } },
  // L293D (DIP-16, çentik solda; bacak 1 sol altta). Alt: EN12 IN1 OUT1 GND (GND) OUT2 IN2 VCC2; üst: VCC1 IN4 OUT4 (GND) (GND) OUT3 IN3 EN34.
  // Dört GND bacağından yalnız alttaki 4. bacak bağlanabilir (sözleşmede tek 'GND'); diğerleri çizimde sönük gösterilir.
  l293d: {
    name: 'L293D', w: 140, h: 76, ownLabels: true,
    pins: { ...dipRow(['VCC1', 'IN4', 'OUT4', null, null, 'OUT3', 'IN3', 'EN34'], 3), ...dipRow(['EN12', 'IN1', 'OUT1', 'GND', null, 'OUT2', 'IN2', 'VCC2'], 73) },
  },
  relay: {
    name: 'Röle modülü', w: 150, h: 96,
    pins: { VCC: { x: 5, y: 24 }, GND: { x: 5, y: 44 }, IN: { x: 5, y: 64 }, NO: { x: 144, y: 24 }, COM: { x: 144, y: 48 }, NC: { x: 144, y: 72 } },
  },
  sevenseg: {
    name: '7-segment', w: 88, h: 110, ownLabels: true,
    pins: {
      e: { x: 12, y: 107 }, d: { x: 28, y: 107 }, COM: { x: 44, y: 107 }, c: { x: 60, y: 107 }, dp: { x: 76, y: 107 },
      g: { x: 12, y: 3 }, f: { x: 28, y: 3 }, a: { x: 60, y: 3 }, b: { x: 76, y: 3 },
    },
  },
  // 74HC595 (DIP-16, çentik solda). Alt: QB QC QD QE QF QG QH GND; üst: VCC QA SER OE RCLK SRCLK SRCLR QH'.
  sr595: {
    name: '74HC595', w: 140, h: 100, ownLabels: true,
    pins: { ...dipRow(['VCC', 'QA', 'SER', 'OE', 'RCLK', 'SRCLK', 'SRCLR', 'QH_'], 3), ...dipRow(['QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH', 'GND'], 97) },
  },
  lcd1602: {
    name: 'LCD 16x2', w: 282, h: 128, ownLabels: true,
    pins: Object.fromEntries(PINS_LCD.map((n, i) => [n, { x: LCD_X(i), y: 5 }])),
  },
  lcdI2c: {
    name: 'LCD 16x2 (I2C)', w: 282, h: 170, ownLabels: true,
    pins: { GND: { x: 117, y: 166 }, VCC: { x: 133, y: 166 }, SDA: { x: 149, y: 166 }, SCL: { x: 165, y: 166 } },
  },
  // Aşama C (Modül 4): sensör modülleri. Pinler sözleşmeyle (PINS) birebir; çizim part-art-c.tsx'te. Hepsi pinleri kendi çizer (ownLabels).
  hcsr04: { name: 'HC-SR04', w: 120, h: 70, ownLabels: true, pins: hdr(['VCC', 'TRIG', 'ECHO', 'GND'], 120, 66) },
  dht: { name: 'DHT11/DHT22', w: 56, h: 80, ownLabels: true, pins: hdr(['VCC', 'DATA', 'GND'], 56, 76) },
  pir: { name: 'PIR hareket', w: 72, h: 84, ownLabels: true, pins: hdr(['VCC', 'OUT', 'GND'], 72, 80) },
  irobstacle: { name: 'IR engel', w: 84, h: 72, ownLabels: true, pins: hdr(['VCC', 'OUT', 'GND', 'AO'], 84, 68) },
  reed: { name: 'Reed anahtarı', w: 80, h: 24, pins: { A: { x: 4, y: 12 }, B: { x: 76, y: 12 } } },
  bmp280: { name: 'BMP280', w: 68, h: 62, ownLabels: true, pins: hdr(['VCC', 'GND', 'SDA', 'SCL'], 68, 58) },
  mpu6050: { name: 'MPU6050', w: 68, h: 76, ownLabels: true, pins: hdr(['VCC', 'GND', 'SDA', 'SCL'], 68, 72) },
  joystick: { name: 'Joystick', w: 100, h: 100, ownLabels: true, pins: hdr(['VCC', 'GND', 'VRX', 'VRY', 'SW'], 100, 96) },
  encoder: { name: 'Döner enkoder', w: 100, h: 92, ownLabels: true, pins: hdr(['CLK', 'DT', 'SW', 'VCC', 'GND'], 100, 88) },
  keypad: { name: 'Keypad 4x4', w: 132, h: 156, ownLabels: true, pins: hdr(['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'], 132, 152, 14) },
  rtc: { name: 'RTC DS3231', w: 100, h: 76, ownLabels: true, pins: hdr(['VCC', 'GND', 'SDA', 'SCL'], 100, 72) },
  mq2: { name: 'MQ-2 gaz', w: 76, h: 96, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 92) },
  flame: { name: 'Alev sensörü', w: 76, h: 88, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 84) },
  sound: { name: 'Ses sensörü', w: 76, h: 88, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 84) },
  soil: { name: 'Toprak nemi', w: 76, h: 136, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 132) },
  rain: { name: 'Yağmur sensörü', w: 76, h: 136, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 132) },
  waterlevel: { name: 'Su seviyesi sensörü', w: 76, h: 136, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 132) },
  // Aşama D (Hyvex elektronik serisi, büyükler için). Çizim part-art-d.tsx'te.
  mq3: { name: 'MQ-3 alkol', w: 76, h: 96, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 92) },
  mq4: { name: 'MQ-4 metan', w: 76, h: 96, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 92) },
  mq7: { name: 'MQ-7 karbon monoksit', w: 76, h: 96, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 92) },
  mq135: { name: 'MQ-135 hava kalitesi', w: 76, h: 96, ownLabels: true, pins: hdr(['VCC', 'GND', 'AO', 'DO'], 76, 92) },
  sharpir: { name: 'Sharp IR mesafe', w: 100, h: 50, ownLabels: true, pins: hdr(['VCC', 'GND', 'VO'], 100, 46) },
  l298n: {
    name: 'L298N motor sürücü', w: 150, h: 140, ownLabels: true,
    pins: {
      OUT1: { x: 4, y: 40 }, OUT2: { x: 4, y: 62 }, OUT3: { x: 146, y: 62 }, OUT4: { x: 146, y: 40 },
      ...row(['12V', 'GND', '5V'], 12, 15, 136), ...row(['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], 68, 15, 136),
    },
  },
  tb6612: {
    name: 'TB6612FNG motor sürücü', w: 96, h: 112, ownLabels: true,
    pins: { ...col(['VM', 'VCC', 'GND', 'AO1', 'AO2', 'BO2', 'BO1'], 4, 14, 14), ...col(['PWMA', 'AIN2', 'AIN1', 'STBY', 'BIN1', 'BIN2', 'PWMB'], 92, 14, 14) },
  },
  drv8833: {
    name: 'DRV8833 motor sürücü', w: 90, h: 100, ownLabels: true,
    pins: { ...col(['VCC', 'GND', 'AOUT1', 'AOUT2', 'BOUT2', 'BOUT1'], 4, 16, 14), ...col(['SLP', 'AIN1', 'AIN2', 'BIN1', 'BIN2'], 86, 16, 14) },
  },
  bts7960: {
    name: 'BTS7960 (IBT-2) yüksek akım sürücü', w: 140, h: 120, ownLabels: true,
    pins: { 'M+': { x: 52, y: 4 }, 'M-': { x: 88, y: 4 }, ...hdr(['RPWM', 'LPWM', 'R_EN', 'L_EN', 'VCC', 'GND'], 140, 116, 18) },
  },
  md10c: {
    name: 'Cytron MD10C sürücü', w: 120, h: 90, ownLabels: true,
    pins: { MA: { x: 4, y: 30 }, MB: { x: 4, y: 52 }, ...hdr(['VCC', 'GND', 'PWM', 'DIR'], 120, 86, 18) },
  },
  stepper: { name: 'Step motor (TMC2209 + NEMA17)', w: 150, h: 104, ownLabels: true, pins: row(['VCC', 'GND', 'EN', 'STEP', 'DIR'], 12, 14, 100) },
  esc: { name: 'ESC + fırçasız motor', w: 160, h: 76, ownLabels: true, pins: { SIG: { x: 4, y: 28 }, GND: { x: 4, y: 48 } } },
  // Aşama E (veri yolu cihazları). Çizim part-art-e.tsx'te. OLED modülünün başlığı gerçekteki gibi üst kenarda (GND VCC SCL SDA).
  oled: { name: 'OLED 128x64 (SSD1306, I2C)', w: 96, h: 84, ownLabels: true, pins: hdr(['GND', 'VCC', 'SCL', 'SDA'], 96, 5) },
  bme280: { name: 'BME280 sıcaklık/basınç/nem', w: 68, h: 62, ownLabels: true, pins: hdr(['VCC', 'GND', 'SCL', 'SDA'], 68, 58) },
  ds18b20: { name: 'DS18B20 sıcaklık (1-Wire)', w: 56, h: 84, ownLabels: true, pins: hdr(['GND', 'DQ', 'VCC'], 56, 80, 14) },
  vl53l0x: { name: 'VL53L0X lazer mesafe (ToF)', w: 100, h: 62, ownLabels: true, pins: hdr(['VCC', 'GND', 'SCL', 'SDA', 'XSHUT'], 100, 58, 17) },
  // ZS-040 kartı: başlık alt kenarda, gerçekteki sırayla (EN VCC GND TXD RXD STATE)
  hc05: { name: 'HC-05 Bluetooth (UART)', w: 120, h: 70, ownLabels: true, pins: hdr(['EN', 'VCC', 'GND', 'TXD', 'RXD', 'STATE'], 120, 66) },
  // Aşama F (güç). Çizim part-art-f.tsx'te.
  battery: { name: 'Pil / batarya paketi', w: 110, h: 64, ownLabels: true, pins: { '+': { x: 4, y: 20 }, '-': { x: 4, y: 44 } } },
  lm7805: { name: 'LM7805 regülatör (5 V)', w: 62, h: 92, ownLabels: true, pins: hdr(['IN', 'GND', 'OUT'], 62, 88, 18) },
  buck: { name: 'Buck (düşürücü) modül', w: 124, h: 66, ownLabels: true, pins: { VIN: { x: 4, y: 20 }, GND: { x: 4, y: 46 }, VOUT: { x: 120, y: 20 } } },
  max17048: { name: 'MAX17048 yakıt göstergesi', w: 84, h: 56, ownLabels: true, pins: hdr(['CELL', 'GND', 'SDA', 'SCL'], 84, 52) },
  // Solda I2C başlığı, üstte servo besleme klemensi, altta kanal başlıkları (üstten alta sinyal, V+, GND)
  pca9685: {
    name: 'PCA9685 servo sürücü (I2C)', w: 230, h: 116, ownLabels: true,
    pins: {
      ...col(['GND', 'SCL', 'SDA', 'VCC'], 5, 22, 16),
      ...row(['V+', 'GND2'], 105, 20, 6),
      ...row(['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'], 56, 22, 78),
      ...row(['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7'], 56, 22, 92),
      ...row(['G0', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'], 56, 22, 106),
    },
  },
}

export type Rotation = PartInstance['rotation']
export const ROTATIONS: Rotation[] = [0, 90, 180, 270]
export const nextRotation = (r: Rotation): Rotation => ROTATIONS[(ROTATIONS.indexOf(r) + 1) % 4]

/** Parça-yerel noktayı, parçanın merkezi etrafında döndürüp tuval koordinatına çevirir. */
export function localToWorld(part: Pick<PartInstance, 'type' | 'x' | 'y' | 'rotation'>, p: Pt): Pt {
  const { w, h } = PART_DEFS[part.type]
  const cx = w / 2, cy = h / 2
  const dx = p.x - cx, dy = p.y - cy
  let rx = dx, ry = dy
  switch (part.rotation) {
    case 90: rx = -dy; ry = dx; break
    case 180: rx = -dx; ry = -dy; break
    case 270: rx = dy; ry = -dx; break
  }
  return { x: part.x + cx + rx, y: part.y + cy + ry }
}

export function pinWorld(part: Pick<PartInstance, 'type' | 'x' | 'y' | 'rotation'>, pin: string): Pt | null {
  const loc = PART_DEFS[part.type].pins[pin]
  return loc ? localToWorld(part, loc) : null
}

/** Döndürülmüş parçanın tuvaldeki sınır kutusu. */
export function partBounds(part: Pick<PartInstance, 'type' | 'x' | 'y' | 'rotation'>): { x: number; y: number; w: number; h: number } {
  const { w, h } = PART_DEFS[part.type]
  const cx = part.x + w / 2, cy = part.y + h / 2
  const sw = part.rotation === 90 || part.rotation === 270
  const bw = sw ? h : w, bh = sw ? w : h
  return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh }
}

/** Pinin parçadan dışarı doğru çıkış yönü (dünya ekseninde birim vektör): en yakın kenara göre, döndürme uygulanır. */
export function pinDir(part: Pick<PartInstance, 'type' | 'rotation'>, pin: string): Pt {
  const def = PART_DEFS[part.type]
  const p = def.pins[pin]
  if (!p) return { x: 0, y: 1 }
  const d = [
    { v: { x: -1, y: 0 }, d: p.x }, { v: { x: 1, y: 0 }, d: def.w - p.x },
    { v: { x: 0, y: -1 }, d: p.y }, { v: { x: 0, y: 1 }, d: def.h - p.y },
  ].sort((a, b) => a.d - b.d)[0].v
  switch (part.rotation) {
    case 90: return { x: -d.y, y: d.x }
    case 180: return { x: -d.x, y: -d.y }
    case 270: return { x: d.y, y: -d.x }
    default: return d
  }
}

const TRACE_STUB = 14, TRACE_CHAMFER = 8

/**
 * Kablo rotası (baskı devre izi): pinden yönünde kısa bir bacak, sonra yalnız yatay/dikey parçalar.
 * `db` sıfır vektörse (serbest uç, fare) bitiş bacağı yoktur. `lane` paralel izleri birbirinden ayırır.
 */
export function wireRoute(a: Pt, da: Pt, b: Pt, db: Pt, lane = 0): Pt[] {
  const free = db.x === 0 && db.y === 0
  const a1 = { x: a.x + da.x * TRACE_STUB, y: a.y + da.y * TRACE_STUB }
  const b1 = free ? b : { x: b.x + db.x * TRACE_STUB, y: b.y + db.y * TRACE_STUB }
  // İlk parça hep x ekseninde gitsin diye dikey çıkışlarda eksenleri takas et.
  const horiz = da.x !== 0
  const T = (p: Pt): Pt => (horiz ? p : { x: p.y, y: p.x })
  const A = T(a1), B = T(b1), dB = T(db)
  const dA = horiz ? da.x : da.y
  let mid: Pt[]
  if (free) mid = [{ x: B.x, y: A.y }]
  else if (dB.x !== 0) {
    if (dB.x === dA) {
      const X = dA > 0 ? Math.max(A.x, B.x) + Math.abs(lane) : Math.min(A.x, B.x) - Math.abs(lane)
      mid = [{ x: X, y: A.y }, { x: X, y: B.y }]
    } else if ((B.x - A.x) * dA > 0) {
      const X = (A.x + B.x) / 2 + lane
      mid = [{ x: X, y: A.y }, { x: X, y: B.y }]
    } else {
      const Y = (A.y + B.y) / 2 + lane
      mid = [{ x: A.x, y: Y }, { x: B.x, y: Y }]
    }
  } else mid = (B.x - A.x) * dA >= 0 ? [{ x: B.x, y: A.y }] : [{ x: A.x, y: B.y }]
  const raw = [a, a1, ...mid.map(T), b1, b] // T kendi tersidir
  const pts: Pt[] = []
  for (const q of raw) {
    const last = pts[pts.length - 1]
    if (last && last.x === q.x && last.y === q.y) continue
    pts.push(q)
  }
  // Aynı doğrultudaki ara noktaları at.
  return pts.filter((q, i) => {
    if (i === 0 || i === pts.length - 1) return true
    const p = pts[i - 1], n = pts[i + 1]
    return !((p.x === q.x && q.x === n.x) || (p.y === q.y && q.y === n.y))
  })
}

/** Kablo yolu: baskı devre izi gibi dik açılı, köşeleri 45° kesilmiş SVG yolu. */
export function wireTrace(a: Pt, da: Pt, b: Pt, db: Pt, lane = 0): string {
  const pts = wireRoute(a, da, b, db, lane)
  let d = `M${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], n = pts[i + 1]
    if (!n) { d += ` L${q.x} ${q.y}`; continue }
    const l1 = Math.hypot(q.x - p.x, q.y - p.y), l2 = Math.hypot(n.x - q.x, n.y - q.y)
    const c = Math.min(TRACE_CHAMFER, l1 / 2, l2 / 2)
    const u1 = { x: (q.x - p.x) / l1, y: (q.y - p.y) / l1 }, u2 = { x: (n.x - q.x) / l2, y: (n.y - q.y) / l2 }
    d += ` L${q.x - u1.x * c} ${q.y - u1.y * c} L${q.x + u2.x * c} ${q.y + u2.y * c}`
  }
  return d
}

/** Serbest uca (fare) giden önizleme izi. */
export const wirePreview = (a: Pt, da: Pt, b: Pt) => wireTrace(a, da, b, { x: 0, y: 0 })

export const WORLD = { w: 1200, h: 760 }
export const GRID = 10
export const snap = (v: number) => Math.round(v / GRID) * GRID
