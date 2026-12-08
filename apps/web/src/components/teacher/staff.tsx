'use client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { intlTag } from '@/i18n'
import { useLocale, useT } from '@/i18n/client'
import { localizeError, sendJson } from './api'

/** /ogretmen/okul: öğretmen davet bağlantısı üretir (kopyalanabilir), bekleyen davetleri listeler. */
export function InviteManager({ orgId, pending }: { orgId: string; pending: { id: string; expiresAt: string }[] }) {
  const t = useT()
  const locale = useLocale()
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function create() {
    setBusy(true); setError(''); setCopied(false)
    const r = await sendJson<{ url: string }>(`/api/ogretmen/okul/${orgId}/davet`, {})
    setBusy(false)
    if (!r.ok) { setError(localizeError(t, r.error)); return }
    setUrl(r.data.url)
    router.refresh()
  }
  async function revoke(inviteId: string) {
    setBusy(true); setError('')
    const r = await sendJson(`/api/ogretmen/okul/${orgId}/davet`, { inviteId }, 'DELETE')
    setBusy(false)
    if (!r.ok) { setError(localizeError(t, r.error)); return }
    router.refresh()
  }
  return (
    <div>
      <p className="muted">{t('teacher.manage.inviteHelp')}</p>
      <button type="button" className="v2-btn accent" disabled={busy} onClick={create}>{t('teacher.manage.inviteCreate')}</button>
      {url && (
        <div style={{ marginTop: 12 }}>
          <input readOnly value={url} aria-label={t('teacher.manage.inviteTitle')} style={{ width: '100%' }} onFocus={(e) => e.currentTarget.select()} />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
            <button type="button" className="v2-btn ghost" onClick={async () => { await navigator.clipboard?.writeText(url).catch(() => {}); setCopied(true) }}>
              {copied ? t('teacher.manage.inviteCopied') : t('teacher.manage.inviteCopy')}
            </button>
            <small className="muted">{t('teacher.manage.inviteShownOnce')}</small>
          </div>
        </div>
      )}
      {pending.length > 0 && (
        <>
          <h4 style={{ marginBottom: 4 }}>{t('teacher.manage.invitePending')}</h4>
          <ul className="og-list">
            {pending.map((p) => (
              <li key={p.id}>
                <span className="muted">{t('teacher.manage.inviteExpires', { date: new Date(p.expiresAt).toLocaleDateString(intlTag(locale), { dateStyle: 'medium', timeZone: 'Europe/Istanbul' }) })}</span>
                <button type="button" className="og-link-btn" disabled={busy} onClick={() => revoke(p.id)}>{t('teacher.manage.inviteRevoke')}</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert" className="og-err">{error}</p>}
    </div>
  )
}

export function RemoveStaffButton({ orgId, userId, name }: { orgId: string; userId: string; name: string }) {
  const t = useT()
  const router = useRouter()
  const [error, setError] = useState('')
  async function remove() {
    if (!window.confirm(t('teacher.manage.staffRemoveConfirm', { name }))) return
    const r = await sendJson(`/api/ogretmen/okul/${orgId}/uye`, { userId }, 'DELETE')
    if (!r.ok) { setError(localizeError(t, r.error)); return }
    router.refresh()
  }
  return <><button type="button" className="og-link-btn" onClick={remove}>{t('teacher.manage.staffRemove')}</button>{error && <small role="alert" className="og-err"> {error}</small>}</>
}

/** /ogretmen/davet: kabul düğmesi. */
export function AcceptInvite({ token, school }: { token: string; school: string }) {
  const t = useT()
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function accept() {
    setBusy(true); setError('')
    const r = await sendJson('/api/ogretmen/davet/kabul', { token })
    setBusy(false)
    if (!r.ok) { setError(localizeError(t, r.error)); return }
    setDone(true)
  }
  if (done) return <><p>{t('teacher.manage.acceptDone', { school })}</p><Link className="v2-btn accent" href="/ogretmen">{t('teacher.manage.acceptGo')}</Link></>
  return (
    <>
      <button type="button" className="v2-btn accent" disabled={busy} onClick={accept}>{t('teacher.manage.acceptButton')}</button>
      {error && <p role="alert" className="og-err">{error}</p>}
    </>
  )
}

export function ArchiveButton({ classId, archived }: { classId: string; archived: boolean }) {
  const t = useT()
  const router = useRouter()
  const [error, setError] = useState('')
  async function toggle() {
    if (!archived && !window.confirm(t('teacher.manage.archiveConfirm'))) return
    const r = await sendJson(`/api/ogretmen/sinif/${classId}`, { archived: !archived }, 'PATCH')
    if (!r.ok) { setError(localizeError(t, r.error)); return }
    router.refresh()
  }
  return <><button type="button" className="btn btn-ghost btn-sm" onClick={toggle}>{archived ? t('teacher.manage.unarchive') : t('teacher.manage.archive')}</button>{error && <small role="alert" className="og-err"> {error}</small>}</>
}
