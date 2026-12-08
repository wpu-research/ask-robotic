'use client'
// "Bugün çalış" (B1): vadesi gelen tekrarlar, zayıf kazanımlar, sıradaki ünite + "Kazanımlarım". Görev listesi ilk yüklemede dondurulur
// (cevap verdikçe vade değişir; liste kaybolmasın). Misafir: yerel; giriş yapmış: sunucu durumu (pullLearning).
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFormat, useLocale } from '@/i18n/client'
import type { CheckResponse } from '@/lib/learning/api-types'
import { parseNumber } from '@/lib/quiz'
import { pullLearning, recordAttempt, useLearnerState } from '@/lib/learning/browser'
import { explainWrong } from '@/lib/learning/feedback'
import { droneTagOrDefault } from '@/lib/learning/items/index'
import { LEVEL_LABEL, levelOf, type MasteryLevel } from '@/lib/learning/mastery'
import { outcomeRegistry } from '@/lib/learning/outcomes/index'
import type { Outcome } from '@/lib/learning/outcomes'
import { selectToday, type TodayTask } from '@/lib/learning/selector'
import { currentR } from '@/lib/learning/review'
import { shouldSendToBasla } from '@/lib/profile-gate'
import { useProfile } from '@/lib/profile'
import { useSession } from '@/lib/session'
import type { LearnerState } from '@/lib/learning/types'
import { Coach } from './coach'
import './bugun.css'

/** Cevap anahtarı ve açıklama burada YOK: /api/learning/check sunucuda değerlendirir. */
export interface BankItem { q: string; options: string[]; unit: number; /** Sayısal soru: şık yok, sayı girilir. */ numeric?: { unit?: string } }
interface Verdict { correct: boolean; answer: number; why: string; unit?: string }
type Lang = 'tr' | 'en'

const TX = {
  title: { tr: 'Bugün çalış', en: 'Study today' },
  lead: { tr: 'Yanlışını nedeniyle öğretiyoruz; neyi ne zaman tekrar edeceğini sana söylüyoruz.', en: 'We teach your mistakes with the reason why, and tell you what to review and when.' },
  empty: { tr: 'Bugün tekrar yok.', en: 'Nothing to review today.' },
  nextUnit: { tr: 'Sıradaki ünite', en: 'Next unit' },
  review: { tr: 'Tekrar', en: 'Review' },
  weak: { tr: 'Güçlendir', en: 'Strengthen' },
  next: { tr: 'Yeni ünite', en: 'New unit' },
  done: { tr: 'Bitti', en: 'Done' },
  open: { tr: 'Aç', en: 'Open' },
  openUnit: { tr: 'Üniteyi aç', en: 'Open the unit' },
  readSection: { tr: 'Önce ünite bölümüne göz at', en: 'First, look at the unit section' },
  startUnit: { tr: 'Üniteye başla', en: 'Start the unit' },
  markDone: { tr: 'Bitirdim, işaretle', en: 'Mark as done' },
  checkFail: { tr: 'Cevap denetlenemedi, bağlantını kontrol edip yeniden dene.', en: 'Could not check the answer; check your connection and try again.' },
  correct: { tr: 'Doğru. ', en: 'Correct. ' },
  notQuite: { tr: 'Tam değil. ', en: 'Not quite. ' },
  learnMore: { tr: 'Bu konuyu ünitede oku', en: 'Read this in the unit' },
  progress: { tr: 'tamamlandı', en: 'done' },
  myOutcomes: { tr: 'Kazanımlarım', en: 'My outcomes' },
  myLead: { tr: 'Her kazanımda neredesin ve neyi ne zaman tekrar etmelisin.', en: 'Where you are on each outcome, and what to review when.' },
  notTried: { tr: 'Henüz denenmedi', en: 'Not tried yet' },
  nextReview: { tr: 'Sonraki tekrar', en: 'Next review' },
  reviewNow: { tr: 'Tekrar zamanı', en: 'Time to review' },
  guest: { tr: 'İlerlemeni kaybetmemek için giriş yap: ilerlemen hesabında saklanır, her cihazda devam edersin.', en: 'Sign in so you do not lose your progress: it is saved to your account and follows you across devices.' },
  login: { tr: 'Giriş yap', en: 'Sign in' },
  course: { drone: { tr: 'Drone mühendisliği', en: 'Drone engineering' } } as Record<string, { tr: string; en: string }>,
  level: { tr: 'Seviye', en: 'Level' },
  q: { tr: 'soru', en: 'questions' },
  typeNumber: { tr: 'Sayıyı yaz', en: 'Type the number' },
  badNumber: { tr: 'Bir sayı yaz (örneğin 4,5).', en: 'Type a number (for example 4.5).' },
  check: { tr: 'Kontrol et', en: 'Check' },
  yourAnswer: { tr: 'Cevabın', en: 'Your answer' },
  rightAnswer: { tr: 'Doğru cevap', en: 'Correct answer' },
  retriesDue: { tr: 'tekrar seni bekliyor', en: 'reviews waiting for you' },
} as const
const tx = (k: { tr: string; en: string }, l: Lang) => k[l]

