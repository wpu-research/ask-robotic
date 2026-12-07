// TEKNOFEST parkurları: Lise döner kanat hakemi/puan, Avcı kilit kuralları, Şampiyona turları, Sürü QR görevi.
import { describe, expect, it } from 'vitest'
import { gateCross } from '../sim/course'
import { DEG } from '../physics'
import {
  AVCI_RULES, AvciMission, GnssFeed, HIT_AREA, LockTracker, checkFrame, idealLockBox, scoreAvci, targetScreenBox, targetState, worldToScreen, defaultCam, type Box,
} from './avci'
import { AREAS, G1_GRAPH_MAX, HOME, MACX_SWARM_PY, QR_GRAPH, SWARM_RULES, SwarmSim, qrCommands, slotOffset } from './swarm'
import {
  FIELD_E, FIELD_N, LISE_DEFAULTS, LISE_RULES, LiseReferee, POLE1, POLE2, SCAN_E, SCAN_N, autonomyC, classifyCrossing, expectedSequence, payloadLanding, placeTargets, resolveDrop, scoreG1, scoreG2,
} from './lise'
import { CHAMP_COURSES, RaceReferee, bestConsecutive, champEligibility, compareRuns } from './sampiyona'
import { defaultsOf } from './common'
import { LISE_PARAMS } from './lise'
import { AVCI_PARAMS } from './avci'
import { SWARM_PARAMS } from './swarm'
import { CHAMP_PARAMS } from './sampiyona'
import type { V3 } from './common'

// ----------------------------------------------------------------------------- Lise
describe('Lise parkuru ölçüleri', () => {
  it('şartname ölçüleri birebir', () => {
    expect(LISE_RULES.fieldWidthE).toBe(200); expect(LISE_RULES.fieldLengthN).toBe(300); expect(POLE2[0] - POLE1[0]).toBe(150)
    expect(FIELD_E[1] - FIELD_E[0]).toBe(200); expect(FIELD_N[1] - FIELD_N[0]).toBe(300)
    expect(SCAN_E[1] - SCAN_E[0]).toBe(30); expect(SCAN_N[1] - SCAN_N[0]).toBe(100)
    expect(LISE_RULES.time1S).toBe(300); expect(LISE_RULES.laps).toBe(2)
  })
  it('tarama alanı direkler arasında', () => {
    expect(SCAN_N[0]).toBeGreaterThan(POLE1[0]); expect(SCAN_N[1]).toBeLessThan(POLE2[0])
  })
  it('beklenen dizi: OUT2, [X, OUT1, X, OUT2] × 2', () => {
    expect(expectedSequence()).toEqual(['OUT2', 'X', 'OUT1', 'X', 'OUT2', 'X', 'OUT1', 'X', 'OUT2'])
    expect(classifyCrossing(10)).toBe('OUT1'); expect(classifyCrossing(100)).toBe('X'); expect(classifyCrossing(250)).toBe('OUT2')
  })
})

/** Sekiz çizen yol: kesişim iki direğin ortasında (M); her halka bir direği dışarıdan (kuzey/güney uçta) dolanır. */
function figureEight(laps: number): V3[] {
  const n1 = POLE1[0], n2 = POLE2[0], M = (n1 + n2) / 2, R = 20, A = -20
  const pts: V3[] = [[0, 0, A], [n1, 15, A], [n2 - 10, 15, A], [n2 + R, 12, A], [n2 + R, -12, A]] // Direk 2 dışarıdan (OUT2)
  for (let l = 0; l < laps; l++) {
    pts.push([n2 - 10, -15, A], [M, 0, A], [n1 + 10, 15, A]) // X
    pts.push([n1 - R, 12, A], [n1 - R, -12, A]) // OUT1
    pts.push([n1 + 10, -15, A], [M, 0, A], [n2 - 10, 15, A]) // X
    pts.push([n2 + R, 12, A], [n2 + R, -12, A]) // OUT2
  }
  return pts
}
function runRef(path: V3[], task: 1 | 2 = 1) {
  const ref = new LiseReferee(task), evs: string[] = []
  let t = 0
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], steps = 200
    for (let s = 0; s < steps; s++) {
      const p0: V3 = [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps, a[2] + ((b[2] - a[2]) * s) / steps]
      const p1: V3 = [a[0] + ((b[0] - a[0]) * (s + 1)) / steps, a[1] + ((b[1] - a[1]) * (s + 1)) / steps, a[2] + ((b[2] - a[2]) * (s + 1)) / steps]
      t += 0.02
      evs.push(...ref.step(p0, p1, t))
    }
  }
  return { ref, evs }
}

describe('Lise hakemi (∞ kontrolü)', () => {
  it('iki tur sekiz + başlangıç çizgisi: bitiş', () => {
    const path = figureEight(2)
    path.push([60, 0, -20], [-5, 0, -10], [-6, 0, -2])
    const { ref, evs } = runRef(path)
    expect(evs).toContain('pole2')
    expect(ref.idx).toBe(9)
    expect(ref.lapsDone).toBe(2)
    expect(ref.insideCount).toBe(0)
    expect(ref.finished).toBe(true)
  })
  it('çizgiyi erken geçmek bitiş sayılmaz (dizi tamamlanmadan)', () => {
    const { ref } = runRef([[10, 5, -10], [-5, 5, -10]])
    expect(ref.finished).toBe(false)
  })
  it('direği içeriden almak −10; ikincisi geçersiz', () => {
    const n1 = POLE1[0], n2 = POLE2[0], mid = (n1 + n2) / 2
    const base = figureEight(0)
    // dış turdan sonra Direk 2'nin yakınında geri dönüp iki direk arası iki kez geç (içeriden alma)
    const inside: V3[] = [...base, [n2 - 10, -15, -20], [mid, 0, -20], [n1 + 10, 15, -20], [n1 + 10, -15, -20], [n1 + 10, 15, -20], [n1 + 10, -15, -20]]
    const { ref, evs } = runRef(inside)
    expect(evs).toContain('inside')
    expect(ref.penalty).toBeGreaterThanOrEqual(LISE_RULES.insidePenalty)
    expect(ref.insideCount).toBe(2); expect(evs).toContain('invalid'); expect(ref.invalid).toBe(true)
  })
  it('direk çarpışması', () => {
    const ref = new LiseReferee()
    expect(ref.step([POLE2[0] - 1, 0.1, -3], [POLE2[0] + 1, 0.1, -3], 5)).toEqual(['crash-pole'])
    const ref2 = new LiseReferee()
    expect(ref2.step([POLE2[0] - 1, 0.5, -LISE_DEFAULTS.poleHeightM - 3], [POLE2[0] + 1, 0.5, -LISE_DEFAULTS.poleHeightM - 3], 5)).not.toContain('crash-pole')
  })
  it('alan dışı ve 120 m üstü; 5 dk limiti', () => {
    expect(new LiseReferee().step([0, 0, -10], [0, 150, -10], 1)).toEqual(['crash-bounds'])
    expect(new LiseReferee().step([0, 0, -100], [0, 0, -130], 1)).toEqual(['crash-bounds'])
    const r = new LiseReferee(1)
    expect(r.step([0, 1, -10], [0, 2, -10], 301)).toEqual(['timeout']); expect(r.timedOut).toBe(true)
    expect(new LiseReferee(2).step([0, 1, -10], [0, 2, -10], 301)).toEqual([])
  })
  it('bitişten sonra iki direk arasına iniş', () => {
    const ref = new LiseReferee(); ref.finished = true
    expect(ref.touchdown([100, 3, 0])).toBe('landed')
    const ref2 = new LiseReferee(); ref2.finished = true
    expect(ref2.touchdown([10, 3, 0])).toBe('crash-ground-zone')
  })
})

