'use client'
// Panel kartı: "Bugün çalış" bağlantısı + bekleyen tekrar sayısı (yerel öğrenme durumundan).
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useLocale } from '@/i18n/client'
import { useLearnerState } from '@/lib/learning/browser'
import { outcomeRegistry } from '@/lib/learning/outcomes/index'
import { selectToday } from '@/lib/learning/selector'

export function TodayCard() {
  const en = useLocale() === 'en'
  const state = useLearnerState()
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])
  const due = now ? selectToday(state, outcomeRegistry, now, { maxReview: 50, maxWeak: 0, maxNext: 0 }).length : 0
  return (
    <section className="panel" aria-labelledby="bugun-b" data-testid="today-card">
      <p className="eyebrow">{en ? 'Study today' : 'Bugün çalış'}</p>
      <h2 id="bugun-b" className="panel-title">{due > 0 ? (en ? `${due} reviews waiting for you` : `${due} tekrar seni bekliyor`) : (en ? 'Your next step, ready' : 'Sıradaki adımın hazır')}</h2>
      <p className="muted">{en ? 'We tell you what to review and when, and explain why a mistake was a mistake.' : 'Neyi ne zaman tekrar edeceğini söyler, yanlışını nedeniyle öğretiriz.'}</p>
      <Link className="btn btn-primary" href="/bugun">{en ? 'Start' : 'Başla'}</Link>
    </section>
  )
}
