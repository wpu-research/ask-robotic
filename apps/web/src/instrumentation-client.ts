// Tarayıcı hata yakalayıcı: yakalanmamış hata ve reddedilmiş söz → /api/client-error (sayfa başına en çok 5, aynı iletiyi tekrarlamaz).
// Yalnız ileti, yığın ve sorgusuz yol gider; çerez, kimlik ve kullanıcı verisi gönderilmez.
const seen = new Set<string>()

function send(message: string, stack: string | undefined, name?: string) {
  try {
    if (seen.size >= 5 || seen.has(message)) return
    seen.add(message)
    const body = JSON.stringify({ message: message.slice(0, 500), stack: stack?.slice(0, 4000), name, path: location.pathname })
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/client-error', new Blob([body], { type: 'application/json' })))) {
      void fetch('/api/client-error', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {})
    }
  } catch { /* hata yakalayıcı hata üretmesin */ }
}

window.addEventListener('error', (e) => send(e.message || 'error', e.error instanceof Error ? e.error.stack : undefined, e.error instanceof Error ? e.error.name : undefined))
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason
  send(r instanceof Error ? r.message : String(r), r instanceof Error ? r.stack : undefined, r instanceof Error ? r.name : 'UnhandledRejection')
})
