import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getDb } from '@/lib/db'
import { getAdminUser } from '@/lib/auth/admin'
import { funnel } from '@/lib/analytics'
import '../../odeme.css'
import '../admin.css'

export const metadata: Metadata = { title: 'Satış hunisi · Admin', robots: { index: false } }
export const dynamic = 'force-dynamic'

const SOURCE: Record<string, string> = { direct: 'Doğrudan', search: 'Arama motoru', social: 'Sosyal medya', internal: 'Site içi', other: 'Diğer site' }

export default async function Huni() {
  if (!(await getAdminUser())) notFound()
  const f = await funnel(getDb(), 30).catch(() => null)
  const max = Math.max(1, ...(f?.steps.map((s) => s.count) ?? [1]))
  return (
    <div className="page ad">
      <header className="page-title">
        <p className="eyebrow">Yönetim</p>
        <h1>Satış hunisi <small className="muted">son {f?.days ?? 30} gün</small></h1>
        <p className="muted">Çerezsiz sayım: IP, kimlik ve tam adres tutulmaz; yalnız gün, yol ve kaynak türü sayılır. Aynı kişinin tekrar ziyareti ayrı sayılır. <Link href="/admin#okul-teklif">Teklif talepleri</Link></p>
      </header>
      <section className="ac-card">
        <h2>Huni</h2>
        {f ? (
          <div className="ad-funnel">
            {f.steps.map((s, i) => (
              <div className="ad-funnel-row" key={s.key}>
                <span>{s.label}</span>
                <span className="ad-funnel-bar" style={{ width: `${Math.max(1, (s.count / max) * 100)}%` }} />
                <span><b>{s.count}</b>{i > 0 && f.steps[i - 1].count > 0 ? <small className="muted"> · %{Math.round((s.count / f.steps[i - 1].count) * 100)}</small> : null}</span>
              </div>
            ))}
          </div>
        ) : <p className="muted">Veri okunamadı (göç 0019 uygulandı mı?).</p>}
      </section>
      {f && (
        <section className="ac-card">
          <h2>Görüntüleme: kaynak ve sayfa</h2>
          <div className="ac-table-wrap">
            <table className="ac-table">
              <thead><tr><th>Kaynak</th><th>Görüntüleme</th></tr></thead>
              <tbody>{f.bySource.map((r) => <tr key={r.source}><td>{SOURCE[r.source] ?? r.source}</td><td>{r.views}</td></tr>)}</tbody>
            </table>
            <table className="ac-table">
              <thead><tr><th>Sayfa</th><th>Görüntüleme</th></tr></thead>
              <tbody>{f.topPaths.map((r) => <tr key={r.path}><td>{r.path}</td><td>{r.views}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
