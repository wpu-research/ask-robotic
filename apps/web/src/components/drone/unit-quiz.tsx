'use client'
// Drone ünitesi "Kendini sına": robotik Quiz ile aynı görünüm; hepsi yanıtlanınca sonuç sertifika ilerlemesi için tarayıcıda saklanır.
import { useEffect, useState } from 'react'
import { saveQuizResult } from '@/lib/drone/progress-store'
import type { QuizItem } from '@/lib/robotik/course'
import { recordAttempt } from '@/lib/learning/browser'
import { droneItemId } from '@/lib/learning/items'
import { droneTagOrDefault } from '@/lib/learning/items/index'
import { explainWrong } from '@/lib/learning/feedback'
import { outcomeRegistry } from '@/lib/learning/outcomes/index'

export function UnitQuiz({ n, items, lang }: { n: number; items: QuizItem[]; lang: 'tr' | 'en' }) {
  const [picked, setPicked] = useState<Array<number | null>>(() => items.map(() => null))
  const en = lang === 'en'
  const done = picked.filter((p) => p !== null).length
  const right = picked.filter((p, i) => p === items[i].answer).length
  // Her cevap öğrenme çekirdeğine olay olarak yazılır (kazanım etiketi yoksa ünite düzeyi kazanım); sertifika kaydından bağımsızdır.
  const answer = (i: number, k: number) => {
    setPicked((a) => a.map((x, j) => (j === i ? k : x)))
    const itemId = droneItemId(n, i)
    const tag = droneTagOrDefault(itemId, n)
    recordAttempt({ itemId, outcomeIds: tag.outcomeIds, correct: k === items[i].answer, chosen: k, distractor: tag.distractors?.[k]?.id, source: 'drone-quiz' })
  }
  useEffect(() => { if (done === items.length) saveQuizResult(n, right, items.length) }, [done, right, n, items.length])
  return (
    <section className="rb-quiz" aria-labelledby="rb-quiz-h" data-testid="drone-quiz">
      <h2 id="rb-quiz-h">{en ? 'Check yourself' : 'Kendini sına'}</h2>
      <ol>
        {items.map((it, i) => {
          const p = picked[i]
          const fb = p !== null && p !== it.answer ? explainWrong({ tag: droneTagOrDefault(droneItemId(n, i), n), chosen: p, fallbackWhy: it.why, lang, registry: outcomeRegistry }) : null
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
