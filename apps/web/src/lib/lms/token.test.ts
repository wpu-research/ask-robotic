import { describe, expect, it } from 'vitest'
import { signLmsToken, signRequest, verifyLmsToken, verifyRequest, type LmsClaims } from './token'

const S = 'x'.repeat(40)
const now = 1_800_000_000
const base: LmsClaims = { v: 1, sub: 'u-1', name: 'Ada', role: 'student', course: 'esof301', section: '2026-guz', iat: now, exp: now + 120, jti: 'j1' }

describe('LMS jetonu', () => {
  it('geçerli jeton kabul edilir', () => {
    const r = verifyLmsToken(signLmsToken(base, S), S, now + 10)
    expect(r.ok && r.claims.sub).toBe('u-1')
  })
  it('başka anahtarla imzalanan reddedilir', () => expect(verifyLmsToken(signLmsToken(base, 'y'.repeat(40)), S, now).ok).toBe(false))
  it('yükü değiştirilen reddedilir', () => {
    const [, sig] = signLmsToken(base, S).split('.')
    const forged = Buffer.from(JSON.stringify({ ...base, role: 'teacher' })).toString('base64url')
    expect(verifyLmsToken(`${forged}.${sig}`, S, now).ok).toBe(false)
  })
  it('süresi dolan, uzun ömürlü, gelecekteki reddedilir', () => {
    expect(verifyLmsToken(signLmsToken(base, S), S, now + 400).ok).toBe(false)
    expect(verifyLmsToken(signLmsToken({ ...base, exp: now + 3600 }, S), S, now).ok).toBe(false)
    expect(verifyLmsToken(signLmsToken({ ...base, iat: now + 600, exp: now + 700 }, S), S, now).ok).toBe(false)
  })
  it('yanlış ders/rol ve kısa anahtar reddedilir', () => {
    expect(verifyLmsToken(signLmsToken({ ...base, course: 'x' as never }, S), S, now).ok).toBe(false)
    expect(verifyLmsToken(signLmsToken({ ...base, role: 'admin' as never }, S), S, now).ok).toBe(false)
    expect(verifyLmsToken(signLmsToken(base, 'kisa'), 'kisa', now).ok).toBe(false)
  })
  it('bozuk jetonlar reddedilir', () => {
    for (const t of ['', 'a', 'a.b.c', '.x', 'eyJ9.xx']) expect(verifyLmsToken(t, S, now).ok).toBe(false)
  })
})

describe('istek imzası', () => {
  it('doğru imza geçer, değişen gövde/eski zaman geçmez', () => {
    const { time, signature } = signRequest(S, '{"a":1}', now)
    expect(verifyRequest(S, '{"a":1}', time, signature, now + 5)).toBe(true)
    expect(verifyRequest(S, '{"a":2}', time, signature, now)).toBe(false)
    expect(verifyRequest(S, '{"a":1}', time, signature, now + 1000)).toBe(false)
    expect(verifyRequest(S, '{"a":1}', null, signature, now)).toBe(false)
  })
})
