// Garaj: uyumluluk motoru, performans hesapları ve DroneBuild JSON'u. DOM yok; aynı seçim → aynı çıktı.
// Fizik sabitleri ve momentum teorisi lib/drone/physics.ts'ten (yalnız okunur) gelir.
import { G, hoverPower, throttleFor } from '../physics'
import type { QuadParams, V3 } from '../flight3d'
import { QUAD_DEFAULTS } from '../flight3d'
import { PART_CATEGORIES, partById, type PartCategory } from './catalog'
import { CHAMP_RULES, champEligibility } from '../teknofest/sampiyona'

export type Selection = Partial<Record<PartCategory, string | null>>
export type Severity = 'error' | 'warning' | 'info'
export type RuleId = 'missing' | 'stack-fc' | 'stack-esc' | 'stack-mismatch' | 'prop-fit' | 'prop-motor' | 'cells-esc' | 'cells-motor' | 'cells-table' | 'esc-current' | 'battery-current' | 'uart' | 'twr' | 'champ'
export interface Issue { rule: RuleId; severity: Severity; tr: string; en: string }

/** Tablo itkisinden düşülen pay (gerçek pervane/ısınma/gerilim düşümü payı). */
export const THRUST_DERATE = 0.15
/** Betaflight benzeri varsayılan itki modeli (THR_MDL_FAC eşdeğeri). */
export const THRUST_MODEL = QUAD_DEFAULTS.thrustModel
/** Kablo, vida, kondansatör, XT60, anten gibi sayılmayan kütle: kuru kütlenin %6'sı. */
export const MISC_MASS_FRAC = 0.06
const FM = 0.55, DRIVE = 0.75, USABLE = 0.8, FC_RX_A = 0.3

export interface Metrics {
  cells: number
  /** Toplam kalkış kütlesi (AUW), g. */ auwG: number
  massG: Record<PartCategory | 'misc', number>
  /** Tek motor tablo itkisi, gf. */ tableThrustG: number
  /** Tek motor kullanılan itki (tablo × 0,85), gf. */ thrustG: number
  /** TWR = 4·itki / AUW. */ twr: number
  /** Askıda kalma gazı, 0..1 (THR_MDL_FAC ile). */ hoverThrottle: number
  hoverW: number; hoverA: number
  /** Tahmini askıda uçuş süresi, dk (%80 kullanılabilir kapasite). */ flightMin: number
  /** Motor başına tepe akım, A. */ peakA: number
  /** Dört motor tepe akımı toplamı, A. */ totalPeakA: number
  batteryMaxA: number
  uartsNeeded: number; uartsFree: number
}

export interface DroneBuild {
  schema: 'drone-build'; version: 1
  name: string
  /** Seçilen parça kimlikleri. */ parts: Record<PartCategory, string | null>
  complete: boolean
  /** Hatasız mı (eksik parça da hatadır). */ ok: boolean
  issues: Issue[]
  /** Parça eksik ya da itki tablosu yoksa null. */ metrics: Metrics | null
  /** Fizik modeline aktarım için ham geometri. */ geometry: { armM: number; propInch: number; motorMassG: number } | null
}

const issue = (rule: RuleId, severity: Severity, tr: string, en: string): Issue => ({ rule, severity, tr, en })

