// Okul personeli: öğretmen daveti (tek kullanımlık bağlantı), üye listesi, çıkarma.
// Yetki kontrolü çağıranın işi (requireOrgStaff + ADMIN_ROLES); burada yalnız kurum içi kurallar var.
import { createHash, randomBytes } from 'node:crypto'
import { and, asc, classes, classMembers, eq, gt, inArray, isNull, organizationInvites, organizationMembers, organizations, sql, users, type Db } from '@ask/db'
import type { OrgRole } from './class-access'

export const INVITE_DAYS = 7
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')

export interface InviteView { id: string; expiresAt: Date; createdAt: Date }

/** Yeni davet. Ham kod yalnız bu dönüşte vardır (DB'de özet saklanır). Yalnız 'teacher' daveti. */
export async function createInvite(db: Db, orgId: string, createdBy: string, now = new Date()) {
  const token = randomBytes(24).toString('base64url')
  const expiresAt = new Date(now.getTime() + INVITE_DAYS * 864e5)
  const [row] = await db.insert(organizationInvites)
    .values({ organizationId: orgId, role: 'teacher', tokenHash: hashToken(token), createdBy, expiresAt }).returning({ id: organizationInvites.id })
  return { id: row.id, token, expiresAt }
}

/** Bekleyen (kullanılmamış, süresi dolmamış) davetler. */
export async function listInvites(db: Db, orgId: string, now = new Date()): Promise<InviteView[]> {
  return db.select({ id: organizationInvites.id, expiresAt: organizationInvites.expiresAt, createdAt: organizationInvites.createdAt })
    .from(organizationInvites)
    .where(and(eq(organizationInvites.organizationId, orgId), isNull(organizationInvites.usedAt), gt(organizationInvites.expiresAt, now)))
    .orderBy(sql`${organizationInvites.createdAt} desc`)
}

/** Daveti iptal eder; yalnız bu kurumun daveti. */
export async function revokeInvite(db: Db, orgId: string, inviteId: string) {
  const rows = await db.delete(organizationInvites)
    .where(and(eq(organizationInvites.id, inviteId), eq(organizationInvites.organizationId, orgId), isNull(organizationInvites.usedAt)))
    .returning({ id: organizationInvites.id })
  return rows.length > 0
}

export interface InvitePreview { orgId: string; orgName: string }

/** Kod geçerliyse kurumu döner (kabul ekranı için). */
export async function previewInvite(db: Db, token: string, now = new Date()): Promise<InvitePreview | null> {
  if (!token || token.length > 100) return null
  const [r] = await db.select({ orgId: organizations.id, orgName: organizations.name }).from(organizationInvites)
    .innerJoin(organizations, eq(organizations.id, organizationInvites.organizationId))
    .where(and(eq(organizationInvites.tokenHash, hashToken(token)), isNull(organizationInvites.usedAt), gt(organizationInvites.expiresAt, now))).limit(1)
  return r ?? null
}

export type AcceptResult = { ok: true; orgId: string; orgName: string; already: boolean } | { ok: false; status: 400 | 403 | 409; error: string }

