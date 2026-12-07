// Whoop kapı sahnesi: kapı hakemi, köşe dedektörü, kestirici yakınsaması, otonom tur, Python planlayıcı.
import { spawn, spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { camAxes, project } from './camera'
import { accelToSticks, builtinPlan, planObs, sanitizePlan } from './controller'
import { buildPath, defaultLayout, refereeCross, totalCrossings } from './course'
import { detectGates } from './detector'
import { apInit, estimateState, gateFromQuad } from './estimator'
import { runHeadless, runHeadlessAsync } from './headless'
import { H, S_IN, S_OUT, W, ZC, type WGate } from './params'
import { WHOOP_PY_EXAMPLE_EN, WHOOP_PY_EXAMPLE_TR, WHOOP_PY_HARNESS, PythonPlanner, obsToJson, parsePlan, type PlanTransport } from './python'
import { renderGates } from './render'
import { WhoopSim } from './sim'

const gate0: WGate = { x: 0, y: 1.2, yaw: Math.PI, dir: 1 } // x ekseninde -x yönüne bakar

describe('parkur', () => {
  it('"41 kapı" = 10 tur × 4 kapı + 1 geçiş', () => { expect(totalCrossings(10, 4)).toBe(41); expect(defaultLayout()).toHaveLength(4) })
  it('pist kapalı eğri; her kapının dir değeri akış yönünde', () => {
    const g = defaultLayout(), p = buildPath(g)
    expect(p.pts.length).toBe(4 * 48)
    expect(p.len).toBeGreaterThan(8); expect(p.len).toBeLessThan(14)
    expect(g.every((x) => x.dir === 1 || x.dir === -1)).toBe(true)
    // pist, kapı merkezinden geçer
    expect(Math.min(...p.pts.map((q) => Math.hypot(q.x - g[1].x, q.y - g[1].y)))).toBeLessThan(0.02)
  })
  it('hakem: açıklıktan doğru yönde geçiş = pass, ters yön = none, çerçeve = hit', () => {
    const g: WGate = { x: 0, y: 0, yaw: 0, dir: 1 } // normal +x
    expect(refereeCross(g, [-1, 0, ZC], [1, 0, ZC])).toBe('pass')
    expect(refereeCross(g, [1, 0, ZC], [-1, 0, ZC])).toBe('none')
    expect(refereeCross(g, [-1, 0.4, ZC], [1, 0.4, ZC])).toBe('hit') // 0,3 < 0,4 < 0,5: çerçeve
    expect(refereeCross(g, [-1, 0.8, ZC], [1, 0.8, ZC])).toBe('none') // çerçevenin dışından
    expect(refereeCross(g, [-1, 0, ZC + 0.4], [1, 0, ZC + 0.4])).toBe('hit')
    expect(refereeCross({ ...g, dir: -1 }, [1, 0, ZC], [-1, 0, ZC])).toBe('pass')
  })
})

describe('köşe dedektörü', () => {
  const pos = [0, -0.3, ZC], px = new Uint8Array(W * H * 4)
  const ax = camAxes([0, 0, 1], Math.PI / 2) // kuzeye (+y) bakar
  const g: WGate = { x: 0, y: 1.2, yaw: Math.PI / 2, dir: 1 } // kamerayla aynı eksende, 1,5 m önde
  it('görünen kapının dış ve iç dörtgenlerinin 4 köşesini 2 piksel içinde bulur', () => {
    renderGates(pos, ax, [g], px)
    const quads = detectGates(px)
    const out = quads.find((q) => q.kind === 'out'), inn = quads.find((q) => q.kind === 'in')
    expect(out && inn).toBeTruthy()
    for (const [q, S] of [[out!, S_OUT], [inn!, S_IN]] as const) {
      const truth = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => project(ax, pos, [g.x + a * (S / 2), g.y, ZC + b * (S / 2)])!)
      expect(q.c).toHaveLength(4)
      for (const t of truth) expect(Math.min(...q.c.map((c) => Math.hypot(c[0] - t[0], c[1] - t[1])))).toBeLessThan(2)
    }
  })
  it('flipY: WebGL satır düzeni aynı sonucu verir', () => {
    const flipped = new Uint8Array(W * H * 4)
    renderGates(pos, ax, [g], flipped, true)
    const a = detectGates(px), b = detectGates(flipped, true)
    expect(b.length).toBe(a.length)
    expect(b[0].c[0][0]).toBeCloseTo(a[0].c[0][0], 5)
  })
  it('kapı yokken dörtgen bulunmaz; kameranın arkasındaki kapı görünmez', () => {
    renderGates(pos, ax, [{ ...g, y: -3 }], px)
    expect(detectGates(px)).toHaveLength(0)
  })
  it('kapı kısmen kadraj dışındaysa (kenara değiyorsa) dörtgen sayılmaz', () => {
    renderGates([0.45, 0.6, ZC], ax, [g], px)
    expect(detectGates(px).filter((q) => q.kind === 'out')).toHaveLength(0)
  })
})