describe('Lise Görev 2: hedefler ve yük', () => {
  it('aynı tohum aynı yerleşim; hedefler 30×100 alanda ve çakışmaz', () => {
    const a = placeTargets(42), b = placeTargets(42), c = placeTargets(43)
    expect(a).toEqual(b); expect(c).not.toEqual(a)
    for (const cat of ['lise', 'uluslararasi'] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const ts = placeTargets(seed, cat)
        for (const t of ts) {
          expect(t.center[0] - t.radius).toBeGreaterThanOrEqual(SCAN_N[0]); expect(t.center[0] + t.radius).toBeLessThanOrEqual(SCAN_N[1])
          expect(t.center[1] - t.radius).toBeGreaterThanOrEqual(SCAN_E[0]); expect(t.center[1] + t.radius).toBeLessThanOrEqual(SCAN_E[1])
        }
        for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
          expect(Math.hypot(ts[i].center[0] - ts[j].center[0], ts[i].center[1] - ts[j].center[1])).toBeGreaterThan(ts[i].radius + ts[j].radius)
        }
      }
    }
  })
  it('hedef şekilleri: lise 2×2 mavi + 1×1 kırmızı kare; uluslararası altıgen a=2 + üçgen a=1 + 2 sabit kanat', () => {
    const l = placeTargets(1, 'lise')
    expect(l.map((t) => [t.kind, t.size, t.payload])).toEqual([['blue-square', 2, 'red'], ['red-square', 1, 'blue']])
    const u = placeTargets(1, 'uluslararasi')
    expect(u.map((t) => t.kind)).toEqual(['blue-hex', 'red-tri', 'decoy-4', 'decoy-2'])
    expect(u.filter((t) => t.payload).length).toBe(2)
  })
  it('yük balistik düşer: yatay hız korunur, mesafe merkezden ölçülür', () => {
    const r = payloadLanding([100, 0, -20], [10, 0, 0])
    expect(r.fallS).toBeCloseTo(Math.sqrt(40 / 9.80665), 3)
    expect(r.n).toBeCloseTo(100 + 10 * r.fallS, 6)
    const ts = placeTargets(5)
    const blue = ts[0]
    const d = resolveDrop(ts, 'red', [blue.center[0], blue.center[1], -0.01], [0, 0, 0])!
    expect(d.target.id).toBe('A'); expect(d.distance).toBeLessThan(0.01)
  })
})

describe('Lise puanı', () => {
  it('c katsayısı', () => {
    expect(autonomyC('full', 'lise')).toBe(1); expect(autonomyC('manual-takeoff-landing', 'lise')).toBe(0.7)
    expect(autonomyC('manual', 'lise')).toBe(0.5); expect(autonomyC('manual', 'uluslararasi')).toBe(0)
  })
  it('G1 en çok 30; c ile ölçeklenir; ceza düşer', () => {
    expect(scoreG1({ c: 1, flightS: 100, refFlightS: 100 }).total).toBeCloseTo(30)
    expect(scoreG1({ c: 0.5, flightS: 100, refFlightS: 100 }).total).toBeCloseTo(15)
    expect(scoreG1({ c: 1, flightS: 200, refFlightS: 100 }).total).toBeCloseTo(24)
    expect(scoreG1({ c: 1, flightS: 100, refFlightS: 100, penalty: 10 }).total).toBeCloseTo(20)
    expect(scoreG1({ c: 1, flightS: 100, refFlightS: 100, team: { vol: 2, tHaz: 1, w0: 1 } }).total).toBeCloseTo(27)
  })
  it('G2: 10 m üstü sıfır; en çok 60 (+20 uluslararası)', () => {
    const full = scoreG2({ c: 1, flightS: 100, refFlightS: 100, d1: 0.5, d2: 0.5 })
    expect(full.total).toBeCloseTo(60)
    expect(scoreG2({ c: 1, flightS: 100, refFlightS: 100, d1: 11, d2: 0.5 }).parts.find((x) => x.id === 'd1')!.points).toBe(0)
    expect(scoreG2({ c: 1, flightS: 100, refFlightS: 100, d1: 1, d2: 1 }).parts.find((x) => x.id === 'd1')!.points).toBeCloseTo(5)
    expect(scoreG2({ c: 1, flightS: 100, refFlightS: 100, d1: 0.5, d2: 0.5, pickPlace: 2 }).total).toBeCloseTo(80)
  })
})

