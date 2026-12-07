// Sertifika mantığı: ilerleme çözümü, en iyi sonuç, 24 ünite kapısı, tarih, ad temizliği.
import { describe, expect, it } from 'vitest'
import { DRONE_UNIT_TOTAL, UNITS } from './course'
import { NAME_MAX, QUIZ_PASS_RATIO, buildCertificate, certificateReady, completionDate, formatDate, isPassed, missingUnits, normalizeName, parseProgress, passedUnits, recordQuiz, serializeProgress, type QuizProgress } from './certificate'

const t0 = new Date('2026-12-07T10:00:00.000Z')
const day = (n: number) => new Date(t0.getTime() + n * 86400000)
const all = (): QuizProgress => { let p: QuizProgress = {}; for (let n = 1; n <= DRONE_UNIT_TOTAL; n++) p = recordQuiz(p, n, 4, 4, day(n)); return p }

describe('geçme ölçütü', () => {
  it('4 sorunun en az 3\'ü geçer; 2\'si geçmez; kayıt yoksa geçmez', () => {
    expect(QUIZ_PASS_RATIO).toBe(0.75)
    expect(isPassed({ right: 3, total: 4, at: t0.toISOString() })).toBe(true)
    expect(isPassed({ right: 4, total: 4, at: t0.toISOString() })).toBe(true)
    expect(isPassed({ right: 2, total: 4, at: t0.toISOString() })).toBe(false)
    expect(isPassed(undefined)).toBe(false)
    expect(isPassed({ right: 0, total: 0, at: t0.toISOString() })).toBe(false)
  })
})

describe('recordQuiz', () => {
  it('ilk sonucu kaydeder; daha iyi sonuç öncekinin yerini alır; daha kötüsü ya da eşiti almaz (kayıt bozulmaz)', () => {
    let p = recordQuiz({}, 5, 2, 4, day(0))
    expect(p[5]).toEqual({ right: 2, total: 4, at: day(0).toISOString() })
    p = recordQuiz(p, 5, 3, 4, day(1))
    expect(p[5].right).toBe(3)
    const same = recordQuiz(p, 5, 3, 4, day(2))
    expect(same).toBe(p) // eşit: tarih değişmez
    expect(recordQuiz(p, 5, 1, 4, day(3))).toBe(p) // kötü deneme geçilmiş üniteyi bozmaz
    expect(isPassed(recordQuiz(p, 5, 0, 4, day(4))[5])).toBe(true)
  })
  it('geçersiz girdiyi yok sayar (ünite aralığı, doğru > toplam, tam sayı olmayan)', () => {
    const p: QuizProgress = {}
    expect(recordQuiz(p, 0, 1, 4, t0)).toBe(p)
    expect(recordQuiz(p, DRONE_UNIT_TOTAL + 1, 1, 4, t0)).toBe(p)
    expect(recordQuiz(p, 3, 5, 4, t0)).toBe(p)
    expect(recordQuiz(p, 3, -1, 4, t0)).toBe(p)
    expect(recordQuiz(p, 3, 1.5, 4, t0)).toBe(p)
    expect(recordQuiz(p, 3, 1, 0, t0)).toBe(p)
  })
  it('girdiyi değiştirmez (saf)', () => {
    const p: QuizProgress = {}
    const q = recordQuiz(p, 1, 4, 4, t0)
    expect(p).toEqual({})
    expect(q[1]).toBeTruthy()
  })
})

describe('parseProgress', () => {
  it('serializeProgress ile gidiş dönüş', () => {
    const p = all()
    expect(parseProgress(serializeProgress(p))).toEqual(p)
  })
  it('bozuk, boş ya da yabancı biçimde boş kayıt döner; geçerli girdileri korur, geçersizleri atar', () => {
    expect(parseProgress(null)).toEqual({})
    expect(parseProgress('')).toEqual({})
    expect(parseProgress('{bozuk')).toEqual({})
    expect(parseProgress('[1,2,3]')).toEqual({})
    expect(parseProgress('"metin"')).toEqual({})
    const good = { right: 4, total: 4, at: t0.toISOString() }
    const raw = JSON.stringify({ 1: good, 2: { right: 9, total: 4, at: good.at }, 3: { right: 1, total: 4, at: 'tarih değil' }, 99: good, abc: good, 4: null, 5: 'x' })
    expect(parseProgress(raw)).toEqual({ 1: good })
  })
})

describe('24 ünite kapısı', () => {
  it('24 ünite tamamsa hazır; biri eksikse ya da geçilmemişse hazır değil ve eksik ünite söylenir', () => {
    expect(certificateReady({})).toBe(false)
    expect(missingUnits({})).toHaveLength(DRONE_UNIT_TOTAL)
    const p = all()
    expect(certificateReady(p)).toBe(true)
    expect(missingUnits(p)).toEqual([])
    const { 17: _drop, ...without17 } = p
    expect(certificateReady(without17)).toBe(false)
    expect(missingUnits(without17)).toEqual([17])
    const failed = { ...p, 9: { right: 2, total: 4, at: t0.toISOString() } }
    expect(missingUnits(failed)).toEqual([9])
    expect(passedUnits(failed)).toHaveLength(DRONE_UNIT_TOTAL - 1)
  })
  it('toplam ünite sayısı müfredatla aynı', () => {
    expect(DRONE_UNIT_TOTAL).toBe(24)
    expect(UNITS).toHaveLength(DRONE_UNIT_TOTAL)
  })
})

describe('tarih ve sertifika içeriği', () => {
  it('tamamlanma tarihi son geçilen ünitenin tarihidir; hazır değilse null', () => {
    expect(completionDate({})).toBeNull()
    expect(completionDate(all())?.toISOString()).toBe(day(DRONE_UNIT_TOTAL).toISOString())
  })
  it('tarih UTC gününe göre ve dile göre biçimlenir', () => {
    expect(formatDate(new Date('2026-12-07T23:30:00Z'), 'en')).toBe('7 December 2026')
    expect(formatDate(new Date('2026-12-07T23:30:00Z'), 'tr')).toBe('7 Aralık 2026')
  })
  it('buildCertificate: hazırsa ad, tarih ve ünite listesi; değilse null', () => {
    const titles = UNITS.map((u) => ({ n: u.n, title: u.tr.title }))
    expect(buildCertificate({}, 'Ada', titles, 'tr')).toBeNull()
    const c = buildCertificate(all(), '  Ada   Lovelace ', titles, 'tr')!
    expect(c.name).toBe('Ada Lovelace')
    expect(c.total).toBe(24)
    expect(c.units).toHaveLength(24)
    expect(c.date).toMatch(/2027|2026/)
  })
})

describe('normalizeName', () => {
  it('boşlukları sadeleştirir, kontrol karakterlerini atar, uzunluğu sınırlar', () => {
    expect(normalizeName('  Ayşe\t\n Yılmaz  ')).toBe('Ayşe Yılmaz')
    expect(normalizeName('A\u0000B')).toBe('A B')
    expect(normalizeName('x'.repeat(200))).toHaveLength(NAME_MAX)
    expect(normalizeName('   ')).toBe('')
  })
  it('HTML içerikli ad metin olarak kalır (React kaçışlar; burada değiştirilmez)', () => {
    expect(normalizeName('<b>Ali</b>')).toBe('<b>Ali</b>')
  })
})
