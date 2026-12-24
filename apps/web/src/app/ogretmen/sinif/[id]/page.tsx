import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import { getDb } from '@/lib/db'
import { getCatalog } from '@/lib/catalog'
import { and, asc, classes, eq } from '@ask/db'
import { classStudents, listAssignments } from '@/lib/classroom'
import { pickCatalog } from '@/lib/course-targets'
import { loadOutcomeHeatmap } from '@/lib/class-outcomes'
import { cellColor, cellOpacity } from '@/lib/outcome-insights'
import { lastActivity, loadProgressMatrix, loadSkillHeatmap, loadStuck, loadTutorMessages } from '@/lib/class-insights'
import { skillById } from '@/lib/skills'
import { classBoard } from '@/lib/beceri-server'
import { SKILL_CHALLENGES } from '@/lib/mikro/beceri'
import { ROBOT_PROFILES } from '@/lib/mikro/robot'
import { qrSvg, originFromHeaders } from '@/lib/qr-svg'
import { requireClassPage } from '@/lib/teacher-page'
import { isLmsCourseClass } from '@/lib/rover/projects'
import { BulkAddForm, RosterTable } from '@/components/teacher/cards'
import { ArchiveButton } from '@/components/teacher/staff'
import { AssignForm, DeleteAssignmentButton, PlanForm, UnitAssignForm } from '@/components/teacher/assign-form'
import { AutoRefresh } from '@/components/teacher/auto-refresh'
import { intlTag, type TFunction } from '@/i18n'
import { getLocale, getT } from '@/i18n/server'
import '../../../ogretmen.css'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('teacher.class.title') }
}
export const dynamic = 'force-dynamic'

const TABS = [{ id: 'ogrenciler' }, { id: 'odevler' }, { id: 'ilerleme' }, { id: 'beceriler' }, { id: 'kazanimlar' }, { id: 'beceri' }, { id: 'sohbetler' }] as const
type Tab = (typeof TABS)[number]['id']