describe('kestirici', () => {
  it('tek kapıdan bakışla konumu birkaç cm içinde bulur (iç ve dış dörtgen)', () => {
    const pos = [0.2, -0.2, 0.5], ax = camAxes([0, 0, 1], Math.PI / 2)
    const g: WGate = { x: 0, y: 1.2, yaw: Math.PI / 2, dir: 1 }
    const px = new Uint8Array(W * H * 4)
    renderGates(pos, ax, [g], px)
    const q = detectGates(px)
    for (const quad of q) {
      const fix = gateFromQuad(quad.c, quad.kind === 'in' ? S_IN : S_OUT, ax)
      expect(fix).not.toBeNull()
      expect(Math.hypot(g.x - fix!.rel[0] - pos[0], g.y - fix!.rel[1] - pos[1], ZC - fix!.rel[2] - pos[2])).toBeLessThan(0.08)
    }
  })
  it('yanlış başlangıç kestirimi görüntü düzeltmeleriyle yakınsar', () => {
    const gates = defaultLayout()
    const true_ = [0.8, 1.2, 0.6]
    const ap = apInit([1.2, 1.6, 0.5]) // 0,6 m hatalı
    const ax = camAxes([0, 0, 1], Math.atan2(gates[0].y - true_[1], gates[0].x - true_[0]))
    const px = new Uint8Array(W * H * 4)
    const e0 = Math.hypot(ap.p[0] - true_[0], ap.p[1] - true_[1], ap.p[2] - true_[2])
    for (let i = 0; i < 60; i++) {
      renderGates(true_, ax, gates, px)
      estimateState(ap, detectGates(px), gates, ax, 1 / 30, i / 30)
    }
    const e1 = Math.hypot(ap.p[0] - true_[0], ap.p[1] - true_[1], ap.p[2] - true_[2])
    expect(ap.fix).toBe(true)
    expect(e0).toBeGreaterThan(0.5); expect(e1).toBeLessThan(0.12)
  })
})

describe('denetleyici', () => {
  it('accelToSticks: eğim sınırı 55° ve havada itki ≥ ağırlık', () => {
    const ap = apInit([0, 0, 1])
    const c = accelToSticks(ap, { u: [0, 0, 1], psi: 0 }, 100, 0, 0, 0)
    expect(Math.abs(c.pitch)).toBeLessThanOrEqual(1.0001)
    expect(c.u[2]).toBeGreaterThan(0.5)
    const hover = accelToSticks(ap, { u: [0, 0, 1], psi: 0 }, 0, 0, 0, 0)
    expect(hover.T).toBeCloseTo(9.81, 1)
    expect(hover.pitch).toBeCloseTo(0); expect(hover.roll).toBeCloseTo(0)
  })
  it('doğu ivmesi, kuzeye bakan drone için sağa yatma (roll>0)', () => {
    const c = accelToSticks(apInit(), { u: [0, 0, 1], psi: Math.PI / 2 }, 3, 0, 0, Math.PI / 2)
    expect(c.roll).toBeGreaterThan(0); expect(Math.abs(c.pitch)).toBeLessThan(1e-9)
  })
  it('sanitizePlan: NaN reddedilir, aşırı ivme kırpılır, eksik yaw yedeğe düşer', () => {
    expect(sanitizePlan({ ax: NaN, ay: 0, az: 0 }, 0)).toBeNull()
    expect(sanitizePlan(null, 0)).toBeNull()
    const p = sanitizePlan({ ax: 100, ay: 0, az: 50 }, 1.5)!
    expect(Math.hypot(p.ax, p.ay)).toBeCloseTo(11); expect(p.az).toBe(6); expect(p.yaw).toBe(1.5)
  })
  it('yerleşik plan: pist ileri bakış noktasına doğru hızlanır', () => {
    const gates = defaultLayout(), path = buildPath(gates), ap = apInit([1, 1.75, 0.6])
    const o = planObs(ap, path, gates, 2.4, 0, 0, 0)
    const p = builtinPlan(o)
    expect(Math.hypot(p.ax, p.ay)).toBeGreaterThan(1)
    expect(Math.hypot(p.ax, p.ay)).toBeLessThanOrEqual(11.0001)
  })
})

