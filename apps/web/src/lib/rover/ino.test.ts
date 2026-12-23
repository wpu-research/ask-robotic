import { describe, expect, it } from 'vitest'
import { arith, b, callFunc, cmp, forever, funcDef, getVar, ifThen, onStart, project, repeat, setVar } from '../mikro/program'
import { PIN_ROLES, type RoverPins } from './contract'
import { DEFAULT_PINS, roverIno } from './ino'
import { roverMission } from './missions'
import { TASK_KINDS, type TaskKind } from './task'

/** Yorum ve metinler atıldıktan sonra parantezler dengeli mi. */
function balanced(code: string): boolean {
  const s = code.replace(/\/\/.*$|\/\*[\s\S]*?\*\/|"(\\.|[^"\\])*"/gm, '')
  for (const [a, z] of [['{', '}'], ['(', ')']]) {
    let n = 0
    for (const ch of s) { if (ch === a) n++; else if (ch === z && --n < 0) return false }
    if (n !== 0) return false
  }
  return true
}

const EXPECT: Record<TaskKind, string[]> = {
  kasif: ['servoBak(', 'mesafeCm()', 'tampon()', 'motorlar(55, 55);', 'don(-60);', 'git(-12);', '#include <Servo.h>'],
  cizgi: ['cizgide(SOL)', 'cizgide(SAG)', 'mesafeCm()', 'dur();', 'bip(300);'],
  labirent: ['servoBak(', 'mesafeCm()', 'don(-90);', 'don(180);', 'git(45);', 'zeminRengi() == RENK_YESIL', 'surusHizi = ', 'gyroBaslat();'],
  park: ['for (long _t1 = 0; _t1 < 4; _t1++)', 'don(90);', 'git(', '#include <Wire.h>'],
  isik: ['isik(SOL)', 'isik(SAG)', 'motorlar(-30, 30);', 'bip(300);'],
  kurtarma: ['zeminRengi() == RENK_KIRMIZI', 'sayi += 1;', 'bekle(150);', 'bip(200);'],
}

describe('roverIno', () => {
  for (const kind of TASK_KINDS) {
    it(`${kind}: hazır çözümden geçerli yapıda kod`, () => {
      const { code, warnings } = roverIno(roverMission({ kind, seed: 7, level: 'orta' }).solution(), DEFAULT_PINS)
      expect(code).toContain('void setup() {')
      expect(code).toContain('void loop() {')
      expect(balanced(code)).toBe(true)
      for (const s of EXPECT[kind]) expect(code).toContain(s)
      expect(code).not.toContain('desteklenmeyen')
      expect(warnings).toEqual([])
    })
  }

  it('yalnız kullanılanlar yazılır', () => {
    const { code } = roverIno(project('a', [onStart(b('rb_stop'))]), DEFAULT_PINS)
    expect(code).toContain('const int ENA = 5;')
    for (const s of ['TRIG', 'Servo', 'Wire', 'mesafeCm']) expect(code).not.toContain(s)
  })

  it('bağlı olmayan TRIG: uyarı, sabit yok', () => {
    const { code, warnings } = roverIno(roverMission({ kind: 'labirent', seed: 7, level: 'orta' }).solution(), { ...DEFAULT_PINS, TRIG: null })
    expect(warnings.some((w) => w.includes('TRIG'))).toBe(true)
    expect(code).toContain('// UYARI:')
    expect(code).not.toContain('const int TRIG')
    expect(balanced(code)).toBe(true)
  })

  it('hiçbir pin bağlı değilken de tanımsız sabit kalmaz', () => {
    const none = Object.fromEntries(PIN_ROLES.map((r) => [r, null])) as RoverPins
    for (const kind of TASK_KINDS) {
      const { code, warnings } = roverIno(roverMission({ kind, seed: 7, level: 'lise' }).solution(), none)
      expect(warnings.length).toBeGreaterThan(0)
      expect(code).not.toContain('// Pinler')
      const bare = code.replace(/\/\/.*$/gm, '')
      for (const r of PIN_ROLES) expect(bare).not.toMatch(new RegExp(`\\b${r}\\b`))
    }
  })

  it('Türkçe ve ayrılmış adlar ASCII/çakışmasız olur; işlevler', () => {
    const p = project('t', [
      funcDef('dön', ['açı'], [b('rb_turn', { f: { DIR: 'left' }, i: { DEG: getVar('açı') } })]),
      funcDef('yarısı', ['x'], [], arith('DIVIDE', getVar('x'), 2)),
      onStart(setVar('sayaç', 1), setVar('sayac', 2), setVar('int', 3), callFunc('dön', [90]),
        repeat(2, [ifThen(cmp('GT', callFunc('yarısı', [getVar('sayaç')], true), 1), [b('mk_show_number', { i: { VALUE: getVar('int') } })])])),
    ])
    const { code } = roverIno(p, DEFAULT_PINS)
    for (const s of ['float sayac = 0;', 'float sayac_2 = 0;', 'float int_ = 0;', 'void don_(float aci);', 'don_(90);', 'float yarisi(float x)', 'return (float)x / 2;', 'don(fabs(aci));', 'Serial.begin(9600);']) expect(code).toContain(s)
    expect(code.replace(/\/\/.*$/gm, '')).toMatch(/^[\x00-\x7f]*$/)
    expect(balanced(code)).toBe(true)
  })

  it('bilinmeyen blok derlemeyi bozmaz', () => {
    const { code, warnings } = roverIno(project('a', [forever(b('rb_grip', { f: { ACTION: 'close' } }), setVar('a', b('rb_motor_deg')))]), DEFAULT_PINS)
    expect(code).toContain('// desteklenmeyen blok: rb_grip')
    expect(warnings.length).toBe(2)
    expect(balanced(code)).toBe(true)
  })
})