// ----------------------------------------------------------------------------- Avcı
describe('Avcı: kilit kuralları (saf)', () => {
  const box = (cx: number, cy: number, w: number, h: number): Box => ({ x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 })
  it('vuruş alanı %50 × %80', () => {
    expect(HIT_AREA.x0).toBeCloseTo(0.25); expect(HIT_AREA.x1).toBeCloseTo(0.75); expect(HIT_AREA.y0).toBeCloseTo(0.1); expect(HIT_AREA.y1).toBeCloseTo(0.9)
  })
  it('hedef ortada ve yeterince büyük: geçerli; kenarda geçersiz', () => {
    const t = box(0.5, 0.5, 0.1, 0.05)
    expect(checkFrame(t, idealLockBox(t)).valid).toBe(true)
    const e = box(0.85, 0.5, 0.1, 0.05)
    const c = checkFrame(e, idealLockBox(e))
    expect(c.inHitArea).toBe(false); expect(c.valid).toBe(false)
    const v = box(0.5, 0.95, 0.1, 0.05)
    expect(checkFrame(v, idealLockBox(v)).inHitArea).toBe(false)
  })
  it('kaplama ≥ %5', () => {
    const small = box(0.5, 0.5, 0.04, 0.02)
    expect(checkFrame(small, idealLockBox(small)).coverageOk).toBe(false)
    const ok = box(0.5, 0.5, 0.05, 0.02)
    expect(checkFrame(ok, idealLockBox(ok)).coverageOk).toBe(true)
    expect(checkFrame(ok, idealLockBox(ok), 'area').coverageOk).toBe(false)
  })
  it('kilit kutusu hedefin ≥ %90\'ını içermeli', () => {
    const t = box(0.5, 0.5, 0.1, 0.05)
    expect(checkFrame(t, { ...box(0.5, 0.5, 0.1, 0.05), color: '#FF0000' }).valid).toBe(true)
    expect(checkFrame(t, box(0.5, 0.5, 0.08, 0.05)).containOk).toBe(false) // %80
    expect(checkFrame(t, box(0.5, 0.5, 0.0905, 0.05)).containOk).toBe(true) // ≥%90
  })
  it('kutu merkezi hedef merkezinden yarım kutudan fazla sapamaz', () => {
    const t = box(0.5, 0.5, 0.1, 0.05)
    const big = box(0.5 + 0.06, 0.5, 0.2, 0.2) // merkez farkı 0,06 ≤ 0,1: tamam
    expect(checkFrame(t, big).centerOk).toBe(true)
    const off = box(0.5 + 0.12, 0.5, 0.2, 0.2) // 0,12 > 0,1
    expect(checkFrame(t, off).centerOk).toBe(false)
  })
  it('kutu rengi kırmızı ve ≤ 3 piksel', () => {
    const t = box(0.5, 0.5, 0.1, 0.05)
    expect(checkFrame(t, { ...idealLockBox(t), borderPx: 4 }).styleOk).toBe(false)
    expect(checkFrame(t, { ...idealLockBox(t), color: '#00FF00' }).styleOk).toBe(false)
    expect(checkFrame(t, { ...idealLockBox(t), borderPx: 3, color: '#ff0000' }).styleOk).toBe(true)
  })
  it('hedef yok / kilit kutusu yok', () => {
    expect(checkFrame(null, null).valid).toBe(false)
    expect(checkFrame(box(0.5, 0.5, 0.1, 0.05), null).valid).toBe(false)
  })
})

describe('Avcı: kilit sayacı (10 s pencerede 5 s, %5 kare toleransı)', () => {
  const run = (pattern: (i: number) => boolean, frames: number, tr = new LockTracker(0.1)) => { for (let i = 0; i < frames; i++) tr.push(pattern(i)); return tr }
  it('5 s geçerli → kilit; 4,9 s → yok', () => {
    expect(run(() => true, 49).achievedAt).toBeNull()
    expect(run(() => true, 50).achievedAt).toBeCloseTo(5, 5)
  })
  it('kesintili: pencerede toplam 5 s yeter (ardışık olmak gerekmez)', () => {
    const tr = run((i) => i % 2 === 0, 100) // 10 s pencerede 5 s
    expect(tr.achievedAt).not.toBeNull()
  })
  it('pencere kayar: eski geçerli kareler 10 s sonra düşer', () => {
    const tr = new LockTracker(0.1)
    for (let i = 0; i < 40; i++) tr.push(true) // 4 s
    for (let i = 0; i < 100; i++) tr.push(false)
    expect(tr.achievedAt).toBeNull()
    expect(tr.validSeconds).toBeLessThan(1)
  })
  it('%5 tek kare kaybı geçerli sayılır, fazlası sayılmaz', () => {
    // 10 s pencere = 100 kare; tolerans 5 kare. 47 geçerli kare + 5 tek kare boşluk → 52 ≥ 50
    const tr = new LockTracker(0.1)
    let k = 0
    for (let i = 0; i < 5; i++) { for (let j = 0; j < 9; j++) { tr.push(true); k++ } tr.push(false); k++ }
    for (let j = 0; j < 3; j++) { tr.push(true); k++ }
    expect(tr.validSeconds).toBeCloseTo(4.8 + 0.5 - 0.3 + 0.3 - 0.3 + 0.3 - 0.3 + 0.3, 1) // geçerli 48 + köprü 5 = 53 kare ≈ 5,3 s
    expect(tr.achievedAt).not.toBeNull()
    // köprü sınırı: 10 tek kare kaybı, yalnız 5'i sayılır
    const t2 = new LockTracker(0.1)
    for (let i = 0; i < 10; i++) { t2.push(true); t2.push(false) } // 10 geçerli, 10 boşluk (sondaki hariç 9 köprü)
    expect(t2.validSeconds).toBeCloseTo((10 + 5) * 0.1, 5)
  })
  it('hatalı kilit: geçersiz karede kilit ilanı', () => {
    const tr = new LockTracker(0.1)
    tr.push(false, true); tr.push(false, true) // aynı ilanda tek kez
    tr.push(false, false); tr.push(true, true)
    expect(tr.falseLocks).toBe(1)
    tr.push(false, false); tr.push(false, true)
    expect(tr.falseLocks).toBe(2)
  })
})

describe('Avcı: puan', () => {
  it('400/500/50/300 ve cezalar', () => {
    expect(scoreAvci({ lockAchieved: true, hit: true, cruiseDone: true, hitTimeS: 100, falseLocks: 0, boundsViolations: 0, refTimeS: 100 }).total).toBe(1250)
    expect(scoreAvci({ lockAchieved: true, hit: false, cruiseDone: true, hitTimeS: null, falseLocks: 0, boundsViolations: 0 }).total).toBe(450)
    expect(scoreAvci({ lockAchieved: false, hit: true, cruiseDone: true, hitTimeS: 10, falseLocks: 0, boundsViolations: 0 }).total).toBe(50) // kilitsiz vuruş sayılmaz
    expect(scoreAvci({ lockAchieved: true, hit: true, cruiseDone: true, hitTimeS: 200, falseLocks: 2, boundsViolations: 1, refTimeS: 100 }).total).toBe(400 + 500 + 50 + 150 - 60 - 200)
    expect(scoreAvci({ lockAchieved: false, hit: false, cruiseDone: false, hitTimeS: null, falseLocks: 3, boundsViolations: 1 }).total).toBe(0)
  })
})

