// Seyrüsefer (Seviye 4): Kalman, füzyon, ara nokta görevi, CRSF ve MAVLink.
import { describe, expect, it } from 'vitest'
import { FUSION_DEFAULT, OUTAGE_DEFAULT, runFusion, truthPath } from './fusion'
import { K1_DEFAULT, runKalman1D, steadyGain } from './kalman1d'
import { buildRcFrame, crc8, frameAirtimeMs, packChannels, parseFrame, ticksToUs, unpackChannels, usToTicks } from './crsf'
import { BASE_MODE_FLAGS, HEARTBEAT_DEFAULT, buildHeartbeatFrame, crc16Mcrf4xx, heartbeatPayload, parseHeartbeatFrame } from './mavlink'
import { DB_PER_DOUBLING, fspl, marginDb, rangeKm } from './link'
import { FENCES, MISSION_DEFAULT, drainRate, initState, pointInPolygon, runMission, segmentBreach, startMission, stepMission, validateWaypoint, type MissionCfg } from './mission'

const bytes = (s: string) => Array.from(s, (c) => c.charCodeAt(0))
const hex = (a: number[]) => a.map((x) => x.toString(16).padStart(2, '0')).join(' ')

describe('1B Kalman', () => {
  it('süzgeç ölçümden daha az hatalı; tekrarlanabilir', () => {
    const a = runKalman1D(), b = runKalman1D()
    expect(a.xhat).toEqual(b.xhat)
    expect(a.rmseX).toBeLessThan(a.rmseZ)
  })
  it('kazanç ve kovaryans: kazanç 0-1, P azalıp durağan değere yakınsar', () => {
    const r = runKalman1D()
    expect(r.k.every((k) => k > 0 && k < 1)).toBe(true)
    expect(r.p[199]).toBeLessThan(r.p[0])
    expect(Math.abs(r.k[199] - r.steadyK)).toBeLessThan(1e-6)
  })
  it('Q/R oranı: büyük Q → büyük kazanç, büyük R → küçük kazanç', () => {
    expect(steadyGain(1, 0.64, 0.1)).toBeGreaterThan(steadyGain(0.01, 0.64, 0.1))
    expect(steadyGain(0.05, 10, 0.1)).toBeLessThan(steadyGain(0.05, 0.1, 0.1))
  })
  it('skaler durağan çözüm kapalı biçimle uyuşur (P = (1-K)(P+qdt))', () => {
    const q = 0.05, r = 0.64, dt = 0.1, k = steadyGain(q, r, dt)
    const pm = (q * dt) / 2 + Math.sqrt(((q * dt) / 2) ** 2 + q * dt * r) // pm^2 - q dt pm - q dt r = 0 → pm
    expect(k).toBeCloseTo(pm / (pm + r), 6)
  })
  it('çok küçük Q rampayı geriden izler (gecikme), uygun Q daha iyi', () => {
    const lag = runKalman1D({ ...K1_DEFAULT, q: 0.0005 })
    const ok = runKalman1D({ ...K1_DEFAULT, q: 0.2 })
    expect(lag.rmseX).toBeGreaterThan(ok.rmseX)
  })
})

