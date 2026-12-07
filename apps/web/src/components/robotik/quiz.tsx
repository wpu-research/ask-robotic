'use client'
// Hafta sonu "Kendini sına": çoktan seçmeli sorular, anında geri bildirim ve açıklama. Sonuç saklanmaz;
// `learn` verilirse (kod içi ders ünitesi) her cevap öğrenme çekirdeğine yazılır (sunucu bileşeninden işlev geçilemez: slug+ünite no).
import { useState } from 'react'
import type { QuizItem } from '@/lib/robotik/course'
import { recordAttempt } from '@/lib/learning/browser'
import { COURSE_QUIZ_SOURCE, courseQuizItemId } from '@/lib/learning/items/course-quiz'
import { courseTagOrDefault } from '@/lib/learning/items/index'
import { explainWrong } from '@/lib/learning/feedback'
import { outcomeRegistry } from '@/lib/learning/outcomes/index'

export function Quiz({ items, lang, learn }: { items: QuizItem[]; lang: 'tr' | 'en'; learn?: { slug: string; n: number } }) {
  const [picked, setPicked] = useState<Array<number | null>>(() => items.map(() => null))
  const en = lang === 'en'
  const done = picked.filter((p) => p !== null).length
  const right = picked.filter((p, i) => p === items[i].answer).length
  const answer = (i: number, k: number) => {
    setPicked((a) => a.map((x, j) => (j === i ? k : x)))
    if (learn) {
      const tag = courseTagOrDefault(learn.slug, learn.n, i)
      recordAttempt({ itemId: courseQuizItemId(learn.slug, learn.n, i), outcomeIds: tag.outcomeIds, correct: k === items[i].answer, chosen: k, distractor: tag.distractors?.[k]?.id, source: COURSE_QUIZ_SOURCE })
    }
  }
  return (
    <section className="rb-quiz" aria-labelledby="rb-quiz-h" data-testid="rb-quiz">
      <h2 id="rb-quiz-h">{en ? 'Check yourself' : 'Kendini sına'}</h2>
      <ol>
        {items.map((it, i) => {
          const p = picked[i]
          const fb = learn && p !== null && p !== it.answer ? explainWrong({ tag: courseTagOrDefault(learn.slug, learn.n, i), chosen: p, fallbackWhy: it.why, lang, registry: outcomeRegistry }) : null
          return (
            <li key={it.q}>
              <p className="rb-q">{it.q}</p>
              <div className="rb-opts" role="group" aria-label={it.q}>
                {it.options.map((o, k) => {
                  const state = p === null ? '' : k === it.answer ? 'ok' : k === p ? 'bad' : 'dim'
                  return (
                    <button key={o} type="button" className={`rb-opt ${state}`} disabled={p !== null} aria-pressed={p === k}
                      onClick={() => answer(i, k)}>
                      <span className="rb-opt-k">{'ABCD'[k]}</span>{o}
                    </button>
                  )
                })}
              </div>
              {p !== null && <p className={`rb-why ${p === it.answer ? 'ok' : 'bad'}`} role="status">{p === it.answer ? (en ? 'Correct. ' : 'Doğru. ') : (en ? 'Not quite. ' : 'Tam değil. ')}{fb?.tagged ? `${fb.misconception} ${fb.why}` : it.why}</p>}
            </li>
          )
        })}
      </ol>
      {done === items.length && (
        <p className="rb-score">{en ? `Score: ${right} / ${items.length}` : `Puan: ${right} / ${items.length}`}
          <button type="button" onClick={() => setPicked(items.map(() => null))}>{en ? 'Try again' : 'Yeniden dene'}</button></p>
      )}
    </section>
  )
}