/** Sayfa dili: çevirici + tarih biçimi (istek başına). */
async function i18n() {
  const t = await getT()
  const locale = await getLocale()
  const tag = intlTag(locale)
  const when = (d: Date | null) => (d ? d.toLocaleString(tag, { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Istanbul' }) : '—')
  return { t, when, lang: locale === 'en' ? ('en' as const) : ('tr' as const) }
}
type I18n = { t: TFunction; when: (d: Date | null) => string; lang: 'tr' | 'en' }

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Sinif({ params, searchParams }: Props) {
  const { id } = await params
  const sp = await searchParams
  const tab: Tab = TABS.some((t) => t.id === sp.sekme) ? (sp.sekme as Tab) : 'ogrenciler'
  const { cls } = await requireClassPage(id, `/ogretmen/sinif/${id}?sekme=${tab}`)
  const tx = await i18n()
  const { t } = tx
  const esof301 = await isLmsCourseClass(getDb(), id, 'esof301')
  return (
    <div className="page og">
      <div className="og-head">
        <div>
          <p className="v2-eyebrow"><Link href="/ogretmen">{t('teacher.myClasses')}</Link></p>
          <h1>{cls.name}{cls.gradeLevel != null && <span className="muted" style={{ fontSize: '1rem', marginLeft: 8 }}>{cls.gradeLevel === 0 ? t('teacher.kindergarten') : t('teacher.grade', { n: cls.gradeLevel })}</span>}</h1>
        </div>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {cls.archived && <span className="chip">{t('teacher.manage.archivedNote')}</span>}
          <Link className="btn btn-ghost btn-sm" href={`/ogretmen/sinif/${id}/rover`}>{tx.lang === 'en' ? 'Robot term projects' : 'Robot dönem sonu projeleri'}</Link>
          {esof301 && <Link className="btn btn-ghost btn-sm" href={`/ogretmen/sinif/${id}/esof301`}>{tx.lang === 'en' ? 'ESOF 301 final projects' : 'ESOF 301 final projeleri'}</Link>}
          <ArchiveButton classId={id} archived={cls.archived} />
          <span className="chip">{t('teacher.class.classCode')} <b className="og-code">{cls.joinCode}</b></span>
        </span>
      </div>
      <nav className="og-tabs" aria-label={t('teacher.class.sections')}>
        {TABS.map((x) => <Link key={x.id} href={`/ogretmen/sinif/${id}?sekme=${x.id}`} aria-current={x.id === tab ? 'page' : undefined}>{t(`teacher.class.tabs.${x.id}`)}</Link>)}
      </nav>
      {tab === 'ogrenciler' && <Students classId={id} orgId={cls.organizationId} className={cls.name} joinCode={cls.joinCode} tx={tx} />}
      {tab === 'odevler' && <Assignments classId={id} tx={tx} />}
      {tab === 'ilerleme' && <ProgressTab classId={id} tx={tx} />}
      {tab === 'beceriler' && <SkillsTab classId={id} tx={tx} />}
      {tab === 'kazanimlar' && <OutcomesTab classId={id} tx={tx} />}
      {tab === 'beceri' && <VirtualSkillsTab classId={id} joinCode={cls.joinCode} tx={tx} />}
      {tab === 'sohbetler' && <ChatsTab classId={id} studentId={typeof sp.ogrenci === 'string' ? sp.ogrenci : undefined} tx={tx} />}
    </div>
  )
}

async function Students({ classId, orgId, className, joinCode, tx: { t } }: { classId: string; orgId: string; className: string; joinCode: string; tx: I18n }) {
  const db = getDb()
  const students = await classStudents(db, classId)
  const last = await lastActivity(db, students.map((s) => s.id))
  const targets = await db.select({ id: classes.id, name: classes.name }).from(classes)
    .where(and(eq(classes.organizationId, orgId), eq(classes.archived, false))).orderBy(asc(classes.name))
  const joinUrl = `${originFromHeaders(await headers())}/sinif/katil?kod=${joinCode}`
  const svg = await qrSvg(joinUrl)
  return (
    <>
      <section className="panel">
        <div className="og-head">
          <h2 className="panel-title" style={{ margin: 0 }}>{t('teacher.class.studentsCount', { n: students.length })}</h2>
          <Link className="btn btn-ghost btn-sm" href={`/ogretmen/sinif/${classId}/kartlar`}>{t('teacher.class.qrPage')}</Link>
        </div>
        <div style={{ marginTop: 12 }}>
          <RosterTable classId={classId} className={className} manageTargets={targets.filter((c) => c.id !== classId)}
            rows={students.map((s) => ({ id: s.id, name: s.name, username: s.username, loginMode: s.loginMode, lastActive: last[s.id]?.toISOString() ?? null }))} />
        </div>
      </section>
      <section className="panel">
        <h2 className="panel-title">{t('teacher.class.bulkAdd')}</h2>
        <BulkAddForm classId={classId} className={className} />
      </section>
      <section className="panel" style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
        <div className="og-card" style={{ border: 0 }} aria-label={t('teacher.class.joinQr')} dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <h2 className="panel-title">{t('teacher.class.joinCodeTitle')}</h2>
          <p className="og-code og-code-big" style={{ margin: 0 }}>{joinCode}</p>
          <p className="muted">{t('teacher.class.joinHelpBefore')} <b>/sinif/katil</b> {t('teacher.class.joinHelpAfter')}</p>
        </div>
      </section>
    </>
  )
}

async function Assignments({ classId, tx: { t, when, lang } }: { classId: string; tx: I18n }) {
  const db = getDb()
  const [list, catalog] = await Promise.all([listAssignments(db, classId), getCatalog(db)])
  const pick = catalog.map((m) => ({ id: m.id, title: m.title, weeks: m.weeks.map((w) => ({ id: w.id, position: w.position, title: w.title, lessons: w.lessons.map((l) => ({ id: l.id, position: l.position, title: l.title })) })) }))
  return (
    <>
      <section className="panel">
        <h2 className="panel-title">{t('teacher.assign.listTitle', { n: list.length })}</h2>
        {list.length ? (
          <ul className="og-list">
            {list.map((a) => (
              <li key={a.id}>
                <span>
                  <span className="chip" style={{ marginRight: 8 }}>{t(a.target === 'lesson' ? 'teacher.assign.lesson' : a.target === 'week' ? 'teacher.assign.week' : a.target === 'unit' ? 'teacher.assign.unit' : 'teacher.assign.module')}</span>
                  <b>{a.label}</b> {a.target !== 'unit' && <span className="muted">· {t('teacher.assign.lessons', { n: a.lessonIds.length })}</span>}
                </span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="muted">{a.dueAt ? t('teacher.assign.due', { date: when(a.dueAt) }) : t('teacher.assign.noDue')}</span>
                  {a.target === 'lesson' && <Link className="og-link-btn" href={`/ogretmen/sunum/${a.targetId}?sinif=${classId}`}>{t('teacher.assign.present')}</Link>}
                  <DeleteAssignmentButton classId={classId} assignmentId={a.id} />
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t('teacher.assign.none')}</p>}
      </section>
      <section className="panel">
        <h2 className="panel-title">{t('teacher.assign.newTitle')}</h2>
        <AssignForm classId={classId} catalog={pick} />
      </section>
      <section className="panel">
        <h2 className="panel-title">{t('teacher.assign.unit')}</h2>
        <UnitAssignForm classId={classId} tiers={pickCatalog(lang)} />
      </section>
      <section className="panel">
        <h2 className="panel-title">{t('teacher.plan.title')}</h2>
        <PlanForm classId={classId} catalog={pick} />
      </section>
    </>
  )
}

async function ProgressTab({ classId, tx: { t, when } }: { classId: string; tx: I18n }) {
  const db = getDb()
  const [m, stuck] = await Promise.all([loadProgressMatrix(db, classId), loadStuck(db, classId)])
  return (
    <>
      <AutoRefresh seconds={30} />
      <section className="panel og-stuck" aria-live="polite">
        <h2 className="panel-title">{t('teacher.progress.stuckTitle')}</h2>
        <p className="muted" style={{ marginTop: -8 }}>
          {t('teacher.progress.stuckHelpBase')}{stuck.current ? <>{t('teacher.progress.stuckHelpCurrentBefore')}<b>{stuck.current.label}</b>{t('teacher.progress.stuckHelpCurrentAfter')}</> : ''}{t('teacher.progress.stuckHelpRefresh')}
        </p>
        {stuck.stuck.length ? (
          <ul>
            {stuck.stuck.map((s) => (
              <li key={s.id}>
                <b>{s.name}</b>
                <span style={{ display: 'flex', gap: 6 }}>
                  {s.reasons.includes('wrong') && <span className="og-tag">{t('teacher.progress.wrong', { n: s.wrong })}</span>}
                  {s.reasons.includes('idle') && <span className="og-tag">{s.lastOnCurrent ? t('teacher.progress.idleMin', { n: Math.round((Date.now() - s.lastOnCurrent.getTime()) / 60000) }) : t('teacher.progress.notStarted')}</span>}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="og-ok">{t('teacher.progress.noneStuck')}</p>}
      </section>
      <section className="panel">
        <h2 className="panel-title">{t('teacher.progress.matrixTitle')}</h2>
        {!m.students.length ? <p className="muted">{t('teacher.noStudents')}</p> : (
          <div className="og-table-wrap">
            <table className="og-table">
              <thead>
                <tr><th>{t('teacher.progress.student')}</th>{m.assignments.map((a) => <th key={a.id} className="rot" title={a.label}>{a.label.split(' › ').pop()}</th>)}<th>{t('teacher.progress.lastActivity')}</th></tr>
              </thead>
              <tbody>
                {m.students.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name} <Link className="og-link-btn" href={`/ogretmen/sinif/${classId}/karne/${s.id}`}>{t('teacher.report.open')}</Link></td>
                    {m.assignments.map((a) => {
                      const c = m.cells[s.id][a.id]
                      const u = m.units[s.id]?.[a.id]
                      if (u) return <td key={a.id}><span className={`og-cell${u.passed ? ' full' : u.done ? ' part' : ''}`} title={t('teacher.assign.unitTitle', { done: u.done, total: u.total, correct: u.correct })}>{u.done}/{u.total}</span></td>
                      return <td key={a.id}><span className={`og-cell${c.total && c.done === c.total ? ' full' : c.done ? ' part' : ''}`}>{c.done}/{c.total}</span></td>
                    })}
                    <td className="muted">{when(m.lastActivity[s.id])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {m.assignments.some((a) => a.unit) && <p className="muted og-matrix-note">{t('teacher.assign.unitHint')}</p>}
        {!m.assignments.length && m.students.length > 0 && <p className="muted">{t('teacher.progress.afterAssign')}</p>}
      </section>
    </>
  )
}

const heat = (score: number) => `hsl(${Math.round(score * 120)} 70% 72%)`

async function SkillsTab({ classId, tx: { t } }: { classId: string; tx: I18n }) {
  const { students, map } = await loadSkillHeatmap(getDb(), classId)
  if (!map.skills.length) return <section className="panel"><h2 className="panel-title">{t('teacher.skills.title')}</h2><p className="muted">{t('teacher.skills.noData')}</p></section>
  const label = (id: string) => skillById(id)?.label ?? id
  return (
    <section className="panel">
      <h2 className="panel-title">{t('teacher.skills.title')}</h2>
      <div className="og-legend" style={{ marginBottom: 12 }}>
        <span><i style={{ background: heat(0) }} />{t('teacher.skills.struggling')}</span>
        <span><i style={{ background: heat(0.5) }} />{t('teacher.skills.developing')}</span>
        <span><i style={{ background: heat(1) }} />{t('teacher.skills.mastered')}</span>
        <span><i style={{ background: 'var(--surface-2)' }} />{t('teacher.skills.none')}</span>
        <span>{t('teacher.skills.legend')}</span>
      </div>
      <div className="og-table-wrap">
        <table className="og-table">
          <thead><tr><th>{t('teacher.progress.student')}</th>{map.skills.map((s) => <th key={s} className="rot" title={skillById(s)?.description}>{label(s)}</th>)}</tr></thead>
          <tbody>
            <tr>
              <th>{t('teacher.skills.classAvg')}</th>
              {map.skills.map((s) => { const a = map.classAvg[s]; return <td key={s}><span className="og-heat" style={{ background: heat(a.score) }} title={t('teacher.skills.avgTitle', { students: a.students, attempts: a.attempts })}>{Math.round(a.score * 100)}</span></td> })}
            </tr>
            {students.map((st) => (
              <tr key={st.id}>
                <td>{st.name}</td>
                {map.skills.map((s) => {
                  const v = map.byUser[st.id]?.[s]
                  return <td key={s}>{v
                    ? <span className="og-heat" style={{ background: heat(v.score), opacity: 0.55 + 0.45 * v.confidence }} title={t('teacher.skills.cellTitle', { level: t(`teacher.skills.levels.${v.level}`), attempts: v.attempts })}>{Math.round(v.score * 100)}</span>
                    : <span className="og-heat none">–</span>}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

async function OutcomesTab({ classId, tx: { t, lang } }: { classId: string; tx: I18n }) {
  const { students, map } = await loadOutcomeHeatmap(getDb(), classId, lang)
  if (!map.columns.length) return <section className="panel"><h2 className="panel-title">{t('teacher.outcomes.title')}</h2><p className="muted">{t('teacher.outcomes.noData')}</p><p className="muted og-matrix-note">{t('teacher.outcomes.note')}</p></section>
  const level = (l: 'baslangic' | 'gelisiyor' | 'ustalasti') => t(`teacher.outcomes.levels.${l}`)
  return (
    <section className="panel" data-testid="outcome-heatmap">
      <div className="og-head">
        <h2 className="panel-title" style={{ margin: 0 }}>{t('teacher.outcomes.title')}</h2>
        <span style={{ display: 'flex', gap: 8 }}>
          <a className="btn btn-ghost btn-sm" href={`/api/ogretmen/sinif/${classId}/kazanim-csv`}>{t('teacher.outcomes.csvSummary')}</a>
          <a className="btn btn-ghost btn-sm" href={`/api/ogretmen/sinif/${classId}/kazanim-csv?tur=ogrenci`}>{t('teacher.outcomes.csvDetail')}</a>
        </span>
      </div>
      <p className="muted og-matrix-note">{t('teacher.outcomes.note')}</p>
      <div className="og-legend" style={{ marginBottom: 12 }}>
        {(['baslangic', 'gelisiyor', 'ustalasti'] as const).map((l) => <span key={l}><i style={{ background: cellColor({ level: l }) }} />{level(l)}</span>)}
        <span><i style={{ background: 'var(--surface-2)' }} />{t('teacher.outcomes.none')}</span>
      </div>
      <div className="og-table-wrap">
        <table className="og-table">
          <thead><tr><th>{t('teacher.progress.student')}</th>{map.columns.map((c) => <th key={c.id} className="rot" title={c.id}>{c.title}</th>)}</tr></thead>
          <tbody>
            <tr>
              <th>{t('teacher.outcomes.classAvg')}</th>
              {map.columns.map((c) => <td key={c.id}><span className="og-heat" style={{ background: `hsl(${Math.round(c.meanAvg * 120)} 70% 72%)` }} title={t('teacher.outcomes.avgTitle', { students: c.students, mastered: c.mastered, developing: c.developing, starting: c.starting })}>{Math.round(c.meanAvg * 100)}</span></td>)}
            </tr>
            {students.map((st) => (
              <tr key={st.id}>
                <td>{st.name}</td>
                {map.columns.map((c) => {
                  const v = map.byUser[st.id]?.[c.id]
                  return <td key={c.id}>{v
                    ? <Link className="og-heat" href={`/ogretmen/sinif/${classId}/karne/${st.id}#kazanim-${c.id}`} aria-label={`${st.name}: ${c.title} — ${t('teacher.outcomes.detail')}`}
                        style={{ background: cellColor(v), opacity: cellOpacity(v.uncertainty) }}
                        title={t('teacher.outcomes.cellTitle', { level: level(v.level), mean: Math.round(v.mean * 100), unc: Math.round(v.uncertainty * 100), attempts: v.attempts })}>{Math.round(v.mean * 100)}</Link>
                    : <span className="og-heat none">–</span>}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

async function VirtualSkillsTab({ classId, joinCode, tx: { t, when } }: { classId: string; joinCode: string; tx: I18n }) {
  const db = getDb()
  const boards = await Promise.all(SKILL_CHALLENGES.map(async (c) => ({ c, rows: await classBoard(db, classId, c.id) })))
  const sec = (ms: number | null) => (ms == null ? t('teacher.vskills.notFinished') : `${(ms / 1000).toFixed(1)} s`)
  return (
    <>
      <section className="panel">
        <div className="og-head">
          <h2 className="panel-title" style={{ margin: 0 }}>{t('teacher.vskills.title')}</h2>
          <Link className="btn btn-ghost btn-sm" href="/robot-atolyesi">{t('teacher.vskills.open')}</Link>
        </div>
        <p className="muted">{t('teacher.vskills.lead', { code: joinCode })}</p>
      </section>
      {boards.map(({ c, rows }) => (
        <section key={c.id} className="panel" data-testid={`vskills-${c.id}`}>
          <h2 className="panel-title">{c.title} <span className="muted" style={{ fontWeight: 400 }}>· {ROBOT_PROFILES[c.profile].title} · {c.timeLimitS} s</span></h2>
          {rows.length ? (
            <div className="og-table-wrap">
              <table className="og-table">
                <thead><tr><th>{t('teacher.vskills.rank')}</th><th>{t('teacher.vskills.student')}</th><th>{t('teacher.vskills.score')}</th><th>{t('teacher.vskills.finish')}</th><th>{t('teacher.vskills.attempts')}</th><th>{t('teacher.vskills.last')}</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.userId}><td>{r.rank}</td><td>{r.name}</td><td><b>{r.score}</b></td><td>{sec(r.finishMs)}</td><td>{r.attempts}</td><td className="muted">{when(r.lastAt)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="muted">{t('teacher.vskills.none')}</p>}
        </section>
      ))}
    </>
  )
}

async function ChatsTab({ classId, studentId, tx: { t, when } }: { classId: string; studentId?: string; tx: I18n }) {
  const db = getDb()
  const [students, msgs] = await Promise.all([classStudents(db, classId), loadTutorMessages(db, classId, { studentId })])
  return (
    <section className="panel">
      <div className="og-head">
        <h2 className="panel-title" style={{ margin: 0 }}>{t('teacher.chats.title')}</h2>
        <form method="get" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="hidden" name="sekme" value="sohbetler" />
          <select name="ogrenci" defaultValue={studentId ?? ''} aria-label={t('teacher.chats.student')} className="og-select" style={{ padding: 8, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
            <option value="">{t('teacher.chats.all')}</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm">{t('teacher.chats.filter')}</button>
        </form>
      </div>
      <p className="muted">{t('teacher.chats.readOnly')}</p>
      {msgs.length ? (
        <div className="og-chat">
          {msgs.map((m) => (
            <article key={m.id} className={`og-msg ${m.role === 'assistant' ? 'assistant' : ''}`}>
              <header>
                <b>{m.role === 'assistant' ? `AI → ${m.studentName}` : m.studentName}</b>
                {m.lessonTitle && <span>· {m.lessonTitle}</span>}
                <span>· {when(m.createdAt)}</span>
                {m.flag && <span className="og-flag">· {m.flag === 'refusal' || m.flag === 'empty' ? t(`teacher.chats.flags.${m.flag}`) : m.flag}</span>}
              </header>
              <p>{m.content}</p>
            </article>
          ))}
        </div>
      ) : <p className="muted">{t('teacher.chats.none')}</p>}
    </section>
  )
}