describe('Avcı: kamera izdüşümü ve hedef', () => {
  const cam = defaultCam()
  it('FOV 125° yatay: ekran kenarı = ±62,5°; 25° yukarı eğik', () => {
    // hedef tam ileride (burun yönü) → kamera yukarı baktığı için ekranın altına düşer
    const s = worldToScreen([0, 0, 0], [0, 0, 0], cam, [100, 0, 0])!
    expect(s.x).toBeCloseTo(0.5, 6)
    expect(s.y).toBeGreaterThan(0.5)
    // 25° yukarıdaki nokta (kamera ekseni) tam ortada
    const up = worldToScreen([0, 0, 0], [0, 0, 0], cam, [100 * Math.cos(25 * DEG), 0, -100 * Math.sin(25 * DEG)])!
    expect(up.x).toBeCloseTo(0.5, 6); expect(up.y).toBeCloseTo(0.5, 6)
    // yatayda 62,5° sağda → x = 1
    const edge = worldToScreen([0, 0, 0], [0, 0, 0], { ...cam, tiltDeg: 0 }, [Math.cos(62.5 * DEG), Math.sin(62.5 * DEG), 0])!
    expect(edge.x).toBeCloseTo(1, 6)
    expect(worldToScreen([0, 0, 0], [0, 0, 0], cam, [-10, 0, 0])).toBeNull()
  })
  it('hedef kutusu uzaklıkla küçülür; arkadaki hedef görünmez', () => {
    const tg = { pos: [40, 0, -17] as V3, heading: Math.PI / 2 } // 25° yukarıda yaklaşık
    const near = targetScreenBox([0, 0, 0], [0, 0, 0], cam, { pos: [10, 0, -4.66], heading: Math.PI / 2 })!
    const far = targetScreenBox([0, 0, 0], [0, 0, 0], cam, { pos: [40, 0, -18.65], heading: Math.PI / 2 })!
    expect(near.x1 - near.x0).toBeGreaterThan(far.x1 - far.x0)
    expect(far.x1 - far.x0).toBeGreaterThan(0)
    expect(targetScreenBox([0, 0, 0], [0, 0, 0], cam, { pos: [-40, 0, -10], heading: 0 })).toBeNull()
    expect(tg.pos[0]).toBe(40)
  })
  it('hedef rotası: daire sabit yarıçap ve hız; sekiz kapalı', () => {
    for (const route of ['circle', 'eight'] as const) {
      const cfg = { route, radiusM: 60, speedMs: 8, altM: 40 }
      const a = targetState(0, cfg), per = 2 * Math.PI * 60 / 8, b = targetState(per, cfg)
      expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])).toBeLessThan(1e-6)
      expect(-a.pos[2]).toBe(40)
    }
    const c = targetState(13, { route: 'circle', radiusM: 60, speedMs: 8, altM: 40 })
    expect(Math.hypot(c.pos[0], c.pos[1])).toBeCloseTo(60, 6); expect(Math.hypot(c.vel[0], c.vel[1])).toBeCloseTo(8, 3)
  })
})

describe('Avcı: bozuk GNSS', () => {
  const truth = (t: number) => targetState(t).pos
  it('tohumlu: aynı tohum aynı akış, farklı tohum farklı', () => {
    const a = new GnssFeed(7), b = new GnssFeed(7), c = new GnssFeed(8)
    const s = (f: GnssFeed) => Array.from({ length: 300 }, (_, i) => f.read(i * 0.5, truth))
    expect(s(a)).toEqual(s(b)); expect(s(a)).not.toEqual(s(c))
  })
  it('kayıp, sıçrama ve gürültü içerir', () => {
    const f = new GnssFeed(3)
    const rs = Array.from({ length: 1200 }, (_, i) => f.read(i * 0.5, truth))
    expect(rs.some((r) => !r.fix)).toBe(true)
    expect(rs.filter((r) => r.fix).some((r) => r.err! > 15)).toBe(true)
    expect(rs.filter((r) => r.fix).some((r) => r.err! < 8)).toBe(true)
    for (const r of rs) if (!r.fix) { expect(r.pos).toBeNull() }
  })
  it('zamanın saf fonksiyonu: çağrı sırası fark etmez', () => {
    const f = new GnssFeed(5), x = f.read(42.1, truth), y = f.read(10, truth), z = f.read(42.1, truth)
    expect(z).toEqual(x); expect(y).toBeDefined()
  })
})

describe('Avcı: elle uçuş görevi', () => {
  it('hedefin tam arkasından 6 m yaklaşan ideal pilot: kilit, sonra vuruş', () => {
    const m = new AvciMission(1)
    const evs: string[] = []
    let t = 0
    const dt = 0.01
    // hedefi yakından izle: konum = hedefin 6 m gerisi ve 1,5 m yukarısı, burun hedefe, yunuslama kamera eğimini dengeler
    while (t < 60 && !m.hit) {
      const tg = targetState(t, m.cfg)
      const back = 6
      const pos: V3 = [tg.pos[0] - back * Math.cos(tg.heading), tg.pos[1] - back * Math.sin(tg.heading), tg.pos[2] + 0.5]
      // kamera 25° yukarı baktığından, hedefi vuruş alanında tutmak için burnu ~25° aşağı yatır: θ = −25°
      const att: V3 = [0, -25 * DEG, tg.heading]
      evs.push(...m.step({ pos, att, time: t, dt }))
      t += dt
    }
    expect(evs).toContain('cruise'); expect(evs).toContain('lock')
    expect(m.lockAchieved).toBe(true)
    expect(m.lockSeconds).toBeGreaterThanOrEqual(5 - 0.1)
    // şimdi vur
    const tg = targetState(t, m.cfg)
    const evs2 = m.step({ pos: [tg.pos[0] + 0.3, tg.pos[1], tg.pos[2]], att: [0, 0, 0], time: t, dt })
    expect(evs2).toContain('hit'); expect(m.hit).toBe(true)
    expect(m.score().total).toBeGreaterThanOrEqual(950)
  })
  it('kilitsiz çarpışma: crash-target; sınır dışı −200 (bölüm başına bir kez)', () => {
    const m = new AvciMission(1)
    const tg = targetState(0, m.cfg)
    expect(m.step({ pos: [tg.pos[0], tg.pos[1], tg.pos[2]], att: [0, 0, 0], time: 0, dt: 0.01 })).toContain('crash-target')
    const m2 = new AvciMission(1)
    expect(m2.step({ pos: [250, 0, -40], att: [0, 0, 0], time: 1, dt: 0.01 })).toContain('bounds')
    expect(m2.step({ pos: [251, 0, -40], att: [0, 0, 0], time: 1.01, dt: 0.01 })).not.toContain('bounds')
    expect(m2.boundsViolations).toBe(1)
    m2.step({ pos: [0, 0, -40], att: [0, 0, 0], time: 1.02, dt: 0.01 })
    m2.step({ pos: [0, 250, -40], att: [0, 0, 0], time: 1.03, dt: 0.01 })
    expect(m2.boundsViolations).toBe(2)
  })
  it('10 dk görev süresi', () => {
    const m = new AvciMission(1)
    expect(m.step({ pos: [-100, 0, -40], att: [0, 0, 0], time: AVCI_RULES.missionS + 1, dt: 0.01 })).toEqual(['timeout'])
  })
})

