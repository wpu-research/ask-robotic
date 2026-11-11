import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { compileSketch } from '@/lib/compile/compile'
import { isCircuit } from '@/lib/lab/ops'
import { gradeProject, type HexCompiler } from './grade'
import { examProject, EXAM_PROJECTS } from './projects'
import { MOCK_PROJECT } from './projects/mock'
import { part, pin, wire } from './projects/helpers'

const hasCli = (() => { try { execFileSync(process.env.ARDUINO_CLI ?? 'arduino-cli', ['version'], { stdio: 'ignore' }); return true } catch { return false } })()
const compile: HexCompiler = async (code) => {
  const r = await compileSketch(code, { timeoutMs: 120_000 })
  return r.ok ? { ok: true, hex: r.hex } : { ok: false, error: JSON.stringify(r.errors ?? r.reason) }
}

describe('sınav projeleri', () => {
  it('kimlikler benzersiz ve p01 biçiminde', () => {
    const ids = EXAM_PROJECTS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(Array.from({ length: 25 }, (_, i) => `p${String(i + 1).padStart(2, '0')}`))
    expect(ids).not.toContain(MOCK_PROJECT.id)
  })

  it('resolves practice attempts for grading and exports without changing the real pool', () => {
    expect(examProject('mock01')).toBe(MOCK_PROJECT)
    expect(examProject('unknown')).toBeNull()
    for (const p of EXAM_PROJECTS) expect(examProject(p.id)).toBe(p)
    expect(EXAM_PROJECTS).not.toContain(MOCK_PROJECT)
    expect(EXAM_PROJECTS.some((p) => p.title === MOCK_PROJECT.title || p.brief === MOCK_PROJECT.brief)).toBe(false)
  })

  for (const p of [...EXAM_PROJECTS, MOCK_PROJECT]) {
    describe(`${p.id} ${p.title}`, () => {
      it('hedef puanları toplam 100, her türden hedef var', () => {
        expect(p.goals.reduce((a, g) => a + g.points, 0)).toBe(100)
        for (const k of ['circuit', 'code', 'behavior'] as const) expect(p.goals.some((g) => g.kind === k), k).toBe(true)
        expect(new Set(p.goals.map((g) => g.id)).size).toBe(p.goals.length)
      })
      it('başlangıç geçerli, Uno içerir, bağımsız nesne üretir', () => {
        const a = p.starter(), b = p.starter()
        expect(isCircuit(a.circuit)).toBe(true)
        expect(a.circuit.parts.some((x) => x.type === 'uno')).toBe(true)
        a.circuit.parts.push({ id: 'x', type: 'led', x: 0, y: 0, rotation: 0, props: {} })
        expect(b.circuit.parts.some((x) => x.id === 'x')).toBe(false)
      })
      it('çözüm yalnız izinli parçaları kullanır', () => {
        const allowed = new Set([...p.allowedParts, 'uno'])
        for (const x of p.solution().circuit.parts) expect(allowed.has(x.type), x.type).toBe(true)
      })
      it.skipIf(!hasCli)('çözüm 100 alır', async () => {
        const s = p.solution()
        const g = await gradeProject(p, s.circuit, s.code, compile)
        expect(g.compileError).toBeUndefined()
        expect(g.compiled).toBe(true)
        expect(g.score).toBe(100)
        expect(g.goals.filter((x) => x.earned === 0).map((x) => x.id)).toEqual([])
      }, 180_000)
      it.skipIf(!hasCli)('boş başlangıç 30 puanın altında kalır', async () => {
        const s = p.starter()
        const g = await gradeProject(p, s.circuit, s.code, compile)
        expect(g.compiled, g.compileError).toBe(true)
        expect(g.score).toBeLessThan(30)
      }, 180_000)
    })
  }

  const variants = [
    ['p02', (code: string) => 'const int SENSOR_PIN = A0;\n' + code.replaceAll('analogRead(A0)', 'analogRead(SENSOR_PIN)')],
    ['p07', (code: string) => code.replaceAll('Serial.begin(9600)', 'Serial . begin(9600)')],
    // Remove volatile from lastEdge too: an unrelated timestamp must not mask a broken ticks check.
    ['p13', (code: string) => code.replace('volatile long ticks', 'long volatile ticks').replace('volatile unsigned long lastEdge', 'unsigned long lastEdge')],
    ['p19', (code: string) => code.replaceAll('pulseIn(ECHO, HIGH, 30000)', 'pulseIn((ECHO), HIGH, 30000)')],
    ['p19', (code: string) => 'long readCm();\n' + code],
    ['p07', (code: string) => code.replaceAll('Serial.begin(9600)', 'Serial /* port */ . begin(9600)')],
    ['mock01', (code: string) => 'constexpr auto MODE = INPUT_PULLUP;\n' + code.replace('pinMode(BUTTON_PIN, INPUT_PULLUP)', 'pinMode(7, MODE)')],
  ] as const
  it.skipIf(!hasCli).each(variants)('%s approved equivalent compiles, simulates and scores 100', async (id, variant) => {
    const p = examProject(id)!
    const s = p.solution()
    const code = variant(s.code)
    expect(code).not.toBe(s.code)
    const g = await gradeProject(p, s.circuit, code, compile)
    expect(g.compiled, g.compileError).toBe(true)
    expect(g.compileError).toBeUndefined()
    expect(g.score).toBe(100)
    expect(g.goals.every((goal) => goal.earned === goal.points)).toBe(true)
  }, 180_000)

  it.skipIf(!hasCli).each(['p02', 'p07', 'p13', 'p19', 'mock01'])('%s compilation failure cannot earn behavior credit', async (id) => {
    const p = examProject(id)!
    const s = p.solution()
    const g = await gradeProject(p, s.circuit, `${s.code}\nnot_valid_cpp @;`, compile)
    expect(g.compiled).toBe(false)
    expect(g.compileError).toBeTruthy()
    expect(g.goals.filter((goal) => goal.kind === 'behavior').every((goal) => goal.earned === 0)).toBe(true)
    expect(g.goals.filter((goal) => goal.kind === 'circuit').every((goal) => goal.earned === goal.points)).toBe(true)
    if (id === 'mock01') expect(g.goals.filter((goal) => goal.kind === 'code').every((goal) => goal.earned === goal.points)).toBe(true)
  }, 180_000)

  it.skipIf(!hasCli).each([
    ['always off', 'digitalWrite(LED_PIN, LOW);', ['b-press', 'b-hold', 'b-repeat']],
    ['always on', 'digitalWrite(LED_PIN, HIGH);', ['b-idle', 'b-release', 'b-repeat']],
    ['inverted', 'digitalWrite(LED_PIN, pressed ? LOW : HIGH);', ['b-idle', 'b-press', 'b-hold', 'b-release', 'b-repeat']],
  ] as const)('mock rejects %s behavior instead of awarding 100', async (_name, replacement, failed) => {
    const p = MOCK_PROJECT, s = p.solution()
    const g = await gradeProject(p, s.circuit, s.code.replace('digitalWrite(LED_PIN, pressed ? HIGH : LOW);', replacement), compile)
    expect(g.compiled, g.compileError).toBe(true)
    expect(g.score).toBeLessThan(100)
    for (const id of failed) expect(g.goals.find((goal) => goal.id === id)?.earned).toBe(0)
  }, 180_000)

  it('mock code and circuit partial credit does not depend on a successful compilation or lab state', async () => {
    const p = MOCK_PROJECT, s = p.solution()
    const code = 'constexpr auto MODE = INPUT_PULLUP;\n' +
      s.code.replace('pinMode(BUTTON_PIN, INPUT_PULLUP)', 'pinMode(7, MODE)') + '\nnot_valid_cpp @;'
    const g = await gradeProject(p, s.circuit, code, async () => ({ ok: false, error: 'Unrelated syntax error' }))
    expect(g.compiled).toBe(false)
    expect(g.goals.filter((goal) => goal.kind === 'behavior').every((goal) => goal.earned === 0)).toBe(true)
    expect(g.goals.filter((goal) => goal.kind !== 'behavior').every((goal) => goal.earned === goal.points)).toBe(true)
    expect(g.score).toBe(60)
  })

  it.each(['terminals', 'branch'])('mock resistor credit rejects a short across its %s', async (short) => {
    const p = MOCK_PROJECT, s = p.solution()
    const noCompile: HexCompiler = async () => ({ ok: false, error: 'Circuit-only check' })
    const baseline = await gradeProject(p, s.circuit, s.code, noCompile)
    expect(baseline.goals.find((goal) => goal.id === 'c-resistor')?.earned).toBe(5)
    s.circuit.wires.push(short === 'terminals'
      ? wire(pin('resistor1', '1'), pin('resistor1', '2'))
      : wire(pin('uno', 'D8'), pin('led1', 'A')))
    const g = await gradeProject(p, s.circuit, s.code, noCompile)
    expect(g.goals.find((goal) => goal.id === 'c-resistor')?.earned).toBe(0)
  })

  it.skipIf(!hasCli).each(['disconnected', 'reversed'])('mock observes the actual LED, not just D8 (%s LED)', async (fault) => {
    const p = MOCK_PROJECT, s = p.solution()
    if (fault === 'disconnected') {
      s.circuit.wires = s.circuit.wires.filter((w) => w.a.part !== 'led1' && w.b.part !== 'led1')
    } else {
      for (const w of s.circuit.wires) for (const end of [w.a, w.b]) {
        if (end.part === 'led1') end.pin = end.pin === 'A' ? 'K' : 'A'
      }
    }
    const g = await gradeProject(p, s.circuit, s.code, compile)
    expect(g.compiled, g.compileError).toBe(true)
    expect(g.goals.filter((goal) => goal.kind === 'behavior').every((goal) => goal.earned === 0)).toBe(true)
  }, 180_000)

  it.skipIf(!hasCli).each([7, 2])('mock stimulates only the D7 button with an additional D2 button (code reads D%s)', async (readPin) => {
    const p = MOCK_PROJECT, s = p.solution()
    // First in the parts list, to catch accidental first-button selection as well as press-all.
    s.circuit.parts.unshift(part('unrelated-button', 'button', 360, 320))
    s.circuit.wires.push(wire(pin('unrelated-button', 'A'), pin('uno', 'D2')), wire(pin('unrelated-button', 'B'), pin('uno', 'GND3')))
    const code = s.code.replace('pinMode(BUTTON_PIN, INPUT_PULLUP);', 'pinMode(BUTTON_PIN, INPUT_PULLUP);\n  pinMode(2, INPUT_PULLUP);')
      .replace('digitalRead(BUTTON_PIN)', `digitalRead(${readPin})`)
    const g = await gradeProject(p, s.circuit, code, compile)
    expect(g.compiled, g.compileError).toBe(true)
    if (readPin === 7) expect(g.score).toBe(100)
    else {
      for (const id of ['b-press', 'b-hold', 'b-repeat']) expect(g.goals.find((goal) => goal.id === id)?.earned).toBe(0)
      expect(g.score).toBeLessThan(100)
    }
  }, 180_000)

  it.skipIf(!hasCli)('mock rejects an LED that turns off after one second while the button remains held', async () => {
    const p = MOCK_PROJECT, s = p.solution()
    const code = 'unsigned long pressAt = 0;\nbool wasPressed = false;\n' + s.code.replace(
      'digitalWrite(LED_PIN, pressed ? HIGH : LOW);',
      `if (pressed && !wasPressed) pressAt = millis();
  wasPressed = pressed;
  digitalWrite(LED_PIN, pressed && millis() - pressAt < 1000 ? HIGH : LOW);`,
    )
    const g = await gradeProject(p, s.circuit, code, compile)
    expect(g.compiled, g.compileError).toBe(true)
    expect(g.goals.find((goal) => goal.id === 'b-hold')?.earned).toBe(0)
    expect(g.goals.find((goal) => goal.id === 'b-repeat')?.earned).toBe(0)
  }, 180_000)
})
