// Merkezi hata kaydedici. Harici hesap gerektirmez: yapılandırılmış JSON satırı olarak stdout/stderr'e yazar
// (Railway logları). SENTRY_DSN tanımlıysa aynı olay Sentry'ye de (paket eklemeden, envelope HTTP ile) gönderilir.
// Edge ve Node'da çalışır; node'a özgü içe aktarma yok. Kişisel veri yazılmaz: sorgu dizgesi atılır, başlıklar alınmaz.

export type LogLevel = 'info' | 'warn' | 'error'

export function logJson(level: LogLevel, event: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...fields })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

/** Yol: sorgu dizgesi (belirteçler olabilir) ve parça atılır, uzunluk sınırlanır. */
export function cleanPath(p: unknown): string {
  return String(p ?? '').split(/[?#]/)[0].slice(0, 200)
}

export interface Dsn { endpoint: string; key: string; projectId: string }

/** https://<key>@<host>/<projectId> → envelope adresi. Geçersizse null. */
export function parseDsn(dsn: string | undefined): Dsn | null {
  if (!dsn) return null
  try {
    const u = new URL(dsn)
    const projectId = u.pathname.replace(/^\/+/, '').split('/').pop() ?? ''
    if (!u.username || !projectId) return null
    return { endpoint: `${u.protocol}//${u.host}/api/${projectId}/envelope/`, key: u.username, projectId }
  } catch { return null }
}

export interface ErrorReport {
  source: 'server' | 'client'
  message: string
  name?: string
  stack?: string
  digest?: string
  path?: string
  method?: string
  routePath?: string
  routeType?: string
  extra?: Record<string, unknown>
}

/** Sentry'ye gönderim (DSN yoksa hiçbir şey yapmaz). Hatası yutulur; uygulamayı asla etkilemez. */
export async function forwardToSentry(r: ErrorReport, env: Record<string, string | undefined> = process.env): Promise<void> {
  const d = parseDsn(env.SENTRY_DSN)
  if (!d) return
  try {
    const eventId = crypto.randomUUID().replace(/-/g, '')
    const event = {
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: 'javascript',
      level: 'error',
      environment: env.NODE_ENV,
      release: env.RAILWAY_GIT_COMMIT_SHA ?? env.GIT_COMMIT_SHA,
      tags: { source: r.source, routeType: r.routeType, digest: r.digest },
      request: r.path ? { url: r.path, method: r.method } : undefined,
      exception: { values: [{ type: r.name ?? 'Error', value: r.message, stacktrace: r.stack ? { frames: [{ filename: r.stack.slice(0, 2000) }] } : undefined }] },
      extra: r.extra,
    }
    const body = `${JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString(), dsn: env.SENTRY_DSN })}\n${JSON.stringify({ type: 'event' })}\n${JSON.stringify(event)}`
    await fetch(d.endpoint, { method: 'POST', headers: { 'content-type': 'application/x-sentry-envelope', 'x-sentry-auth': `Sentry sentry_version=7, sentry_key=${d.key}, sentry_client=ask-web/1` }, body, signal: AbortSignal.timeout(3000) })
  } catch { /* yut */ }
}

/** Tek giriş noktası: JSON satırı yaz + (varsa) Sentry'ye ilet. */
export async function reportError(r: ErrorReport): Promise<void> {
  logJson('error', `${r.source}_error`, { ...r, stack: r.stack?.slice(0, 4000), message: r.message.slice(0, 500) })
  await forwardToSentry(r)
}

export function errorParts(err: unknown): { message: string; name?: string; stack?: string; digest?: string } {
  const digest = typeof err === 'object' && err !== null && 'digest' in err ? String((err as { digest: unknown }).digest) : undefined
  if (err instanceof Error) return { message: err.message, name: err.name, stack: err.stack, digest }
  return { message: String(err), digest }
}
