import { describe, expect, it } from 'vitest'
import {
  BLUE, CAM_H, CAM_W, DEFAULT_SCENE, DEFAULT_WORLD, DICT, GREEN, RED, alignPoints, castRay, clearance, deadReckon, detectMarkers, edgeMask, evaluate,
  hsvMask, iou, landmarkRms, largestBlob, lidarScan, makeDataset, makeTruth, markerCells, matchDescriptor, minRotDistance, nms, parsePyColor, pixelToWorld,
  planStep, poseErrors, pyColorObs, relax, renderDownCamera, rgbToHsv, rot90, runAvoidance, runSlam, simulateDetections, simulateLanding, sobel, toGray,
  trackError, worldToPixel, type Box,
} from './index'

describe('renk', () => {
  it('rgbToHsv temel renkler', () => {
    expect(rgbToHsv(255, 0, 0)[0]).toBeCloseTo(0)
    expect(rgbToHsv(0, 255, 0)[0]).toBeCloseTo(120)
    expect(rgbToHsv(0, 0, 255)[0]).toBeCloseTo(240)
    expect(rgbToHsv(128, 128, 128)[1]).toBe(0)
  })
  const cam = { x: -1.2, y: 0.9, z: 2, yaw: 0 } // kırmızı diskin tam üstü
  it('kırmızı hedef merkezde bulunur, mavi/yeşil ayrışır', () => {
    const img = renderDownCamera(DEFAULT_SCENE, cam)
    const b = largestBlob(hsvMask(img, RED), CAM_W, CAM_H)!
    expect(b).not.toBeNull()
    expect(Math.abs(b.cx - CAM_W / 2)).toBeLessThan(2)
    expect(Math.abs(b.cy - CAM_H / 2)).toBeLessThan(2)
    expect(trackError(b, CAM_W, CAM_H).ex).toBeCloseTo(0, 1)
    expect(largestBlob(hsvMask(img, BLUE), CAM_W, CAM_H)).toBeNull()
    expect(largestBlob(hsvMask(img, GREEN), CAM_W, CAM_H)).toBeNull()
  })
  it('hedef kameranın sağındaysa ex > 0, önündeyse ey > 0 (yaw = 0 iken ön = +x)', () => {
    const right = largestBlob(hsvMask(renderDownCamera(DEFAULT_SCENE, { x: -1.2, y: 1.7, z: 2, yaw: 0 }), RED), CAM_W, CAM_H)! // hedef güneyde = sağda
    expect(trackError(right, CAM_W, CAM_H).ex).toBeGreaterThan(0.1)
    const ahead = largestBlob(hsvMask(renderDownCamera(DEFAULT_SCENE, { x: -2, y: 0.9, z: 2, yaw: 0 }), RED), CAM_W, CAM_H)!
    expect(trackError(ahead, CAM_W, CAM_H).ey).toBeGreaterThan(0.1)
  })
  it('piksel ↔ dünya dönüşümü tutarlı', () => {
    const p = { x: 1, y: 2, z: 1.7, yaw: 0.8 }
    const w = pixelToWorld(p, 30, 40)
    const px = worldToPixel(p, w.x, w.y)
    expect(px.px).toBeCloseTo(30); expect(px.py).toBeCloseTo(40)
  })
  it('Python gözlemi ve yanıt ayrıştırma', () => {
    const img = renderDownCamera(DEFAULT_SCENE, cam)
    const o = pyColorObs(img)
    expect(o.w).toBe(40); expect(o.rgb.length).toBe(40 * 30 * 3)
    const r = parsePyColor('{"ax": 19.5, "ay": 14.5, "az": 30}')!
    expect(r.cx).toBeCloseTo(80); expect(r.cy).toBeCloseTo(60)
    expect(parsePyColor('{"ax":0,"ay":0,"az":0}')).toBeNull()
    expect(parsePyColor('null')).toBeNull()
  })
})

describe('Sobel', () => {
  it('düz alanda sıfır, dikey kenarda yüksek', () => {
    const w = 8, h = 8, g = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = x < 4 ? 20 : 220
    const { mag, max } = sobel(g, w, h)
    expect(mag[3 * w + 1]).toBe(0)
    expect(mag[3 * w + 3]).toBeGreaterThan(500)
    expect(mag[3 * w + 4]).toBeGreaterThan(500)
    const m = edgeMask(mag, max * 0.5)
    expect(m[3 * w + 3] + m[3 * w + 4]).toBe(2)
    expect(m[3 * w + 1]).toBe(0)
  })
  it('kamera karesinde işaretleyici kenarları bulunur', () => {
    const img = renderDownCamera(DEFAULT_SCENE, { x: 1.2, y: -0.8, z: 1.5, yaw: 0 })
    const { mag, max } = sobel(toGray(img), CAM_W, CAM_H)
    expect(edgeMask(mag, max * 0.5).reduce((s, v) => s + v, 0)).toBeGreaterThan(100)
  })
})