const unitOfOutcome = (o: Outcome | undefined) => o?.unit
function outcomeName(o: Outcome | undefined, id: string, units: Record<number, string>, l: Lang) {
  if (!o) return id
  const n = unitOfOutcome(o)
  if (n && units[n] && /^drone\.u\d+$/.test(o.id)) return l === 'en' ? `Unit ${n}: ${units[n]}` : `${n}. ünite: ${units[n]}`
  return o.title[l]
}

interface Task { key: string; kind: 'review' | 'weak' | 'next'; title: string; href?: string; items: string[]; outcomeId: string }

function buildTasks(state: LearnerState, bank: Record<string, BankItem>, units: Record<number, string>, l: Lang, now: Date): Task[] {
  const reg = outcomeRegistry
  const raw = selectToday(state, reg, now, { maxReview: 5, maxWeak: 2, maxNext: 1 })
  const tasks: Task[] = []
  for (const t of raw as TodayTask[]) {
    if (t.kind === 'review') {
      const b = bank[t.itemId]
      if (!b) continue // içerik değişmiş/kaldırılmış madde
      const o = reg.get(t.outcomeIds[0])
      tasks.push({ key: `r:${t.itemId}`, kind: 'review', title: outcomeName(o, t.outcomeIds[0], units, l), href: o?.href, items: [t.itemId], outcomeId: t.outcomeIds[0] })
    } else if (t.kind === 'weak') {
      const o = reg.get(t.outcomeId)
      const ids = Object.keys(bank).filter((id) => droneTagOrDefault(id, bank[id].unit).outcomeIds.includes(t.outcomeId))
      // yanlış/vadesi yakın olanlar önce (hatırlama olasılığı düşük), sonra kalanlar
      ids.sort((a, b) => (state.reviews[a] ? currentR(state.reviews[a], now) : 2) - (state.reviews[b] ? currentR(state.reviews[b], now) : 2))
      if (!ids.length) continue
      tasks.push({ key: `w:${t.outcomeId}`, kind: 'weak', title: outcomeName(o, t.outcomeId, units, l), href: t.href, items: ids.slice(0, 3), outcomeId: t.outcomeId })
    } else {
      const o = reg.get(t.outcomeId)
      tasks.push({ key: `n:${t.outcomeId}`, kind: 'next', title: outcomeName(o, t.outcomeId, units, l), href: t.href, items: [], outcomeId: t.outcomeId })
    }
  }
  return tasks
}

const doneKey = () => `bugun:done:${new Date().toISOString().slice(0, 10)}`
const loadDone = (): string[] => { try { return JSON.parse(localStorage.getItem(doneKey()) ?? '[]') as string[] } catch { return [] } }