describe('otonom uçuş (yazılım FPV ile)', () => {
  it('yerleşik denetleyici 2 tur boyunca çerçeveye değmeden kapılardan geçer, kestirim FIX kalır', () => {
    const sim = new WhoopSim({ seed: 7, laps: 2 })
    const maxErr = { v: 0 }, fixFrames = { n: 0, all: 0 }
    runHeadless(sim, {
      seconds: 120,
      onVision: (s) => {
        if (s.run.phase === 'fly') { fixFrames.all++; if (s.ap.fix) fixFrames.n++; maxErr.v = Math.max(maxErr.v, s.estError) }
      },
      until: (s) => s.finished,
    })
    expect(sim.run.phase).toBe('landed')
    expect(sim.run.hits).toBe(0)
    expect(sim.run.laps.length).toBe(2)
    expect(sim.run.gates).toBe(totalCrossings(2, 4))
    expect(sim.resets).toBe(1) // oda dışına çıkıp sıfırlanmadı
    expect(fixFrames.n / fixFrames.all).toBeGreaterThan(0.5)
    expect(maxErr.v).toBeLessThan(0.6)
    expect(sim.run.laps[1]).toBeLessThan(15) // tur süresi makul
  }, 120_000)

  it('aynı tohum aynı sonucu verir (deterministik)', () => {
    const run = () => { const s = new WhoopSim({ seed: 3, laps: 1 }); runHeadless(s, { seconds: 6, visionHz: 15 }); return [s.dr.p[0], s.dr.p[1], s.run.gates] }
    expect(run()).toEqual(run())
  })

  it('oda dışına çıkarsa sıfırlanır', () => {
    const sim = new WhoopSim({ seed: 1 })
    sim.run.phase = 'fly'; sim.dr.p = [5.19, 0, 1]; sim.dr.v = [5, 0, 0]
    const before = sim.resets
    sim.advance(0.05)
    expect(sim.resets).toBe(before + 1)
    expect(sim.run.phase).toBe('arm')
  })

  it('kapıya doğrudan uçuş hit sayar', () => {
    const sim = new WhoopSim({ seed: 1 })
    sim.run.phase = 'fly'
    sim.dr.p = [0.5, 1.6, ZC]; sim.dr.v = [-3, 0, 0] // kapı 0 (x=0, y=1,2; normal x ekseni) çerçevesine: yanal ofset 0,4 m
    sim.planner = () => ({ ax: 0, ay: 0, az: 0, yaw: 0 })
    for (let i = 0; i < 100; i++) sim.advance(0.005)
    expect(sim.run.hits).toBeGreaterThan(0)
  })
})

