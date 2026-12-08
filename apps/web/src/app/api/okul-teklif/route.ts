import { getDb } from '@/lib/db'
import { clientKey, ipOf, isJson } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { getBrand } from '@/lib/brand-server'
import { leadSchema } from '@/lib/okul-teklif'
import { leadNotifyMail, leadNotifyTo, markNotifyFailed, storeLead } from '@/lib/okul-teklif-server'
import { getMailer } from '@/lib/mail/send'
import { logJson } from '@/lib/obs/log'
import { normalizePath, recordEvent } from '@/lib/analytics'

// Okul teklif formu. Hangi markadan geldiği alan adından çözülür (istemciye güvenilmez). Oran sınırı: IP başına saatte 5,
// IP+e-posta başına saatte 2 (bellek içi, tek örnek). Kayıttan sonra LEAD_NOTIFY_TO adreslerine bildirim gider
// (SMTP ayarlıysa); gönderim yanıtı bekletmez, hatası kaydı etkilemez.
export async function POST(req: Request) {
  if (!isJson(req)) return Response.json({ error: 'JSON bekleniyor' }, { status: 415 })
  const parsed = leadSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Eksik ya da geçersiz bilgi' }, { status: 400 })
  if (rateLimited(`teklif-ip|${ipOf(req)}`, 5, 3_600_000) || rateLimited(`teklif|${clientKey(req, parsed.data.email)}`, 2, 3_600_000)) {
    return Response.json({ error: 'Çok sık istek, biraz sonra tekrar deneyin' }, { status: 429 })
  }
  try {
    const brand = await getBrand()
    const db = getDb()
    const id = await storeLead(db, parsed.data, brand.id)
    // Huni: "gönderildi" sunucuda yazılır (istemciden sahtelenemez); yol Referer'dan, kimlik yok
    const refPath = (() => { try { return normalizePath(new URL(req.headers.get('referer') ?? '').pathname) } catch { return null } })()
    void recordEvent(db, 'quote_sent', refPath ?? '/okullar', 'direct').catch(() => {})
    const mailer = getMailer()
    const to = leadNotifyTo()
    if (mailer && to.length) {
      const mail = leadNotifyMail(parsed.data, brand.tr.name, `${brand.siteUrl}/admin#okul-teklif`)
      // Yanıtı bekletmez; hata olursa loglanır ve kayıt "bildirim gitmedi" diye işaretlenir (admin listede görünür)
      void Promise.allSettled(to.map((addr) => mailer.send(addr, mail))).then(async (rs) => {
        const failed = rs.filter((r) => r.status === 'rejected').length
        if (failed) {
          logJson('error', 'lead_notify_failed', { leadId: id, failed, total: rs.length, reason: (() => { const e = (rs.find((r) => r.status === 'rejected') as PromiseRejectedResult).reason; return String(e?.code ?? e?.name ?? 'error').slice(0, 60) })() })
          await markNotifyFailed(db, id).catch(() => {})
        }
      })
    } else {
      logJson('warn', 'lead_notify_skipped', { leadId: id, smtp: !!mailer, recipients: to.length })
      await markNotifyFailed(db, id).catch(() => {})
    }
    return Response.json({ ok: true }, { status: 201 })
  } catch (err) {
    logJson('error', 'lead_store_failed', { reason: String((err as { code?: unknown })?.code ?? (err as Error)?.name ?? 'error').slice(0, 60) })
    return Response.json({ error: 'Kaydedilemedi, biraz sonra tekrar deneyin' }, { status: 503 })
  }
}