/** Yalnız seçilmiş parçalar arasındaki kuralları denetler; eksik parça bir "missing" bilgisi üretir. */
export function checkCompatibility(sel: Selection): Issue[] {
  const frame = partById('frame', sel.frame), motor = partById('motor', sel.motor), esc = partById('esc', sel.esc)
  const prop = partById('prop', sel.prop), bat = partById('battery', sel.battery), fc = partById('fc', sel.fc)
  const rx = partById('rx', sel.rx), vtx = partById('vtx', sel.vtx)
  const out: Issue[] = []

  const missing = PART_CATEGORIES.filter((c) => !partById(c, sel[c]))
  if (missing.length) {
    out.push(issue('missing', 'info', `Eksik parça: ${missing.map(labelTr).join(', ')}.`, `Missing parts: ${missing.map(labelEn).join(', ')}.`))
  }

  if (frame && fc && !frame.stacks.includes(fc.stack)) {
    out.push(issue('stack-fc', 'error', `FC deliği ${fc.stack}×${fc.stack} mm, ama çerçeve yalnız ${frame.stacks.map((s) => `${s}×${s}`).join(' / ')} mm destekliyor. FC çerçeveye vidalanamaz.`,
      `The FC uses ${fc.stack}×${fc.stack} mm holes, but the frame only supports ${frame.stacks.map((s) => `${s}×${s}`).join(' / ')} mm. The FC cannot be bolted on.`))
  }
  if (frame && esc && !frame.stacks.includes(esc.stack)) {
    out.push(issue('stack-esc', 'error', `ESC deliği ${esc.stack}×${esc.stack} mm, ama çerçeve yalnız ${frame.stacks.map((s) => `${s}×${s}`).join(' / ')} mm destekliyor. ESC çerçeveye vidalanamaz.`,
      `The ESC uses ${esc.stack}×${esc.stack} mm holes, but the frame only supports ${frame.stacks.map((s) => `${s}×${s}`).join(' / ')} mm. The ESC cannot be bolted on.`))
  }
  if (fc && esc && fc.stack !== esc.stack) {
    out.push(issue('stack-mismatch', 'error', `FC (${fc.stack} mm) ve ESC (${esc.stack} mm) delik aralığı farklı; üst üste istiflenemez.`,
      `FC (${fc.stack} mm) and ESC (${esc.stack} mm) hole spacing differ; they cannot be stacked.`))
  }

  if (frame && prop && prop.diameterInch > frame.maxPropInch + 1e-9) {
    out.push(issue('prop-fit', 'error', `${prop.diameterInch}" pervane bu çerçeveye sığmaz (en fazla ${frame.maxPropInch}"). Pervane kolları ya da komşu pervaneyi keser.`,
      `A ${prop.diameterInch}" propeller does not fit this frame (max ${frame.maxPropInch}"). It would hit the arms or the neighbouring prop.`))
  }
  if (motor && prop && (prop.diameterInch < motor.propMinInch - 1e-9 || prop.diameterInch > motor.propMaxInch + 1e-9)) {
    out.push(issue('prop-motor', 'warning', `${motor.name} için önerilen pervane ${motor.propMinInch}–${motor.propMaxInch}"; ${prop.diameterInch}" ile itki tablosu geçerli değildir, akım aşırı yükselebilir ya da itki düşebilir.`,
      `The recommended prop for ${motor.name} is ${motor.propMinInch}–${motor.propMaxInch}"; with ${prop.diameterInch}" the thrust table is not valid and current may spike or thrust drop.`))
  }

  if (bat && esc && (bat.cells < esc.minCells || bat.cells > esc.maxCells)) {
    out.push(issue('cells-esc', 'error', `${bat.cells}S batarya ESC'nin gerilim aralığının (${esc.minCells}–${esc.maxCells}S) dışında${bat.cells > esc.maxCells ? '; ESC yanar' : '; ESC çalışmaz'}.`,
      `A ${bat.cells}S battery is outside the ESC voltage range (${esc.minCells}–${esc.maxCells}S)${bat.cells > esc.maxCells ? '; the ESC will burn out' : '; the ESC will not run'}.`))
  }
  if (bat && motor && (bat.cells < motor.minCells || bat.cells > motor.maxCells)) {
    out.push(issue('cells-motor', 'error', `${bat.cells}S batarya ${motor.name} motorunun gerilim aralığının (${motor.minCells}–${motor.maxCells}S) dışında${bat.cells > motor.maxCells ? '; motor aşırı devir ve akımla ısınır' : '; itki yetmez'}.`,
      `A ${bat.cells}S battery is outside the ${motor.name} voltage range (${motor.minCells}–${motor.maxCells}S)${bat.cells > motor.maxCells ? '; the motor overspeeds and overheats' : '; thrust falls short'}.`))
  } else if (bat && motor && !motor.table[bat.cells]) {
    out.push(issue('cells-table', 'warning', `${motor.name} için ${bat.cells}S satırı itki tablosunda yok; itki ve akım hesaplanamadı.`, `${motor.name} has no ${bat.cells}S row in its thrust table; thrust and current cannot be computed.`))
  }

  const row = motor && bat ? motor.table[bat.cells] : undefined
  if (row && esc) {
    if (row.peakA > esc.burstA) {
      out.push(issue('esc-current', 'error', `Motor tepe akımı ${row.peakA} A, ESC'nin anlık sınırı ${esc.burstA} A'yı aşıyor; ESC yanar.`, `Motor peak current ${row.peakA} A exceeds the ESC burst limit ${esc.burstA} A; the ESC will burn out.`))
    } else if (row.peakA > esc.contA) {
      out.push(issue('esc-current', 'warning', `Motor tepe akımı ${row.peakA} A, ESC'nin sürekli değeri ${esc.contA} A'nın üstünde. Kısa süreli tolere edilir ama ısınır; daha güçlü ESC seç.`, `Motor peak current ${row.peakA} A is above the ESC continuous rating ${esc.contA} A. Short bursts are tolerated but it will run hot; pick a stronger ESC.`))
    }
  }
  if (row && bat) {
    const total = 4 * row.peakA, lim = bat.cRating * bat.mAh / 1000
    if (total > lim) {
      const hard = total > lim * 1.5
      out.push(issue('battery-current', hard ? 'error' : 'warning', `Dört motor tam gazda ~${total.toFixed(0)} A çeker, batarya sınırı ${lim.toFixed(0)} A (${bat.cRating}C × ${bat.mAh / 1000} Ah). ${hard ? 'Paket şişer ya da gerilim çöker.' : 'C değerleri çoğu zaman şişirilmiştir; tam gazı kısa tut, paket ısınır.'}`,
        `Four motors draw ~${total.toFixed(0)} A at full throttle, the battery limit is ${lim.toFixed(0)} A (${bat.cRating}C × ${bat.mAh / 1000} Ah). ${hard ? 'The pack will puff or voltage will sag.' : 'C ratings are often inflated; keep full throttle short, the pack will heat up.'}`))
    }
  }

  if (fc && (rx || vtx || esc)) {
    const need = (rx?.uartsUsed ?? 0) + (vtx?.uartsUsed ?? 0) + (esc?.telemetryUart ? 1 : 0)
    if (need > fc.uarts) {
      out.push(issue('uart', 'error', `FC'de ${fc.uarts} boş UART var, ama alıcı, VTX ve ESC telemetrisi ${need} istiyor. Daha çok UART'lı FC seç ya da UART'sız (analog AIO) VTX kullan.`,
        `The FC has ${fc.uarts} free UARTs but receiver, VTX and ESC telemetry need ${need}. Pick an FC with more UARTs or a UART-free (analog AIO) VTX.`))
    }
  }
  out.push(...champIssues(frame?.wheelbaseMm, prop?.diameterInch, bat?.cells))
  return out
}

