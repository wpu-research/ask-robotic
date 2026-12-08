import { describe, expect, it } from 'vitest'
import { teacherBlocked } from './teacher-verify'

const on = { TEACHER_VERIFY: '1', TEACHER_VERIFY_FROM: '2026-12-01T00:00:00Z' }
const t = (o: Partial<Parameters<typeof teacherBlocked>[0]> = {}) => ({ role: 'teacher', emailVerifiedAt: null, createdAt: new Date('2026-12-05'), ...o })

describe('teacherBlocked', () => {
  it('bayrak kapalıyken kimse engellenmez', () => {
    expect(teacherBlocked(t(), {})).toBe(false)
    expect(teacherBlocked(t(), { TEACHER_VERIFY: '0', TEACHER_VERIFY_FROM: on.TEACHER_VERIFY_FROM })).toBe(false)
  })
  it('yeni, doğrulanmamış öğretmen engellenir', () => { expect(teacherBlocked(t(), on)).toBe(true) })
  it('mevcut (tarihten eski) öğretmen kilitlenmez', () => { expect(teacherBlocked(t({ createdAt: new Date('2026-11-01') }), on)).toBe(false) })
  it('tarih verilmezse ya da bozuksa kimse kilitlenmez', () => {
    expect(teacherBlocked(t(), { TEACHER_VERIFY: '1' })).toBe(false)
    expect(teacherBlocked(t(), { TEACHER_VERIFY: '1', TEACHER_VERIFY_FROM: 'bozuk' })).toBe(false)
  })
  it('doğrulanmış öğretmen ve öğretmen olmayanlar engellenmez', () => {
    expect(teacherBlocked(t({ emailVerifiedAt: new Date() }), on)).toBe(false)
    expect(teacherBlocked(t({ role: 'student' }), on)).toBe(false)
    expect(teacherBlocked(t({ role: 'parent' }), on)).toBe(false)
  })
})
