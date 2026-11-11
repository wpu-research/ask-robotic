import { body, currentAttempt, handle, ok } from '@/lib/sinav/http'
import { ExamError, saveAttempt, type SaveInput } from '@/lib/sinav/service'

export const dynamic = 'force-dynamic'

/** Otomatik kayıt (yalnız gönderilen alanlar güncellenir). */
export async function PUT(req: Request) {
  return handle(async () => {
    const b = await body(req)
    const { db, a } = await currentAttempt()
    if (typeof b.expectedDeadlineAt !== 'string') throw new ExamError(400, 'Observed deadline required')
    if (!Number.isSafeInteger(b.expectedWriteVersion) || (b.expectedWriteVersion as number) < 0) throw new ExamError(400, 'Observed write version required')
    return ok(await saveAttempt(db, a, b as SaveInput))
  })
}
