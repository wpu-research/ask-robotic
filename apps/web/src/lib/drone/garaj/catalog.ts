// Garaj: sanal montaj atölyesinin parça kataloğu. DOM yok. Sayılar gerçekçi tipik değerlerdir (üretici tablosu her zaman önce
// gelir). Motor itkisi ve tepe akımı "itki tablosundan" gelir: hücre sayısına göre ayrı satır; tablo değeri hesapta %15 düşülür.
// Kütleler gram, çaplar inç ya da mm. Bu dosya lib/drone/parts.ts'in anlatım metinlerinden bağımsızdır (yalnız anahtar adları örtüşür:
// frame, motor, esc, prop, lipo→battery, fc, rc→rx, camera→vtx).

export type PartCategory = 'frame' | 'motor' | 'esc' | 'prop' | 'battery' | 'fc' | 'rx' | 'vtx'
export const PART_CATEGORIES: PartCategory[] = ['frame', 'motor', 'esc', 'prop', 'battery', 'fc', 'rx', 'vtx']
export const CATEGORY_LABEL: Record<PartCategory, { tr: string; en: string }> = {
  frame: { tr: 'Çerçeve', en: 'Frame' },
  motor: { tr: 'Motor', en: 'Motor' },
  esc: { tr: 'ESC', en: 'ESC' },
  prop: { tr: 'Pervane', en: 'Propeller' },
  battery: { tr: 'Batarya', en: 'Battery' },
  fc: { tr: 'Uçuş kontrolcüsü (FC)', en: 'Flight controller (FC)' },
  rx: { tr: 'Alıcı', en: 'Receiver' },
  vtx: { tr: 'VTX / kamera', en: 'VTX / camera' },
}

/** Stack (FC/ESC) montaj deliği aralığı, mm. */
export type StackMm = 20 | 30.5

interface Base { id: string; name: string; massG: number }
export interface FrameSpec extends Base { category: 'frame'; sizeInch: number; wheelbaseMm: number; maxPropInch: number; stacks: StackMm[] }
export interface MotorThrustRow { /** Tabloda tam gazda, bir motor, gf. */ thrustG: number; /** Aynı satırda tepe akım, A. */ peakA: number }
export interface MotorSpec extends Base {
  category: 'motor'; kv: number; statorDiaMm: number; statorHeightMm: number
  minCells: number; maxCells: number; propMinInch: number; propMaxInch: number
  /** Hücre sayısı → itki tablosu satırı (tablo değeri, %15 düşülmeden). */ table: Partial<Record<number, MotorThrustRow>>
}
export interface EscSpec extends Base {
  category: 'esc'; contA: number; burstA: number; minCells: number; maxCells: number; stack: StackMm
  /** Telemetri/akım sensörü bir UART tüketir. */ telemetryUart: boolean
}
export interface PropSpec extends Base { category: 'prop'; diameterInch: number; pitchInch: number; blades: number }
export interface BatterySpec extends Base {
  category: 'battery'; cells: number; mAh: number; cRating: number; chem: 'LiPo' | 'Li-ion'
  /** Kutu boyutu mm (3B önizleme için). */ dimsMm: [number, number, number]
}
export interface FcSpec extends Base {
  category: 'fc'; mcu: 'F4' | 'F7' | 'H7'; stack: StackMm; /** Çevre birimleri için boş UART sayısı. */ uarts: number; firmware: string
}
export interface RxSpec extends Base { category: 'rx'; protocol: string; band: string; uartsUsed: number; rangeKm: number }
export interface VtxSpec extends Base { category: 'vtx'; system: 'analog' | 'dji' | 'walksnail' | 'hdzero'; uartsUsed: number; currentA: number; label: string }
export type AnyPart = FrameSpec | MotorSpec | EscSpec | PropSpec | BatterySpec | FcSpec | RxSpec | VtxSpec

export const FRAMES: FrameSpec[] = [
  { id: 'frame-3in-142', category: 'frame', name: '3" Cinewhoop/toothpick 142 mm', massG: 32, sizeInch: 3, wheelbaseMm: 142, maxPropInch: 3.1, stacks: [20] },
  { id: 'frame-5in-225', category: 'frame', name: '5" Freestyle 225 mm', massG: 118, sizeInch: 5, wheelbaseMm: 225, maxPropInch: 5.1, stacks: [20, 30.5] },
  { id: 'frame-5in-210', category: 'frame', name: '5" Yarış 210 mm (20×20)', massG: 82, sizeInch: 5, wheelbaseMm: 210, maxPropInch: 5.1, stacks: [20] },
  { id: 'frame-7in-315', category: 'frame', name: '7" Uzun menzil 315 mm', massG: 165, sizeInch: 7, wheelbaseMm: 315, maxPropInch: 7.1, stacks: [20, 30.5] },
  { id: 'frame-x500', category: 'frame', name: 'X500 500 mm (10")', massG: 340, sizeInch: 10, wheelbaseMm: 500, maxPropInch: 10.5, stacks: [30.5] },
]

