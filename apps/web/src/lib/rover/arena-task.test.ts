import { describe, expect, it } from 'vitest'
import { compileSketch } from '@/lib/compile/compile'
import { runHeadless } from '../arena/headless'
import { hasCli } from '../arena/test-support'
import { ARENA_KINDS, roverArenaGoals, roverArenaScene, roverHardware, roverSkeleton, roverSolutionSketch } from './arena-task'
import type { WiringResult } from './contract'
import { roverMission } from './missions'
import type { TaskKind } from './task'
import { analyzeRoverWiring, referenceRoverCircuit, starterRoverCircuit } from './wiring'

const ref = () => analyzeRoverWiring(referenceRoverCircuit()) as WiringResult
const mission = (kind: string, seed = 12345, level: 'orta' | 'lise' = 'orta') => roverMission({ kind: kind as TaskKind, seed, level })

describe('rover → arena köprüsü', () => {
  it('pinler kablolamadan gelir', () => {
    const { hardware, sensors } = roverHardware(ref())
    expect(hardware.motors).toEqual({ left: { en: 5, in1: 7, in2: 8 }, right: { en: 6, in1: 4, in2: 2 } })
    expect(hardware.ultrasonic).toEqual({ trig: 12, echo: 11, beamDeg: 30, servo: 9 })
    expect(hardware.lineSensors?.map((l) => [l.pin, l.kind])).toEqual([[0, 'analog'], [1, 'analog']])
    expect(hardware.lineDigital).toEqual([14, 15])
    expect(hardware.buzzer).toBe(10)
    expect(hardware.colorSensor).toEqual({ x: 0.04, y: 0 })
    expect(hardware.ldrs).toEqual({ left: 2, right: 3 })
    expect(sensors).toEqual({ line: true, ultrasonic: true, bumpers: true, imu: true, color: true, ldr: true })
  })

  it('kablosuz devrede sensör yok, motorlar ölü pine bağlı', () => {
    const { hardware, sensors } = roverHardware(analyzeRoverWiring(starterRoverCircuit()) as WiringResult)
    expect(sensors).toEqual({ line: false, ultrasonic: false, bumpers: false, imu: false, color: false, ldr: false })
    expect(hardware.colorSensor).toBeUndefined()
    expect(hardware.ldrs).toBeUndefined()
    expect(hardware.motors!.left.en).toBe(hardware.motors!.right.en)
    expect(hardware.ultrasonic).toBeUndefined()
  })

  it('iskelet: pinler ve hazır fonksiyonlar var, çözüm yok', () => {
    for (const kind of ARENA_KINDS) {
      const m = mission(kind)
      const code = roverSkeleton(m, ref().pins)
      expect(code).toContain('const int ENA = 5;')
      expect(code).toContain('void motorlar(float sol, float sag)')
      expect(code).toMatch(/Hazır fonksiyonlar: .*motorlar\(sol, sag\)/)
      expect(code).toMatch(/void loop\(\) \{\n(  \/\/ .*\n)+\}\n$/)
      expect(code).not.toMatch(/while \(/.test(roverSolutionSketch(m, ref().pins)) ? /while \(!/ : /\bxxx\b/)
    }
  })

  for (const kind of ARENA_KINDS) {
    for (const [seed, level] of [[12345, 'orta'], [987654321, 'lise'], [4242, 'orta']] as const) {
      const m = mission(kind, seed, level)
      const act = () => ({ scene: roverArenaScene(m, ref()), goals: roverArenaGoals(m), starter: () => '' })
      it.skipIf(!hasCli)(`${kind} #${seed} ${level}: çözüm derlenir ve arenada bütün hedefleri sağlar`, async () => {
        const code = roverSolutionSketch(m, ref().pins)
        const r = await compileSketch(code)
        if (!r.ok) throw new Error('çözüm derlenmedi: ' + JSON.stringify(r))
        const out = runHeadless(act() as never, r.hex, code)
        expect(out.results.filter((x) => !x.done).map((x) => x.id)).toEqual([])
      }, 300_000)
    }
    if (kind === 'kurtarma') it.skipIf(!hasCli)('kurtarma: fazla öttüren çözüm "sayı" hedefini geçemez', async () => {
      const m = mission(kind)
      const code = roverSolutionSketch(m, ref().pins).replace(/(\n\s*)(bip\(200\);)/, '$1$2$1bekle(150);$1$2')
      expect(code.match(/bip\(200\);/g)?.length).toBe(2)
      const r = await compileSketch(code)
      if (!r.ok) throw new Error('derlenmedi: ' + JSON.stringify(r))
      const out = runHeadless({ scene: roverArenaScene(m, ref()), goals: roverArenaGoals(m), starter: () => '' } as never, r.hex, code)
      expect(out.results.filter((x) => !x.done).map((x) => x.id)).toEqual(['sayi'])
    }, 300_000)
    it.skipIf(!hasCli)(`${kind}: iskelet derlenir ve hedefleri sağlamaz`, async () => {
      const m = mission(kind)
      const code = roverSkeleton(m, ref().pins)
      const r = await compileSketch(code)
      if (!r.ok) throw new Error('iskelet derlenmedi: ' + JSON.stringify(r))
      const out = runHeadless({ scene: roverArenaScene(m, ref()), goals: roverArenaGoals(m), starter: () => '', runSeconds: 5 } as never, r.hex, code)
      expect(out.results.every((x) => x.done)).toBe(false)
    }, 120_000)
  }
})
