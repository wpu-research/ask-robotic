// "Ödevlerim": öğrencinin sınıf ödevleri (sunucu bileşeni; liste lib/student-assignments.ts'ten, yalnız üyesi olduğu sınıflar).
import Link from 'next/link'
import { getLocale } from '@/i18n/server'
import { getCurrentUser } from '@/lib/auth/current'
import { getDb } from '@/lib/db'
import { authEnabled } from '@/lib/flags'
import { listStudentAssignments, type AssignmentStatus, type StudentAssignment } from '@/lib/student-assignments'

const ST: Record<AssignmentStatus, { tr: string; en: string }> = {
  baslanmadi: { tr: 'Başlanmadı', en: 'Not started' },
  devam: { tr: 'Devam ediyor', en: 'In progress' },
  tamam: { tr: 'Tamam', en: 'Done' },
}

export function OdevlerimView({ items, lang = 'tr', compact = false }: { items: StudentAssignment[]; lang?: 'tr' | 'en'; compact?: boolean }) {
  if (!items.length) return null
  const open = items.filter((a) => a.status !== 'tamam')
  const shown = items.slice(0, compact ? 3 : 8)
  const fmt = (d: Date) => d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' })
  return (
    <section className="panel" aria-labelledby="odevlerim-b" data-testid="odevlerim">
      <p className="eyebrow">{lang === 'en' ? 'My assignments' : 'Ödevlerim'}</p>
      <h2 id="odevlerim-b" className="panel-title">
        {open.length
          ? (lang === 'en' ? `${open.length} assignment${open.length > 1 ? 's' : ''} to do` : `${open.length} ödev seni bekliyor`)
          : (lang === 'en' ? 'All assignments done' : 'Tüm ödevler tamam')}
      </h2>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        {shown.map((a) => (
          <li key={a.id} data-testid="odev" data-status={a.status} data-due={a.due}
            style={{ border: a.due === 'yaklasiyor' || a.due === 'gecikti' ? '2px solid #d97706' : '1px solid var(--border, #ddd)', borderRadius: 10, padding: '8px 12px' }}>
            {a.href ? <Link href={a.href}><b>{a.title}</b></Link> : <b>{a.title}</b>}
            <div className="muted">
              {a.className} · {ST[a.status][lang]}{a.total > 0 && a.status !== 'tamam' ? ` (${a.done}/${a.total})` : ''}
              {a.dueAt && (
                <> · {a.due === 'gecikti' ? <strong>{lang === 'en' ? 'Overdue: ' : 'Gecikti: '}{fmt(a.dueAt)}</strong>
                  : a.due === 'yaklasiyor' ? <strong>{lang === 'en' ? 'Due soon: ' : 'Yaklaşıyor: '}{fmt(a.dueAt)}</strong>
                  : <>{lang === 'en' ? 'Due: ' : 'Teslim: '}{fmt(a.dueAt)}</>}</>
              )}
            </div>
          </li>
        ))}
      </ul>
      {compact && items.length > shown.length && <p><Link href="/bugun">{lang === 'en' ? 'See all' : 'Hepsini gör'}</Link></p>}
    </section>
  )
}

/** Giriş yapmamışsa ya da ödevi yoksa hiçbir şey çizmez; hata sayfayı düşürmez. */
export async function Odevlerim({ compact = false }: { compact?: boolean }) {
  if (!authEnabled()) return null
  const user = await getCurrentUser().catch(() => null)
  if (!user) return null
  const items = await listStudentAssignments(getDb(), user.id).catch((e) => { console.warn('[odevlerim]', (e as Error).message); return [] })
  return <OdevlerimView items={items} lang={await getLocale()} compact={compact} />
}
