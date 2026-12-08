import { describe, expect, it } from 'vitest'
import { GROUND_ALT, LAND_THROTTLE, TAKEOFF_ALT, TAKEOFF_THROTTLE, TouchSticks, stepThrottle, stickFromOffset, throttleFromStick } from './touch-sticks'
import { climbFromStick } from './controller'

describe('stickFromOffset', () => {
  it('ölü bölge içinde sıfır', () => { expect(stickFromOffset(3, -3, 60)).toEqual({ x: 0, y: 0 }) })
  it('yön: sağ +x, yukarı (ekranda dy<0) +y', () => {
    const v = stickFromOffset(60, -60, 60)
    expect(v.x).toBeGreaterThan(0); expect(v.y).toBeGreaterThan(0)
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1, 5)
  })
  it('yarıçap dışı daireye kırpılır', () => { const v = stickFromOffset(0, 500, 50); expect(v.y).toBeCloseTo(-1, 5) })
  it('geçersiz yarıçap güvenli', () => { expect(stickFromOffset(10, 10, 0)).toEqual({ x: 0, y: 0 }) })
  it('ölü bölge sonrası süreklidir (0..1)', () => {
    const a = stickFromOffset(0, -7, 50).y, b = stickFromOffset(0, -30, 50).y
    expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(b).toBeLessThan(1)
  })
})

describe('gaz eşlemesi', () => {
  it('çubuk ortası irtifa sabit (Angle ölü bandı)', () => { expect(climbFromStick(throttleFromStick(0))).toBe(0) })
  it('yukarı tırmanır, aşağı iner', () => {
    expect(climbFromStick(throttleFromStick(1))).toBeGreaterThan(0)
    expect(climbFromStick(throttleFromStick(-1))).toBeLessThanOrEqual(0)
    expect(throttleFromStick(-1)).toBe(0)
  })
  it('bırakılınca havada askı, yerde sıfır', () => {
    expect(stepThrottle('hover', null, 1).throttle).toBe(0.5)
    expect(stepThrottle('idle', null, 0).throttle).toBe(0)
    expect(stepThrottle('hover', null, 0.05)).toEqual({ throttle: 0, phase: 'idle' })
  })
  it('Kalk: yüksel, hedefte askıya geç', () => {
    expect(stepThrottle('takeoff', null, 0.2)).toEqual({ throttle: TAKEOFF_THROTTLE, phase: 'takeoff' })
    expect(stepThrottle('takeoff', null, TAKEOFF_ALT)).toEqual({ throttle: 0.5, phase: 'hover' })
    expect(climbFromStick(TAKEOFF_THROTTLE)).toBeGreaterThan(0.5)
  })
  it('İn: alçal, yere değince dur', () => {
    expect(stepThrottle('land', null, 1)).toEqual({ throttle: LAND_THROTTLE, phase: 'land' })
    expect(climbFromStick(LAND_THROTTLE)).toBeLessThan(0)
    expect(stepThrottle('land', null, GROUND_ALT)).toEqual({ throttle: 0, phase: 'idle' })
  })
  it('çubuğa dokunmak Kalk/İn komutunu iptal eder', () => {
    expect(stepThrottle('takeoff', 0, 1).phase).toBe('hover')
    expect(stepThrottle('land', 0, 0.05).phase).toBe('idle')
  })
})

describe('TouchSticks', () => {
  it('başlangıçta pasif, nötr', () => {
    const t = new TouchSticks()
    expect(t.active).toBe(false)
    expect(t.read(0.016, { alt: 0 })).toEqual({ throttle: 0, roll: 0, pitch: 0, yaw: 0 })
  })
  it('sol çubuk gaz+sapma, sağ çubuk yunuslama+yuvarlanma', () => {
    const t = new TouchSticks()
    t.setLeft({ x: 0.5, y: 1 }); t.setRight({ x: -0.25, y: 0.75 })
    expect(t.active).toBe(true)
    expect(t.read(0.016, { alt: 0.5 })).toEqual({ throttle: 1, yaw: 0.5, roll: -0.25, pitch: 0.75 })
  })
  it('çubuklar bağımsız (çoklu dokunuş): biri bırakılınca öteki sürer', () => {
    const t = new TouchSticks()
    t.setLeft({ x: 0, y: 1 }); t.setRight({ x: 1, y: 0 })
    t.read(0.016, { alt: 1 }); t.setRight(null)
    const s = t.read(0.016, { alt: 1 })
    expect(s.roll).toBe(0); expect(s.throttle).toBe(1)
  })
  it('Kalk → askı → İn → yer', () => {
    const t = new TouchSticks()
    t.takeoff()
    expect(t.read(0.016, { alt: 0 }).throttle).toBe(TAKEOFF_THROTTLE)
    expect(t.read(0.016, { alt: 2 }).throttle).toBe(0.5); expect(t.phase).toBe('hover')
    t.land()
    expect(t.read(0.016, { alt: 1 }).throttle).toBe(LAND_THROTTLE)
    expect(t.read(0.016, { alt: 0.05 }).throttle).toBe(0)
    expect(t.active).toBe(false)
  })
  it('reset her şeyi bırakır', () => { const t = new TouchSticks(); t.setLeft({ x: 1, y: 1 }); t.takeoff(); t.reset(); expect(t.active).toBe(false) })
  it('parmak sol çubuktayken İn etkisiz kalmaz', () => {
    const t = new TouchSticks()
    t.setLeft({ x: 0, y: 0 }); t.read(0.016, { alt: 2 })
    t.land()
    expect(t.read(0.016, { alt: 2 }).throttle).toBe(LAND_THROTTLE)
    t.setLeft({ x: 0, y: 0.6 }) // çubuk belirgin oynarsa çubuk geri alır
    expect(t.read(0.016, { alt: 2 }).throttle).toBeCloseTo(0.8)
  })
})
