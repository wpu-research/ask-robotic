'use client'

// Admin: teklif talebi takibi (durum, sahip, sonraki adım + tarih, not). Yalnız Türkçe (iç araç).
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

const STATUSES = [['yeni', 'Yeni'], ['arandi', 'Arandı'], ['demo', 'Demo'], ['pilot', 'Pilot'], ['kazanildi', 'Kazanıldı'], ['kaybedildi', 'Kaybedildi']] as const

export interface LeadEditable { id: string; status: string; owner: string | null; nextStep: string | null; nextStepDay: string; adminNote: string | null }

export function LeadEditor({ lead }: { lead: LeadEditable }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setMsg('')
    const res = await fetch(`/api/admin/okul-teklif/${lead.id}`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: f.get('status'), owner: f.get('owner'), nextStep: f.get('nextStep'), nextStepAt: f.get('nextStepAt') || null, adminNote: f.get('adminNote') }),
    }).catch(() => null)
    setBusy(false)
    if (res?.ok) { setMsg('Kaydedildi'); router.refresh() } else setMsg('Kaydedilemedi')
  }

  return (
    <form onSubmit={submit} className="ad-lead-edit">
      <select name="status" defaultValue={lead.status} aria-label="Durum">{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <input name="owner" defaultValue={lead.owner ?? ''} placeholder="Sahip" aria-label="Sahip" maxLength={80} />
      <input name="nextStep" defaultValue={lead.nextStep ?? ''} placeholder="Sonraki adım" aria-label="Sonraki adım" maxLength={200} />
      <input type="date" name="nextStepAt" defaultValue={lead.nextStepDay} aria-label="Sonraki adım tarihi" />
      <input name="adminNote" defaultValue={lead.adminNote ?? ''} placeholder="Not" aria-label="Takip notu" maxLength={2000} />
      <button className="v2-btn ghost" disabled={busy}>{busy ? '…' : 'Kaydet'}</button>
      {msg && <small className="muted" role="status">{msg}</small>}
    </form>
  )
}