describe('GPS + IMU füzyonu', () => {
  it('normalde füzyon hem GPS hem IMU tek başınaki hatadan iyi', () => {
    const r = runFusion()
    expect(r.rmse.fused).toBeLessThan(r.rmse.gps)
    expect(r.rmse.fused).toBeLessThan(r.rmse.imu / 5)
    expect(r.rmse.gps).toBeGreaterThan(1.5) // 2B hata ≈ σ√2 ≈ 2,1 m
  })
  it('GPS kesintisinde füzyon kayar; IMU tek başına çok daha hızlı', () => {
    const r = runFusion({ ...FUSION_DEFAULT, outage: OUTAGE_DEFAULT })
    const ref = runFusion()
    const i = Math.round(39.9 * 100)
    expect(r.err.fused[i]).toBeGreaterThan(ref.err.fused[i] * 1.5) // GPS'siz hata, GPS'li aynı andan büyük
    expect(r.rmse.fusedOutage!).toBeLessThan(r.rmse.imuOutage! / 10)
    // GPS düzeltmesi kesinti sırasında yok
    expect(r.gps.some((g) => g.t >= 25 && g.t < 40)).toBe(false)
  })
  it('GPS 100 Hz IMU ile yaklaşık 5 Hz örnek', () => {
    const r = runFusion()
    expect(r.gps.length).toBeGreaterThan(290); expect(r.gps.length).toBeLessThan(310)
    expect(r.t.length).toBe(6000)
  })
  it('hata olmadan (gürültü 0, sapma 0) füzyon gerçek yola oturur; çözümsel ivme türevle uyumlu', () => {
    const r = runFusion({ ...FUSION_DEFAULT, gpsSigma: 0.01, accNoise: 0.001, biasX: 0, biasY: 0 })
    expect(r.rmse.fused).toBeLessThan(0.05)
    const h = 1e-4, a = truthPath(7), b = truthPath(7 + h), c = truthPath(7 - h)
    expect((b.v.x - c.v.x) / (2 * h)).toBeCloseTo(a.a.x, 4)
    expect((b.p.y - c.p.y) / (2 * h)).toBeCloseTo(a.v.y, 4)
  })
})

const fence = FENCES.rect
const baseCfg = (over: Partial<MissionCfg> = {}): MissionCfg => ({ ...MISSION_DEFAULT, home: { x: 20, y: 20 }, waypoints: [{ x: 100, y: 30 }, { x: 150, y: 90 }], fence, ...over })

describe('ara nokta görevi', () => {
  it('çokgen içinde-dışında (L şekli, içbükey)', () => {
    expect(pointInPolygon({ x: 50, y: 100 }, FENCES.ell)).toBe(true)
    expect(pointInPolygon({ x: 150, y: 100 }, FENCES.ell)).toBe(false) // L'nin boşluğu
    expect(pointInPolygon({ x: 5, y: 5 }, fence)).toBe(false)
    expect(pointInPolygon({ x: 999, y: 999 }, [])).toBe(true)
    expect(validateWaypoint({ x: 100, y: 100 }, { fence })).toBe(true)
    expect(segmentBreach({ x: 50, y: 100 }, { x: 150, y: 100 }, FENCES.ell)).not.toBeNull()
  })
  it('normal görev: sırayla tüm noktalar, sonra RTL ve iniş (neden: complete)', () => {
    const s = runMission(baseCfg())
    expect(s.mode).toBe('landed')
    expect(s.events.filter((e) => e.code === 'wp').map((e) => e.idx)).toEqual([0, 1])
    expect(s.events.find((e) => e.code === 'rtl')?.reason).toBe('complete')
    expect(Math.hypot(s.pos.x - 20, s.pos.y - 20)).toBeLessThan(1.5)
    expect(s.battery).toBeGreaterThan(25)
  })
  it('hız sınırı aşılmaz', () => {
    const cfg = baseCfg(), s = initState(cfg); startMission(s, cfg)
    let vmax = 0
    for (let i = 0; i < 4000 && s.mode !== 'landed'; i++) { stepMission(s, cfg, 0.05); vmax = Math.max(vmax, Math.hypot(s.vel.x, s.vel.y)) }
    expect(vmax).toBeLessThanOrEqual(cfg.vmax + 1e-6)
  })
  it('pil eşiği RTL tetikler ve noktalar yarım kalır', () => {
    const s = runMission(baseCfg({ drainScale: 25 }))
    const rtl = s.events.find((e) => e.code === 'rtl')
    expect(rtl?.reason === 'battery' || rtl?.reason === 'battery-critical' || rtl?.reason === 'complete').toBe(true)
    expect(rtl?.reason).toBe('battery')
    expect(s.events.filter((e) => e.code === 'wp').length).toBeLessThan(2)
  })
  it('kritik pilde bulunduğu yerde iner', () => {
    const s = runMission(baseCfg(), { battery: 9 })
    expect(s.events.find((e) => e.code === 'land')?.reason).toBe('battery-critical')
    expect(s.mode).toBe('landed')
    expect(Math.hypot(s.pos.x - 20, s.pos.y - 20)).toBeLessThan(10)
  })
  it('bağlantı kaybı zaman aşımından sonra RTL (3 s varsayılan)', () => {
    const s = runMission(baseCfg(), { linkLossAt: 10 })
    const rtl = s.events.find((e) => e.code === 'rtl')!
    expect(rtl.reason).toBe('link')
    expect(rtl.t).toBeGreaterThanOrEqual(13); expect(rtl.t).toBeLessThan(13.2)
    expect(s.mode).toBe('landed')
  })
  it('geofence ihlali RTL tetikler (nokta çit dışına konmuş)', () => {
    const s = runMission(baseCfg({ waypoints: [{ x: 100, y: 30 }, { x: 260, y: 60 }] }))
    expect(s.events.find((e) => e.code === 'rtl')?.reason).toBe('geofence')
    expect(s.mode).toBe('landed')
  })
  it('nokta yoksa doğrudan RTL/iniş; pil tüketimi hızla artar', () => {
    expect(runMission(baseCfg({ waypoints: [] })).mode).toBe('landed')
    const c = baseCfg(); expect(drainRate(8, c)).toBeGreaterThan(drainRate(0, c) * 3)
  })
})