/** Daveti kabul eder: kullanıcı kuruma 'teacher' olarak eklenir. Öğrenci hesabı (QR/resimli giriş) öğretmen olamaz. */
export async function acceptInvite(db: Db, userId: string, token: string, now = new Date()): Promise<AcceptResult> {
  const [u] = await db.select({ role: users.role, loginMode: users.loginMode }).from(users).where(eq(users.id, userId)).limit(1)
  if (!u) return { ok: false, status: 403, error: 'Giriş yapmalısın' }
  if (u.loginMode !== 'email') return { ok: false, status: 403, error: 'Öğretmen davetini yalnız e-postayla giriş yapan hesap kabul edebilir' }
  return db.transaction(async (tx) => {
    const t = tx as unknown as Db
    // Tek kullanımlık: koşullu güncelleme yarışta yalnız birine döner
    const [inv] = await t.update(organizationInvites).set({ usedAt: now, usedBy: userId })
      .where(and(eq(organizationInvites.tokenHash, hashToken(token)), isNull(organizationInvites.usedAt), gt(organizationInvites.expiresAt, now)))
      .returning({ orgId: organizationInvites.organizationId, role: organizationInvites.role })
    if (!inv) return { ok: false as const, status: 400 as const, error: 'Davet bağlantısı geçersiz ya da süresi dolmuş' }
    const [org] = await t.select({ name: organizations.name }).from(organizations).where(eq(organizations.id, inv.orgId)).limit(1)
    const [has] = await t.select({ role: organizationMembers.role }).from(organizationMembers)
      .where(and(eq(organizationMembers.organizationId, inv.orgId), eq(organizationMembers.userId, userId))).limit(1)
    if (has && has.role !== 'student' && has.role !== 'parent') return { ok: true as const, orgId: inv.orgId, orgName: org?.name ?? '', already: true }
    if (has) await t.update(organizationMembers).set({ role: inv.role })
      .where(and(eq(organizationMembers.organizationId, inv.orgId), eq(organizationMembers.userId, userId)))
    else await t.insert(organizationMembers).values({ organizationId: inv.orgId, userId, role: inv.role })
    await t.update(users).set({ role: 'teacher' }).where(and(eq(users.id, userId), sql`${users.role} in ('student', 'parent')`))
    return { ok: true as const, orgId: inv.orgId, orgName: org?.name ?? '', already: false }
  })
}

export interface StaffMember { userId: string; name: string; email: string | null; role: OrgRole }

export async function listStaff(db: Db, orgId: string): Promise<StaffMember[]> {
  return db.select({ userId: users.id, name: users.name, email: users.email, role: organizationMembers.role })
    .from(organizationMembers).innerJoin(users, eq(users.id, organizationMembers.userId))
    .where(and(eq(organizationMembers.organizationId, orgId), inArray(organizationMembers.role, ['owner', 'admin', 'teacher'])))
    .orderBy(asc(users.name))
}

export type RemoveStaffResult = { ok: true } | { ok: false; status: 403 | 404; error: string }

/**
 * Personeli kurumdan çıkarır. Sahip çıkarılamaz, kimse kendini çıkaramaz; yönetici yalnız öğretmeni çıkarabilir (sahip hepsini).
 * Sınıflardaki öğretmen üyelikleri silinir, sorumlu olduğu sınıflar sorumlusuz kalır (sınıflar ve öğrenciler durur).
 */
export async function removeStaff(db: Db, orgId: string, actorId: string, actorRole: OrgRole, targetId: string): Promise<RemoveStaffResult> {
  if (targetId === actorId) return { ok: false, status: 403, error: 'Kendini okuldan çıkaramazsın' }
  const [m] = await db.select({ role: organizationMembers.role }).from(organizationMembers)
    .where(and(eq(organizationMembers.organizationId, orgId), eq(organizationMembers.userId, targetId))).limit(1)
  if (!m || !['owner', 'admin', 'teacher'].includes(m.role)) return { ok: false, status: 404, error: 'Bu okulda böyle bir personel yok' }
  if (m.role === 'owner') return { ok: false, status: 403, error: 'Okul sahibi çıkarılamaz' }
  if (m.role === 'admin' && actorRole !== 'owner') return { ok: false, status: 403, error: 'Yöneticiyi yalnız okul sahibi çıkarabilir' }
  await db.transaction(async (tx) => {
    const t = tx as unknown as Db
    const orgClasses = (await t.select({ id: classes.id }).from(classes).where(eq(classes.organizationId, orgId))).map((c) => c.id)
    if (orgClasses.length) {
      await t.delete(classMembers).where(and(inArray(classMembers.classId, orgClasses), eq(classMembers.userId, targetId), eq(classMembers.role, 'teacher')))
      await t.update(classes).set({ teacherId: null }).where(and(inArray(classes.id, orgClasses), eq(classes.teacherId, targetId)))
    }
    await t.delete(organizationMembers).where(and(eq(organizationMembers.organizationId, orgId), eq(organizationMembers.userId, targetId)))
  })
  return { ok: true }
}
