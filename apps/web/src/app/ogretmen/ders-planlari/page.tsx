import type { Metadata } from 'next'
import Link from 'next/link'
import { getDb } from '@/lib/db'
import { getCatalog, type CatalogModule } from '@/lib/catalog'
import { listTeacherClasses } from '@/lib/classroom'
import { buildPlan, CODE_PLAN_COURSES, CORE_KADEMELER, kademeOf, moduleCourse, resolveCore, SESSION_OPTIONS, type PlanCourse, type SessionMinutes } from '@/lib/ders-planlari'
import { requireUserPage } from '@/lib/teacher-page'
import { AssignPlanButton, PlanAssignProvider, PrintButton } from '@/components/teacher/plan-assign'
import '../../ogretmen.css'

export const metadata: Metadata = { title: 'Ders planları' }
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function DersPlanlari({ searchParams }: Props) {
  const sp = await searchParams
  const user = await requireUserPage('/ogretmen/ders-planlari')
  const db = getDb()
  const [classes, catalog] = await Promise.all([
    listTeacherClasses(db, user.id).catch(() => []),
    getCatalog(db).catch((): CatalogModule[] => []),
  ])
  const codeCourses = CODE_PLAN_COURSES()
  const moduleCourses = catalog.map(moduleCourse)
  const all: PlanCourse[] = [...codeCourses, ...moduleCourses]
  // Varsayılan: kademe çekirdek planı (14 hafta × 40 dk). `?ders=` verilirse tüm dersler görünümü.
  const wantedCourse = all.find((c) => c.slug === one(sp.ders))
  const core = wantedCourse ? null : resolveCore(kademeOf(one(sp.kademe)), catalog)
  const kademe = kademeOf(one(sp.kademe))
  const course = wantedCourse ?? core?.course ?? all[0]
  const minutes: SessionMinutes = core ? 40 : Number(one(sp.sure)) === 80 ? 80 : 40
  const plan = buildPlan(course, minutes)
  const href = (ders: string, sure: number) => `/ogretmen/ders-planlari?ders=${encodeURIComponent(ders)}&sure=${sure}`
  return (
    <div className="page og">
      <div className="og-head og-no-print">
        <div>
          <p className="v2-eyebrow"><Link href="/ogretmen">Öğretmen paneli</Link></p>
          <h1>Hazır ders planları</h1>
        </div>
        <PrintButton />
      </div>
      <section className="panel og-no-print">
        <p className="muted" style={{ marginTop: 0 }}>Önce sınıf kademeni seç: <b>çekirdek plan</b> bir dönem (14 hafta × 40 dk) için seçilmiş derslerdir, hiçbiri ev çalışmasına taşmaz. Çekirdek dışı dersler zenginleştirmedir. Yazdır ya da dersleri sınıfına ödev olarak ata.</p>
        <nav className="og-tabs" aria-label="Kademe (çekirdek plan)">
          {CORE_KADEMELER.map((k) => <Link key={k.key} href={`/ogretmen/ders-planlari?kademe=${k.key}`} aria-current={core && k.key === kademe.key ? 'page' : undefined}>{k.label}</Link>)}
        </nav>
        <details style={{ marginTop: 10 }} open={!core}>
          <summary className="muted">Tek tek ders planları (haftada 40 ya da 80 dk)</summary>
          <nav className="og-tabs" aria-label="Ders" style={{ marginTop: 8 }}>
            {all.map((c) => <Link key={c.slug} href={href(c.slug, minutes)} aria-current={!core && c.slug === course.slug ? 'page' : undefined}>{c.title}</Link>)}
          </nav>
          {!core && (
            <div className="og-seg" role="group" aria-label="Ders süresi" style={{ marginTop: 8 }}>
              {SESSION_OPTIONS.map((m) => <Link key={m} href={href(course.slug, m)} aria-current={m === minutes ? 'page' : undefined}>{m === 40 ? 'Haftada 40 dk' : 'Haftada 80 dk (çift ders)'}</Link>)}
            </div>
          )}
        </details>
      </section>
      <PlanAssignProvider classes={classes.filter((c) => !c.archived).map((c) => ({ id: c.id, name: `${c.name} (${c.orgName})` }))}>
        <div className="og-print">
          <h2 className="panel-title">{plan.title}: {plan.weeks.length} hafta × {minutes} dk</h2>
          {core ? (
            <>
              <p className="muted">Çekirdek plan: {plan.inClassUnits} ders, hepsi sınıfta; ev çalışması yok. Süreler dakika cinsindendir. Quiz ve etkinlik sonuçları biçimlendiricidir, not yerine geçmez.</p>
              <section className="panel og-no-print" data-testid="core-rationale">
                <h3 style={{ marginTop: 0 }}>Neden bu dersler? ({kademe.grades})</h3>
                <p style={{ marginBottom: 0 }}>{kademe.rationale}</p>
                {core.missing.length > 0 && <p className="muted">Katalogda bulunamayan: {core.missing.join(', ')}</p>}
              </section>
            </>
          ) : (
            <p className="muted">{plan.unitCount} {course.kind === 'modul' ? 'hafta' : 'ünite'}; {plan.inClassUnits} tanesi sınıfta, kalanı ev çalışması. Süreler dakika cinsindendir. Quiz sonuçları biçimlendiricidir, not yerine geçmez.</p>
          )}
          {plan.weeks.map((w) => (
            <section key={w.week} className="panel" style={{ breakInside: 'avoid' }} data-testid={`plan-week-${w.week}`}>
              <h3 style={{ marginTop: 0 }}>Hafta {w.week}: {w.title}</h3>
              {w.note && <p>{w.note}</p>}
              {w.lessons.map((l) => (
                <div key={l.unit} style={{ marginBottom: 12 }}>
                  <p style={{ margin: '4px 0' }}><b>{l.title}</b></p>
                  <table className="og-table" style={{ width: '100%' }}>
                    <tbody>
                      <tr><th scope="row" style={{ width: 130 }}>Hedef kazanım</th><td><ul style={{ margin: 0, paddingLeft: 18 }}>{l.goals.map((g, i) => <li key={i}>{g}</li>)}</ul></td></tr>
                      <tr><th scope="row">Isınma ({l.warmup.minutes} dk)</th><td>{l.warmup.text}</td></tr>
                      <tr><th scope="row">Etkinlik ({l.activity.minutes} dk)</th><td>{l.activity.text} <Link href={l.activity.href} className="og-no-print">Etkinliği aç</Link><span className="og-print-only"> ({l.activity.href})</span></td></tr>
                      <tr><th scope="row">Değerlendirme ({l.assessment.minutes} dk)</th><td>{l.assessment.text}</td></tr>
                      {l.closing && <tr><th scope="row">Kapanış ({l.closing.minutes} dk)</th><td>{l.closing.text}</td></tr>}
                      <tr><th scope="row">Ödev</th><td>{l.homework.text} <AssignPlanButton target={l.homework.assign} /></td></tr>
                    </tbody>
                  </table>
                </div>
              ))}
              {w.takeHome.map((h) => (
                <p key={h.unit} style={{ margin: '6px 0' }}><b>Ev çalışması: {h.title}.</b> {h.text} <Link href={h.href} className="og-no-print">Aç</Link> <AssignPlanButton target={h.assign} /></p>
              ))}
            </section>
          ))}
          {core && core.enrichment.map((g) => (
            <details key={g.course} className="panel og-no-print" data-testid={`enrich-${g.course}`}>
              <summary><b>Zenginleştirme: {g.title}</b> ({g.items.length} ders, çekirdek dışı)</summary>
              <p className="muted">Hızlı ilerleyen sınıf, kulüp saati ya da ikinci dönem için. Öğrenci kendi hızında yapar.</p>
              <ul style={{ columns: 2, margin: 0 }}>
                {g.items.map((i) => <li key={`${i.week}.${i.lesson}`}>{i.week}.{i.lesson} {i.title} ({i.minutes} dk)</li>)}
              </ul>
            </details>
          ))}
        </div>
      </PlanAssignProvider>
    </div>
  )
}