describe('işaretleyici sözlüğü', () => {
  it('en az 10 kod; dönmüş hâlleri bile ≥ 3 bit uzak', () => {
    expect(DICT.length).toBeGreaterThanOrEqual(10)
    for (let i = 0; i < DICT.length; i++) for (let j = i + 1; j < DICT.length; j++) expect(minRotDistance(DICT[i], DICT[j])).toBeGreaterThanOrEqual(3)
  })
  it('rot90 dört kez = kimlik', () => {
    const c = DICT[2]
    expect(rot90(rot90(rot90(rot90(c))))).toBe(c)
  })
  it('hücre ızgarası 6×6 ve kenarı siyah', () => {
    const g = markerCells(1)
    expect(g.length).toBe(6)
    expect(g[0].every((v) => v === 0) && g[5].every((v) => v === 0) && g.every((r) => r[0] === 0 && r[5] === 0)).toBe(true)
  })
})

describe('işaretleyici tespiti', () => {
  const at = (z: number, yaw: number, id = 3, my = 0.35) => renderDownCamera({ discs: DEFAULT_SCENE.discs, markers: [{ id, x: 0.3, y: -0.2, size: 0.5, yaw: my }] }, { x: 0.3, y: -0.2, z, yaw })
  it('farklı yükseklik ve dönmelerde doğru kimliği bulur', () => {
    for (const z of [1, 1.5, 2]) for (const yaw of [0, 0.7, 1.6, 2.4, 3.1, -1.2, -2.6]) {
      const d = detectMarkers(at(z, yaw))
      expect(d.length, `z=${z} yaw=${yaw}`).toBe(1)
      expect(d[0].id).toBe(3)
      expect(Math.abs(d[0].cx - CAM_W / 2)).toBeLessThan(1.5)
      expect(Math.abs(d[0].cy - CAM_H / 2)).toBeLessThan(1.5)
    }
  })
  it('tüm sözlük kimlikleri ayırt edilir', () => {
    for (let id = 0; id < DICT.length; id++) {
      const d = detectMarkers(at(1.5, 0.4, id))
      expect(d.map((x) => x.id)).toEqual([id])
    }
  })
  it('işaretin görüntüdeki dönmesi = işaret yaw − drone yaw + 90°', () => {
    const d = detectMarkers(at(1.5, 0.2, 3, 0.5))[0]
    const want = 0.5 - 0.2 + Math.PI / 2
    const diff = Math.atan2(Math.sin(d.angleImg - want), Math.cos(d.angleImg - want))
    expect(Math.abs(diff)).toBeLessThan(0.08)
  })
  it('işaretsiz sahnede ve çok küçükken bulunmaz', () => {
    expect(detectMarkers(renderDownCamera({ discs: DEFAULT_SCENE.discs, markers: [] }, { x: 0, y: 0, z: 1.5, yaw: 0 }))).toEqual([])
    expect(detectMarkers(at(6, 0))).toEqual([])
  })
})

describe('hassas iniş', () => {
  it('rüzgârda bile işaretin üstüne ≤ 12 cm hatayla iner', () => {
    for (const s of [{ x: 0, y: -0.3, z: 2.2 }, { x: 2.5, y: -1.5, z: 2.2, yaw: 1 }, { x: 1.8, y: -1.6, z: 2, yaw: -2 }]) {
      const r = simulateLanding(DEFAULT_SCENE, s)
      expect(r.landed).toBe(true)
      expect(r.finalErrM).toBeLessThan(0.12)
    }
  })
  it('işaret hiç görünmezse inmez (yükselir)', () => {
    const r = simulateLanding({ discs: [], markers: [{ id: 3, x: 30, y: 30, size: 0.5, yaw: 0 }] }, { x: 0, y: 0, z: 1.5 }, undefined, { maxT: 8 })
    expect(r.landed).toBe(false)
    expect(r.trace[r.trace.length - 1].z).toBeGreaterThan(1.5)
  })
})

