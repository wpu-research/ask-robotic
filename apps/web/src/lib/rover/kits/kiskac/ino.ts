// Kıskaçlı robot .ino üretimi. Sürüş ve mesafe kodu rover üreticisinden gelir; kıskaç blokları önce rover'ın
// anladığı bloklara çevrilir (servo / işlev çağrısı), sonra yardımcı işlevler eklenir. Yön sensörü yoktur: dönüşler süreyle.
import type { MikroProject } from '@/lib/mikro/types'
import { PIN_ROLES, type RoverPins } from '../../contract'
import { roverIno } from '../../ino'

/** Servo açıları (rover ölçeği: servoya 90 + derece yazılır). */
const OPEN = 0, CLOSED = -60
/** Simülatördeki yansıma değerleri; gerçek sensörde kalibre edilir. */
const REFLECT: Record<string, number> = { kirmizi: 58, yesil: 34, mavi: 27, sari: 81 }

type Node = Record<string, unknown>

/** Blok ağacındaki kıskaç bloklarını çevirir ve gereken yardımcıları toplar. */
function rewrite(v: unknown, used: Set<string>): unknown {
  if (Array.isArray(v)) return v.map((x) => rewrite(x, used))
  if (!v || typeof v !== 'object') return v
  const n = Object.fromEntries(Object.entries(v as Node).map(([k, x]) => [k, rewrite(x, used)])) as Node
  const f = (n.fields ?? {}) as Node
  const call = (name: string) => ({ ...n, type: 'procedures_callreturn', fields: {}, extraState: { name } })
  if (n.type === 'rb_grip') {
    const deg = f.ACTION === 'open' ? OPEN : CLOSED
    return { ...n, type: 'rb_servo', fields: {}, inputs: { DEG: { block: { type: 'math_number', fields: { NUM: deg } } } } }
  }
  if (n.type === 'rb_holding') { used.add('holding'); return call('kiskacDolu') }
  if (n.type === 'rb_held_is') {
    const c = String(f.C) in REFLECT ? String(f.C) : 'kirmizi'
    used.add(c)
    return call(`kupRengi_${c}`)
  }
  return n
}

export function kiskacIno(project: MikroProject, pins: Record<string, string | null>, o: { title?: string } = {}): { code: string; warnings: string[] } {
  const used = new Set<string>()
  const workspace = rewrite(project.workspace, used) as MikroProject['workspace']
  const roverPins = Object.fromEntries(PIN_ROLES.map((r) => [r, pins[r] ?? null])) as RoverPins
  const base = roverIno({ ...project, workspace }, roverPins, o)

  const gyro = (s: string) => /jiroskop/i.test(s)
  const warnings = base.warnings.filter((w) => !gyro(w))
  let code = base.code
    .replace('// UYARI: jiroskop bağlı değil; dönüş açısı hep 0 kalır.', '// Bu robotta yön sensörü yok.')
    .replace('// UYARI: jiroskop bağlı değil; açı süreden tahmin edilir (teker arası 13 cm, tam hızda ~34 cm/sn).',
      '// Dönüş süreden tahmin edilir (teker arası 12 cm, tam hızda ~34 cm/sn). 6.0 sayısını ayarlayarak kalibre et.')
    .split('\n').filter((l) => !(l.startsWith('// UYARI:') && gyro(l))).join('\n')
    .replace('* 6.5;', '* 6.0;')
    .replace('65 mm teker, tam hızda ~600 °/sn', '56 mm teker, tam hızda ~700 °/sn')
    .replace('Kendi roverında', 'Kendi robotunda')
    .replace('roverı havaya kaldır', 'robotu havaya kaldır')
    .replace('// 0 = ileri', '// kıskaç açık')
    .replace('// 0 ileri, +90 sol, -90 sağ (servoda 90 + derece).', `// Kıskaç servosu: ${OPEN} açık, ${CLOSED} kapalı (servoya 90 + derece yazılır). Küpüne göre ayarla.`)
    .replaceAll('servoBak', 'kiskacServo')

  if (used.size) {
    const protos: string[] = []
    const defs: string[] = []
    const fn = (name: string, ...body: string[]) => { protos.push(`bool ${name}();`); defs.push(`bool ${name}() {`, ...body, '}', '') }
    if (used.delete('holding')) fn('kiskacDolu', code.includes('int servoAci') ? '  return servoAci < 0;  // kuvvet sensörü yok: kıskaç kapalıysa dolu sayılır' : '  return false;')
    if (used.size) {
      const pin = /^A[0-5]$/.test(pins.COLOR ?? '') ? pins.COLOR : null
      if (!pin) warnings.push('COLOR pini analog bir pine bağlı değil: renk okunamaz.')
      else {
        protos.unshift(`const int COLOR = ${pin};`, 'int kupYansima();')
        defs.unshift('// IR renk sensörü: küpten yansıyan ışık %0-100. Değerleri seri ekrana yazdırıp referans sayıları kalibre et.',
          'int kupYansima() {', '  return 100 - analogRead(COLOR) * 100L / 1023;', '}', '')
      }
      for (const c of used) {
        if (!pin) { fn(`kupRengi_${c}`, '  return false;  // UYARI: renk sensörü bağlı değil.'); continue }
        // en yakın referans rengi
        const tests = Object.entries(REFLECT).filter(([k]) => k !== c).map(([, v]) => `abs(y - ${REFLECT[c]}) < abs(y - ${v})`)
        fn(`kupRengi_${c}`, '  int y = kupYansima();', `  return ${tests.join(' && ')};`)
      }
    }
    // bildirimler en başta, tanımlar setup'tan önce (servo değişkenlerinden sonra)
    const lines = code.split('\n')
    let at = lines.indexOf('') + 1
    while (lines[at]?.startsWith('#include')) at++
    lines.splice(at, 0, ...protos, '')
    lines.splice(lines.indexOf('void setup() {'), 0, ...defs)
    code = lines.join('\n')
  }
  return { code, warnings }
}
