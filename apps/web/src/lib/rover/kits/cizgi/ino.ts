// Arduino kodu: rover üreticisi (lib/rover/ino.ts) yeniden kullanılır; rover'a özgü pinler boş verilir ve
// bu robota ait olmayan uyarılar ve ölçüler (jiroskop, 65 mm teker, 13 cm teker arası) uyarlanır.
import type { MikroProject } from '@/lib/mikro/types'
import { PIN_ROLES as ROVER_ROLES, type RoverPins } from '../../contract'
import { roverIno } from '../../ino'

/** Jiroskop bu robotta hiç yok: onunla ilgili rover uyarıları gösterilmez. */
const NOISE = /SDA pini bağlı değil|SCL pini bağlı değil|Jiroskop bağlı değil: dönüşler/

export function ino(code: MikroProject, pins: Record<string, string | null>, o: { title?: string } = {}): { code: string; warnings: string[] } {
  const all = Object.fromEntries(ROVER_ROLES.map((r) => [r, pins[r] ?? null])) as RoverPins
  const out = roverIno(code, all, { title: o.title ?? code.name ?? 'Çizgi izleyen robot' })
  // dönüşler süreyle yapıldığı için kullanılmayan boş jiroskop fonksiyonu atılır (rb_heading kullanılmıyorsa)
  const stub = '// UYARI: jiroskop bağlı değil; dönüş açısı hep 0 kalır.\nfloat yonGuncelle() {\n  return yonAcisi;\n}\n\n'
  const rest = out.code.replace(stub, '')
  const base = rest.includes('yonGuncelle') ? out.code : rest.replace(/float yonAcisi = 0;.*\n\n?/, '')
  const text = base
    .split('\n').filter((l) => !(l.startsWith('// UYARI:') && NOISE.test(l))).join('\n')
    .replace('// UYARI: jiroskop bağlı değil; açı süreden tahmin edilir (teker arası 13 cm, tam hızda ~34 cm/sn).', '// Jiroskop yok: dönüş açısı süreden tahmin edilir (teker arası 8,5 cm). Gerçek robotunda ölçüp düzelt.')
    .replace('* 3.14159 / 180.0 * 6.5;', '* 3.14159 / 180.0 * 4.25;')
    .replace('65 mm teker, tam hızda ~600 °/sn ≈ 34 cm/sn', '43 mm teker, tam hızda ~900 °/sn ≈ 34 cm/sn')
    .replaceAll('roverını', 'robotunu').replaceAll('roverında', 'robotunda').replaceAll('roverı', 'robotu').replaceAll('rover', 'robot')
  return { code: text, warnings: out.warnings.filter((w) => !NOISE.test(w)) }
}
