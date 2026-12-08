import { sql } from '@ask/db'
import { getDb } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Canlılık + veritabanı denetimi: `select 1` (3 sn zaman aşımı). Veritabanı yanıtlamazsa 503.
// Sürüm bilgisi Railway/CI ortam değişkenlerinden gelir; yoksa 'dev'.
export async function GET() {
  const commit = process.env.RAILWAY_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT_SHA ?? null
  const info = { version: process.env.APP_VERSION ?? commit?.slice(0, 7) ?? 'dev', commit, deployment: process.env.RAILWAY_DEPLOYMENT_ID ?? null }
  const started = Date.now()
  try {
    await Promise.race([getDb().execute(sql`select 1`), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000))])
    return Response.json({ ok: true, db: 'up', dbMs: Date.now() - started, ...info }, { headers: { 'cache-control': 'no-store' } })
  } catch {
    return Response.json({ ok: false, db: 'down', ...info }, { status: 503, headers: { 'cache-control': 'no-store' } })
  }
}