// ----------------------------------------------------------------------------- Şampiyona
describe('Drone Şampiyonası', () => {
  it('3 temsili parkur; kapı iç açıklığı 1,5 m', () => {
    expect(CHAMP_COURSES.length).toBe(3)
    for (const c of CHAMP_COURSES) for (const g of c.gates) { expect(g.half * 2).toBeCloseTo(1.5); expect(g.pos[2]).toBeLessThan(0) }
  })
  /** Kapıları sırayla, ortalarından geçen yoğun yol. */
  function lapPath(gates: ReturnType<typeof gatesOf>, skip: number[] = []): V3[] {
    const pts: V3[] = []
    for (let i = 0; i < gates.length; i++) {
      if (skip.includes(i)) continue
      const g = gates[i], nN = Math.cos(g.yaw), nE = Math.sin(g.yaw)
      pts.push([g.pos[0] - 2 * nN, g.pos[1] - 2 * nE, g.pos[2]], [g.pos[0] + 2 * nN, g.pos[1] + 2 * nE, g.pos[2]])
    }
    return pts
  }
  const gatesOf = (i: number) => CHAMP_COURSES[i].gates
  function fly(gates: ReturnType<typeof gatesOf>, path: V3[], dt = 0.5) {
    const ref = new RaceReferee(gates), evs: string[] = []
    let t = 0
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1], n = 100
      for (let s = 0; s < n; s++) {
        const p0: V3 = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * s) / n) as V3, p1: V3 = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * (s + 1)) / n) as V3
        t += dt / n
        evs.push(...ref.step(p0, p1, t))
      }
    }
    return { ref, evs }
  }
  for (let c = 0; c < 3; c++) {
    it(`parkur ${c + 1}: ideal çizgi çarpmadan her kapıdan sırayla geçer, 3 tur tamamlanır`, () => {
      const gates = gatesOf(c)
      const one = lapPath(gates)
      const path = [...one, ...one, ...one, ...one] // başlangıç + 3 tur: 4 kez dolaş
      const { ref, evs } = fly(gates, path)
      expect(evs).not.toContain('hit'); expect(evs).not.toContain('skip')
      expect(ref.laps.filter((l) => l.valid).length).toBe(3)
      expect(bestConsecutive(ref.laps)).not.toBeNull()
    })
  }
  it('atlanan kapıya dönülmezse tur geçersiz; dönülürse geçerli', () => {
    const gates = gatesOf(0), one = lapPath(gates), skipped = lapPath(gates, [3])
    const a = fly(gates, [...one, ...skipped, ...one])
    expect(a.evs).toContain('skip'); expect(a.evs).toContain('lap-invalid')
    expect(a.ref.laps.map((l) => l.valid)).toEqual([true, false])
    // atlanan kapıya dönüş: kapı 3'ü atla, sonra 4'ten geri dön 3'e, sonra devam
    const g3 = gates[3], back: V3[] = [[g3.pos[0] - 2 * Math.cos(g3.yaw), g3.pos[1] - 2 * Math.sin(g3.yaw), g3.pos[2]], [g3.pos[0] + 2 * Math.cos(g3.yaw), g3.pos[1] + 2 * Math.sin(g3.yaw), g3.pos[2]]]
    const r2 = new RaceReferee(gates)
    const seq = [...one]
    const idx = lapPath(gates, [3]).length
    const path = [...skipped.slice(0, 8), ...back, ...skipped.slice(8), ...one]
    const b = fly(gates, path)
    void r2; void seq; void idx
    expect(b.evs).toContain('skip'); expect(b.evs).toContain('recover')
  })
  it('en iyi ardışık 3 tur', () => {
    const laps = [{ time: 30, valid: true }, { time: 28, valid: true }, { time: 40, valid: false }, { time: 25, valid: true }, { time: 26, valid: true }, { time: 27, valid: true }]
    expect(bestConsecutive(laps)).toBe(78)
    expect(bestConsecutive(laps.slice(0, 4))).toBeNull()
    expect(bestConsecutive([{ time: 10, valid: true }, { time: 11, valid: true }, { time: 12, valid: true }, { time: 9, valid: true }])).toBe(32)
  })
  it('eşitlikte tur sayısı, kapı sayısı, sıradaki kapıya yakınlık', () => {
    const base = { best3: 90, laps: 3, gates: 30, nextGateDist: 5 }
    expect(compareRuns({ ...base, best3: 89 }, base)).toBeLessThan(0)
    expect(compareRuns({ ...base, laps: 4 }, base)).toBeLessThan(0)
    expect(compareRuns({ ...base, gates: 31 }, base)).toBeLessThan(0)
    expect(compareRuns({ ...base, nextGateDist: 3 }, base)).toBeLessThan(0)
    expect(compareRuns({ ...base, best3: null }, base)).toBeGreaterThan(0)
    expect(compareRuns(base, { ...base })).toBe(0)
  })
  it('kapı çerçevesine çarpma: hit', () => {
    const g = gatesOf(0)[0]
    const ref = new RaceReferee(gatesOf(0))
    const nN = Math.cos(g.yaw), nE = Math.sin(g.yaw), rN = -nE, rE = nN
    const off = g.half + 0.05 // çerçeve üstü
    expect(ref.step([g.pos[0] - nN, g.pos[1] - nE + rE * off * 0 + 0, g.pos[2]].map((v, i) => (i === 0 ? v + rN * off : i === 1 ? v + rE * off : v)) as V3,
      [g.pos[0] + nN + rN * off, g.pos[1] + nE + rE * off, g.pos[2]], 1)).toEqual(['hit'])
    expect(gateCross(g, [g.pos[0] - nN, g.pos[1] - nE, g.pos[2]], [g.pos[0] + nN, g.pos[1] + nE, g.pos[2]])).toBe('pass')
  })
  it('araç uygunluğu: 180–250 mm, ≤5,5", ≤6S', () => {
    expect(champEligibility({ wheelbaseMm: 225, propInch: 5, cells: 6 }).ok).toBe(true)
    expect(champEligibility({ wheelbaseMm: 260, propInch: 5, cells: 4 }).wheelbaseOk).toBe(false)
    expect(champEligibility({ wheelbaseMm: 142, propInch: 3, cells: 4 }).wheelbaseOk).toBe(false)
    expect(champEligibility({ wheelbaseMm: 250, propInch: 6, cells: 4 }).propOk).toBe(false)
    expect(champEligibility({ wheelbaseMm: 180, propInch: 5.5, cells: 7 }).cellsOk).toBe(false)
  })
})