describe('lidar', () => {
  it('ışın dökümü: duvar, daire, dikdörtgen', () => {
    const w = { w: 10, h: 8, obstacles: [{ kind: 'circle' as const, x: 5, y: 4, r: 1 }, { kind: 'rect' as const, x: 7, y: 1, w: 1, h: 1 }] }
    expect(castRay(w, 1, 4, 0, 20)).toBeCloseTo(3) // daireye
    expect(castRay(w, 1, 4, Math.PI, 20)).toBeCloseTo(1) // sol duvara
    expect(castRay(w, 1, 4, Math.PI / 2, 20)).toBeCloseTo(4) // üst duvara
    expect(castRay(w, 7.5, 0.2, Math.PI / 2, 20)).toBeCloseTo(0.8) // dikdörtgenin altından
    expect(castRay(w, 1, 4, 0, 2)).toBe(2) // menzil sınırı
  })
  it('tarama 360° ve gürültüsüz tekrarlanabilir', () => {
    const s1 = lidarScan(DEFAULT_WORLD, { x: 2, y: 2, yaw: 0.3 }, { n: 72 })
    const s2 = lidarScan(DEFAULT_WORLD, { x: 2, y: 2, yaw: 0.3 }, { n: 72 })
    expect(s1.ranges.length).toBe(72)
    expect(s1.ranges).toEqual(s2.ranges)
    expect(Math.max(...s1.ranges)).toBeLessThanOrEqual(6)
  })
  it('clearance işareti: dışarıda +, içeride −', () => {
    expect(clearance(DEFAULT_WORLD, 2.4, 5.5)).toBeCloseTo(0.7, 1)
    expect(clearance(DEFAULT_WORLD, 2.4, 4.2)).toBeLessThan(0)
  })
})

describe('yerel planlayıcı', () => {
  it('açıkta doğrudan hedefe yönelir', () => {
    const open = { w: 10, h: 8, obstacles: [] }
    const r = planStep(lidarScan(open, { x: 1, y: 1, yaw: 0 }, { n: 72 }), { x: 9, y: 1 }, null)
    expect(Math.abs(r.heading)).toBeLessThan(0.1)
    expect(r.speed).toBeGreaterThan(0.5)
  })
  it('önündeki engelden yana kaçar', () => {
    const w = { w: 10, h: 8, obstacles: [{ kind: 'circle' as const, x: 3, y: 4, r: 0.7 }] }
    const r = planStep(lidarScan(w, { x: 1.5, y: 4, yaw: 0 }, { n: 72 }), { x: 9, y: 4 }, null)
    expect(Math.abs(r.heading)).toBeGreaterThan(0.2)
  })
  it('engelli odada çarpmadan hedefe varır', () => {
    for (const [s, g] of [[{ x: 1, y: 1 }, { x: 9, y: 7 }], [{ x: 1, y: 4 }, { x: 9, y: 4 }], [{ x: 1, y: 7 }, { x: 9, y: 1 }], [{ x: 1, y: 4.2 }, { x: 9, y: 3 }]]) {
      const r = runAvoidance(DEFAULT_WORLD, s, g)
      expect(r.reached).toBe(true)
      expect(r.collided).toBe(false)
      expect(r.minClearance).toBeGreaterThan(0.2)
    }
  })
})

describe('SLAM sezgisi', () => {
  const ds = makeDataset(), res = runSlam(ds)
  it('veri tekrarlanabilir', () => {
    expect(makeDataset().odom).toEqual(ds.odom)
    expect(ds.truth.length).toBe(ds.odom.length)
  })
  it('ölü hesap kayar: son hata > 1 m', () => {
    expect(poseErrors(ds.truth, deadReckon(ds)).final).toBeGreaterThan(1)
  })
  it('özellik eşleme: yanlış birleştirme yok, 14 işaret', () => {
    expect(res.map.length).toBe(14)
    res.assoc.forEach((a, k) => a.forEach((m, i) => expect(res.map[m].truthId).toBe(ds.obs[k][i].lm)))
    expect(matchDescriptor([{ desc: 0 }, { desc: 0xffffffff }], 0b111)).toBe(0)
    expect(matchDescriptor([{ desc: 0 }, { desc: 0xffff }], 0xff)).toBe(-1) // iki aday da yakın değil / belirsiz
  })
  it('loop closure yolun sonuna doğru bulunur', () => {
    expect(res.loop).not.toBeNull()
    expect(res.loop!.k).toBeGreaterThan(ds.truth.length * 0.8)
    expect(res.loop!.matched.length).toBeGreaterThanOrEqual(2)
  })
  it('düzeltme hatayı en az 4 kat azaltır (son poz ve RMS), işaret hatası da düşer', () => {
    const a = poseErrors(ds.truth, res.dr), b = poseErrors(ds.truth, res.corrected)
    expect(b.final).toBeLessThan(a.final / 4)
    expect(b.rms).toBeLessThan(a.rms / 4)
    expect(landmarkRms(ds, res, res.corrected)).toBeLessThan(landmarkRms(ds, res, res.dr) / 3)
  })
  it('gevşetme: alpha 0 = ölü hesap, hata alpha ile azalır', () => {
    const r0 = relax(ds, res.dr, res.loop!, 0)
    expect(poseErrors(ds.truth, r0).final).toBeCloseTo(poseErrors(ds.truth, res.dr).final, 6)
    const e = [0, 0.5, 1].map((al) => poseErrors(ds.truth, relax(ds, res.dr, res.loop!, al)).rms)
    expect(e[1]).toBeLessThan(e[0]); expect(e[2]).toBeLessThan(e[1])
  })
  it('Procrustes bilinen dönüşümü geri verir', () => {
    const p = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 3 }], th = 0.4
    const q = p.map((a) => ({ x: Math.cos(th) * a.x - Math.sin(th) * a.y + 1, y: Math.sin(th) * a.x + Math.cos(th) * a.y - 2 }))
    const al = alignPoints(p, q)
    expect(al.th).toBeCloseTo(th, 6); expect(al.tx).toBeCloseTo(1, 6); expect(al.ty).toBeCloseTo(-2, 6)
  })
})

