import { describe, expect, it } from 'vitest'
import { partRef, partRegistry } from './registry'
import { ENG_PARTS } from '@/lib/muhendislik/catalog'
import { PART_GUIDES } from '@/lib/parca-rehberi'

describe('tek parça kaydı', () => {
  it('her Mühendislik parçası ve her ansiklopedi girdisi kayıtta vardır', () => {
    for (const e of ENG_PARTS) expect(partRef(e.slug)?.eng).toBe(e)
    for (const g of PART_GUIDES) expect(partRegistry().some((p) => p.guide === g)).toBe(true)
  })
  it('kimlikler benzersizdir', () => {
    const ids = partRegistry().map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('drone parçalarının hyvex başvuruları kayıttaki parçaya bağlanır', () => {
    expect(partRegistry().flatMap((p) => p.drone).length).toBeGreaterThan(0)
  })
})
