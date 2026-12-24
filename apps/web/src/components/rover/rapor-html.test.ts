import { describe, expect, it } from 'vitest'
import { lastTaskResult, reportHtml, safeReport, safeSketch } from './rapor-html'

const task = { kind: 'labirent' as const, seed: 7, level: 'orta' as const }
const res = (missionId: string, at: string, done = 1) => ({ missionId, done, total: 2, timeMs: 1500, collisions: 0, at })

describe('rover rapor html', () => {
  it('öğrenci metnini kaçırır, gömülü olmayan görseli atar', () => {
    const html = reportHtml({
      task, studentName: '<b>x</b>', en: false, results: [res('rover-labirent-7', '2026-01-01T10:00:00Z')],
      report: { v: 1, sections: { amac: '<script>alert(1)</script>' }, images: [{ id: 'a', caption: 'uzak', dataUrl: 'https://example.com/a.jpg' }, { id: 'b', caption: '"q', dataUrl: 'data:image/jpeg;base64,AAAA' }] },
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<b>x</b>')
    expect(html).not.toContain('example.com')
    expect(html).toContain('data:image/jpeg;base64,AAAA')
    expect(html).toContain('1/2')
  })
  it('.ino kodunu Yazılım bölümüne kaçırarak ekler; kod yoksa eklemez', () => {
    const base = { task, studentName: 'a', en: false, results: [], report: { v: 1 as const, sections: {}, images: [] } }
    const html = reportHtml({ ...base, sketch: 'void setup() {\n  if (a < 3 && b > 1) Serial.println("<x>");\n}' })
    expect(html).toContain('<pre class="code">void setup() {')
    expect(html).toContain('a &#60; 3 &#38;&#38; b &#62; 1')
    expect(html).not.toContain('<x>')
    expect(html.indexOf('class="code"')).toBeGreaterThan(html.indexOf('<h2>Yazılım</h2>'))
    expect(html.indexOf('class="code"')).toBeLessThan(html.indexOf('<h2>Test ve sonuçlar</h2>'))
    expect(reportHtml(base)).not.toContain('<pre')
    expect(reportHtml({ ...base, sketch: '  \n' })).not.toContain('<pre')
    expect(safeSketch({ a: 1 })).toBeNull()
  })
  it('bozuk veriyi boş rapora indirger', () => {
    expect(safeReport({ sections: { amac: 5 }, images: 'x' })).toEqual({ v: 1, sections: {}, images: [] })
  })
  it('atanan görevin son sonucunu seçer', () => {
    const r = lastTaskResult([res('rover-labirent-7', '2026-01-02T00:00:00Z', 2), res('rover-labirent-8', '2026-01-04T00:00:00Z'), res('rover-labirent', '2026-01-03T00:00:00Z')], task)
    expect(r?.done).toBe(2)
  })
})