describe('CRSF', () => {
  it('CRC-8/DVB-S2 standart doğrulama değeri: "123456789" → 0xBC', () => { expect(crc8(bytes('123456789'))).toBe(0xbc) })
  it('tüm kanallar orta (992) için bilinen çerçeve (bağımsız hesap, ELRS merkez paketi)', () => {
    const f = buildRcFrame(new Array(16).fill(992))
    expect(hex(f)).toBe('c8 18 16 e0 03 1f f8 c0 07 3e f0 81 0f 7c e0 03 1f f8 c0 07 3e f0 81 0f 7c ad')
    expect(f).toHaveLength(26)
  })
  it('paketle/çöz tam gidiş-dönüş, 11 bitin uçları dahil', () => {
    const ch = [172, 992, 1811, 0, 2047, 1, 1024, 500, 1500, 300, 1700, 850, 992, 992, 992, 1234]
    expect(unpackChannels(packChannels(ch))).toEqual(ch)
    const p = parseFrame(buildRcFrame(ch))
    expect(p.ok).toBe(true); expect(p.channels).toEqual(ch); expect(p.len).toBe(24); expect(p.type).toBe(0x16); expect(p.address).toBe(0xc8)
  })
  it('bozulmuş bir bayt CRC hatası verir (her yük baytı için)', () => {
    const f = buildRcFrame(new Array(16).fill(992))
    for (let i = 2; i < f.length - 1; i++) {
      const g = f.slice(); g[i] ^= 0x10
      expect(parseFrame(g).error).toBe('crc')
    }
    const g = f.slice(); g[f.length - 1] ^= 1
    const r = parseFrame(g); expect(r.ok).toBe(false); expect(r.crcGiven).not.toBe(r.crcCalc)
  })
  it('uzunluk uyuşmazlığı ve kısa çerçeve yakalanır', () => {
    const f = buildRcFrame(new Array(16).fill(992))
    expect(parseFrame(f.slice(0, 20)).error).toBe('length')
    expect(parseFrame([0xc8, 1]).error).toBe('short')
  })
  it('tik↔µs dönüşümü: 172→988, 992→1500, 1811→2012', () => {
    expect([172, 992, 1811].map(ticksToUs)).toEqual([988, 1500, 2012])
    ;[988, 1500, 2012].map(usToTicks).forEach((v, i) => expect(Math.abs(v - [172, 992, 1811][i])).toBeLessThanOrEqual(1))
  })
  it('hat süresi: 26 bayt @416666 baud ≈ 0,62 ms', () => { expect(frameAirtimeMs(26)).toBeCloseTo(0.624, 2) })
})

