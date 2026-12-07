import { describe, expect, it } from 'vitest'
import { createRegistry, type Outcome } from './learning/outcomes'
import { assignmentColumns, assignmentTarget } from './assignments'
import { COURSE_TARGETS, courseItemId, coursesByTier, pickCatalog, unitOutcomeId, unitTarget } from './course-targets'
import {
  cellColor, cellOpacity, classOutcomeCsv, csvField, lastAttempts, outcomeHeatmap, studentOutcomeCsv, studentOutcomes, unitCell, unitCells,
  type AttemptRow, type MasteryRow,
} from './outcome-insights'

const out = (id: string, order: number, tr = id): Outcome => ({ id, course: id.split('.')[0], level: 1, order, title: { tr, en: tr }, bloom: 'anla', prereqs: [] })
const reg = createRegistry([out('drone.u01', 1, 'Birinci'), out('drone.u02', 2, 'İkinci')])
const at = new Date('2026-12-07T10:00:00Z')
const m = (userId: string, outcomeId: string, alpha: number, beta: number, attempts: number): MasteryRow => ({ userId, outcomeId, alpha, beta, attempts, lastAt: at })

describe('ünite ödevi hedefi', () => {
  it('courseSlug + unitNo geçerli; ders/hafta/modül ile birlikte geçersiz', () => {
    expect(assignmentTarget({ courseSlug: 'drone', unitNo: 3 })).toEqual({ courseSlug: 'drone', unitNo: 3 })
    expect(assignmentTarget({ courseSlug: 'drone', unitNo: 3, lessonId: 1 })).toBeNull()
    expect(assignmentTarget({ courseSlug: 'drone' })).toBeNull()
    expect(assignmentTarget({ courseSlug: 'Drone X', unitNo: 1 })).toBeNull()
    expect(assignmentTarget({ unitNo: 2 })).toBeNull()
    expect(assignmentTarget({ lessonId: 5 })).toEqual({ lessonId: 5 })
    expect(assignmentTarget({})).toBeNull()
  })
  it('kolonlar: ünite hedefinde diğerleri null', () => {
    expect(assignmentColumns({ courseSlug: 'llm', unitNo: 2 })).toEqual({ lessonId: null, weekId: null, moduleId: null, courseSlug: 'llm', unitNo: 2 })
    expect(assignmentColumns({ lessonId: 9 })).toMatchObject({ lessonId: 9, courseSlug: null, unitNo: null })
  })
})

describe('ders hedef kataloğu', () => {
  it('10 ders; ESOF Robotik ve sınav yok; benzersiz slug; üniteler 1..N', () => {
    expect(COURSE_TARGETS.map((c) => c.slug).sort()).toEqual(['arm-stm32', 'drone', 'iot', 'llm', 'makine-ogrenmesi', 'opencv', 'pytorch', 'raspberry-pi', 'robot-kolu', 'sensor-ml'])
    expect(COURSE_TARGETS.some((c) => /robotik|sinav/.test(c.slug))).toBe(false)
    for (const c of COURSE_TARGETS) {
      expect(c.units.length, c.slug).toBeGreaterThan(0)
      expect(c.units.map((u) => u.n), c.slug).toEqual(c.units.map((_, i) => i + 1))
      for (const u of c.units) { expect(u.title.tr.length, `${c.slug}.${u.n}`).toBeGreaterThan(0); expect(u.href.startsWith('/')).toBe(true) }
    }
    expect(unitTarget('drone', 24)?.href).toBe('/muhendislik/drone/ders/24')
    expect(unitTarget('drone', 25)).toBeUndefined()
    expect(unitTarget('yok', 1)).toBeUndefined()
  })
  it('kademe gruplu seçici: boş kademe yok, sıra İlkokul → İleri', () => {
    const g = coursesByTier()
    expect(g.map((x) => x.tier.id)).toEqual(['lise', 'ileri'])
    expect(pickCatalog('tr').flatMap((t) => t.courses).length).toBe(COURSE_TARGETS.length)
  })
  it('madde ve kazanım kimlikleri drone sözleşmesiyle aynı', () => {
    expect(unitOutcomeId('drone', 5)).toBe('drone.u05')
    expect(courseItemId('drone', 5, 1)).toBe('drone.u05.q2')
  })
})

