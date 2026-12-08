// Pilot lisansı oluşturma (yalnız admin; çağıran getAdminUser ile doğrular).
import { asc, eq, licenses, organizations, sql, type Db } from '@ask/db'

export const MAX_SEATS = 5000

export interface LicenseInput { organizationId: string; seats: number; startsAt: Date; endsAt: Date }

/** Ham gövdeyi doğrular: koltuk 1-5000, bitiş başlangıçtan sonra. Hata metni Türkçe. */
export function validateLicenseInput(raw: unknown): { ok: true; value: LicenseInput } | { ok: false; error: string } {
  const o = (raw ?? {}) as Record<string, unknown>
  const organizationId = typeof o.organizationId === 'string' ? o.organizationId : ''
  const seats = Number(o.seats)
  const startsAt = new Date(String(o.startsAt))
  const endsAt = new Date(String(o.endsAt))
  if (!/^[0-9a-f-]{36}$/i.test(organizationId)) return { ok: false, error: 'Okul seçilmeli' }
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) return { ok: false, error: `Koltuk sayısı 1-${MAX_SEATS} arası tam sayı olmalı` }
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) return { ok: false, error: 'Başlangıç ve bitiş tarihi geçerli olmalı' }
  if (endsAt <= startsAt) return { ok: false, error: 'Bitiş tarihi başlangıçtan sonra olmalı' }
  return { ok: true, value: { organizationId, seats, startsAt, endsAt } }
}

export async function createLicense(db: Db, input: LicenseInput) {
  const [org] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, input.organizationId)).limit(1)
  if (!org) return null
  const [row] = await db.insert(licenses).values({ ...input, planId: 'school' }).returning()
  return row
}

export const listSchools = (db: Db) =>
  db.select({ id: organizations.id, name: organizations.name }).from(organizations).where(eq(organizations.kind, 'school')).orderBy(asc(organizations.name))

export const listLicenses = (db: Db, limit = 100) =>
  db.select({ id: licenses.id, org: organizations.name, seats: licenses.seats, startsAt: licenses.startsAt, endsAt: licenses.endsAt })
    .from(licenses).innerJoin(organizations, eq(organizations.id, licenses.organizationId)).orderBy(sql`${licenses.createdAt} desc`).limit(limit)
