// Sunucu tarafı proje puanlayıcısı: öğrencinin kodunu derler, kendi devresinde senaryoyu çalıştırır, sonucu yazar.
// Bu modülü içe aktarmak puanlayıcıyı service.ts kuyruğuna bağlar (yan etki).
import { and, eq, examAttempts, type Db } from '@ask/db'
import { compileSketch } from '@/lib/compile/compile'
import type { Circuit } from '@/lib/lab/contract'
import { isCircuit, normalizeCircuit } from '@/lib/lab/ops'
import { gradeProject, type HexCompiler } from './grade'
import { examProject } from './projects'
import { getAttempt, setGrader, type SubmissionIdentity } from './service'

const compile: HexCompiler = async (code) => {
  // Kuyruk doluysa ('busy') birkaç kez bekleyip yeniden dener: sınav sonunda derlemeler yığılır
  for (let i = 0; i < 12; i++) {
    const r = await compileSketch(code, { timeoutMs: 90_000 })
    if (r.ok) return { ok: true, hex: r.hex }
    if (r.reason !== 'busy') {
      const msg = r.errors?.length ? r.errors.slice(0, 5).map((e) => `line ${e.line}: ${e.message}`).join('\n') : r.reason
      return { ok: false, error: `Compile failed: ${msg}` }
    }
    await new Promise((res) => setTimeout(res, 5_000))
  }
  return { ok: false, error: 'Compile service busy' }
}

export async function gradeAttempt(db: Db, attemptId: string, submission?: SubmissionIdentity) {
  const a = await getAttempt(db, attemptId)
  if (!a?.submittedAt) return
  if (submission && (a.submittedAt.getTime() !== submission.submittedAt.getTime() || a.deadlineAt.getTime() !== submission.deadlineAt.getTime())) return
  // A slow compilation must not publish a grade into a reopened/new submission.
  const sameSubmission = and(eq(examAttempts.id, a.id), eq(examAttempts.submittedAt, a.submittedAt), eq(examAttempts.deadlineAt, a.deadlineAt))
  const project = examProject(a.projectId)
  if (!project) {
    await db.update(examAttempts).set({ gradeStatus: 'error', updatedAt: new Date() }).where(sameSubmission)
    return
  }
  const claimed = await db.update(examAttempts).set({ gradeStatus: 'grading' }).where(sameSubmission).returning({ id: examAttempts.id })
  if (!claimed.length) return
  try {
    const circuit: Circuit = isCircuit(a.circuit) ? normalizeCircuit(a.circuit) : project.starter().circuit
    const g = await gradeProject(project, circuit, a.code ?? '', compile)
    await db.update(examAttempts).set({ projectScore: g.score, projectGrade: g, gradeStatus: 'done', updatedAt: new Date() }).where(sameSubmission)
  } catch (e) {
    await db.update(examAttempts).set({ gradeStatus: 'error', projectGrade: { error: (e as Error).message }, updatedAt: new Date() }).where(sameSubmission)
  }
}

setGrader(gradeAttempt)