/**
 * TEKNOFEST Drone Şampiyonası uygunluğu (uyarı): motordan motora 180–250 mm, pervane ≤ 5,5", batarya ≤ 6S.
 * Yalnız seçilmiş parçalar denetlenir; ihlal yoksa sessiz kalır. Yarışmaya girmeyecek yapılar için yalnız bilgidir.
 */
export function champIssues(wheelbaseMm?: number, propInch?: number, cells?: number): Issue[] {
  const e = champEligibility({ wheelbaseMm: wheelbaseMm ?? 200, propInch: propInch ?? 5, cells: cells ?? 4 })
  const tr: string[] = [], en: string[] = []
  if (wheelbaseMm !== undefined && !e.wheelbaseOk) { tr.push(`motordan motora ${wheelbaseMm} mm (180–250 mm olmalı)`); en.push(`${wheelbaseMm} mm motor to motor (must be 180–250 mm)`) }
  if (propInch !== undefined && !e.propOk) { tr.push(`${propInch}" pervane (en çok ${CHAMP_RULES.maxPropInch}")`); en.push(`${propInch}" propeller (max ${CHAMP_RULES.maxPropInch}")`) }
  if (cells !== undefined && !e.cellsOk) { tr.push(`${cells}S batarya (en çok ${CHAMP_RULES.maxCells}S)`); en.push(`${cells}S battery (max ${CHAMP_RULES.maxCells}S)`) }
  if (!tr.length) return []
  return [issue('champ', 'warning', `TEKNOFEST Drone Şampiyonası uygunluğu: ${tr.join('; ')}. Bu yapı yarışmaya giremez.`, `TEKNOFEST Drone Championship eligibility: ${en.join('; ')}. This build cannot enter the competition.`)]
}