describe('MAVLink v2 HEARTBEAT', () => {
  it('CRC-16/MCRF4XX standart doğrulama değeri: "123456789" → 0x6F91', () => { expect(crc16Mcrf4xx(bytes('123456789'))).toBe(0x6f91) })
  it('quadrotor/ArduPilot/armed/active çerçevesi bilinen bayt dizisiyle eşleşir (bağımsız hesap)', () => {
    const f = buildHeartbeatFrame(HEARTBEAT_DEFAULT)
    expect(hex(f)).toBe('fd 09 00 00 00 01 01 00 00 00 00 00 00 00 02 03 81 04 03 9f e6')
  })
  it('yük tel sırası ve v2 sıfır kesme', () => {
    expect(heartbeatPayload(HEARTBEAT_DEFAULT)).toEqual([0, 0, 0, 0, 2, 3, 0x81, 4, 3])
    const f = buildHeartbeatFrame({ customMode: 0, type: 0, autopilot: 0, baseMode: 0, systemStatus: 0, mavlinkVersion: 0 })
    expect(f[1]).toBe(1) // tüm yük sıfır: en az 1 bayt kalır
    const p = parseHeartbeatFrame(f); expect(p.ok).toBe(true); expect(p.heartbeat?.mavlinkVersion).toBe(0)
  })
  it('çözümleme alanları ve bayrakları verir; bozuk bayt CRC hatası', () => {
    const f = buildHeartbeatFrame({ ...HEARTBEAT_DEFAULT, customMode: 5, baseMode: 0x89 })
    const p = parseHeartbeatFrame(f)
    expect(p.ok).toBe(true); expect(p.heartbeat?.customMode).toBe(5)
    expect(p.flags).toEqual(['SAFETY_ARMED', 'GUIDED_ENABLED', 'CUSTOM_MODE_ENABLED'])
    expect(p.fields.find((x) => x.name === 'type')?.value).toContain('QUADROTOR')
    const g = f.slice(); g[14] ^= 0x01
    expect(parseHeartbeatFrame(g).error).toBe('crc')
    const h = f.slice(); h[0] = 0xfe
    expect(parseHeartbeatFrame(h).error).toBe('stx')
  })
  it('CRC_EXTRA önemli: yanlış extra ile sağlama farklı', () => {
    const f = buildHeartbeatFrame(HEARTBEAT_DEFAULT)
    const without = crc16Mcrf4xx(f.slice(1, 19))
    expect(without).not.toBe(f[19] | (f[20] << 8))
  })
  it('bayrak tablosu 8 bit', () => { expect(BASE_MODE_FLAGS.reduce((a, [m]) => a | m, 0)).toBe(255) })
})

describe('menzil sezgisi', () => {
  it('FSPL: 2,4 GHz @ 1 km ≈ 100 dB; mesafe 2× → +6 dB', () => {
    expect(fspl(1, 2400)).toBeCloseTo(100.04, 1)
    expect(fspl(2, 2400) - fspl(1, 2400)).toBeCloseTo(DB_PER_DOUBLING, 6)
  })
  it('menzil ile pay tutarlı: menzilde pay = fade payı', () => {
    const b = { txDbm: 20, gainDb: 4, fMHz: 2400, sensDbm: -108, fadeDb: 10 }
    const r = rangeKm(b)
    expect(marginDb(r, b)).toBeCloseTo(b.fadeDb, 6)
    expect(r).toBeGreaterThan(5)
    expect(rangeKm({ ...b, sensDbm: -117 })).toBeGreaterThan(r)
  })
})

describe('füzyon: sapma kestirimi', () => {
  it('sapmayı kestirmeyen süzgeç, kestirenden kötü', () => {
    const on = runFusion(), off = runFusion({ ...FUSION_DEFAULT, estimateBias: false })
    expect(off.rmse.fused).toBeGreaterThan(on.rmse.fused)
  })
})
