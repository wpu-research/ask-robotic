import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanPath, errorParts, forwardToSentry, logJson, parseDsn, reportError } from './log'

afterEach(() => vi.restoreAllMocks())

describe('günlük kaydedici', () => {
  it('yapılandırılmış JSON satırı yazar', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logJson('error', 'x', { a: 1 })
    const o = JSON.parse(spy.mock.calls[0][0] as string)
    expect(o).toMatchObject({ level: 'error', event: 'x', a: 1 })
    expect(typeof o.ts).toBe('string')
  })
  it('yol temizliği ve hata ayrıştırma', () => {
    expect(cleanPath('/a/b?token=secret#x')).toBe('/a/b')
    expect(errorParts(Object.assign(new Error('boom'), { digest: 'd1' }))).toMatchObject({ message: 'boom', name: 'Error', digest: 'd1' })
    expect(errorParts('düz')).toEqual({ message: 'düz', digest: undefined })
  })
  it('DSN ayrıştırma', () => {
    expect(parseDsn('https://abc@o1.ingest.sentry.io/42')).toEqual({ endpoint: 'https://o1.ingest.sentry.io/api/42/envelope/', key: 'abc', projectId: '42' })
    expect(parseDsn('')).toBeNull()
    expect(parseDsn('çöp')).toBeNull()
  })
  it('DSN yoksa ağa çıkmaz; varsa envelope gönderir', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null))
    await forwardToSentry({ source: 'server', message: 'm' }, {})
    expect(f).not.toHaveBeenCalled()
    await forwardToSentry({ source: 'client', message: 'm' }, { SENTRY_DSN: 'https://abc@o1.ingest.sentry.io/42' })
    expect(f).toHaveBeenCalledOnce()
    expect(String(f.mock.calls[0][0])).toBe('https://o1.ingest.sentry.io/api/42/envelope/')
  })
  it('Sentry hatası yutulur', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ağ'))
    await expect(forwardToSentry({ source: 'server', message: 'm' }, { SENTRY_DSN: 'https://abc@h.io/1' })).resolves.toBeUndefined()
  })
  it('reportError JSON satırı yazar', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await reportError({ source: 'server', message: 'x', path: '/a' })
    expect(JSON.parse(spy.mock.calls[0][0] as string)).toMatchObject({ event: 'server_error', path: '/a' })
  })
})
