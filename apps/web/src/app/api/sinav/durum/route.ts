import { currentAttempt, handle, ok } from '@/lib/sinav/http'
import { attemptStatus } from '@/lib/sinav/service'

export const dynamic = 'force-dynamic'

/** Five-second polling endpoint: no editor payload or grading internals. */
export async function GET() {
  return handle(async () => {
    const { a } = await currentAttempt()
    return ok(attemptStatus(a))
  })
}
