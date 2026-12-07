// Drone dersi verisi: 24 ünitelik müfredat (yazılan üniteler), iki dil eşit yapıda, simülasyon/parça/Hyvex bağlantıları geçerli, bitirme teslimleri sıralı.
import { describe, expect, it } from 'vitest'
import { DRONE_SIM_META } from '@/components/drone/sim-meta'
import { SIM_META } from '@/components/robotik/sim-meta'
import { partBySlug } from '@/lib/muhendislik/catalog'
import { PROJECTS } from '@/lib/robotik/projects'
import nextConfig from '../../../next.config'
import { DRONE_UNIT_TOTAL, OLD_UNIT_REDIRECTS, UNITS, unitHref, unitOf } from './course'
import { DRONE_PARTS, dronePartOf } from './parts'
import { CAPSTONE } from './project'

const tags = (html: string) => (html.match(/<\/?[a-z0-9]+/gi) ?? []).join(' ')

describe('drone üniteleri', () => {
  it('24 ünitenin tamamı mevcut ve sıralı; her ünitede simülasyon ya da araç sayfası bağlantısı', () => {
    expect(UNITS.map((u) => u.n)).toEqual([...Array(DRONE_UNIT_TOTAL)].map((_, i) => i + 1))
    expect(Math.max(...UNITS.map((u) => u.n))).toBeLessThanOrEqual(DRONE_UNIT_TOTAL)
    for (const u of UNITS) {
      expect(u.sims.length + (u.esofSims?.length ?? 0) + (u.labHref ? 1 : 0), `ünite ${u.n}`).toBeGreaterThan(0)
      if (u.labHref) expect(u.labHref, `ünite ${u.n}`).toMatch(/^\/muhendislik\/drone\/[a-z]+(#[a-z0-9]+|\?asama=[a-z]+(&gorev=[a-z-]+)?)?$/)
    }
  })
  it('Seviye 1-3 (1-14) üniteleri araç sayfasına yönlendirir ya da simülasyon taşır; Derinleş kutusu en az 6 üniteye girmiş', () => {
    const lvl = UNITS.filter((u) => u.n <= 14)
    expect(lvl.filter((u) => u.tr.notes.includes('dr-deep') && u.en.notes.includes('dr-deep')).length).toBeGreaterThanOrEqual(9)
  })
  it('Seviye 4-6 (15-24): araç sayfası çapaları doğru, Derinleş kutusu ve kod her ünitede', () => {
    const anchors: Record<number, string> = { 15: '/muhendislik/drone/seyrusefer#kalman', 16: '/muhendislik/drone/seyrusefer#gorev', 17: '/muhendislik/drone/seyrusefer#haberlesme', 19: '/muhendislik/drone/gorus#kamera', 20: '/muhendislik/drone/gorus#nesne', 21: '/muhendislik/drone/gorus#lidar', 22: '/muhendislik/drone/gorus#slam', 23: '/muhendislik/drone/lab?asama=python', 24: '/muhendislik/drone/teknofest' }
    for (const [n, href] of Object.entries(anchors)) expect(unitOf(Number(n))?.labHref, `ünite ${n}`).toBe(href)
    expect(unitOf(18)?.labHref).toBeUndefined() // 18'in araç sayfası yok: ESOF 323 simülasyonu + kod okuma
    expect(unitOf(18)?.esofSims?.length).toBeGreaterThan(0)
    for (const u of UNITS.filter((x) => x.n >= 15)) {
      expect(u.tr.notes.includes('dr-deep') && u.en.notes.includes('dr-deep'), `ünite ${u.n}`).toBe(true)
      expect(u.tr.code.length, `ünite ${u.n}`).toBeGreaterThanOrEqual(1)
      // lab ve hata listesi düz metin olarak gösterilir: HTML etiketi içermemeli
      for (const l of ['tr', 'en'] as const) expect(u[l].lab + u[l].pitfalls.join(' '), `ünite ${u.n} ${l}`).not.toMatch(/<\/?[a-z]/i)
    }
  })
  it('mevzuat (Ü1 ve Ü24) kesin sayı vermez; "SHGM\'den doğrula" notu var', () => {
    for (const n of [1, 24]) {
      const u = unitOf(n)!
      expect(u.tr.notes, `ünite ${n}`).toMatch(/SHGM/)
      expect(u.tr.notes, `ünite ${n}`).toMatch(/doğrula/)
      expect(u.en.notes, `ünite ${n}`).toMatch(/SHGM/)
      expect(u.en.notes, `ünite ${n}`).toMatch(/(Verify|Check|verify|check)/)
      for (const bad of [/\bM[0-3]\b/, /\bP[0-2]\b/, /İHA[0-3]\b/, /\b(2026|2027)\b/, /\b3\.000\b/, /\b500 g\b/]) expect(u.tr.notes + u.en.notes, `ünite ${n} ${bad}`).not.toMatch(bad)
    }
  })
  it('eski 1-10 numaraları yeni numaralara eşlenir ve hedefler mevcut', () => {
    for (const [old, now] of Object.entries(OLD_UNIT_REDIRECTS)) expect(unitOf(now), `eski ${old}`).toBeTruthy()
    expect(Object.keys(OLD_UNIT_REDIRECTS)).toHaveLength(10)
  })
  it('next.config.ts yönlendirmeleri OLD_UNIT_REDIRECTS ile aynı ve kalıcı', async () => {
    const rules = (await nextConfig.redirects!()).filter((r) => r.source.startsWith('/muhendislik/drone/unite/'))
    expect(rules).toHaveLength(10)
    for (const r of rules) {
      expect(r.permanent).toBe(true)
      const from = Number(r.source.split('/').pop())
      expect(r.destination).toBe(unitHref(OLD_UNIT_REDIRECTS[from]))
    }
  })
  it('TR ve EN aynı yapıda: hedef/kod/hata sayısı, HTML etiket dizisi, quiz cevapları', () => {
    for (const u of UNITS) {
      for (const l of ['tr', 'en'] as const) {
        const t = u[l]
        expect(t.title.length, `${u.n} ${l}`).toBeGreaterThan(10)
        expect(t.notes.length, `${u.n} ${l}`).toBeGreaterThan(800)
        expect(t.lab.length, `${u.n} ${l}`).toBeGreaterThan(80)
        expect(t.pitfalls.length, `${u.n} ${l}`).toBeGreaterThanOrEqual(4)
        expect(t.code.length, `${u.n} ${l}`).toBeGreaterThan(0)
        expect(t.quiz, `${u.n} ${l}`).toHaveLength(4)
        for (const q of t.quiz) { expect(q.options).toHaveLength(4); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(4) }
        expect(t.notes + t.se + t.lab, `${u.n} ${l}: uzun tire yok`).not.toContain('—')
      }
      expect(u.tr.goals.length, `ünite ${u.n}`).toBe(u.en.goals.length)
      expect(u.tr.code.length, `ünite ${u.n}`).toBe(u.en.code.length)
      expect(u.tr.pitfalls.length, `ünite ${u.n}`).toBe(u.en.pitfalls.length)
      expect(tags(u.tr.notes), `ünite ${u.n}`).toBe(tags(u.en.notes))
      expect(tags(u.tr.se), `ünite ${u.n}`).toBe(tags(u.en.se))
      expect(u.tr.quiz.map((q) => q.answer), `ünite ${u.n}`).toEqual(u.en.quiz.map((q) => q.answer))
      // kod aynı, yalnız yorumlar çevrilir: satır sayısı eşit
      u.tr.code.forEach((c, i) => expect(c.src.split('\n').length, `ünite ${u.n} kod ${i}`).toBe(u.en.code[i].src.split('\n').length))
    }
  })
  it('İngilizce metinlerde Türkçe karakter kalmadı (çeviri eksik değil)', () => {
    const trChars = /[çğıöşüÇĞİÖŞÜ]/
    for (const u of UNITS) {
      const en = [u.en.title, u.en.summary, ...u.en.goals, u.en.lab, ...u.en.pitfalls, ...u.en.quiz.flatMap((q) => [q.q, ...q.options, q.why])]
      // Türkçe özel adlar (Türkiye, SHGM metinleri) hariç
      for (const s of en) expect(trChars.test(s.replace(/Türkiye/g, '')), `${u.n}: ${s}`).toBe(false)
    }
  })
  it('simülasyon, drone parçası ve ESOF simülasyonu bağlantıları geçerli; her drone simülasyonu bir ünitede', () => {
    for (const u of UNITS) {
      for (const s of u.sims) expect(DRONE_SIM_META[s], `${u.n}: ${s}`).toBeTruthy()
      for (const s of u.esofSims ?? []) expect(SIM_META[s], `${u.n}: ${s}`).toBeTruthy()
      for (const p of u.parts) expect(dronePartOf(p), `${u.n}: ${p}`).toBeTruthy()
    }
    expect(new Set(UNITS.flatMap((u) => u.sims))).toEqual(new Set(Object.keys(DRONE_SIM_META)))
  })
  it('üç ayak dersin bütününde var; her parça en az bir ünitede geçer', () => {
    expect(new Set(UNITS.flatMap((u) => u.pillars))).toEqual(new Set(['parca', 'sim', 'yazilim']))
    const used = new Set(UNITS.flatMap((u) => u.parts))
    for (const p of DRONE_PARTS) expect(used.has(p.key), p.key).toBe(true)
  })
})

describe('drone parçaları', () => {
  it('15 benzersiz parça; Hyvex bağlantıları geçerli; TR/EN eşit', () => {
    expect(DRONE_PARTS).toHaveLength(15)
    expect(new Set(DRONE_PARTS.map((p) => p.key)).size).toBe(15)
    for (const p of DRONE_PARTS) {
      for (const s of p.hyvex) expect(partBySlug(s), `${p.key}: ${s}`).toBeTruthy()
      if (p.sim) expect(DRONE_SIM_META[p.sim], p.key).toBeTruthy()
      expect(p.tr.specs.length, p.key).toBe(p.en.specs.length)
      for (const l of ['tr', 'en'] as const) { expect(p[l].body.length, `${p.key} ${l}`).toBeGreaterThan(200); expect(p[l].choose.length).toBeGreaterThan(40) }
    }
  })
  it('laboratuvar kiti olan drone parçaları bağlı (ESC, LiPo, IMU, barometre)', () => {
    const labs = new Set(DRONE_PARTS.flatMap((p) => p.hyvex).filter((s) => partBySlug(s)?.lab))
    for (const s of ['esc-blheli-s-32', 'bldc-fircasiz-motor', 'lipo-batarya', 'mpu6050', 'bme280']) expect(labs.has(s), s).toBe(true)
  })
})

describe('bitirme projesi', () => {
  it('gereksinim/mimari/test TR-EN eşit; teslimler ünitelere sıralı bağlı; ESOF drone koluyla eşleşir', () => {
    for (const k of ['requirements', 'architecture', 'tests'] as const) expect(CAPSTONE.tr[k].length, k).toBe(CAPSTONE.en[k].length)
    expect(CAPSTONE.deliverables.map((d) => d.afterUnit)).toEqual([5, 13, 17, 23, 24])
    for (const s of CAPSTONE.hyvex) expect(partBySlug(s), s).toBeTruthy()
    for (const p of CAPSTONE.parts) expect(dronePartOf(p), p).toBeTruthy()
    expect(PROJECTS.some((p) => p.slug === CAPSTONE.esofProject)).toBe(true)
  })
})
