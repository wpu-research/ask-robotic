import { describe, expect, it } from 'vitest'
import { buildCoachContext, buildPassages, htmlToText, UNKNOWN_TEXT, validateCoachAnswer, coachModel } from './coach'
import { outcomeRegistry } from './outcomes/index'

const P = [{ id: 'K1', title: 'Giriş', text: 'a', href: '/muhendislik/drone/ders/2' }, { id: 'K2', title: 'Ek', text: 'b', href: '/muhendislik/drone/ders/2' }]

describe('validateCoachAnswer', () => {
  it('geçerli atıf: kabul, yalnız atıf yapılan kaynaklar döner', () => {
    const r = validateCoachAnswer('İtki ağırlığa eşittir [K2].', P, 'tr')
    expect(r).toMatchObject({ status: 'ok', sources: [{ id: 'K2', href: '/muhendislik/drone/ders/2' }] })
  })
  it('atıfsız, geçersiz atıflı, boş ve BILMIYORUM yanıtlar sabit "bilmiyorum" olur', () => {
    for (const t of ['Atıf yok.', 'Var [K9].', 'İyi [K1] ama [K7]', '', '  ', 'BILMIYORUM', 'bilmiyorum [K1]']) {
      expect(validateCoachAnswer(t, P, 'en')).toEqual({ status: 'unknown', answer: UNKNOWN_TEXT.en })
    }
  })
})

describe('buildPassages', () => {
  it('kaynak yalnız kazanımın ünitesinden; bağlantı ünite sayfası; numaralı', () => {
    const o = outcomeRegistry.all().find((x) => x.course === 'drone' && x.unit === 2)!
    const ps = buildPassages(o.id, 'tr', 'itki')
    expect(ps.length).toBeGreaterThan(0)
    expect(ps.length).toBeLessThanOrEqual(5)
    expect(ps.every((p) => p.href === '/muhendislik/drone/ders/2')).toBe(true)
    expect(ps.map((p) => p.id)).toEqual(ps.map((_, i) => `K${i + 1}`))
    expect(buildCoachContext(ps, 'x', 'tr')).toContain('<kaynak>')
  })
  it('kaynağı olmayan kazanım (ML dersi) ve bilinmeyen kimlik boş döner', () => {
    const ml = outcomeRegistry.all().find((x) => x.course === 'makine-ogrenmesi')
    if (ml) expect(buildPassages(ml.id, 'tr')).toEqual([])
    expect(buildPassages('yok.u01', 'tr')).toEqual([])
  })
})

describe('yardımcılar', () => {
  it('htmlToText etiketleri ve varlıkları temizler', () => { expect(htmlToText('<p>a &amp; <b>b</b></p><script>x()</script>')).toBe('a & b') })
  it('model varsayılanı claude-sonnet-5-5, COACH_MODEL ile değişir', () => {
    delete process.env.COACH_MODEL
    expect(coachModel()).toBe('claude-sonnet-5-5')
    process.env.COACH_MODEL = 'm-x'; expect(coachModel()).toBe('m-x'); delete process.env.COACH_MODEL
  })
})
