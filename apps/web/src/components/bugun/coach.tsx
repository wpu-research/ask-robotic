'use client'
// "Bu konuyu açıkla": AI koç. Yanıt yalnız ünite metninden, atıflı; kaynak yoksa "bilmiyorum". Sunucu: /api/learning/coach.
import Link from 'next/link'
import { useState } from 'react'

type Lang = 'tr' | 'en'
interface Reply { status: 'ok' | 'unknown'; answer: string; sources?: { id: string; title: string; href: string }[] }
const TX = {
  btn: { tr: 'Bu konuyu açıkla', en: 'Explain this topic' },
  busy: { tr: 'Mac ünite metnine bakıyor...', en: 'Mac is checking the unit text...' },
  src: { tr: 'Kaynak', en: 'Source' },
  consent: { tr: 'Bu özellik için velinin ya da öğretmenin onayı gerekiyor.', en: 'A parent or teacher must approve this feature first.' },
  login: { tr: 'Koç için giriş yapmalısın.', en: 'Sign in to use the coach.' },
  limit: { tr: 'Bugünlük koç hakkın doldu.', en: "You've used today's coach quota." },
  fast: { tr: 'Biraz yavaş; birkaç saniye sonra dene.', en: 'Slow down a little and try again shortly.' },
  err: { tr: 'Şu an yanıt veremiyorum, sonra dene.', en: "I can't answer right now; try later." },
} as const
const errText = (code: string | undefined, l: Lang) =>
  TX[code === 'consent_required' || code === 'tutor_not_allowed' ? 'consent' : code === 'login_required' ? 'login' : code === 'daily_limit' ? 'limit' : code === 'too_fast' ? 'fast' : 'err'][l]

export function Coach({ outcomeId, l }: { outcomeId: string; l: Lang }) {
  const [state, setState] = useState<{ kind: 'idle' } | { kind: 'busy' } | { kind: 'error'; text: string } | { kind: 'reply'; r: Reply }>({ kind: 'idle' })
  const ask = async () => {
    setState({ kind: 'busy' })
    try {
      const res = await fetch('/api/learning/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ outcomeId, lang: l }) })
      const body = (await res.json().catch(() => ({}))) as Partial<Reply> & { error?: string }
      if (!res.ok || !body.answer) return setState({ kind: 'error', text: errText(body.error, l) })
      setState({ kind: 'reply', r: body as Reply })
    } catch { setState({ kind: 'error', text: TX.err[l] }) }
  }
  return (
    <div className="bg-coach" data-testid="bugun-coach">
      <button type="button" className="bg-btn bg-btn-quiet" disabled={state.kind === 'busy'} onClick={() => void ask()}>{TX.btn[l]}</button>
      {state.kind === 'busy' && <p className="bg-note" role="status">{TX.busy[l]}</p>}
      {state.kind === 'error' && <p className="bg-note" role="alert">{state.text}</p>}
      {state.kind === 'reply' && (
        <div className="bg-why ok" role="status">
          <p>{state.r.answer}</p>
          {state.r.sources?.map((s) => <p key={s.id}>{TX.src[l]} [{s.id}]: <Link href={s.href} className="bg-link">{s.title}</Link></p>)}
        </div>
      )}
    </div>
  )
}