describe('IoU ve NMS', () => {
  const B = (x: number, y: number, w: number, h: number, score = 1, cls = 'a'): Box => ({ x, y, w, h, score, cls })
  it('IoU: aynı = 1, ayrık = 0, yarı örtüşme = 1/3', () => {
    expect(iou(B(0, 0, 10, 10), B(0, 0, 10, 10))).toBe(1)
    expect(iou(B(0, 0, 10, 10), B(20, 20, 5, 5))).toBe(0)
    expect(iou(B(0, 0, 10, 10), B(5, 0, 10, 10))).toBeCloseTo(1 / 3)
    expect(iou(B(0, 0, 10, 10), B(2, 2, 4, 4))).toBeCloseTo(16 / 100) // içerde
  })
  it('NMS: en yüksek skor kalır, çakışan bastırılır, farklı sınıf etkilenmez', () => {
    const boxes = [B(0, 0, 10, 10, 0.9), B(1, 1, 10, 10, 0.8), B(50, 50, 10, 10, 0.7), B(1, 0, 10, 10, 0.95, 'b'), B(0, 0, 10, 10, 0.2)]
    const r = nms(boxes, 0.3, 0.5)
    expect(r.kept.map((b) => b.score).sort()).toEqual([0.7, 0.9, 0.95])
    expect(r.suppressed.length).toBe(1)
    expect(r.suppressed[0].by.score).toBe(0.9)
    expect(r.belowThreshold.length).toBe(1)
  })
  it('IoU eşiği 1 olunca bastırma olmaz; 0 olunca değen her kutu bastırılır', () => {
    const boxes = [B(0, 0, 10, 10, 0.9), B(9, 9, 10, 10, 0.8)]
    expect(nms(boxes, 0, 1).kept.length).toBe(2)
    expect(nms(boxes, 0, 0).kept.length).toBe(1)
  })
  it('güven eşiği yükselince tutulan sayısı azalır (monoton)', () => {
    const dets = simulateDetections(makeTruth())
    let prev = Infinity
    for (const t of [0, 0.2, 0.4, 0.6, 0.8, 0.95]) { const n = nms(dets, t, 0.5).kept.length; expect(n).toBeLessThanOrEqual(prev); prev = n }
  })
  it('NMS yinelenenleri eler: ≈ nesne sayısı, hatasız eşleme; eşik çok düşükse yanlış alarm artar', () => {
    const truth = makeTruth(), dets = simulateDetections(truth)
    expect(truth.length).toBe(5)
    const good = evaluate(nms(dets, 0.5, 0.5).kept, truth)
    expect(good.recall).toBeGreaterThanOrEqual(0.8)
    expect(good.precision).toBeGreaterThanOrEqual(0.8)
    const loose = evaluate(nms(dets, 0.0, 0.5).kept, truth)
    expect(loose.fp).toBeGreaterThan(good.fp)
    const tight = evaluate(nms(dets, 0.97, 0.5).kept, truth)
    expect(tight.recall).toBeLessThan(good.recall)
  })
  it('simulateDetections tohumlu ve tekrarlanabilir', () => {
    const t = makeTruth()
    expect(simulateDetections(t, { seed: 3 })).toEqual(simulateDetections(t, { seed: 3 }))
  })
})
