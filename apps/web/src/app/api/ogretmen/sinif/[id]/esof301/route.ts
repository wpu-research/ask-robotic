import { getDb } from '@/lib/db'
import { guardResponse, isUuid, requireClassStaff } from '@/lib/class-access'
import { bad, currentUserId, readJson } from '@/lib/teacher-page'
import { classOsProject as classProject, classOsProjects as classProjects, gradeOsProject as gradeProject, rerollOsTask as rerollTask, returnOsProject as returnProject } from '@/lib/os-proje/projects'
import { fromResult } from '@/lib/rover/http'
import { pushLmsGrade } from '@/lib/lms/grades'

export const dynamic = 'force-dynamic'
type Ctx = { params: Promise<{ id: string }> }

// GET: sınıfın ESOF 301 final projeleri; ?proje=<id> ile tek projenin tamamı (devre, kod, rapor).
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params
  const db = getDb()
  const g = await requireClassStaff(db, await currentUserId(), id)
  if (!g.ok) return guardResponse(g)
  const pid = new URL(req.url).searchParams.get('proje')
  if (pid) {
    if (!isUuid(pid)) return bad('Proje bulunamadı', 404)
    const row = await classProject(db, id, pid)
    return row ? Response.json({ project: row }) : bad('Proje bulunamadı', 404)
  }
  return Response.json({ projects: await classProjects(db, id) })
}

// POST { projectId, action: 'notla' (rubric, feedback) | 'iade' (feedback) | 'yeniden' }
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params
  const db = getDb()
  const userId = await currentUserId()
  const g = await requireClassStaff(db, userId, id)
  if (!g.ok) return guardResponse(g)
  const body = await readJson(req)
  if (!body) return bad('JSON bekleniyor', 415)
  const pid = typeof body.projectId === 'string' && isUuid(body.projectId) ? body.projectId : null
  if (!pid) return bad('Proje bulunamadı', 404)
  const r = body.action === 'notla' ? await gradeProject(db, id, pid, userId!, { rubric: body.rubric, feedback: body.feedback })
    : body.action === 'iade' ? await returnProject(db, id, pid, body.feedback)
    : body.action === 'yeniden' ? await rerollTask(db, id, pid)
    : null
  if (!r) return bad('Geçersiz işlem')
  if (r.ok && (body.action === 'notla' || body.action === 'iade')) await pushLmsGrade(db, 'esof301', id, pid)
  return r.ok ? Response.json(r) : fromResult(r)
}