/** coach: AI koç açık mı (sunucuda anahtar var mı); yoksa düğme hiç çizilmez. */
export function TodayView({ bank, units, coach = false, assignments }: { bank: Record<string, BankItem>; units: Record<number, string>; coach?: boolean; /** Ödevlerim kartı (sunucu bileşeni) */ assignments?: ReactNode }) {
  const l = useLocale() as Lang
  const session = useSession()
  const profile = useProfile()
  const router = useRouter()
  // Giriş yok + profil yok: ileri düzey ilk öneri yerine sihirbaza (yaşa uygun başlangıç)
  const toBasla = shouldSendToBasla(session.status, profile)
  useEffect(() => { if (toBasla) router.replace('/basla') }, [toBasla, router])
  const state = useLearnerState()
  const [ready, setReady] = useState(false)
  const frozen = useRef<Task[] | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [done, setDone] = useState<string[]>([])
  const [openKey, setOpenKey] = useState<string | null>(null)

  // Giriş yapmış: önce sunucu durumunu al; misafir: yerel durumla başla. Oturum durumu belli olmadan görev kurulmaz.
  useEffect(() => {
    if (session.status === 'loading') return
    let off = false
    const go = async () => { if (session.user) await pullLearning(); if (!off) setReady(true) }
    void go()
    return () => { off = true }
  }, [session.status, session.user])

  useEffect(() => {
    if (!ready || frozen.current) return
    frozen.current = buildTasks(state, bank, units, l, new Date())
    setTasks(frozen.current)
    setDone(loadDone())
    setOpenKey(frozen.current[0]?.key ?? null)
  }, [ready, state, bank, units, l])

  const finish = (key: string) => setDone((d) => {
    if (d.includes(key)) return d
    const nd = [...d, key]
    try { localStorage.setItem(doneKey(), JSON.stringify(nd)) } catch { /* yok say */ }
    return nd
  })

  const firstNext = tasks.find((t) => t.kind === 'next')
  const guest = session.status === 'guest'
  const left = tasks.filter((t) => !done.includes(t.key)).length
  return (
    <div className="page bugun" data-testid="bugun">
      <header className="bg-head">
        <h1>{tx(TX.title, l)}</h1>
        <p className="bg-lead">{tx(TX.lead, l)}</p>
      </header>
      {guest && (
        <p className="bg-note" data-testid="bugun-guest">
          {tx(TX.guest, l)} <Link href="/giris?next=/bugun" className="bg-link">{tx(TX.login, l)}</Link>
        </p>
      )}
      {assignments}
      <section aria-labelledby="bg-gorev">
        <h2 id="bg-gorev" className="bg-h2">{tx(TX.title, l)}{tasks.length > 0 && <span className="bg-count">{tasks.length - left} / {tasks.length} {tx(TX.progress, l)}</span>}</h2>
        {ready && tasks.filter((t) => t.kind !== 'next').length === 0 && (
          <div className="bg-card bg-empty" data-testid="bugun-empty">
            <b>{tx(TX.empty, l)}</b>
            {firstNext && <p>{tx(TX.nextUnit, l)}: <Link href={firstNext.href ?? '#'} className="bg-link">{firstNext.title}</Link></p>}
          </div>
        )}
        <ul className="bg-list">
          {tasks.map((t) => (
            <TaskCard key={t.key} task={t} l={l} bank={bank} coach={coach && !guest} open={openKey === t.key} done={done.includes(t.key)}
              onToggle={() => setOpenKey((k) => (k === t.key ? null : t.key))} onFinish={() => finish(t.key)} />
          ))}
        </ul>
      </section>
      <Outcomes state={state} units={units} l={l} />
    </div>
  )
}

