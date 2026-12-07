import { describe, expect, it } from 'vitest'
import { unitLab } from './unit-lab'

describe('unitLab', () => {
  it('her ünite 1-24 için bir Lab bağlantısı verir', () => {
    for (let n = 1; n <= 24; n++) expect(unitLab(n).href).toMatch(/^\/muhendislik\/drone\/(lab|seyrusefer|gorus|teknofest)/)
  })
  it('parametreler asama/gorev biçimindedir', () => {
    expect(unitLab(10).href).toBe('/muhendislik/drone/lab?asama=bloklar&gorev=ilk-kalkis')
    expect(unitLab(22).href).toContain('gorus?asama=slam')
  })
})