describe('ünite ilerlemesi (öğrenme çekirdeği olayları)', () => {
  const ev = (userId: string, itemId: string, correct: boolean, min = 0) => ({ userId, itemId, correct, at: new Date(at.getTime() + min * 60_000) })
  it('her madde için son cevap sayılır; tüm maddeler ve ≥%60 doğru → tamam', () => {
    const rows = [ev('a', 'drone.u05.q1', false, 0), ev('a', 'drone.u05.q1', true, 5), ev('a', 'drone.u05.q2', true), ev('a', 'drone.u05.q3', true), ev('a', 'drone.u05.q4', false), ev('a', 'drone.u06.q1', true)]
    const c = unitCell(rows, 'drone', 5, 4)
    expect(c).toMatchObject({ done: 4, total: 4, correct: 3, passed: true })
  })
  it('eksik madde ya da düşük doğru → tamam değil; başlamayan boş', () => {
    expect(unitCell([ev('a', 'drone.u05.q1', true)], 'drone', 5, 4)).toMatchObject({ done: 1, passed: false })
    expect(unitCell([ev('a', 'drone.u05.q1', false), ev('a', 'drone.u05.q2', false)], 'drone', 5, 2).passed).toBe(false)
    expect(unitCell([], 'drone', 5, 4)).toMatchObject({ done: 0, total: 4, passed: false, lastAt: null })
  })
  it('u1 öneki u10 ile karışmaz', () => {
    expect(unitCell([ev('a', 'drone.u10.q1', true)], 'drone', 1, 4).done).toBe(0)
  })
  it('matris: öğrenci × ödev', () => {
    const cells = unitCells(['a', 'b'], [{ id: 'x', courseSlug: 'drone', unitNo: 5, quizItems: 1 }], [ev('a', 'drone.u05.q1', true)])
    expect(cells.a.x.passed).toBe(true)
    expect(cells.b.x.done).toBe(0)
  })
})

describe('sınıf × kazanım ısı haritası', () => {
  const rows = [m('a', 'drone.u01', 9, 1, 8), m('b', 'drone.u01', 1, 3, 2), m('a', 'drone.u02', 1, 1, 0), m('c', 'drone.u01', 5, 1, 3), m('a', 'yok.x', 3, 1, 3)]
  const hm = outcomeHeatmap(['a', 'b'], rows, reg)
  it('yalnız sınıf öğrencileri, kayıtlı kazanımlar ve kanıtlı hücreler', () => {
    expect(hm.columns.map((c) => c.id)).toEqual(['drone.u01'])
    expect(Object.keys(hm.byUser).sort()).toEqual(['a', 'b'])
    expect(hm.byUser.a['drone.u01'].level).toBe('ustalasti')
    expect(hm.byUser.b['drone.u01'].level).toBe('baslangic')
  })
  it('sütun özeti', () => {
    expect(hm.columns[0]).toMatchObject({ title: 'Birinci', students: 2, mastered: 1, starting: 1, developing: 0 })
  })
  it('renk seviyeye göre, belirsizlik arttıkça soluk', () => {
    expect(cellColor({ level: 'ustalasti' })).not.toBe(cellColor({ level: 'baslangic' }))
    expect(cellOpacity(0.01)).toBeGreaterThan(cellOpacity(0.28))
    expect(cellOpacity(0.28)).toBeGreaterThanOrEqual(0.55)
  })
  it('öğrenci listesi zayıf önce; son 10 deneme yeni önce', () => {
    const list = studentOutcomes([m('a', 'drone.u01', 9, 1, 8), m('a', 'drone.u02', 1, 4, 3)], reg)
    expect(list.map((x) => x.id)).toEqual(['drone.u02', 'drone.u01'])
    const att: AttemptRow[] = Array.from({ length: 12 }, (_, i) => ({ itemId: `i${i}`, outcomeIds: ['drone.u01'], correct: true, confidence: null, distractor: null, source: 's', at: new Date(at.getTime() + i * 1000) }))
    const last = lastAttempts(att)
    expect(last).toHaveLength(10)
    expect(last[0].itemId).toBe('i11')
  })
})

describe('CSV', () => {
  const hm = outcomeHeatmap(['a', 'b'], [m('a', 'drone.u01', 9, 1, 8), m('b', 'drone.u01', 1, 3, 2)], reg)
  it('özet: BOM, ; ayraç, biçimlendirici not', () => {
    const csv = classOutcomeCsv(hm, 2)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const lines = csv.trim().split('\r\n')
    expect(lines[0].split(';')[0]).toBe('Kazanım kodu')
    expect(lines[1]).toBe('drone.u01;Birinci;drone;2;2;1;0;1;' + Math.round(((0.9 + 0.25) / 2) * 100))
    expect(lines.at(-1)).toContain('not yerine geçmez')
  })
  it('öğrenci × kazanım ve formül enjeksiyonu koruması', () => {
    const csv = studentOutcomeCsv(hm, [{ id: 'a', name: '=HYPERLINK("x")' }, { id: 'b', name: 'Ayşe; Yılmaz' }])
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
    expect(csv).toContain('"Ayşe; Yılmaz"')
    expect(csvField('+1')).toBe("'+1")
    expect(csvField('düz')).toBe('düz')
  })
})
