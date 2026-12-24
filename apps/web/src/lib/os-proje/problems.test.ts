import { describe, expect, it } from 'vitest'
import { OS_KINDS } from './contract'
import { OS_PRACTICE_SEED, osProblem, osSolution } from './problems'

const SEEDS = Array.from({ length: 100 }, (_, i) => (i === 0 ? OS_PRACTICE_SEED : i * 7919 + 13))

/** Verilen kimlikli alanı bozar (kimlik: nokta ile ayrılmış yol; '#' = anahtar kümesi). */
function corrupt(solution: unknown, id: string): string {
  const copy = JSON.parse(JSON.stringify(solution))
  const path = id.replace('#', '').split('.')
  // Dosya adlarında nokta var: anahtarlar en uzun eşleşmeyle çözülür.
  let parent = copy
  let i = 0
  for (;;) {
    let j = path.length
    while (j > i && !Object.hasOwn(parent, path.slice(i, j).join('.'))) j--
    const key = path.slice(i, j).join('.')
    if (j === path.length) { parent[key] = 'yanlis'; return JSON.stringify(copy) }
    parent = parent[key]
    i = j
  }
}

describe.each(OS_KINDS)('%s', (kind) => {
  it('100 tohum: referans tam puan, bozuk alan puan düşürür, geçersiz JSON 0', () => {
    const inputs = new Set<string>()
    for (const seed of SEEDS) {
      const p = osProblem({ kind, seed })
      const solution = osSolution({ kind, seed })
      const full = p.check(JSON.stringify(solution))
      expect(full.total).toBeGreaterThan(4)
      expect(full.items.filter((i) => !i.ok)).toEqual([])
      expect(full.score).toBe(full.total)
      expect(new Set(full.items.map((i) => i.id)).size).toBe(full.total)

      const target = full.items[seed % full.total].id
      expect(p.check(corrupt(solution, target)).score).toBeLessThan(full.total)

      for (const bad of ['{bozuk', '', '[]', 'null', '3']) {
        const r = p.check(bad)
        expect([r.score, r.total, r.items.length]).toEqual([0, full.total, 1])
      }
      expect(p.check('{}').score).toBe(0)
      inputs.add(p.inputs['girdi.json'])
    }
    expect(inputs.size).toBe(SEEDS.length)
  })

  it('belirlenimci', () => {
    expect(osProblem({ kind, seed: 4242 }).inputs).toEqual(osProblem({ kind, seed: 4242 }).inputs)
    expect(osSolution({ kind, seed: 4242 })).toEqual(osSolution({ kind, seed: 4242 }))
  })
})