// ----------------------------------------------------------------------------- Sürü
describe('Sürü İHA', () => {
  it('formasyon geometrisi: 5 m aralık', () => {
    for (const f of ['line', 'arrow', 'v'] as const) {
      const s = [0, 1, 2].map((k) => slotOffset(f, k, 3))
      const d = (a: number, b: number) => Math.hypot(s[a][0] - s[b][0], s[a][1] - s[b][1])
      if (f === 'line') { expect(d(0, 1)).toBeCloseTo(5); expect(d(1, 2)).toBeCloseTo(5) }
      else { expect(d(0, 1)).toBeCloseTo(5); expect(d(0, 2)).toBeCloseTo(5) }
    }
  })
  it('başlangıç: 3 İHA, 15 m, 5 m aralık; 3\'ten az reddedilir', () => {
    const s = new SwarmSim()
    expect(s.drones.length).toBe(3)
    for (const d of s.drones) expect(d.pos[2]).toBe(15)
    expect(() => new SwarmSim(2)).toThrow()
  })
  it('QR grafı: Tablo 5 ağırlıkları, tavan 250 = G1 250 (manevra dahil); 2 birey çıkarma (30) + 2 ekleme (20)', () => {
    const s = new SwarmSim()
    expect(s.score().parts.reduce((a, x) => a + x.max, 0)).toBe(G1_GRAPH_MAX)
    expect(G1_GRAPH_MAX).toBeLessThanOrEqual(SWARM_RULES.pointsG1)
    expect([SWARM_RULES.formationPoints, SWARM_RULES.rotationPoints, SWARM_RULES.navigationPoints, SWARM_RULES.maneuverPoints, SWARM_RULES.altitudePoints]).toEqual([15, 5, 5, 15, 5])
    expect(SWARM_RULES.landTolM).toBe(2.5)
    expect(Object.values(QR_GRAPH).filter((q) => q.cmd.detach).length).toBe(2)
    for (const q of Object.values(QR_GRAPH)) { if (q.cmd.altitude) { expect(q.cmd.altitude).toBeGreaterThanOrEqual(5); expect(q.cmd.altitude).toBeLessThanOrEqual(30) } }
  })
  it('hareket: formasyon her noktaya giderken döner, İHA\'lar yönelir; çarpışma/ihlal yok', () => {
    const s = new SwarmSim()
    expect(s.goto(0, 30)).toBe(true)
    expect(Math.hypot(s.cx, s.cy - 30)).toBeLessThan(0.5)
    expect(s.slotError()).toBeLessThan(1)
    expect(s.psi).toBeCloseTo(0, 1) // kuzey
    expect(s.goto(40, 60)).toBe(true)
    expect((s.psi * 180) / Math.PI).toBeCloseTo((Math.atan2(40, 30) * 180) / Math.PI, 0)
    expect(s.collisions).toBe(0); expect(s.altViolations).toBe(0)
  })
  /** Tam görev (öğrenci çözümü). */
  function solve(s: SwarmSim, opt: { skipQr3?: boolean; wrongColor?: boolean; lowAlt?: boolean } = {}) {
    let id = 1
    while (id !== 0) {
      const q = QR_GRAPH[id]
      s.goto(q.pos[0], q.pos[1])
      const cmd = s.readQr()
      if (!cmd) throw new Error('QR okunamadı')
      s.showQr()
      if (cmd.formation) s.setFormation(cmd.formation, cmd.spacing)
      if (cmd.maneuver) s.setManeuver(cmd.maneuver.pitch, cmd.maneuver.roll)
      if (cmd.altitude !== undefined) s.setAltitude(opt.lowAlt && cmd.id === 2 ? 8 : cmd.altitude)
      if (cmd.detach) s.detach(cmd.detach.drone, opt.wrongColor ? (cmd.detach.color === 'red' ? 'blue' : 'red') : cmd.detach.color)
      if (cmd.attach) { const a = AREAS[s.drones[cmd.attach.drone - 1].area!]; void a; s.attach(cmd.attach.drone) }
      id = cmd.next
    }
    s.goto(HOME[0], HOME[1])
    s.finish()
  }
  it('mükemmel çözüm: grafın tavanı (250), ceza yok', () => {
    const s = new SwarmSim()
    solve(s)
    const sc = s.score()
    expect(s.collisions).toBe(0); expect(s.altViolations).toBe(0)
    expect(sc.total).toBe(G1_GRAPH_MAX); expect(G1_GRAPH_MAX).toBe(250)
    expect(sc.penalty).toBe(0)
    expect(s.t).toBeLessThan(600)
  })
  it('yanlış renkli alan: birey çıkarma puanı yok', () => {
    const s = new SwarmSim()
    try { solve(s, { wrongColor: true }) } catch { /* attach sonrası durum bozulabilir */ }
    const sc = s.score()
    expect(sc.parts.find((p) => p.id === 'qr2:detach')!.points).toBe(0)
    expect(sc.total).toBeLessThan(G1_GRAPH_MAX)
  })
  it('10 m altı irtifa komutu −20 (bir olay için bir kez)', () => {
    const s = new SwarmSim()
    s.goto(0, 30); s.readQr()
    s.setAltitude(8)
    expect(s.altViolations).toBeGreaterThanOrEqual(1)
    const n = s.altViolations
    s.wait(5)
    expect(s.altViolations).toBe(n)
    expect(s.score().penalty).toBe(n * 20)
    expect(() => s.setAltitude(3)).toThrow(); expect(() => s.setAltitude(31)).toThrow()
  })
  it('iki İHA çakışırsa −20', () => {
    const s = new SwarmSim()
    s.drones[1].pos = [...s.drones[0].pos]
    s.tick()
    expect(s.collisions).toBeGreaterThanOrEqual(1)
    expect(s.score().penalty).toBeGreaterThanOrEqual(20)
  })
  it('QR uzaktaysa okunmaz; API dize/dizi döner; Python kaynağı API\'yi içerir', () => {
    const s = new SwarmSim()
    expect(s.readQr()).toBeNull()
    const api = s.api()
    expect(api.read_qr()).toBe('')
    expect(JSON.parse(api.qr_map() as string).length).toBe(5)
    expect(api.info()[0]).toBe(3)
    for (const fn of ['goto', 'set_formation', 'set_altitude', 'read_qr', 'detach', 'attach', 'qr_map']) expect(MACX_SWARM_PY).toContain(`def ${fn}(`)
  })
  it('ayrılan bireyin yuvası boş kalır: kalanlar yeniden dizilmez (formasyon düzeltmesi yok)', () => {
    const s = new SwarmSim()
    s.setFormation('arrow')
    const before = s.drones.map((d) => [...d.pos])
    s.detach(2, 'blue')
    s.wait(5)
    expect(Math.hypot(s.drones[2].pos[0] - before[2][0], s.drones[2].pos[1] - before[2][1])).toBeLessThan(1.5)
    expect(s.slotError()).toBeLessThan(1)
  })
  it('renkli alana iniş: merkezden 2,5 m içinde geçerli', () => {
    const s = new SwarmSim()
    s.goto(40, 60)
    expect(s.detach(3, 'red')).toBe(true)
    const a = AREAS.red
    expect(Math.hypot(s.drones[2].pos[0] - a[0], s.drones[2].pos[1] - a[1])).toBeLessThanOrEqual(SWARM_RULES.landTolM)
  })
  it('tek İHA kalacak çıkarma reddedilir; formasyonda olmayan çıkarılamaz', () => {
    const s = new SwarmSim()
    s.detach(3, 'red')
    expect(() => s.detach(3, 'blue')).toThrow()
    expect(() => s.attach(1)).toThrow()
    s.detach(2, 'blue')
    expect(() => s.detach(1, 'red')).toThrow()
  })
})

