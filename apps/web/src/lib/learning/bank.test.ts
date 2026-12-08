import { describe, expect, it } from 'vitest'
import { allModules } from '@ask/db'
import { moduleQuizBank } from './bank'
import { itemTags } from './items/index'

const tagged = (id: string) => !!itemTags.get(id)

describe('Tekrar bankası: DB modül soruları', () => {
  const bank = moduleQuizBank(allModules, 'tr', tagged)
  it('robotik/kodlama çekirdek modüllerinin çoktan seçmeli soruları bankada ve cevap anahtarı yok', () => {
    for (const slug of ['scratchjr', 'scratch', 'mikro-kart', 'oyun-atolyesi', 'arduino-temelleri', 'robotik', 'yapay-zeka-tanis']) {
      const m = allModules.find((x) => x.slug === slug)!
      const mcq = m.weeks.flatMap((w) => w.lessons.flatMap((l) => l.quiz ?? [])).filter((q) => q.kind !== 'numeric' && tagged(q.id))
      expect(mcq.length, slug).toBeGreaterThan(0)
      for (const q of mcq) {
        const b = bank[q.id]
        expect(b, q.id).toBeDefined()
        expect(b.options, q.id).toEqual(q.options)
        expect(Object.keys(b), q.id).not.toContain('answer')
      }
    }
  })
  it('sayısal soru: şık yok, numeric var; etiketsiz soru bankaya girmez; slugs süzer', () => {
    const num = Object.values(bank).filter((b) => b.numeric)
    expect(num.length).toBeGreaterThan(0)
    for (const b of num) expect(b.options).toEqual([])
    expect(moduleQuizBank(allModules, 'tr', () => false)).toEqual({})
    const only = moduleQuizBank(allModules, 'tr', tagged, ['yapay-zeka-tanis'])
    expect(Object.keys(only).sort()).toEqual(Array.from({ length: 4 }, (_, d) => [1, 2, 3].map((q) => `m12h1d${d + 1}-q${q}`)).flat().sort())
  })
})
