import { describe, expect, it } from 'vitest'
import { UNITS_DATA } from '@/lib/drone/units'
import { droneItemId } from '../items'
import { itemTags, droneTagOrDefault, COURSE_ITEM_TAGS } from './index'
import { MODULE_ITEM_TAGS } from './tags/modules'
import { outcomeRegistry } from '../outcomes/index'
import { DRONE_TOPIC_OUTCOMES, droneUnitOutcomeId } from '../outcomes/drone'
import { DRONE_ITEM_TAGS, DRONE_QUIZ_COUNTS } from './drone'

describe('drone kazanım ve madde etiketleri', () => {
  it('kazanım kimlikleri benzersiz; her ünitede en az 2 konu kazanımı; toplam 60-80', () => {
    const ids = outcomeRegistry.all().map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (let n = 1; n <= 24; n++) {
      expect(DRONE_TOPIC_OUTCOMES.filter((o) => o.unit === n).length, `ünite ${n}`).toBeGreaterThanOrEqual(2)
    }
    expect(DRONE_TOPIC_OUTCOMES.length).toBeGreaterThanOrEqual(60)
    expect(DRONE_TOPIC_OUTCOMES.length).toBeLessThanOrEqual(80)
  })
  it('konu kazanımı kimliği ünite numarasıyla uyumlu; TR/EN ifade dolu; kademe var', () => {
    for (const o of DRONE_TOPIC_OUTCOMES) {
      expect(o.id.startsWith(`drone.u${String(o.unit).padStart(2, '0')}.`)).toBe(true)
      expect(o.title.tr.length).toBeGreaterThan(10)
      expect(o.title.en.length).toBeGreaterThan(10)
      expect(['lise', 'ileri']).toContain(o.stage)
    }
  })
  it('önkoşul döngüsü yok (createRegistry doğrular) ve önkoşullar var olan kazanımlar', () => {
    for (const o of outcomeRegistry.all()) for (const p of o.prereqs) expect(outcomeRegistry.get(p), `${o.id} -> ${p}`).toBeDefined()
  })
  it('içerikle sayı eşit: her ünitenin quiz madde sayısı etiket tablosuyla aynı; TR ve EN sırası uyumlu', () => {
    expect(UNITS_DATA).toHaveLength(24)
    for (const u of UNITS_DATA) {
      expect(u.tr.quiz.length, `ünite ${u.n} madde sayısı`).toBe(DRONE_QUIZ_COUNTS[u.n])
      expect(u.en.quiz.length).toBe(u.tr.quiz.length)
      u.tr.quiz.forEach((q, i) => {
        expect(u.en.quiz[i].answer, `ünite ${u.n} madde ${i + 1}: TR/EN doğru şık`).toBe(q.answer)
        expect(u.en.quiz[i].options.length).toBe(q.options.length)
      })
    }
  })
  it('her quiz maddesinin etiketi var; kazanımları kayıtlı; en çok 2 konu + 1 ünite kazanımı', () => {
    for (const u of UNITS_DATA) {
      u.tr.quiz.forEach((_, i) => {
        const itemId = droneItemId(u.n, i)
        const t = itemTags.get(itemId)
        expect(t, itemId).toBeDefined()
        expect(t!.outcomeIds).toContain(droneUnitOutcomeId(u.n))
        const topics = t!.outcomeIds.filter((x) => x !== droneUnitOutcomeId(u.n))
        expect(topics.length, itemId).toBeGreaterThanOrEqual(1)
        expect(topics.length, itemId).toBeLessThanOrEqual(2)
        for (const o of t!.outcomeIds) expect(outcomeRegistry.get(o), `${itemId} -> ${o}`).toBeDefined()
        for (const o of topics) expect(outcomeRegistry.get(o)!.unit, `${itemId} ünite dışı kazanım`).toBe(u.n)
        expect(droneTagOrDefault(itemId, u.n)).toBe(t)
      })
    }
    expect(itemTags.size()).toBe(DRONE_ITEM_TAGS.length + COURSE_ITEM_TAGS.length + MODULE_ITEM_TAGS.length)
    expect(DRONE_ITEM_TAGS.length).toBe(Object.values(DRONE_QUIZ_COUNTS).reduce((a, b) => a + b, 0))
  })
  it('çeldirici etiketleri yanlış şıklara bağlı, TR/EN dolu, kimlikler madde içinde benzersiz', () => {
    let total = 0
    for (const u of UNITS_DATA) {
      u.tr.quiz.forEach((q, i) => {
        const t = itemTags.get(droneItemId(u.n, i))!
        const ds = Object.entries(t.distractors ?? {})
        expect(ds.length, droneItemId(u.n, i)).toBeGreaterThanOrEqual(1)
        expect(new Set(ds.map(([, v]) => v.id)).size).toBe(ds.length)
        for (const [k, v] of ds) {
          const idx = Number(k)
          expect(idx, droneItemId(u.n, i)).not.toBe(q.answer)
          expect(idx).toBeLessThan(q.options.length)
          expect(v.id).toMatch(/^[a-z0-9-]+$/)
          for (const s of [v.misconception.tr, v.misconception.en, v.why.tr, v.why.en]) expect(s.length).toBeGreaterThan(8)
          total++
        }
      })
    }
    expect(total).toBeGreaterThan(150)
  })
})