describe('Sürü İHA: şartname V2 eklemeleri', () => {
  it('QR JSON: w, komşu aralığı ve ham görev dizisi (["frm","v",8], ["mnv",0,10], ["alt",20])', () => {
    const s = new SwarmSim()
    s.goto(0, 30)
    const j = JSON.parse(s.api().read_qr() as string)
    expect(j.w).toBe(4); expect(j.spacing).toBe(8)
    expect(j.cmds).toEqual([['frm', 'v', 8], ['mnv', 0, 10], ['alt', 20]])
    expect(qrCommands(QR_GRAPH[2].cmd)).toEqual([['leav', 3, 'r']])
  })
  it('komşu aralığı QR\'daki gibi: aralık verilmezse formasyon puanı yok, verilirse tam ve gerçek mesafe 8 m', () => {
    const s = new SwarmSim()
    s.goto(0, 30); s.readQr()
    s.setFormation('v')
    expect(s.credits.has('qr1:formation')).toBe(false)
    s.setFormation('v', 8)
    expect(s.credits.has('qr1:formation')).toBe(true)
    const d = (a: number, b: number) => Math.hypot(s.drones[a].pos[0] - s.drones[b].pos[0], s.drones[a].pos[1] - s.drones[b].pos[1])
    expect(Math.abs(d(0, 1) - 8)).toBeLessThan(1)
  })
  it('pitch/roll manevrası: merkez sabit, yuvalar eğilir (−15° pitch okbaşı: arka İHA\'lar yükselir, öndeki alçalır); 15 puan', () => {
    const s = new SwarmSim()
    s.setFormation('arrow', 8)
    s.setManeuver(-15, 0)
    const z = s.drones.map((d) => d.pos[2])
    expect(z[0]).toBeLessThan(s.alt + 0.2); expect(z[0]).toBeGreaterThan(s.alt - 0.2) // lider (merkez) sabit
    expect(z[1]).toBeGreaterThan(s.alt + 0.5); expect(z[2]).toBeGreaterThan(s.alt + 0.5)
    s.setManeuver(0, 10)
    expect(Math.abs(s.drones[1].pos[2] - s.drones[2].pos[2])).toBeGreaterThan(0.5) // sol-sağ farklı irtifa
    s.goto(0, 30); s.readQr()
    s.setFormation('v', 8)
    s.setManeuver(0, 10)
    expect(s.score().parts.find((p) => p.id === 'qr1:maneuver')!.points).toBe(15)
    s.setManeuver(0, 5) // yanlış açı kredi geri almaz ama yeni kredi de vermez
    expect(() => s.setManeuver(95, 0)).toThrow()
  })
  it('eğim sonraki formasyon komutuna dek korunur; formasyon komutu eğimi sıfırlar', () => {
    const s = new SwarmSim()
    s.setFormation('v', 8); s.setManeuver(0, 10)
    s.goto(0, 20)
    expect(s.roll).toBeCloseTo((10 * Math.PI) / 180, 3)
    s.setFormation('line', 6)
    expect(s.roll).toBeCloseTo(0, 5)
  })
  it('İHA düşmesi −20; 2 İHA\'ya düşünce formasyon/manevra/rotasyon puanı biter, navigasyon/irtifa/birey sürer (Tablo 7)', () => {
    const s = new SwarmSim()
    s.goto(0, 30); s.readQr()
    expect(s.activeCount()).toBe(3)
    s.crash(2)
    expect(s.crashes).toBe(1); expect(s.activeCount()).toBe(2)
    s.setFormation('v', 8)
    expect(s.credits.has('qr1:formation')).toBe(false)
    s.setManeuver(0, 10)
    expect(s.credits.has('qr1:maneuver')).toBe(false)
    s.setAltitude(20)
    expect(s.credits.has('qr1:altitude')).toBe(true)
    s.goto(40, 60); s.readQr()
    expect(s.credits.has('qr2:read')).toBe(true); expect(s.credits.has('qr2:rotation')).toBe(false)
    expect(s.score().penalties.find((x) => x.id === 'crash')!.points).toBe(20)
    expect(() => s.detach(2, 'red')).toThrow() // düşen İHA formasyonda değil
  })
  it('planlı arıza (crashes seçeneği) belirtilen anda düşürür', () => {
    const s = new SwarmSim(3, 600, { crashes: [{ drone: 3, t: 2 }] })
    s.wait(3)
    expect(s.drones[2].state).toBe('crashed'); expect(s.crashes).toBe(1)
  })
  it('QR yer istasyonunda gösterilmezse −20 (bitişte); bağlantı QR\'dan önce kesildiyse ceza yok', () => {
    const a = new SwarmSim(); a.goto(0, 30); a.readQr(); a.finish()
    expect(a.score().penalties.some((x) => x.id === 'qr-display')).toBe(true)
    const b = new SwarmSim(); b.goto(0, 30); b.readQr(); expect(b.showQr()).toBe(true); b.finish()
    expect(b.score().penalties.some((x) => x.id === 'qr-display')).toBe(false)
    const c = new SwarmSim(3, 600, { linkCutAt: 1 }); c.goto(0, 30); c.readQr()
    expect(c.showQr()).toBe(false); c.finish()
    expect(c.score().penalties.some((x) => x.id === 'qr-display')).toBe(false)
  })
  it('yer istasyonu bağlantısı kesilmedi bildirimi −50', () => {
    const s = new SwarmSim(); s.reportLinkNotCut(); s.finish()
    expect(s.score().penalties.find((x) => x.id === 'link')!.points).toBe(50)
  })
  it('osilasyon: yuva hatası hızla yön değiştirirse ceza (1-15); normal uçuşta yok', () => {
    const ok = new SwarmSim(); ok.goto(40, 60); ok.goto(80, 30); ok.setAltitude(25); ok.setFormation('line', 6)
    expect(ok.oscPenalty).toBe(0); expect(ok.integrityPenalty).toBe(0)
    const s = new SwarmSim()
    for (let k = 0; k < 40; k++) { s.drones[0].pos = [s.cx + (k % 2 ? 1 : -1), s.cy, s.alt]; s.drones[0].vel = [0, 0, 0]; s.tick() }
    expect(s.oscPenalty).toBeGreaterThanOrEqual(1); expect(s.oscPenalty).toBeLessThanOrEqual(15)
  })
  it('formasyon bütünlüğü: bir İHA uzun süre yuvasından uzak kalırsa ceza (1-15)', () => {
    const s = new SwarmSim()
    s.drones[2].pos = [s.drones[2].pos[0] + 30, s.drones[2].pos[1], s.drones[2].pos[2]]
    s.drones[2].vel = [0, 0, 0]
    // uzak İHA yuvasına döner ama ceza için yeterince uzun kalır: kp ile yaklaşma ≥ 3 s sürer
    s.wait(6)
    expect(s.integrityPenalty).toBeGreaterThanOrEqual(1); expect(s.integrityPenalty).toBeLessThanOrEqual(15)
  })
})

