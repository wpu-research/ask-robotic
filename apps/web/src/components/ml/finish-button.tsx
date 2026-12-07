'use client'
// ML dersinin sonundaki "Bitirdim" düğmesi: tamamlanmayı öğrenme çekirdeğine yazar (misafir: localStorage; girişli: mevcut gecikmeli senkron).
// Madde `makine-ogrenmesi.uNN.q1`, kazanım `makine-ogrenmesi.uNN`; öğretmen ünite ödevi ilerlemesi bu maddeden okunur.
import { recordAttempt, useLearnerState } from '@/lib/learning/browser'
import { courseQuizOutcomeIds, mlCompleteItemId, ML_COMPLETE_SOURCE } from '@/lib/learning/items/course-quiz'

const SLUG = 'makine-ogrenmesi'

export function FinishButton({ n, lang }: { n: number; lang: 'tr' | 'en' }) {
  const itemId = mlCompleteItemId(n)
  const done = !!useLearnerState().reviews[itemId]
  const en = lang === 'en'
  const finish = () => recordAttempt({ itemId, outcomeIds: courseQuizOutcomeIds(SLUG, n), correct: true, source: ML_COMPLETE_SOURCE })
  return (
    <div className="ml-finish" data-testid="ml-finish">
      <button type="button" className="btn btn-primary" onClick={finish} disabled={done} aria-pressed={done}>
        {done ? (en ? 'Completed ✓' : 'Tamamlandı ✓') : (en ? 'I finished this lesson' : 'Bitirdim')}
      </button>
    </div>
  )
}
