import { describe, expect, it } from 'vitest'
import { clientIpFrom } from './http'
import { _rateLimitInternals, rateLimited } from './rate-limit'

describe('clientIpFrom', () => {
  it('sahte soldaki değeri yok sayar, vekilin eklediği sağdaki değeri alır', () => {
    expect(clientIpFrom('6.6.6.6, 203.0.113.9', 1)).toBe('203.0.113.9')
    expect(clientIpFrom('203.0.113.9', 1)).toBe('203.0.113.9')
  })
  it('birden çok güvenilir vekil', () => {
    expect(clientIpFrom('6.6.6.6, 203.0.113.9, 10.0.0.2', 2)).toBe('203.0.113.9')
    expect(clientIpFrom('203.0.113.9', 3)).toBe('203.0.113.9')
  })
  it('başlık yoksa unknown', () => {
    expect(clientIpFrom(null, 1)).toBe('unknown')
    expect(clientIpFrom('', 1)).toBe('unknown')
  })
})

describe('rate-limit temizliği', () => {
  it('süresi dolan anahtarlar silinir', () => {
    _rateLimitInternals.reset()
    for (let i = 0; i < 100; i++) rateLimited(`k${i}`, 5, 1000, 1_000)
    expect(_rateLimitInternals.size()).toBe(100)
    rateLimited('yeni', 5, 1000, 1_000 + 70_000)
    expect(_rateLimitInternals.size()).toBe(1)
  })
  it('pencere içinde sınır çalışır', () => {
    _rateLimitInternals.reset()
    const t = 5_000_000
    for (let i = 0; i < 3; i++) expect(rateLimited('a', 3, 1000, t)).toBe(false)
    expect(rateLimited('a', 3, 1000, t)).toBe(true)
    expect(rateLimited('a', 3, 1000, t + 1001)).toBe(false)
  })
})
