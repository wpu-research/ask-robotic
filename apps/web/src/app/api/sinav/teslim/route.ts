import { body, currentAttempt, handle, ok } from '@/lib/sinav/http'
import { ExamError, submitAttempt, type SaveInput } from '@/lib/sinav/service'

export const dynamic = 'force-dynamic'

/** Son kayıt + teslim. Proje puanlaması arka planda yapılır. */
export async function POST(req: Request) {
  return handle(async () => {
    const b = await body(req)
    const { db, a } = await currentAttempt()
    if (b.mode !== 'manual' && b.mode !== 'automatic') throw new ExamError(400, 'Explicit submission mode required')
    if (typeof b.expectedDeadlineAt !== 'string') throw new ExamError(400, 'Observed deadline required')
    if (!Number.isSafeInteger(b.expectedWriteVersion) || (b.expectedWriteVersion as number) < 0) throw new ExamError(400, 'Observed write version required')
    return ok(await submitAttempt(db, a, b as SaveInput, b.mode))
  })
}
