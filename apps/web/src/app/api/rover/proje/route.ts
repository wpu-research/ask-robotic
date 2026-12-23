import { getDb } from '@/lib/db'
import { isUuid } from '@/lib/class-access'
import { bad, currentUserId } from '@/lib/teacher-page'
import { openProject, saveProject, studentClasses, submitProject } from '@/lib/rover/projects'
import { isRobotId } from '@/lib/rover/kit'
import { fromResult, readBigJson } from '@/lib/rover/http'

export const dynamic = 'force-dynamic'

// GET ?sinif=<id|bos>: projeyi açar (yoksa görev atanır). Sınıf verilmezse ilk sınıf, sınıf yoksa bireysel proje.
export async function GET(req: Request) {
  const userId = await currentUserId()
  if (!userId) return bad('Giriş yapmalısın', 401)
  const db = getDb()
  const cls = await studentClasses(db, userId)
  const q = new URL(req.url).searchParams.get('sinif')
  const classId = q === 'bos' ? null : q && isUuid(q) ? q : cls[0]?.id ?? null
  const robotQ = new URL(req.url).searchParams.get('robot')
  const r = await openProject(db, userId, classId, Math.random, isRobotId(robotQ) ? robotQ : undefined)
  if (!r.ok) return fromResult(r)
  return Response.json({ project: r.project, classes: cls })
}

// PUT { id, data?, report? }: taslağı kaydeder.
export async function PUT(req: Request) {
  const userId = await currentUserId()
  if (!userId) return bad('Giriş yapmalısın', 401)
  const body = await readBigJson(req)
  if (!body) return bad('JSON bekleniyor (en çok ~700 KB)', 415)
  const id = typeof body.id === 'string' && isUuid(body.id) ? body.id : null
  if (!id) return bad('Proje bulunamadı', 404)
  const r = await saveProject(getDb(), userId, id, { data: body.data, report: body.report })
  return r.ok ? Response.json(r) : fromResult(r)
}

// POST { id, action: 'teslim' }
export async function POST(req: Request) {
  const userId = await currentUserId()
  if (!userId) return bad('Giriş yapmalısın', 401)
  const body = await readBigJson(req, 4000)
  const id = typeof body?.id === 'string' && isUuid(body.id) ? body.id : null
  if (!id || body?.action !== 'teslim') return bad('Geçersiz istek')
  const r = await submitProject(getDb(), userId, id)
  return r.ok ? Response.json(r) : fromResult(r)
}