const labelTr = (c: PartCategory) => CATEGORY_TR[c]
const labelEn = (c: PartCategory) => CATEGORY_EN[c]
const CATEGORY_TR: Record<PartCategory, string> = { frame: 'çerçeve', motor: 'motor', esc: 'ESC', prop: 'pervane', battery: 'batarya', fc: 'FC', rx: 'alıcı', vtx: 'VTX/kamera' }
const CATEGORY_EN: Record<PartCategory, string> = { frame: 'frame', motor: 'motor', esc: 'ESC', prop: 'propeller', battery: 'battery', fc: 'FC', rx: 'receiver', vtx: 'VTX/camera' }

/** AUW, TWR, askıda gaz ve uçuş süresi. Tüm parçalar seçili ve itki tablosunda hücre satırı varsa; yoksa null. */
export function computeMetrics(sel: Selection): Metrics | null {
  const frame = partById('frame', sel.frame), motor = partById('motor', sel.motor), esc = partById('esc', sel.esc)
  const prop = partById('prop', sel.prop), bat = partById('battery', sel.battery), fc = partById('fc', sel.fc)
  const rx = partById('rx', sel.rx), vtx = partById('vtx', sel.vtx)
  if (!frame || !motor || !esc || !prop || !bat || !fc || !rx || !vtx) return null
  const row = motor.table[bat.cells]
  if (!row) return null
  const massG = { frame: frame.massG, motor: 4 * motor.massG, esc: esc.massG, prop: 4 * prop.massG, battery: bat.massG, fc: fc.massG, rx: rx.massG, vtx: vtx.massG, misc: 0 }
  massG.misc = MISC_MASS_FRAC * (massG.frame + massG.motor + massG.esc + massG.prop + massG.fc + massG.rx + massG.vtx + massG.battery)
  const auwG = Object.values(massG).reduce((a, b) => a + b, 0)
  const thrustG = row.thrustG * (1 - THRUST_DERATE)
  const twr = 4 * thrustG / auwG
  const hoverThrottle = twr > 1 ? throttleFor(1 / twr, THRUST_MODEL) : 1
  const voltage = bat.cells * 3.7
  const hoverW = hoverPower(auwG / 1000, 4, prop.diameterInch, FM, DRIVE)
  const hoverA = hoverW / voltage + FC_RX_A + vtx.currentA
  const ah = bat.mAh / 1000
  return {
    cells: bat.cells, auwG, massG, tableThrustG: row.thrustG, thrustG, twr, hoverThrottle, hoverW, hoverA,
    flightMin: USABLE * ah / hoverA * 60, peakA: row.peakA, totalPeakA: 4 * row.peakA, batteryMaxA: bat.cRating * ah,
    uartsNeeded: rx.uartsUsed + vtx.uartsUsed + (esc.telemetryUart ? 1 : 0), uartsFree: fc.uarts,
  }
}