function TaskCard({ task, l, bank, coach, open, done, onToggle, onFinish }: { task: Task; l: Lang; bank: Record<string, BankItem>; coach: boolean; open: boolean; done: boolean; onToggle: () => void; onFinish: () => void }) {
  const [answered, setAnswered] = useState<Record<string, number>>({})
  const kindLabel = tx(TX[task.kind], l)
  const allAnswered = task.items.length > 0 && task.items.every((id) => id in answered)
  useEffect(() => { if (allAnswered && !done) onFinish() }, [allAnswered]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <li className={`bg-card bg-${task.kind}${done ? ' is-done' : ''}`} data-testid={`bugun-task-${task.kind}`}>
      <button type="button" className="bg-card-head" aria-expanded={open} onClick={onToggle}>
        <span className="bg-kind">{kindLabel}</span>
        <span className="bg-title">{task.title}</span>
        <span className="bg-state">{done ? `✓ ${tx(TX.done, l)}` : tx(TX.open, l)}</span>
      </button>
      {open && (
        <div className="bg-body">
          {task.kind === 'weak' && task.href && <p><Link href={task.href} className="bg-link">{tx(TX.readSection, l)}</Link></p>}
          {coach && <Coach outcomeId={task.outcomeId} l={l} />}
          {task.items.map((id) => (
            <Question key={id} itemId={id} item={bank[id]} l={l} picked={answered[id]} onPick={(k) => setAnswered((a) => ({ ...a, [id]: k }))} />
          ))}
          {task.kind === 'next' && (
            <div className="bg-actions">
              {task.href && <Link href={task.href} className="bg-btn" onClick={onFinish}>{tx(TX.startUnit, l)}</Link>}
              <button type="button" className="bg-btn bg-btn-quiet" onClick={onFinish}>{tx(TX.markDone, l)}</button>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function Question({ itemId, item, l, picked, onPick }: { itemId: string; item: BankItem; l: Lang; picked: number | undefined; onPick: (k: number) => void }) {
  const t0 = useRef(Date.now())
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const tag = useMemo(() => droneTagOrDefault(itemId, item.unit), [itemId, item.unit])
  // Doğruluğu sunucu söyler (cevap anahtarı pakette yok). Denetlenemezse kayıt yazılmaz, öğrenci yeniden dener.
  const [text, setText] = useState('')
  const [bad, setBad] = useState(false)
  const numeric = !!item.numeric
  const answer = async (k: number) => {
    if (busy) return
    setBusy(true); setFailed(false)
    try {
      const res = await fetch('/api/learning/check', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(numeric ? { itemId, value: k, lang: l } : { itemId, chosen: k, lang: l }) })
      if (!res.ok) throw new Error('check')
      const v = (await res.json()) as CheckResponse
      setVerdict(v)
      onPick(k)
      recordAttempt({ itemId, outcomeIds: tag.outcomeIds, correct: v.correct, ...(numeric ? { value: k } : { chosen: k, distractor: tag.distractors?.[k]?.id }), ms: Math.min(Date.now() - t0.current, 3_600_000), source: 'bugun' })
    } catch { setFailed(true) } finally { setBusy(false) }
  }
  const ok = verdict?.correct === true
  const submitNumber = () => { const n = parseNumber(text); if (n === null) { setBad(true); return } setBad(false); void answer(n) }
  const fb = verdict && picked !== undefined && !ok && !numeric ? explainWrong({ tag, chosen: picked, fallbackWhy: verdict.why, lang: l, registry: outcomeRegistry }) : null
  return (
    <div className="bg-q">
      <p className="bg-qtext">{item.q}</p>
      {numeric ? (
        <form className="bg-num" onSubmit={(e) => { e.preventDefault(); submitNumber() }}>
          <label htmlFor={`bn-${itemId}`} className="sr-only">{tx(TX.yourAnswer, l)}</label>
          <input id={`bn-${itemId}`} className="bg-input" inputMode="decimal" autoComplete="off" disabled={picked !== undefined || busy} placeholder={tx(TX.typeNumber, l)}
            value={picked !== undefined ? (l === 'en' ? String(picked) : String(picked).replace('.', ',')) : text} aria-invalid={bad} aria-describedby={bad ? `be-${itemId}` : undefined}
            onChange={(e) => { setText(e.target.value); setBad(false) }} />
          {item.numeric?.unit && <span className="bg-unit">{item.numeric.unit}</span>}
          <button type="submit" className="bg-btn" disabled={picked !== undefined || busy || !text.trim()}>{tx(TX.check, l)}</button>
          {bad && <p id={`be-${itemId}`} className="bg-note" role="alert">{tx(TX.badNumber, l)}</p>}
        </form>
      ) : (
      <div className="bg-opts" role="group" aria-label={item.q}>
        {item.options.map((o, k) => {
          const st = !verdict || picked === undefined ? '' : k === verdict.answer ? 'ok' : k === picked ? 'bad' : 'dim'
          return <button key={k} type="button" className={`bg-opt ${st}`} disabled={picked !== undefined || busy} onClick={() => void answer(k)}><b>{'ABCD'[k]}</b> {o}</button>
        })}
      </div>
      )}
      {failed && <p className="bg-note" role="alert">{tx(TX.checkFail, l)}</p>}
      {verdict && picked !== undefined && (
        <div className={`bg-why ${ok ? 'ok' : 'bad'}`} role="status">
          <b>{ok ? tx(TX.correct, l) : tx(TX.notQuite, l)}</b>
          {numeric && !ok && <>{tx(TX.rightAnswer, l)}: {String(verdict.answer)}{verdict.unit ? ` ${verdict.unit}` : ''}. </>}
          {fb?.tagged ? `${fb.misconception ?? ''} ${fb.why}` : verdict.why}
          {fb?.href && <> <Link href={fb.href} className="bg-link">{tx(TX.learnMore, l)}</Link></>}
        </div>
      )}
    </div>
  )
}

const BADGE: Record<MasteryLevel, string> = { baslangic: 'lv-0', gelisiyor: 'lv-1', ustalasti: 'lv-2' }

function Outcomes({ state, units, l }: { state: LearnerState; units: Record<number, string>; l: Lang }) {
  const fmt = useFormat()
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  // Kazanım → en yakın tekrar vadesi (o kazanıma bağlı kartlar arasında)
  const nextDue = useMemo(() => {
    const m: Record<string, string> = {}
    for (const c of Object.values(state.reviews)) for (const id of c.outcomeIds) if (!m[id] || c.due < m[id]) m[id] = c.due
    return m
  }, [state.reviews])
  const courses = [...new Set(outcomeRegistry.all().map((o) => o.course))]
  return (
    <section aria-labelledby="bg-kaz" className="bg-outcomes" data-testid="kazanimlarim">
      <h2 id="bg-kaz" className="bg-h2">{tx(TX.myOutcomes, l)}</h2>
      <p className="bg-lead">{tx(TX.myLead, l)}</p>
      {courses.map((c) => {
        const list = outcomeRegistry.byCourse(c)
        const levels = [...new Set(list.map((o) => o.level))].sort((a, b) => a - b)
        const touched = list.some((o) => state.mastery[o.id])
        return (
          <details key={c} className="bg-course" open={touched}>
            <summary>{TX.course[c]?.[l] ?? c}</summary>
            {levels.map((lv0) => (
            <details key={lv0} className="bg-lv" open={list.some((o) => o.level === lv0 && state.mastery[o.id])}>
              <summary className="bg-lvh">{tx(TX.level, l)} {lv0}</summary>
            <ul className="bg-olist">
              {list.filter((o) => o.level === lv0).map((o) => {
                const cell = state.mastery[o.id]
                const lv = levelOf(cell)
                const due = nextDue[o.id]
                const isDue = due && now !== null && Date.parse(due) <= now
                return (
                  <li key={o.id} className="bg-orow">
                    {o.href ? <Link href={o.href} className="bg-oname">{outcomeName(o, o.id, units, l)}</Link> : <span className="bg-oname">{outcomeName(o, o.id, units, l)}</span>}
                    {cell?.n ? <span className={`bg-badge ${BADGE[lv]}`}>{LEVEL_LABEL[lv][l]}</span> : <span className="bg-badge lv-none">{tx(TX.notTried, l)}</span>}
                    <span className="bg-odue">{due ? (isDue ? tx(TX.reviewNow, l) : `${tx(TX.nextReview, l)}: ${fmt.date(due, { day: 'numeric', month: 'short' })}`) : ''}</span>
                  </li>
                )
              })}
            </ul>
            </details>
            ))}
          </details>
        )
      })}
    </section>
  )
}