export const MOTORS: MotorSpec[] = [
  { id: 'motor-1404-3850', category: 'motor', name: '1404 3850KV', massG: 8.5, kv: 3850, statorDiaMm: 14, statorHeightMm: 4, minCells: 2, maxCells: 4, propMinInch: 2.5, propMaxInch: 3.1, table: { 3: { thrustG: 215, peakA: 10 }, 4: { thrustG: 330, peakA: 16 } } },
  { id: 'motor-2207-1750', category: 'motor', name: '2207 1750KV', massG: 32, kv: 1750, statorDiaMm: 22, statorHeightMm: 7, minCells: 4, maxCells: 6, propMinInch: 5, propMaxInch: 5.1, table: { 4: { thrustG: 1150, peakA: 28 }, 5: { thrustG: 1500, peakA: 36 }, 6: { thrustG: 1850, peakA: 42 } } },
  { id: 'motor-2306-2450', category: 'motor', name: '2306 2450KV', massG: 33, kv: 2450, statorDiaMm: 23, statorHeightMm: 6, minCells: 3, maxCells: 4, propMinInch: 5, propMaxInch: 5.1, table: { 3: { thrustG: 1050, peakA: 32 }, 4: { thrustG: 1500, peakA: 48 } } },
  { id: 'motor-2806-1300', category: 'motor', name: '2806.5 1300KV', massG: 52, kv: 1300, statorDiaMm: 28, statorHeightMm: 6.5, minCells: 4, maxCells: 6, propMinInch: 6.5, propMaxInch: 7.1, table: { 4: { thrustG: 1250, peakA: 24 }, 6: { thrustG: 1900, peakA: 32 } } },
  { id: 'motor-2216-920', category: 'motor', name: '2216 920KV', massG: 66, kv: 920, statorDiaMm: 22, statorHeightMm: 16, minCells: 3, maxCells: 4, propMinInch: 9, propMaxInch: 10.5, table: { 3: { thrustG: 800, peakA: 14 }, 4: { thrustG: 1250, peakA: 18 } } },
]

export const ESCS: EscSpec[] = [
  { id: 'esc-12a-20', category: 'esc', name: '12A 4-in-1 (20×20, 2–4S)', massG: 5, contA: 12, burstA: 15, minCells: 2, maxCells: 4, stack: 20, telemetryUart: false },
  { id: 'esc-35a-20', category: 'esc', name: '35A 4-in-1 (20×20, 3–6S)', massG: 9, contA: 35, burstA: 45, minCells: 3, maxCells: 6, stack: 20, telemetryUart: true },
  { id: 'esc-45a-305', category: 'esc', name: '45A 4-in-1 (30.5×30.5, 3–6S)', massG: 16, contA: 45, burstA: 55, minCells: 3, maxCells: 6, stack: 30.5, telemetryUart: true },
  { id: 'esc-60a-305', category: 'esc', name: '60A 4-in-1 (30.5×30.5, 3–6S)', massG: 19, contA: 60, burstA: 75, minCells: 3, maxCells: 6, stack: 30.5, telemetryUart: true },
  { id: 'esc-30a-305-4s', category: 'esc', name: '30A 4-in-1 (30.5×30.5, 2–4S)', massG: 13, contA: 30, burstA: 40, minCells: 2, maxCells: 4, stack: 30.5, telemetryUart: false },
]

export const PROPS: PropSpec[] = [
  { id: 'prop-3030', category: 'prop', name: '3030 (3×3×3)', massG: 1.4, diameterInch: 3, pitchInch: 3, blades: 3 },
  { id: 'prop-5143', category: 'prop', name: '5143 (5.1×4.3×3)', massG: 4.4, diameterInch: 5.1, pitchInch: 4.3, blades: 3 },
  { id: 'prop-5045-2', category: 'prop', name: '5045 (5×4.5×2)', massG: 3.6, diameterInch: 5, pitchInch: 4.5, blades: 2 },
  { id: 'prop-7040', category: 'prop', name: '7040 (7×4×2)', massG: 8.5, diameterInch: 7, pitchInch: 4, blades: 2 },
  { id: 'prop-1045', category: 'prop', name: '1045 (10×4.5×2)', massG: 13, diameterInch: 10, pitchInch: 4.5, blades: 2 },
]