describe('Python planlayıcı (taşıma)', () => {
  it('örnek kodlar bir control() tanımlar; TR ve EN sürümler aynı mantık', () => {
    for (const c of [WHOOP_PY_EXAMPLE_TR, WHOOP_PY_EXAMPLE_EN]) { expect(c).toContain('def control(obs):'); expect(c).toContain('obs["lookahead"]') }
    expect(WHOOP_PY_HARNESS).toContain('__whoop_call')
  })
  it('parsePlan: geçerli JSON, null ve bozuk girdi', () => {
    expect(parsePlan('{"ax":1,"ay":2,"az":0}', 0.5)).toEqual({ ax: 1, ay: 2, az: 0, yaw: 0.5 })
    expect(parsePlan('null', 0)).toBeNull(); expect(parsePlan('{', 0)).toBeNull()
  })
  it('obsToJson gerçek konum içermez (yalnız kestirim)', () => {
    const sim = new WhoopSim({ seed: 1 }); sim.dr.p = [3.21, 1.11, 0.6]
    const o = planObs(sim.ap, sim.path, sim.gates, 2.4, 0, 0, 0)
    const j = obsToJson(o)
    expect(JSON.parse(j).pos).toEqual(o.pos.map((x) => Math.round(x * 1e4) / 1e4))
    expect(j).not.toContain('3.21')
  })
  it('hata verince durur ve yerleşik denetleyiciye düşer', async () => {
    const tr: PlanTransport = { call: () => Promise.reject(new Error('NameError: x')) }
    const py = new PythonPlanner(tr, 0.02, () => 0)
    const sim = new WhoopSim({ seed: 1, laps: 1 })
    sim.planner = py.planner
    sim.run.phase = 'fly'; sim.dr.p = [1, 1.75, 0.6]; sim.ap = apInit([1, 1.75, 0.6])
    sim.advance(0.05); await py.idle(); sim.advance(0.05)
    expect(py.state).toBe('error'); expect(py.error).toContain('NameError')
    expect(sim.planSource).toBe('builtin')
  })
  it('geçersiz sonuç (NaN) hata sayılır', async () => {
    const py = new PythonPlanner({ call: async () => '{"ax": null}' }, 0.04, () => 0)
    const sim = new WhoopSim({ seed: 1 }); sim.planner = py.planner; sim.run.phase = 'fly'; sim.advance(0.05); await py.idle()
    expect(py.state).toBe('error')
  })
  it('yanıt gelene kadar yerleşik plan, gelince Python planı kullanılır; çağrılar 25 Hz ile sınırlı', async () => {
    let n = 0
    const tr: PlanTransport = { call: async () => { n++; return '{"ax":0,"ay":0,"az":0}' } }
    const py = new PythonPlanner(tr, 0.02, () => 0)
    const sim = new WhoopSim({ seed: 1 }); sim.planner = py.planner; sim.run.phase = 'fly'
    sim.advance(0.02)
    expect(sim.planSource).toBe('builtin')
    await py.idle(); sim.advance(0.02)
    expect(sim.planSource).toBe('external')
    for (let i = 0; i < 10; i++) { sim.advance(0.04); await py.idle() }
    expect(n).toBeLessThan(14)
  })
})

// Gerçek Python (CPython) ile: örnek kod aynı harness'le çalışır, kapıları geçer. Yoksa atlanır (Pyodide sürümü CDN'den gelir).
const hasPy = (() => { try { return spawnSync('python3', ['--version']).status === 0 } catch { return false } })()
describe.skipIf(!hasPy)('Python örneği (CPython ile gerçek çalıştırma)', () => {
  function pyTransport(code: string) {
    const prog = code + '\n' + WHOOP_PY_HARNESS + '\nimport sys\nfor line in sys.stdin:\n    print(__whoop_call(line), flush=True)\n'
    const child = spawn('python3', ['-I', '-c', prog], { stdio: ['pipe', 'pipe', 'pipe'] })
    let buf = '', waiter: ((s: string) => void) | null = null
    child.stdout.on('data', (d: Buffer) => { buf += d.toString(); const i = buf.indexOf('\n'); if (i >= 0 && waiter) { const l = buf.slice(0, i); buf = buf.slice(i + 1); const w = waiter; waiter = null; w(l) } })
    const tr: PlanTransport = { call: (j) => new Promise((res) => { waiter = res; child.stdin.write(j + '\n') }) }
    return { tr, close: () => child.kill() }
  }
  it('Python control() 2 tur uçurur: çerçeve teması yok, kapılar sırayla geçilir', async () => {
    const { tr, close } = pyTransport(WHOOP_PY_EXAMPLE_TR)
    try {
      const py = new PythonPlanner(tr, 0.02, () => 0)
      const sim = new WhoopSim({ seed: 7, laps: 2 })
      sim.planner = py.planner
      let ext = 0
      await runHeadlessAsync(sim, { seconds: 120, onStep: async (s) => { await py.idle(); if (s.planSource === 'external') ext++ }, until: (s) => s.finished })
      expect(py.state).not.toBe('error')
      expect(ext).toBeGreaterThan(100)
      expect(sim.run.hits).toBe(0)
      expect(sim.run.laps.length).toBe(2)
      expect(sim.run.phase).toBe('landed')
    } finally { close() }
  }, 120_000)
  it('eksik alanlı Python sonucu (ay yok) hata sayılır, yerleşik denetleyiciye düşülür', async () => {
    const { tr, close } = pyTransport('def control(obs):\n    return {"ax": 1.0}\n')
    try {
      const py = new PythonPlanner(tr, 0.02, () => 0)
      const sim = new WhoopSim({ seed: 1 }); sim.planner = py.planner; sim.run.phase = 'fly'
      sim.advance(0.05); await py.idle(); sim.advance(0.05)
      expect(py.state).toBe('error'); expect(sim.planSource).toBe('builtin')
    } finally { close() }
  }, 20_000)
})

