'use client'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { sendJson } from './api'
import type { PlanAssignTarget } from '@/lib/ders-planlari'

export interface PlanClass { id: string; name: string }
const Ctx = createContext<{ classId: string; due: string }>({ classId: '', due: '' })

/** Sınıf ve teslim tarihi seçimi; altındaki "Ödev olarak ata" düğmeleri bu seçimi kullanır. Yazdırmada gizlenir. */
export function PlanAssignProvider({ classes, children }: { classes: PlanClass[]; children: ReactNode }) {
  const [classId, setClassId] = useState(classes[0]?.id ?? '')
  const [due, setDue] = useState('')
  return (
    <Ctx.Provider value={{ classId, due }}>
      <div className="og-no-print og-form" style={{ maxWidth: 720, marginBottom: 12 }} data-testid="plan-assign-bar">
        {classes.length ? (
          <>
            <label className="field">Ödevlerin atanacağı sınıf
              <select value={classId} onChange={(e) => setClassId(e.target.value)}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="field">Teslim tarihi (isteğe bağlı)<input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          </>
        ) : <p className="muted">“Ödev olarak ata” için önce bir sınıf oluştur.</p>}
      </div>
      {children}
    </Ctx.Provider>
  )
}

export function AssignPlanButton({ target, label = 'Ödev olarak ata' }: { target: PlanAssignTarget; label?: string }) {
  const { classId, due } = useContext(Ctx)
  const [state, setState] = useState<'' | 'busy' | 'ok' | string>('')
  if (!classId) return null
  return (
    <span className="og-no-print">
      <button type="button" className="btn btn-ghost btn-sm" disabled={state === 'busy'} onClick={async () => {
        setState('busy')
        const r = await sendJson(`/api/ogretmen/sinif/${classId}/odevler`, { ...target, dueAt: due ? new Date(due).toISOString() : null })
        setState(r.ok ? 'ok' : r.error)
      }}>{label}</button>
      {state === 'ok' && <span role="status" className="og-ok" style={{ marginLeft: 8 }}>Atandı</span>}
      {state && state !== 'ok' && state !== 'busy' && <span role="alert" className="og-err" style={{ marginLeft: 8 }}>{state}</span>}
    </span>
  )
}

export function PrintButton({ label = 'Yazdır / PDF kaydet' }: { label?: string }) {
  return <button type="button" className="btn btn-ghost og-no-print" onClick={() => window.print()}>{label}</button>
}
