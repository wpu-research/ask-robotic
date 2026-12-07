// Kod içi derslerin (drone dışı) ünite quiz'i için hafif yardımcılar. İstemciye gider: lib/course-targets.ts (tüm ünite verisi) import EDİLMEZ.
// Kimlik deseni course-targets.ts courseItemId ile aynıdır (`<slug>.uNN.qK`, K 1'den); eşitlik items/course-quiz.test.ts'te sınanır.
export const COURSE_QUIZ_SOURCE = 'unite'
const unitId = (slug: string, n: number) => `${slug}.u${String(n).padStart(2, '0')}`
/** Ünite quiz maddesi kimliği (i 0 tabanlı). */
export const courseQuizItemId = (slug: string, n: number, i: number) => `${unitId(slug, n)}.q${i + 1}`
/** Madde etiketi: yalnız ünite düzeyi kazanım. */
export const courseQuizOutcomeIds = (slug: string, n: number) => [unitId(slug, n)]

/** Makine öğrenmesi dersinde ünite başına tek "Bitirdim" maddesi (quiz yok): kimlik `<ders>.uNN.q1`; sınıf ilerleme matrisi bunu görür. */
export const ML_COMPLETE_SOURCE = 'bitirdim'
export const mlCompleteItemId = (n: number) => courseQuizItemId('makine-ogrenmesi', n, 0)
