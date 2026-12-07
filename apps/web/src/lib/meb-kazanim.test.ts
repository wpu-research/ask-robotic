import { describe, expect, it } from 'vitest'
import { KURS_ESLEME, MEB_KAZANIMLARI, MEB_PROGRAMLARI, mebForCourse } from './meb-kazanim'

describe('MEB kazanım eşlemesi', () => {
  it('kodlar tekil, kaynak https, kod biçimi programa uygun', () => {
    const seen = new Set<string>()
    for (const k of MEB_KAZANIMLARI) {
      expect(seen.has(k.kod), k.kod).toBe(false)
      seen.add(k.kod)
      expect(k.kaynak).toMatch(/^https:\/\/(mufredat|tymm)\.meb\.gov\.tr\//)
      expect(MEB_PROGRAMLARI[k.program]).toBeDefined()
      if (k.program === 'bty56') expect(k.kod).toMatch(/^BTY\.[56]\.\d\.\d+$/)
      if (k.program === 'fen') expect(k.kod).toMatch(/^FB\.[3-8]\.\d\.\d+$/)
      if (k.program === 'bb') expect(k.kod).toMatch(/^\d\.\d\.\d\.\d+$/)
    }
  })
  it('eşlemedeki her kod kayıtlı', () => {
    for (const e of KURS_ESLEME) expect(mebForCourse(e.kurs)?.kazanimlar.length, e.kurs).toBe(e.kodlar.length)
  })
})
