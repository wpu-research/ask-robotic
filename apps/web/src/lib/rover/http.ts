// Rover API'leri için büyük JSON gövdesi okuyucu (rapor ve devre 64 KB'yi aşabilir).
export async function readBigJson(req: Request, limit = 700_000): Promise<Record<string, unknown> | null> {
  if (!req.headers.get('content-type')?.includes('application/json')) return null
  const text = await req.text().catch(() => '')
  if (text.length > limit) return null
  try {
    const v = JSON.parse(text)
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null
  } catch { return null }
}
export const fromResult = (r: { ok: false; status: number; error: string }) => Response.json({ error: r.error }, { status: r.status })
