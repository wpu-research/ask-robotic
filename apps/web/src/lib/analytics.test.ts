import { describe, expect, it } from 'vitest'
import { analyticsDaily } from '@ask/db'
import { createTestDb } from './test-db'
import { dayOf, funnel, normalizePath, recordEvent, sourceOf } from './analytics'
import { leadSchema } from './okul-teklif'
import { leadUpdateSchema, markNotifyFailed, storeLead, updateLead, listLeads } from './okul-teklif-server'

describe('normalizePath', () => {
  it('sorgu/parça atar, kimlik parçalarını maskeler, yasak yolları reddeder', () => {
    expect(normalizePath('/okullar?utm=x#teklif')).toBe('/okullar')
    expect(normalizePath('/')).toBe('/')
    expect(normalizePath('/sinif/3f2504e0-4f89-41d3-9a0c-0305e82c3301/ders')).toBe('/sinif/:id/ders')
    expect(normalizePath('/a/b/c/d/e')).toBe('/a/b/c')
    expect(normalizePath('/admin/huni')).toBeNull()
    expect(normalizePath('/sifre-sifirla/abc')).toBeNull()
    expect(normalizePath('/api/x')).toBeNull()
    expect(normalizePath('okullar')).toBeNull()
    expect(normalizePath('/<script>')).toBeNull()
    expect(normalizePath(5)).toBeNull()
  })
})

describe('sourceOf', () => {
  it('yönlendireni türe çevirir, adres saklamaz', () => {
    expect(sourceOf('')).toBe('direct')
    expect(sourceOf(undefined)).toBe('direct')
    expect(sourceOf('internal')).toBe('internal')
    expect(sourceOf('https://www.google.com/search?q=x')).toBe('search')
    expect(sourceOf('https://l.instagram.com/?u=x')).toBe('social')
    expect(sourceOf('https://t.co/abc')).toBe('social')
    expect(sourceOf('https://example.org/')).toBe('other')
    expect(sourceOf('https://robotix.macademia.com.tr/x', 'robotix.macademia.com.tr:443')).toBe('internal')
    expect(sourceOf('not a url')).toBe('other')
  })
})

describe('sayaç ve huni (PGlite)', () => {
  it('aynı anahtar artar, huni toplar; tabloda kimlik sütunu yok', async () => {
    const db = await createTestDb()
    const now = new Date('2026-12-08T10:00:00Z')
    await recordEvent(db, 'view', '/', 'search', now)
    await recordEvent(db, 'view', '/', 'search', now)
    await recordEvent(db, 'view', '/okullar', 'internal', now)
    await recordEvent(db, 'quote_open', '/okullar', 'direct', now)
    await recordEvent(db, 'quote_sent', '/okullar', 'direct', now)
    const rows = await db.select().from(analyticsDaily)
    expect(rows).toHaveLength(4)
    expect(Object.keys(rows[0]).sort()).toEqual(['count', 'day', 'kind', 'path', 'source'])
    const f = await funnel(db, 30, now)
    expect(f.steps.map((s) => s.count)).toEqual([2, 1, 1, 1])
    expect(f.bySource[0]).toEqual({ source: 'search', views: 2 })
    expect(dayOf(now)).toBe('2026-12-08')
    // pencere dışı gün sayılmaz
    await recordEvent(db, 'view', '/', 'direct', new Date('2026-10-01T10:00:00Z'))
    expect((await funnel(db, 30, now)).steps[0].count).toBe(2)
  })
})

describe('teklif takibi (PGlite)', () => {
  const lead = leadSchema.parse({ school: 'Atatürk İlkokulu', city: 'Aksaray', levels: ['ilkokul'], contactName: 'Ali Veli', phone: '0546 123 45 67', email: 'a@b.co', consentKvkk: true })
  it('varsayılan durum yeni; güncelleme ve bildirim işareti', async () => {
    const db = await createTestDb()
    const id = await storeLead(db, lead, 'dilkur')
    let [row] = await listLeads(db)
    expect(row).toMatchObject({ id, status: 'yeni', notifyFailed: false, owner: null })
    const upd = leadUpdateSchema.parse({ status: 'demo', owner: ' Murat ', nextStep: 'Demo dersi', nextStepAt: '2026-12-15', adminNote: '' })
    expect(upd.adminNote).toBeNull()
    expect(await updateLead(db, id, upd)).toBe(true)
    expect(await updateLead(db, '00000000-0000-0000-0000-000000000000', upd)).toBe(false)
    await markNotifyFailed(db, id)
    ;[row] = await listLeads(db)
    expect(row).toMatchObject({ status: 'demo', owner: 'Murat', nextStep: 'Demo dersi', notifyFailed: true })
    expect(row.nextStepAt?.toISOString()).toBe('2026-12-15T20:59:59.000Z')
    expect(row.updatedAt).toBeInstanceOf(Date)
  })
  it('geçersiz durum reddedilir', () => {
    expect(leadUpdateSchema.safeParse({ status: 'bilinmeyen' }).success).toBe(false)
    expect(leadUpdateSchema.safeParse({ status: 'pilot', nextStepAt: '15.12.2026' }).success).toBe(false)
  })
})
