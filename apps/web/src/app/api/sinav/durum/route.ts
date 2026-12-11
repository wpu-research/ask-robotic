import { currentAttempt, handle, ok, renewPracticeToken } from '@/lib/sinav/http'
import { attemptStatus } from '@/lib/sinav/service'

export const dynamic = 'force-dynamic'

/** Five-second polling endpoint: no editor payload or grading internals. */
export async function GET() {
  return handle(async () => {
    const { a, s, token } = await currentAttempt()
    await renewPracticeToken(token, s, a.id)
    return ok(attemptStatus(a, s))
  })
}
