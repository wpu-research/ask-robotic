// Blok → Python üretimi: hazır programlar beklenen metne eşit, Pyodide olmadan statik kontrol.
import { describe, expect, it } from 'vitest'
import { CUSTOM_BLOCKS, blockDefs, toolbox } from './defs'
import { generatePython, pyName } from './python'
import { GATE, PRESETS, gateReport, presetById } from './presets'
import { taskById } from '../pyodide/tasks'

const HELPER_TR = `import macx_drone as drone
import math

yon = 0  # bakış yönü (derece): 0 = kuzey, 90 = doğu

def git(ileri, sag, yukari):
    """Drone'u bakış yönüne göre kaydırır (metre)."""
    x, y, z = drone.position()
    r = math.radians(yon)
    drone.goto(x + ileri * math.sin(r) + sag * math.cos(r),
               y + ileri * math.cos(r) - sag * math.sin(r),
               max(0.0, z + yukari))
`
const gen = (id: string, lang: 'tr' | 'en' = 'tr') => generatePython(presetById(id)!.state, lang)

describe('hazır programlar → Python', () => {
  it('İlk kalkış', () => {
    expect(gen('ilk-kalkis').code).toBe(`import macx_drone as drone

drone.takeoff(1)
drone.wait(5)
print(drone.position()[2])
drone.land()
`)
  })
  it('Kare çiz', () => {
    expect(gen('kare').code).toBe(`${HELPER_TR}
kenar = 2
drone.takeoff(1)
yon = yon + 90
drone.turn_to(yon)
for i in range(int(4)):
    git(kenar, 0, 0)
    yon = yon - 90
    drone.turn_to(yon)
drone.land()
`)
  })
  it('Üçgen', () => {
    expect(gen('ucgen').code).toBe(`${HELPER_TR}
drone.takeoff(1)
for i in range(int(3)):
    git(2, 0, 0)
    yon = yon - 120
    drone.turn_to(yon)
drone.land()
`)
  })
  it('Merdiven', () => {
    expect(gen('merdiven').code).toBe(`${HELPER_TR}
drone.takeoff(0.5)
for i in range(int(4)):
    git(1, 0, 0)
    git(0, 0, 0.5)
drone.wait(1)
drone.land()
`)
  })
  it('Kapıdan geç', () => {
    expect(gen('kapi').code).toBe(`${HELPER_TR}
drone.takeoff(1)
git(0, 0, 0.5)
git(6, 0, 0)
drone.land()
`)
  })
  it('İngilizce çıktı aynı yapıda, İngilizce adlarla', () => {
    const c = gen('kare', 'en').code
    expect(c).toContain('def move(forward, right, up):')
    expect(c).toContain('heading = heading + 90')
    expect(c).toContain('move(side, 0, 0)'.replace('side', 'kenar'))
  })
})

describe('statik kontrol (Pyodide olmadan)', () => {
  const API = new Set(['takeoff', 'goto', 'land', 'position', 'wait', 'turn_to']) // seviye 1
  for (const p of PRESETS) for (const lang of ['tr', 'en'] as const) {
    it(`${p.id} (${lang}): yalnız seviye-1 API, dengeli girinti, uyarı yok`, () => {
      const g = generatePython(p.state, lang)
      expect(g.warnings).toEqual([])
      for (const m of g.code.matchAll(/drone\.(\w+)/g)) expect(API.has(m[1]), m[0]).toBe(true)
      for (const line of g.code.split('\n').filter((l) => !l.startsWith('               '))) expect(line.length - line.trimStart().length).toSatisfy((x: number) => x % 4 === 0)
      expect(g.code.endsWith('\n')).toBe(true)
      expect(g.code.match(/\(/g)?.length).toBe(g.code.match(/\)/g)?.length)
      expect(g.code).not.toMatch(/\bNone\b|undefined|NaN/)
    })
  }
  it('görevli hazır programlar gerçek görev kimliklerine bağlı', () => {
    for (const p of PRESETS.filter((x) => x.taskId)) expect(taskById(p.taskId!)).toBeTruthy()
  })
  it('her özel blok tanımlı ve araç kutusunda var', () => {
    const defs = blockDefs('tr').map((d) => d.type as string)
    for (const t of CUSTOM_BLOCKS) expect(defs).toContain(t)
    const json = JSON.stringify(toolbox('tr'))
    for (const t of CUSTOM_BLOCKS) expect(json).toContain(`"${t}"`)
    expect(blockDefs('en').length).toBe(defs.length)
  })
})

