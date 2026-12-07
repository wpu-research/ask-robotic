import type { Metadata } from 'next'
import Link from 'next/link'
import { getDb } from '@/lib/db'
import { listTeacherClasses } from '@/lib/classroom'
import { loadProgressMatrix } from '@/lib/class-insights'
import { loadOutcomeHeatmap } from '@/lib/class-outcomes'
import { buildClassReport, REPORT_NOTE, type ClassReport } from '@/lib/okul-raporu'
import { requireUserPage } from '@/lib/teacher-page'
import { PrintButton } from '@/components/teacher/plan-assign'
import '../../ogretmen.css'

export const metadata: Metadata = { title: 'Okul raporu' }
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const fmt = (d: Date | null) => (d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' }) : '—')

async function reportFor(classId: string, className: string): Promise<ClassReport> {
  const db = getDb()
  const [matrix, { map }] = await Promise.all([loadProgressMatrix(db, classId), loadOutcomeHeatmap(db, classId)])
  return buildClassReport({ className, matrix, heat: map })
}

export default async function Rapor({ searchParams }: Props) {
  const sp = await searchParams
  const user = await requireUserPage('/ogretmen/rapor')
  const classes = (await listTeacherClasses(getDb(), user.id).catch(() => [])).filter((c) => !c.archived)
  const wanted = typeof sp.sinif === 'string' ? classes.find((c) => c.id === sp.sinif) : undefined
  const shown = wanted ? [wanted] : classes
  const reports = await Promise.all(shown.map(async (c) => ({ c, r: await reportFor(c.id, c.name).catch(() => null) })))
  return (
    <div className="page og">
      <div className="og-head og-no-print">
        <div>
          <p className="v2-eyebrow"><Link href="/ogretmen">Öğretmen paneli</Link></p>
          <h1>{wanted ? `Sınıf raporu: ${wanted.name}` : 'Okul raporu'}</h1>
        </div>
        <span style={{ display: 'flex', gap: 8 }}>
          {wanted && <Link className="btn btn-ghost" href="/ogretmen/rapor">Tüm sınıflar</Link>}
          {wanted && <a className="btn btn-ghost" href={`/api/ogretmen/sinif/${wanted.id}/kazanim-csv`}>Kazanım CSV</a>}
          <PrintButton />
        </span>
      </div>
      <div className="og-print">
        <h1 className="og-print-only">{wanted ? `Sınıf raporu: ${wanted.name}` : 'Okul raporu'}</h1>
        <p className="muted">{REPORT_NOTE} Rapor tarihi: {fmt(new Date())}.</p>
        {!wanted && (
          <section className="panel">
            <h2 className="panel-title">Sınıflara genel bakış</h2>
            {reports.length ? (
              <div className="og-table-wrap"><table className="og-table" data-testid="school-summary">
                <thead><tr><th>Sınıf</th><th>Öğrenci</th><th>Son 7 gün etkin</th><th>Ödev tamamlama</th><th>Ustalaşılan kazanım</th><th className="og-no-print" /></tr></thead>
                <tbody>
                  {reports.map(({ c, r }) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.students}</td>
                      <td>{r ? r.activeLast7Days : '—'}</td>
                      <td>{r ? (r.assignments.length ? `%${r.completionPct}` : 'Ödev yok') : '—'}</td>
                      <td>{r && r.outcomes.tracked ? `%${r.outcomes.masteredPct}` : '—'}</td>
                      <td className="og-no-print"><Link href={`/ogretmen/rapor?sinif=${c.id}`}>Ayrıntı</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            ) : <p className="muted">Henüz sınıf yok.</p>}
          </section>
        )}
        {wanted && reports[0]?.r && <ClassDetail r={reports[0].r} />}
        {wanted && !reports[0]?.r && <p role="alert" className="og-err">Rapor verisi okunamadı.</p>}
      </div>
    </div>
  )
}

function ClassDetail({ r }: { r: ClassReport }) {
  return (
    <>
      <section className="panel">
        <h2 className="panel-title">Özet</h2>
        <ul className="og-list">
          <li>Öğrenci sayısı: <b>{r.studentCount}</b></li>
          <li>Son 7 günde etkin öğrenci: <b>{r.activeLast7Days}</b></li>
          <li>Ödev tamamlama: <b>{r.assignments.length ? `%${r.completionPct}` : 'ödev verilmemiş'}</b></li>
          <li>İzlenen kazanım: <b>{r.outcomes.tracked}</b>{r.outcomes.tracked ? <> (ustalaşılan %{r.outcomes.masteredPct})</> : null}</li>
        </ul>
      </section>
      <section className="panel" style={{ breakInside: 'avoid' }}>
        <h2 className="panel-title">Ödev tamamlama</h2>
        {r.assignments.length ? (
          <div className="og-table-wrap"><table className="og-table">
            <thead><tr><th>Ödev</th><th>Teslim</th><th>Tamamlayan</th><th>Oran</th></tr></thead>
            <tbody>{r.assignments.map((a) => <tr key={a.id}><td>{a.label}</td><td>{fmt(a.dueAt)}</td><td>{a.completed} / {a.students}</td><td>%{a.pct}</td></tr>)}</tbody>
          </table></div>
        ) : <p className="muted">Bu sınıfa henüz ödev atanmamış.</p>}
      </section>
      <section className="panel" style={{ breakInside: 'avoid' }}>
        <h2 className="panel-title">Sınıf ilerlemesi</h2>
        <div className="og-table-wrap"><table className="og-table">
          <thead><tr><th>Öğrenci</th><th>Tamamlanan ödev</th><th>Oran</th><th>Son etkinlik</th></tr></thead>
          <tbody>{r.students.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.completed} / {s.assignments}</td><td>{s.assignments ? `%${s.pct}` : '—'}</td><td>{fmt(s.lastActive)}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="panel" style={{ breakInside: 'avoid' }}>
        <h2 className="panel-title">Kazanım özeti</h2>
        {r.outcomes.tracked ? (
          <>
            <div className="og-table-wrap"><table className="og-table">
              <thead><tr><th>Ders</th><th>Kazanım</th><th>Ustalaştı</th><th>Gelişiyor</th><th>Başlangıç</th><th>Ustalaşan %</th></tr></thead>
              <tbody>{r.outcomes.byCourse.map((c) => <tr key={c.course}><td>{c.course}</td><td>{c.outcomes}</td><td>{c.mastered}</td><td>{c.developing}</td><td>{c.starting}</td><td>%{c.masteredPct}</td></tr>)}</tbody>
            </table></div>
            <p><b>Desteğe en çok ihtiyaç duyulan kazanımlar:</b> {r.outcomes.weakest.map((c) => `${c.title} (%${Math.round(c.meanAvg * 100)})`).join('; ')}</p>
            {r.outcomes.strongest.length > 0 && <p><b>En güçlü kazanımlar:</b> {r.outcomes.strongest.map((c) => `${c.title} (%${Math.round(c.meanAvg * 100)})`).join('; ')}</p>}
          </>
        ) : <p className="muted">Henüz kazanım verisi yok.</p>}
      </section>
    </>
  )
}