export const BATTERIES: BatterySpec[] = [
  { id: 'bat-4s-650', category: 'battery', name: '4S 650 mAh 75C LiPo', massG: 78, cells: 4, mAh: 650, cRating: 75, chem: 'LiPo', dimsMm: [60, 22, 24] },
  { id: 'bat-4s-1500', category: 'battery', name: '4S 1500 mAh 100C LiPo', massG: 175, cells: 4, mAh: 1500, cRating: 100, chem: 'LiPo', dimsMm: [75, 36, 26] },
  { id: 'bat-6s-1300', category: 'battery', name: '6S 1300 mAh 100C LiPo', massG: 205, cells: 6, mAh: 1300, cRating: 100, chem: 'LiPo', dimsMm: [75, 36, 38] },
  { id: 'bat-6s-2200', category: 'battery', name: '6S 2200 mAh 100C LiPo', massG: 330, cells: 6, mAh: 2200, cRating: 100, chem: 'LiPo', dimsMm: [100, 38, 40] },
  { id: 'bat-4s-5000', category: 'battery', name: '4S 5000 mAh 50C LiPo', massG: 480, cells: 4, mAh: 5000, cRating: 50, chem: 'LiPo', dimsMm: [138, 44, 26] },
]

export const FCS: FcSpec[] = [
  { id: 'fc-f4-aio-20', category: 'fc', name: 'F4 AIO (20×20, 2 UART)', massG: 6, mcu: 'F4', stack: 20, uarts: 2, firmware: 'Betaflight' },
  { id: 'fc-f4-305', category: 'fc', name: 'F405 (30.5×30.5, 3 UART)', massG: 9, mcu: 'F4', stack: 30.5, uarts: 3, firmware: 'Betaflight' },
  { id: 'fc-f7-20', category: 'fc', name: 'F722 (20×20, 4 UART)', massG: 7, mcu: 'F7', stack: 20, uarts: 4, firmware: 'Betaflight / INAV' },
  { id: 'fc-f7-305', category: 'fc', name: 'F722 (30.5×30.5, 5 UART)', massG: 10, mcu: 'F7', stack: 30.5, uarts: 5, firmware: 'Betaflight / INAV' },
  { id: 'fc-h7-305', category: 'fc', name: 'H743 (30.5×30.5, 7 UART)', massG: 14, mcu: 'H7', stack: 30.5, uarts: 7, firmware: 'ArduPilot / PX4 / Betaflight' },
]

export const RXS: RxSpec[] = [
  { id: 'rx-elrs-24', category: 'rx', name: 'ELRS 2.4 GHz nano alıcı', massG: 0.7, protocol: 'CRSF', band: '2.4 GHz', uartsUsed: 1, rangeKm: 5 },
  { id: 'rx-elrs-900', category: 'rx', name: 'ELRS 900 MHz uzun menzil alıcı', massG: 1.5, protocol: 'CRSF', band: '868/915 MHz', uartsUsed: 1, rangeKm: 30 },
  { id: 'rx-crsf-nano', category: 'rx', name: 'TBS Crossfire Nano RX', massG: 0.8, protocol: 'CRSF', band: '868/915 MHz', uartsUsed: 1, rangeKm: 20 },
  { id: 'rx-sbus', category: 'rx', name: 'FrSky R-XSR (SBUS)', massG: 1.5, protocol: 'SBUS', band: '2.4 GHz', uartsUsed: 1, rangeKm: 1.5 },
]

export const VTXS: VtxSpec[] = [
  { id: 'vtx-analog-aio', category: 'vtx', name: 'Analog AIO kamera + VTX 25 mW', massG: 4, system: 'analog', uartsUsed: 0, currentA: 0.35, label: 'Analog 5.8 GHz, UART yok' },
  { id: 'vtx-analog-800', category: 'vtx', name: 'Analog VTX 800 mW + kamera (SmartAudio)', massG: 12, system: 'analog', uartsUsed: 1, currentA: 0.9, label: 'Analog 5.8 GHz, SmartAudio' },
  { id: 'vtx-hdzero', category: 'vtx', name: 'HDZero VTX + kamera', massG: 9, system: 'hdzero', uartsUsed: 1, currentA: 1.2, label: 'HDZero, dijital' },
  { id: 'vtx-walksnail', category: 'vtx', name: 'Walksnail Avatar VTX + kamera', massG: 14, system: 'walksnail', uartsUsed: 1, currentA: 1.4, label: 'Walksnail, dijital' },
  { id: 'vtx-dji-o3', category: 'vtx', name: 'DJI O3 Air Unit', massG: 36, system: 'dji', uartsUsed: 1, currentA: 1.8, label: 'DJI O3, dijital' },
]

export interface Catalog { frame: FrameSpec[]; motor: MotorSpec[]; esc: EscSpec[]; prop: PropSpec[]; battery: BatterySpec[]; fc: FcSpec[]; rx: RxSpec[]; vtx: VtxSpec[] }
export const CATALOG: Catalog = { frame: FRAMES, motor: MOTORS, esc: ESCS, prop: PROPS, battery: BATTERIES, fc: FCS, rx: RXS, vtx: VTXS }

export function partById<C extends PartCategory>(cat: C, id: string | null | undefined): Extract<AnyPart, { category: C }> | null {
  if (!id) return null
  return ((CATALOG[cat] as AnyPart[]).find((p) => p.id === id) as Extract<AnyPart, { category: C }> | undefined) ?? null
}