describe('üretici ayrıntıları', () => {
  it('boş çalışma alanı yorum satırı verir', () => {
    expect(generatePython({ blocks: { blocks: [] } }).code).toContain('# Blokları')
  })
  it('geri/sola/alçal eksi işaretli, negatif sayıda çift eksi yok', () => {
    const s = { blocks: { blocks: [{ type: 'drone_back', inputs: { M: { shadow: { type: 'math_number', fields: { NUM: 3 } } } }, next: { block: { type: 'drone_left', inputs: { M: { shadow: { type: 'math_number', fields: { NUM: -2 } } } } } } } as never] } }
    const c = generatePython(s).code
    expect(c).toContain('git(-3, 0, 0)')
    expect(c).toContain('git(0, 2, 0)')
    expect(c).not.toContain('--')
  })
  it('eğer / değilse ve karşılaştırma', () => {
    const num = (v: number) => ({ shadow: { type: 'math_number', fields: { NUM: v } } })
    const s = { blocks: { blocks: [{ type: 'controls_if', extraState: { hasElse: true }, inputs: {
      IF0: { block: { type: 'logic_compare', fields: { OP: 'LT' }, inputs: { A: { block: { type: 'drone_altitude' } }, B: num(1) } } },
      DO0: { block: { type: 'drone_up', inputs: { M: num(1) } } },
    } } as never] } }
    const c = generatePython(s).code
    expect(c).toContain('if drone.position()[2] < 1:\n    git(0, 0, 1)\nelse:\n    pass')
  })
  it('aritmetik parantezleri', () => {
    const num = (v: number) => ({ shadow: { type: 'math_number', fields: { NUM: v } } })
    const mul = { type: 'math_arithmetic', fields: { OP: 'MULTIPLY' }, inputs: { A: { block: { type: 'math_arithmetic', fields: { OP: 'ADD' }, inputs: { A: num(1), B: num(2) } } }, B: num(3) } }
    const c = generatePython({ blocks: { blocks: [{ type: 'drone_wait', inputs: { S: { block: mul } } } as never] } }).code
    expect(c).toContain('drone.wait((1 + 2) * 3)')
  })
  it('değişken adları Python güvenli', () => {
    const taken = new Set<string>()
    expect(pyName('yükseklik', taken)).toBe('yukseklik')
    expect(pyName('for', taken)).toBe('for_')
    expect(pyName('3x', taken)).toBe('d_3x')
    expect(pyName('yükseklik', taken)).toBe('yukseklik2')
  })
})

describe('kapı raporu', () => {
  const s = (x: number, y: number, z: number) => ({ t: 0, x, y, z, roll: 0, pitch: 0, yaw: 0, m: [0, 0, 0, 0] as [number, number, number, number] })
  it('kapı düzleminden merkeze yakın geçen uçuş geçer, alçak geçen kalır', () => {
    expect(gateReport([s(0, 0, 1.5), s(0, GATE.y + 1, 1.5)]).passed).toBe(true)
    expect(gateReport([s(0, 0, 0.5), s(0, GATE.y + 1, 0.5)]).passed).toBe(false)
    expect(gateReport([s(0, 0, 1.5), s(0, 2, 1.5)]).crossed).toBe(false)
  })
})