// ----------------------------------------------------------------------------- parametre etiketleri
describe('varsayılan (kaynaksız) parametreler işaretli', () => {
  it('her listede hem şartname hem varsayılan var; varsayılanlar boş değil', () => {
    for (const ps of [LISE_PARAMS, AVCI_PARAMS, SWARM_PARAMS, CHAMP_PARAMS]) {
      expect(ps.some((x) => x.source === 'sartname')).toBe(true)
      expect(defaultsOf(ps).length).toBeGreaterThan(0)
      for (const x of ps) { expect(x.label.tr.length).toBeGreaterThan(2); expect(x.label.en.length).toBeGreaterThan(2) }
    }
    expect(LISE_PARAMS.find((x) => x.id === 'poleH')!.source).toBe('varsayilan')
    expect(LISE_PARAMS.find((x) => x.id === 'spacing')!.source).toBe('sartname')
    expect(CHAMP_PARAMS.find((x) => x.id === 'course')!.source).toBe('varsayilan')
  })
})

// ----------------------------------------------------------------------------- elle uçuş sarmalayıcısı
import { TkSim } from './sim'
import { NEUTRAL_STICKS } from '../sim/controller'

describe('TkSim (elle uçuş)', () => {
  const up = { ...NEUTRAL_STICKS, throttle: 0.7 }
  it('her kip kurulur; başlangıç konumu doğru', () => {
    expect(new TkSim({ mode: 'lise1' }).q.pos).toEqual([0, 0, 0])
    const a = new TkSim({ mode: 'avci' })
    expect(a.q.pos[0]).toBeLessThan(-100)
    expect(new TkSim({ mode: 'sampiyona', course: 'sekiz' }).gates.length).toBe(12)
    expect(new TkSim({ mode: 'lise2', seed: 3 }).targets.length).toBe(2)
  })
  it('kalkış: süre yalnız havalanınca işler', () => {
    const s = new TkSim({ mode: 'lise1' })
    s.advance(0.05, NEUTRAL_STICKS)
    expect(s.time).toBe(0)
    for (let i = 0; i < 20; i++) s.advance(0.05, up)
    expect(s.altitude()).toBeGreaterThan(0.5); expect(s.time).toBeGreaterThan(0)
  })
  it('sert yere çarpma sıfırlar ve çarpma sayar', () => {
    const s = new TkSim({ mode: 'sampiyona' })
    let evs: string[] = []
    for (let i = 0; i < 25; i++) evs.push(...s.advance(0.05, up)) // yüksel
    for (let i = 0; i < 200 && !evs.includes('reset'); i++) evs.push(...s.advance(0.05, { ...NEUTRAL_STICKS, throttle: 0 }))
    expect(evs).toContain('crash-ground'); expect(s.crashes).toBe(1); expect(s.altitude()).toBeLessThan(0.1)
  })
  it('Lise: Direk 2 alınmadan yük bırakılamaz', () => {
    const s = new TkSim({ mode: 'lise2' })
    expect(s.drop()).toEqual([])
    s.lise!.pole2Done = true
    for (let i = 0; i < 20; i++) s.advance(0.05, up)
    expect(s.drop()).toEqual(['drop']); expect(s.drop()).toEqual(['drop']); expect(s.drop()).toEqual([])
    expect(s.drops.length).toBe(2)
    expect(s.drops[0].payload).toBe('red'); expect(s.drops[1].payload).toBe('blue')
  })
  it('Avcı: kalkıştan sonra hedef hareket eder, GNSS okunur', () => {
    const s = new TkSim({ mode: 'avci', seed: 2 })
    for (let i = 0; i < 40; i++) s.advance(0.05, up)
    const a = s.avci!
    expect(a.target(0).pos).not.toEqual(a.target(10).pos)
    expect(a.gnssAt(5)).toBeDefined()
  })
})

// ----------------------------------------------------------------------------- garaj kuralı
import { checkCompatibility, createBuild, type Selection } from '../garaj/engine'
describe('garaj: TEKNOFEST Drone Şampiyonası uygunluğu', () => {
  const GOOD: Selection = { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' }
  const champ = (s: Selection) => checkCompatibility(s).filter((i) => i.rule === 'champ')
  it('225 mm, 5", 6S: uygun, uyarı yok', () => { expect(champ(GOOD)).toEqual([]) })
  it('7" uzun menzil (315 mm, 7"): uyarı; iki dilli', () => {
    const w = champ({ ...GOOD, frame: 'frame-7in-315', prop: 'prop-7040' })
    expect(w.length).toBe(1); expect(w[0].severity).toBe('warning')
    expect(w[0].tr).toContain('Drone Şampiyonası'); expect(w[0].en).toContain('Drone Championship')
    expect(w[0].tr).toContain('315'); expect(w[0].tr).toContain('7')
  })
  it('3" 142 mm çerçeve: eksen uzunluğu 180 mm altında', () => { expect(champ({ frame: 'frame-3in-142' })[0].tr).toContain('142') })
  it('yalnız seçilen parça denetlenir; uyarı hatayı tetiklemez; "missing" ilk kalır', () => {
    expect(champ({})).toEqual([])
    const b = createBuild({ frame: 'frame-7in-315' })
    expect(b.issues[0].rule).toBe('missing')
    expect(b.issues.some((i) => i.rule === 'champ')).toBe(true)
    expect(b.issues.filter((i) => i.rule === 'champ').every((i) => i.severity === 'warning')).toBe(true)
  })
})