/** TWR için bilgi/uyarı/hata (hover yoksa hata). */
function twrIssue(m: Metrics): Issue | null {
  if (m.twr < 1.2) return issue('twr', 'error', `TWR ${m.twr.toFixed(2)}:1; drone havalanamaz ya da kontrol payı yok. En az 2:1 gerekir.`, `TWR ${m.twr.toFixed(2)}:1; the drone cannot lift off or has no control margin. At least 2:1 is needed.`)
  if (m.twr < 4) return issue('twr', 'warning', `TWR ${m.twr.toFixed(2)}:1; havalanır ama çevik değil (görüntü/yük taşıma sınıfı). Freestyle için ≥ 8:1 hedeflenir.`, `TWR ${m.twr.toFixed(2)}:1; it flies but is sluggish (camera/payload class). Freestyle aims for ≥ 8:1.`)
  if (m.twr < 8) return issue('twr', 'info', `TWR ${m.twr.toFixed(2)}:1; sinematik ve uzun menzil için yeterli, freestyle için ≥ 8:1 daha iyi.`, `TWR ${m.twr.toFixed(2)}:1; fine for cinematic and long range, ≥ 8:1 is better for freestyle.`)
  return null
}

export function createBuild(sel: Selection, name = 'Drone'): DroneBuild {
  const parts = Object.fromEntries(PART_CATEGORIES.map((c) => [c, partById(c, sel[c]) ? (sel[c] as string) : null])) as Record<PartCategory, string | null>
  const issues = checkCompatibility(parts)
  const metrics = computeMetrics(parts)
  if (metrics) { const t = twrIssue(metrics); if (t) issues.push(t) }
  const frame = partById('frame', parts.frame), prop = partById('prop', parts.prop), motor = partById('motor', parts.motor)
  const complete = PART_CATEGORIES.every((c) => parts[c])
  return {
    schema: 'drone-build', version: 1, name, parts, complete,
    ok: complete && !issues.some((i) => i.severity === 'error'),
    issues, metrics,
    geometry: frame && prop && motor ? { armM: frame.wheelbaseMm / 2000, propInch: prop.diameterInch, motorMassG: motor.massG } : null,
  }
}

/**
 * DroneBuild → flight3d.ts QuadParams. Parça eksikse ya da itki hesaplanamıyorsa null.
 * Kütle: AUW; kol: çapraz mesafe / 2; motor başına azami itki: tablo × 0,85. Eylemsizlik: dört motor+pervane nokta kütlesi kolda,
 * gövde (geri kalan kütle) yarıçapı ~0,25·kol bir disk. Sapma torku katsayısı ve motor gecikmesi pervane çapıyla ölçeklenir.
 */
export function buildToQuadParams(build: DroneBuild): QuadParams | null {
  const m = build.metrics, g = build.geometry
  if (!m || !g) return null
  const auw = m.auwG / 1000
  const mMot = (m.massG.motor + m.massG.prop) / 4000
  const mBody = auw - 4 * mMot
  const l = g.armM / Math.SQRT2
  const rb = Math.min(0.06, 0.25 * g.armM)
  const ixx = 4 * mMot * l * l + mBody * rb * rb / 4
  const izz = 4 * mMot * g.armM * g.armM + mBody * rb * rb / 2
  const inertia: V3 = [ixx, ixx, izz]
  return {
    ...QUAD_DEFAULTS,
    massKg: auw, payloadKg: 0, armM: g.armM,
    maxThrustN: m.thrustG / 1000 * G,
    thrustModel: THRUST_MODEL,
    motorTau: 0.02 + 0.004 * g.propInch,
    inertia, kYaw: 0.0016 * g.propInch,
  }
}

/** Seçimden doğrudan JSON metni (indirme/kaydetme için). */
export const serializeBuild = (b: DroneBuild) => JSON.stringify(b, null, 2)
