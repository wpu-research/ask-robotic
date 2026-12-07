import { describe, expect, it } from 'vitest'
import { allModules } from '@ask/db'
import { ID_RE, BLOOM } from './types'
import { outcomeRegistry } from './outcomes/index'
import { itemTags } from './items/index'
import { moduleWeekId } from './outcomes/course-modules'
import * as OUT from './outcomes/modules/index'
import * as ITM from './items/tags/modules/index'

const outFiles = import.meta.glob('./outcomes/modules/*-[0-9].ts', { eager: true }) as Record<string, { COURSE: string; WEEKS: Record<number, { tr: string; en: string; bloom: string; lessons: readonly (readonly [string, string, string, string])[] }> }>
const itemFiles = import.meta.glob('./items/tags/modules/*-[0-9].ts', { eager: true }) as Record<string, { COURSE: string; ITEM_TAGS: { itemId: string; outcomeIds: string[]; distractors?: Record<number, { id: string; misconception: { tr: string; en: string }; why: { tr: string; en: string } }> }[] }>
const base = (p: string) => p.split('/').pop()!.replace('.ts', '')

describe('DB modülleri: hafta/ders kazanımları', () => {
  it('index dosyaları yalnız var olan parçaları içe alır', () => {
    expect(OUT.MODULE_OUTCOMES).toBeDefined(); expect(ITM.MODULE_ITEM_TAGS).toBeDefined()
  })
  for (const [path, f] of Object.entries(outFiles)) {
    const name = base(path)
    describe(`kazanımlar ${name}`, () => {
      const mod = allModules.find((m) => m.slug === f.COURSE)
      it('modül var; hafta ve ders sayıları içerikle aynı; metinler dolu', () => {
        expect(mod, f.COURSE).toBeDefined()
        for (const [wStr, wk] of Object.entries(f.WEEKS)) {
          const w = Number(wStr)
          const cw = mod!.weeks[w - 1]
          expect(cw, `hafta ${w}`).toBeDefined()
          expect(wk.lessons.length, `${name} h${w} ders sayısı`).toBe(cw.lessons.length)
          expect(BLOOM).toContain(wk.bloom)
          expect(wk.tr.length, `h${w}`).toBeGreaterThan(14); expect(wk.en.length, `h${w}`).toBeGreaterThan(14)
          const shorts = wk.lessons.map((l) => l[0])
          expect(new Set(shorts).size, `h${w} kısa ad tekrarı`).toBe(shorts.length)
          for (const [short, tr, en, bloom] of wk.lessons) {
            expect(short, `h${w}`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
            expect(ID_RE.test(`${moduleWeekId(f.COURSE, w)}.${short}`)).toBe(true)
            expect(BLOOM).toContain(bloom)
            expect(tr.length, `${short} tr`).toBeGreaterThan(14); expect(en.length, `${short} en`).toBeGreaterThan(14)
            expect(outcomeRegistry.get(`${moduleWeekId(f.COURSE, w)}.${short}`), short).toBeDefined()
          }
        }
      })
    })
    describe(`madde etiketleri ${name}`, () => {
      const it_ = itemFiles[`./items/tags/modules/${name}.ts`]
      it('dosya çifti var; her soru etiketli; ders eşleşmesi ve çeldirici sıraları doğru', () => {
        expect(it_, 'etiket dosyası').toBeDefined()
        expect(it_.COURSE).toBe(f.COURSE)
        const mod = allModules.find((m) => m.slug === f.COURSE)!
        const byId = new Map(it_.ITEM_TAGS.map((t) => [t.itemId, t]))
        expect(byId.size, 'tekrarlanan madde etiketi').toBe(it_.ITEM_TAGS.length)
        let covered = 0
        for (const wStr of Object.keys(f.WEEKS)) {
          const w = Number(wStr)
          mod.weeks[w - 1].lessons.forEach((les, li) => {
            for (const q of les.quiz ?? []) {
              const t = byId.get(q.id)
              expect(t, `${q.id} etiketsiz`).toBeDefined()
              covered++
              expect(t!.outcomeIds, q.id).toEqual([`${moduleWeekId(f.COURSE, w)}.${f.WEEKS[w].lessons[li][0]}`, moduleWeekId(f.COURSE, w)])
              for (const [k, dist] of Object.entries(t!.distractors ?? {})) {
                expect(q.kind === 'numeric', `${q.id} sayısal soruda çeldirici`).toBe(false)
                const idx = Number(k)
                expect(idx >= 0 && idx < q.options!.length && idx !== q.answer, `${q.id} şık ${k}`).toBe(true)
                expect(dist.id, q.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
                expect(dist.misconception.tr.length + dist.misconception.en.length + dist.why.tr.length + dist.why.en.length, q.id).toBeGreaterThan(40)
                expect(dist.why.tr.length, `${q.id} why tr`).toBeGreaterThan(10); expect(dist.why.en.length, `${q.id} why en`).toBeGreaterThan(10)
              }
            }
          })
        }
        expect(it_.ITEM_TAGS.length, 'fazladan etiket (içerikte olmayan madde)').toBe(covered)
        for (const t of it_.ITEM_TAGS) expect(itemTags.get(t.itemId), t.itemId).toBeDefined()
      })
    })
  }
})
