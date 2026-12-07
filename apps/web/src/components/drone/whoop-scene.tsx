'use client'
// Otonom whoop kapı sahnesi (Seviye 5-6): 3B oda + FPV kamera → köşe dedektörü → durum kestirici → kontrolcü, üstten iz, stick
// grafiği, telemetri. Denetleyici yerleşik (TypeScript) ya da kullanıcının Python control(obs) işlevidir.
// Mantık lib/drone/whoop/ içinde (DOM yok, test edilir); burada yalnız three.js sahnesi, canvas çizimleri ve giriş vardır.
// three.js yalnız istemcide, dinamik import ile yüklenir; kaldırılınca her şey serbest bırakılır.
import { useEffect, useRef, useState } from 'react'
import type * as TT from 'three'
import { MAX_GATES, MIN_GATES, defaultLayout, totalCrossings } from '@/lib/drone/whoop/course'
import { PythonPlanner, WHOOP_PY_EXAMPLE_EN, WHOOP_PY_EXAMPLE_TR } from '@/lib/drone/whoop/python'
import { PHASE_LABEL, type Phase } from '@/lib/drone/whoop/sim'

type Lang = 'tr' | 'en'
type Ctl = 'builtin' | 'python'
type PyStatus = 'idle' | 'loading' | 'running' | 'error'
interface Hud { clock: number; lap: number; laps: number; gate: number; total: number; last: number | null; best: number | null; spd: number; h: number; err: number; phase: Phase; fix: boolean; hits: number; lapList: number[]; sel: number; src: 'builtin' | 'external' }
interface Api { restart(): void; setLaps(n: number): void; setSpeed(v: number): void; setTimeScale(k: number): void; rot(d: number): void; add(): void; del(): void; resetLayout(): void; setCtl(c: Ctl, code?: string): Promise<void> }

const nf = (lang: Lang, v: number, d = 2) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })
const EMPTY: Hud = { clock: -1.5, lap: 0, laps: 10, gate: 0, total: totalCrossings(10, 4), last: null, best: null, spd: 0, h: 0, err: 0, phase: 'arm', fix: false, hits: 0, lapList: [], sel: 0, src: 'builtin' }

export function WhoopScene({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLCanvasElement>(null)
  const fpv = useRef<HTMLCanvasElement>(null)
  const top = useRef<HTMLCanvasElement>(null)
  const strip = useRef<HTMLCanvasElement>(null)
  const api = useRef<Api | null>(null)
  const [gl, setGl] = useState<'wait' | 'ok' | 'none'>('wait')
  const [hud, setHud] = useState<Hud>(EMPTY)
  const [laps, setLaps] = useState(10)
  const [speed, setSpeed] = useState(2.4)
  const [ctl, setCtl] = useState<Ctl>('builtin')
  const [code, setCode] = useState(lang === 'en' ? WHOOP_PY_EXAMPLE_EN : WHOOP_PY_EXAMPLE_TR)
  const [py, setPy] = useState<{ status: PyStatus; error: string | null; out: string[]; calls: number; ms: number }>({ status: 'idle', error: null, out: [], calls: 0, ms: 0 })
  const live = useRef({ setPy, setCtl })
  live.current = { setPy, setCtl }

  useEffect(() => {
    let disposed = false, cleanup: (() => void) | null = null
    ;(async () => {
      const [THREE, { webglOk }, { WhoopSim }, { WhoopPyClient }, W] = await Promise.all([
        import('three'), import('@/components/ml/projeler/stage3d'), import('@/lib/drone/whoop/sim'), import('@/lib/drone/whoop/py-client'), import('@/lib/drone/whoop/params'),
      ])
      const { H: FH, W: FW, S_IN, S_OUT, ZC, PAD, wrap, clamp } = W
      if (disposed || !view.current || !fpv.current || !top.current || !strip.current) return
      if (!webglOk()) { setGl('none'); return }
      const canvas = view.current, fctx = fpv.current.getContext('2d')!, tctx = top.current.getContext('2d')!, sctx = strip.current.getContext('2d')!
      const sim = new WhoopSim({ seed: (Math.random() * 1e9) | 0 })
      const toT = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y) // ENU → three

      // ---------- sahne ----------
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8d939a)
      const cam = new THREE.PerspectiveCamera(50, 4 / 3, 0.05, 80); cam.layers.enable(1)
      const fpvCam = new THREE.PerspectiveCamera(100, FW / FH, 0.02, 40); fpvCam.matrixAutoUpdate = false
      const rt = new THREE.WebGLRenderTarget(FW, FH)
      scene.add(new THREE.AmbientLight(0xffffff, 0.78))
      const sun = new THREE.DirectionalLight(0xffffff, 0.4); sun.position.set(3, 8, 2); scene.add(sun)

      const lam = (color: number) => new THREE.MeshLambertMaterial({ color })
      const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(col)); b.position.set(x, y, z); scene.add(b) }
      ;(function buildRoom() {
        const c = document.createElement('canvas'); c.width = 1000; c.height = 800
        const g = c.getContext('2d')!
        g.fillStyle = '#b9bcbc'; g.fillRect(0, 0, 1000, 800)
        for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${(90 + Math.random() * 90) | 0},${(90 + Math.random() * 90) | 0},${(95 + Math.random() * 90) | 0},.12)`; g.fillRect(Math.random() * 1000, Math.random() * 800, 3, 3) }
        g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 1.5
        for (let x = 0; x <= 1000; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 800); g.stroke() }
        for (let y = 0; y <= 800; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(1000, y); g.stroke() }
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#222'; g.fillRect(470 + i * 12, 560 + j * 12, 12, 12) } // kalibrasyon damalı
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }))
        floor.rotation.x = -Math.PI / 2; scene.add(floor)
        const wm = lam(0xc9c5b8), wm2 = lam(0xa9adb0)
        const wall = (w: number, h: number, x: number, y: number, z: number, ry: number, m: TT.Material) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; scene.add(p) }
        wall(10, 3.6, 0, 1.8, -4, 0, wm); wall(10, 3.6, 0, 1.8, 4, Math.PI, wm2); wall(8, 3.6, -5, 1.8, 0, Math.PI / 2, wm2); wall(8, 3.6, 5, 1.8, 0, -Math.PI / 2, wm)
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), lam(0x8a8478)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.6; scene.add(ceil)
        const lm = new THREE.MeshBasicMaterial({ color: 0xffffff })
        for (let i = -2; i <= 2; i++) for (const z of [-2, 1.5]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.6), lm); l.rotation.x = Math.PI / 2; l.position.set(i * 1.9, 3.55, z); scene.add(l) }
        // kepenk, raflar, kutular (hiçbiri macenta değil: dedektörü yanıltmaz)
        for (let i = 0; i < 14; i++) box(3.4, 0.09, 0.03, -2.4, 0.2 + i * 0.2, -3.97, i % 2 ? 0x9ea3a6 : 0x868b8f)
        for (let k = 0; k < 3; k++) {
          const x = 1 + k * 1.35
          box(0.05, 2.2, 0.5, x - 0.6, 1.1, -3.6, 0x4a4f55); box(0.05, 2.2, 0.5, x + 0.6, 1.1, -3.6, 0x4a4f55)
          for (let s = 0; s < 3; s++) {
            box(1.2, 0.04, 0.5, x, 0.5 + s * 0.7, -3.6, 0xd98a2b)
            box(0.45, 0.3, 0.4, x - 0.25, 0.68 + s * 0.7, -3.6, [0xb89a6a, 0x3d6fb0, 0xe6c84a][(s + k) % 3])
            box(0.3, 0.22, 0.35, x + 0.3, 0.64 + s * 0.7, -3.6, [0x2f7f5f, 0xb89a6a, 0x555a60][(s + k) % 3])
          }
        }
        box(1.4, 0.75, 0.7, -4.3, 0.375, 2.4, 0x6d7378); box(0.6, 0.5, 0.5, -4.4, 0.25, -1.2, 0xb89a6a); box(0.5, 0.9, 0.5, 4.5, 0.45, 2.8, 0x3d6fb0); box(0.8, 0.4, 0.6, 4.4, 0.2, -2.2, 0xe6c84a)
        const pad = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshBasicMaterial({ color: 0x1a9850 })); pad.rotation.x = -Math.PI / 2; pad.position.copy(toT(PAD.x, PAD.y, 0.004)); scene.add(pad)
      })()

      // ---------- kapılar ----------
      const gateMat = lam(0xb93ab6), footMat = lam(0x8b9096)
      interface GObj { grp: TT.Group; hl: TT.LineSegments; lab: TT.Sprite | null }
      let gobj: GObj[] = [], selected = 0
      const labelSprite = (txt: string) => {
        const c = document.createElement('canvas'); c.width = 128; c.height = 64
        const g = c.getContext('2d')!; g.font = 'bold 44px monospace'; g.textAlign = 'center'; g.fillStyle = '#111'; g.fillText(txt, 64, 48)
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(0.5, 0.25, 1); s.layers.set(1)
        return s
      }
      const makeGateObj = (): GObj => {
        const grp = new THREE.Group(), b = (S_OUT - S_IN) / 2, th = 0.02
        const mk = (sx: number, sy: number, sz: number, px: number, py: number, pz: number, m: TT.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(px, py, pz); grp.add(o) }
        mk(th, S_OUT, b, 0, ZC, S_IN / 2 + b / 2, gateMat); mk(th, S_OUT, b, 0, ZC, -(S_IN / 2 + b / 2), gateMat)
        mk(th, b, S_IN, 0, ZC + S_IN / 2 + b / 2, 0, gateMat); mk(th, b, S_IN, 0, ZC - S_IN / 2 - b / 2, 0, gateMat)
        mk(0.5, 0.03, 0.04, 0, 0.015, 0.4, footMat); mk(0.5, 0.03, 0.04, 0, 0.015, -0.4, footMat); mk(0.03, 0.1, 0.03, 0, 0.05, 0.4, footMat); mk(0.03, 0.1, 0.03, 0, 0.05, -0.4, footMat)
        const hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.06, S_OUT + 0.06, S_OUT + 0.06)), new THREE.LineBasicMaterial({ color: 0xffd400 }))
        hl.position.y = ZC; hl.layers.set(1); grp.add(hl)
        scene.add(grp)
        return { grp, hl, lab: null }
      }
      const placeGate = (i: number) => { const g = sim.gates[i], o = gobj[i]; o.grp.position.copy(toT(g.x, g.y, 0)); o.grp.rotation.y = g.yaw }
      const select = (i: number) => { selected = clamp(i, 0, sim.gates.length - 1); gobj.forEach((o, k) => { o.hl.visible = k === selected }) }
      const syncGates = () => {
        while (gobj.length > sim.gates.length) { const o = gobj.pop()!; scene.remove(o.grp) }
        while (gobj.length < sim.gates.length) gobj.push(makeGateObj())
        gobj.forEach((o, i) => { if (o.lab) o.grp.remove(o.lab); o.lab = labelSprite('G' + i); o.lab.position.y = ZC + S_OUT / 2 + 0.2; o.grp.add(o.lab); placeGate(i) })
        select(selected)
        updatePathLine()
      }
      const pathLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x2f6fd0, transparent: true, opacity: 0.55 }))
      pathLine.layers.set(1); pathLine.frustumCulled = false; scene.add(pathLine)
      function updatePathLine() {
        const P = sim.path.pts, arr = new Float32Array((P.length + 1) * 3)
        for (let j = 0; j <= P.length; j++) { const p = P[j % P.length], v = toT(p.x, p.y, ZC); arr[j * 3] = v.x; arr[j * 3 + 1] = v.y; arr[j * 3 + 2] = v.z }
        pathLine.geometry.setAttribute('position', new THREE.BufferAttribute(arr, 3))
      }

      // ---------- drone modeli ----------
      const drone = new THREE.Group(); drone.matrixAutoUpdate = false; scene.add(drone)
      {
        const bm = lam(0x202225), dm = lam(0xf2f2f2)
        drone.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.05), bm))
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.025), lam(0xe8590c)); nose.position.set(0.045, 0.012, 0); drone.add(nose)
        for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 18), dm); d.rotation.x = Math.PI / 2; d.position.set(sx * 0.055, 0, sz * 0.055); drone.add(d) }
        drone.traverse((o) => o.layers.set(1)) // drone kendi kamerasında görünmez
      }
      const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2f6fd0, wireframe: true })); ghost.layers.set(1); scene.add(ghost)

      // ---------- 3B kamera ve giriş ----------
      const orbit = { az: 1.05, el: 0.72, dist: 8.2 }
      const updateCam = () => {
        const tg = toT(0, 0, 0.4), ce = Math.cos(orbit.el)
        cam.position.set(tg.x + orbit.dist * ce * Math.cos(orbit.az), tg.y + orbit.dist * Math.sin(orbit.el), tg.z + orbit.dist * ce * Math.sin(orbit.az)); cam.lookAt(tg)
      }
      const ray = new THREE.Raycaster(), ptrs = new Map<number, { x: number; y: number }>()
      let dragGate: number | null = null, dragOff = { x: 0, y: 0 }, pinch = 0
      const setRay = (e: { clientX: number; clientY: number }) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam) }
      const pickGate = (e: { clientX: number; clientY: number }): number => {
        setRay(e)
        const hit = ray.intersectObjects(gobj.map((o) => o.grp), true)[0]
        if (!hit) return -1
        let o: TT.Object3D | null = hit.object
        while (o && !gobj.some((g) => g.grp === o)) o = o.parent
        return o ? gobj.findIndex((g) => g.grp === o) : -1
      }
      const groundPt = () => { const o = ray.ray.origin, d = ray.ray.direction; if (Math.abs(d.y) < 1e-4) return null; const k = -o.y / d.y; return k > 0 ? { x: o.x + k * d.x, y: -(o.z + k * d.z) } : null }
      const onDown = (e: PointerEvent) => {
        canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (ptrs.size === 1) {
          const gi = pickGate(e)
          if (gi >= 0) { dragGate = gi; select(gi); const p = groundPt(); dragOff = p ? { x: sim.gates[gi].x - p.x, y: sim.gates[gi].y - p.y } : { x: 0, y: 0 }; canvas.style.cursor = 'move'; syncSel() }
        } else { dragGate = null; const a = [...ptrs.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }
      }
      const onMove = (e: PointerEvent) => {
        const p = ptrs.get(e.pointerId); if (!p) return
        const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY
        if (ptrs.size >= 2) { const a = [...ptrs.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch > 0) orbit.dist = clamp(orbit.dist * pinch / d, 2.5, 16); pinch = d }
        else if (dragGate !== null) {
          setRay(e); const q = groundPt()
          if (q) { const g = sim.gates[dragGate]; g.x = clamp(q.x + dragOff.x, -4.2, 4.2); g.y = clamp(q.y + dragOff.y, -3.2, 3.2); placeGate(dragGate); sim.rebuildPath(); updatePathLine() }
        } else { orbit.az += dx * 0.006; orbit.el = clamp(orbit.el + dy * 0.005, 0.12, 1.5) }
      }
      const onUp = (e: PointerEvent) => { ptrs.delete(e.pointerId); dragGate = null; pinch = 0; canvas.style.cursor = 'grab' }
      const rotSel = (d: number) => { const g = sim.gates[selected]; g.yaw = wrap(g.yaw + d); placeGate(selected); sim.rebuildPath(); updatePathLine() }
      const onWheel = (e: WheelEvent) => {
        e.preventDefault()
        const gi = pickGate(e)
        if (gi >= 0) { select(gi); syncSel(); rotSel(Math.sign(e.deltaY) * Math.PI / 36) } else orbit.dist = clamp(orbit.dist * (1 + Math.sign(e.deltaY) * 0.08), 2.5, 16)
      }
      canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp)
      canvas.addEventListener('wheel', onWheel, { passive: false })
      const resize = () => { const r = canvas.parentElement!.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix() }
      const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement!)

      // ---------- Python ----------
      const client = new WhoopPyClient()
      let pyp: PythonPlanner | null = null, pyOut: string[] = []
      client.onLine = (text) => { pyOut = [...pyOut.slice(-7), text]; live.current.setPy((s) => ({ ...s, out: pyOut })) }
      const toBuiltin = () => { sim.planner = null; pyp = null; client.stop(); live.current.setCtl('builtin') }

      // ---------- arayüz bağları ----------
      let timeScale = 1
      const syncSel = () => setHud((h) => ({ ...h, sel: selected }))
      const restart = () => sim.resetRun()
      api.current = {
        restart,
        setLaps: (n) => { sim.run.targetLaps = n },
        setSpeed: (v) => { sim.run.vmax = v },
        setTimeScale: (k) => { timeScale = k },
        rot: rotSel,
        add: () => {
          if (sim.gates.length >= MAX_GATES) return
          const a = sim.gates[sim.gates.length - 1], b = sim.gates[0]
          sim.gates.push({ x: clamp((a.x + b.x) / 2 * 1.25, -4, 4), y: clamp((a.y + b.y) / 2 * 1.25, -3, 3), yaw: Math.atan2(b.y - a.y, b.x - a.x), dir: 1 })
          selected = sim.gates.length - 1; sim.resetRun(); syncGates()
        },
        del: () => {
          if (sim.gates.length <= MIN_GATES) return
          sim.gates.splice(selected, 1); selected = Math.min(selected, sim.gates.length - 1); sim.resetRun(); syncGates()
        },
        resetLayout: () => { sim.setGates(defaultLayout()); selected = 0; syncGates() },
        setCtl: async (c, src) => {
          if (c === 'builtin') { toBuiltin(); live.current.setPy({ status: 'idle', error: null, out: [], calls: 0, ms: 0 }); return }
          pyOut = []
          live.current.setPy({ status: 'loading', error: null, out: [], calls: 0, ms: 0 })
          try {
            await client.start(src ?? '')
            if (disposed) return
            pyp = new PythonPlanner(client)
            sim.planner = pyp.planner
            sim.resetRun()
            live.current.setCtl('python'); live.current.setPy((s) => ({ ...s, status: 'running' }))
          } catch (e) {
            if (disposed) return
            toBuiltin()
            live.current.setPy({ status: 'error', error: String((e as Error)?.message ?? e), out: pyOut, calls: 0, ms: 0 })
          }
        },
      }

      // ---------- çizimler ----------
      const css = getComputedStyle(root.current ?? document.documentElement)
      const col = (n: string, fb: string) => css.getPropertyValue(n).trim() || fb
      const C = { panel: col('--surface', '#fff'), line: col('--border', '#ccd'), ink: col('--text', '#111'), mute: col('--muted', '#667'), ok: '#1a9850', bad: '#d73027', next: '#e8a400', est: '#2f6fd0', gate: '#b93ab6' }
      const fimg = fctx.createImageData(FW, FH), rgba = new Uint8Array(FW * FH * 4)
      const drawFpv = () => {
        for (let y = 0; y < FH; y++) { const si = (FH - 1 - y) * FW * 4, di = y * FW * 4; for (let k = 0; k < FW * 4; k++) fimg.data[di + k] = rgba[si + k] }
        fctx.putImageData(fimg, 0, 0)
        const ap = sim.ap
        for (const q of sim.quads) {
          const isNext = q.ok && q.gate === ap.target
          fctx.lineWidth = isNext ? 2.5 : 1.2; fctx.strokeStyle = isNext ? C.next : q.ok ? '#3a6fd8' : 'rgba(255,255,255,.7)'
          fctx.beginPath(); q.c.forEach((p, i) => (i ? fctx.lineTo(p[0], p[1]) : fctx.moveTo(p[0], p[1]))); fctx.closePath(); fctx.stroke()
          for (const p of q.c) {
            if (q.ok) { fctx.fillStyle = C.ok; fctx.beginPath(); fctx.arc(p[0], p[1], 3.2, 0, 7); fctx.fill() }
            else { fctx.strokeStyle = C.bad; fctx.lineWidth = 1.5; fctx.strokeRect(p[0] - 3, p[1] - 3, 6, 6) }
          }
        }
      }
      const drawTop = () => {
        const w = top.current!.width, h = top.current!.height, sc = w / 7, X = (x: number) => w / 2 + x * sc, Y = (y: number) => h / 2 - y * sc
        tctx.fillStyle = C.panel; tctx.fillRect(0, 0, w, h); tctx.strokeStyle = C.line; tctx.lineWidth = 1
        for (let i = -4; i <= 4; i++) { tctx.beginPath(); tctx.moveTo(X(i), 0); tctx.lineTo(X(i), h); tctx.stroke(); tctx.beginPath(); tctx.moveTo(0, Y(i)); tctx.lineTo(w, Y(i)); tctx.stroke() }
        tctx.lineWidth = 1.5; tctx.setLineDash([4, 4]); tctx.beginPath(); sim.path.pts.forEach((p, i) => (i ? tctx.lineTo(X(p.x), Y(p.y)) : tctx.moveTo(X(p.x), Y(p.y)))); tctx.closePath(); tctx.stroke(); tctx.setLineDash([])
        tctx.strokeStyle = C.ok; tctx.lineWidth = 2.5; tctx.beginPath(); tctx.arc(X(PAD.x), Y(PAD.y), 6, 0, 7); tctx.stroke()
        tctx.lineCap = 'round'; tctx.font = '600 11px monospace'
        sim.gates.forEach((g, i) => {
          const ex = -Math.sin(g.yaw) * S_OUT / 2, ey = Math.cos(g.yaw) * S_OUT / 2
          tctx.strokeStyle = i === sim.ap.target && sim.run.phase === 'fly' ? C.next : C.gate; tctx.lineWidth = 7
          tctx.beginPath(); tctx.moveTo(X(g.x - ex), Y(g.y - ey)); tctx.lineTo(X(g.x + ex), Y(g.y + ey)); tctx.stroke()
          tctx.strokeStyle = C.panel; tctx.lineWidth = 3; tctx.beginPath(); tctx.moveTo(X(g.x - ex * 0.6), Y(g.y - ey * 0.6)); tctx.lineTo(X(g.x + ex * 0.6), Y(g.y + ey * 0.6)); tctx.stroke()
          tctx.fillStyle = C.mute; tctx.fillText('G' + i, X(g.x + ex * 1.5) - 8, Y(g.y + ey * 1.5) + 4)
        })
        tctx.strokeStyle = C.est; tctx.lineWidth = 2
        const tr = sim.trail
        for (let i = 1; i < tr.length; i++) { tctx.globalAlpha = i / tr.length; tctx.beginPath(); tctx.moveTo(X(tr[i - 1][0]), Y(tr[i - 1][1])); tctx.lineTo(X(tr[i][0]), Y(tr[i][1])); tctx.stroke() }
        tctx.globalAlpha = 1; tctx.save(); tctx.translate(X(sim.dr.p[0]), Y(sim.dr.p[1])); tctx.rotate(-sim.dr.psi); tctx.fillStyle = C.ink
        tctx.beginPath(); tctx.moveTo(9, 0); tctx.lineTo(-6, 5); tctx.lineTo(-3, 0); tctx.lineTo(-6, -5); tctx.closePath(); tctx.fill(); tctx.restore()
      }
      const drawStrip = () => {
        const w = strip.current!.width, h = strip.current!.height, x0 = 96, gh = h - 34, hist = sim.hist
        sctx.fillStyle = C.panel; sctx.fillRect(0, 0, w, h); sctx.font = '600 11px monospace'
        const ser: Array<[string, string, (e: (typeof hist)[number]) => number]> = [[lang === 'en' ? 'THROTTLE' : 'İTKİ', C.ink, (e) => e.thr * 2 - 1], ['ROLL', C.est, (e) => e.roll], ['PITCH', C.ok, (e) => e.pitch], ['YAW', C.gate, (e) => e.yaw]]
        sctx.strokeStyle = C.line; sctx.beginPath(); sctx.moveTo(x0, 28 + gh / 2 - 10); sctx.lineTo(w - 8, 28 + gh / 2 - 10); sctx.stroke()
        const t1 = sim.simT, X = (tt: number) => x0 + (w - 8 - x0) * (1 - (t1 - tt) / 6)
        ser.forEach((s, i) => {
          sctx.strokeStyle = sctx.fillStyle = s[1]; sctx.fillRect(8, 30 + i * 14, 14, 3); sctx.fillText(s[0], 28, 35 + i * 14)
          sctx.lineWidth = 1.4; sctx.beginPath(); hist.forEach((e, k) => { const y = 18 + gh / 2 - s[2](e) * (gh / 2 - 6); if (k) sctx.lineTo(X(e.t), y); else sctx.moveTo(X(e.t), y) }); sctx.stroke()
        })
        sctx.fillStyle = C.mute; sctx.fillText('FIX', 8, h - 6)
        for (let k = 1; k < hist.length; k++) { sctx.fillStyle = hist[k].fix ? C.ok : C.bad; const xa = X(hist[k - 1].t); sctx.fillRect(xa, h - 14, Math.max(1, X(hist[k].t) - xa + 0.5), 8) }
      }

      // ---------- ana döngü ----------
      let raf = 0, last = performance.now(), uiT = 0
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000) * timeScale; last = now
        sim.advance(dt)
        // FPV: render → piksel oku → dedektör + kestirici
        const ax = sim.camAxes()
        fpvCam.matrix.makeBasis(toT(ax.r[0], ax.r[1], ax.r[2]), toT(ax.up[0], ax.up[1], ax.up[2]), toT(-ax.f[0], -ax.f[1], -ax.f[2]))
        fpvCam.matrix.setPosition(toT(sim.dr.p[0], sim.dr.p[1], sim.dr.p[2])); fpvCam.updateMatrixWorld(true)
        renderer.setRenderTarget(rt); renderer.render(scene, fpvCam); renderer.setRenderTarget(null)
        renderer.readRenderTargetPixels(rt, 0, 0, FW, FH, rgba)
        sim.sense(rgba, true)
        drawFpv()
        const b = sim.bodyAxes()
        drone.matrix.makeBasis(toT(b.f[0], b.f[1], b.f[2]), toT(b.u[0], b.u[1], b.u[2]), toT(-b.l[0], -b.l[1], -b.l[2])); drone.matrix.setPosition(toT(sim.dr.p[0], sim.dr.p[1], sim.dr.p[2])); drone.matrixWorldNeedsUpdate = true
        ghost.position.copy(toT(sim.ap.p[0], sim.ap.p[1], sim.ap.p[2]))
        updateCam(); renderer.render(scene, cam); drawTop(); drawStrip()
        if (pyp?.state === 'error') { const msg = pyp.error; toBuiltin(); live.current.setPy({ status: 'error', error: msg, out: pyOut, calls: 0, ms: 0 }) }
        if (now - uiT > 100) {
          uiT = now
          const r = sim.run
          setHud({ clock: r.clock, lap: r.laps.length, laps: r.targetLaps, gate: r.gates, total: totalCrossings(r.targetLaps, sim.gates.length), last: r.laps.length ? r.laps[r.laps.length - 1] : null, best: r.laps.length ? Math.min(...r.laps) : null, spd: sim.speed(), h: sim.dr.p[2], err: sim.estError * 100, phase: r.phase, fix: sim.ap.fix, hits: r.hits, lapList: r.laps.slice(-10), sel: selected, src: sim.planSource })
          if (pyp) live.current.setPy((s) => (s.status === 'running' ? { ...s, calls: pyp!.calls, ms: Math.round(pyp!.avgMs * 10) / 10 } : s))
        }
        raf = requestAnimationFrame(frame)
      }
      syncGates(); resize()
      raf = requestAnimationFrame(frame)
      setGl('ok')
      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); client.stop(); api.current = null
        canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp); canvas.removeEventListener('wheel', onWheel)
        scene.traverse((o) => { const m = o as TT.Mesh; m.geometry?.dispose(); const mat = m.material as TT.Material | TT.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => { (x as TT.MeshBasicMaterial).map?.dispose(); x.dispose() }) })
        rt.dispose(); renderer.dispose()
      }
    })()
    return () => { disposed = true; cleanup?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pyBusy = py.status === 'loading'
  const phase = PHASE_LABEL[hud.phase][lang]
  return (
    <div className="wh" ref={root} data-testid="whoop-scene" data-gl={gl}>
      {gl !== 'ok' && <p className="wh-msg">{gl === 'none' ? t('Bu sahne için WebGL gerekli.', 'This scene needs WebGL.') : t('3B sahne yükleniyor…', 'Loading the 3D scene…')}</p>}
      <div className="wh-main" hidden={gl !== 'ok'}>
        <div className="wh-panel wh-stage">
          <span className="wh-tag">{t('3B SAHNE', '3D SCENE')}</span>
          {hud.hits > 0 && <span className="wh-flash" role="status">{t(`ÇERÇEVEYE TEMAS: ${hud.hits}`, `FRAME HITS: ${hud.hits}`)}</span>}
          <canvas ref={view} className="wh-view" aria-label={t('Oda ve drone, üstten üç boyutlu görünüm', 'Room and drone, 3D overview')} />
          <p className="wh-hint">{t('Kapıyı sürükle: taşı · Tekerlek: döndür · Boşluğu sürükle: kamera', 'Drag a gate: move · Wheel: rotate · Drag empty space: camera')}</p>
        </div>
        <div className="wh-side">
          <div className="wh-panel">
            <span className="wh-tag">FPV</span>
            <span className={`wh-fix ${hud.fix ? 'ok' : 'bad'}`} data-testid="wh-fix">{hud.fix ? 'FIX' : 'NO FIX'}</span>
            <canvas ref={fpv} width={400} height={300} aria-label={t('Drone kamerası ve algılanan kapı köşeleri', 'Drone camera and detected gate corners')} />
            <div className="wh-legend"><span><i className="ok" />{t('köşe kullanıldı', 'corner used')}</span><span><i className="bad" />{t('kullanılmadı', 'not used')}</span><span><i className="next" />{t('sıradaki kapı', 'next gate')}</span></div>
          </div>
          <div className="wh-panel">
            <span className="wh-tag">{t('ÜSTTEN · 1 m', 'TOP VIEW · 1 m')}</span>
            <canvas ref={top} width={400} height={300} aria-label={t('Üstten görünüm ve kestirilen iz', 'Top view and estimated trail')} />
            <div className="wh-legend"><span><i className="est" />{t('kestirilen iz', 'estimated trail')}</span><span><i className="ink" />{t('gerçek konum', 'true position')}</span></div>
          </div>
        </div>
      </div>

      <div className="wh-panel" hidden={gl !== 'ok'}>
        <div className="wh-stats" data-testid="wh-stats">
          <div><small>{t('SAAT', 'CLOCK')}</small><b>{nf(lang, hud.clock)}</b> s</div>
          <div><small>{t('TUR', 'LAP')}</small><b data-testid="wh-lap">{hud.lap}/{hud.laps}</b></div>
          <div><small>{t('KAPI', 'GATES')}</small><b data-testid="wh-gate">{hud.gate}/{hud.total}</b></div>
          <div><small>{t('SON TUR', 'LAST LAP')}</small><b>{hud.last === null ? '–' : nf(lang, hud.last)}</b></div>
          <div><small>{t('EN İYİ', 'BEST')}</small><b>{hud.best === null ? '–' : nf(lang, hud.best)}</b></div>
          <div><small>{t('HIZ m/s', 'SPEED m/s')}</small><b>{nf(lang, hud.spd)}</b></div>
          <div><small>{t('YÜKSEKLİK m', 'HEIGHT m')}</small><b>{nf(lang, hud.h)}</b></div>
          <div><small>{t('KESTİRİM HATASI', 'ESTIMATE ERROR')}</small><b>{nf(lang, hud.err, 0)}</b> cm</div>
          <div><small>{t('FAZ', 'PHASE')}</small><b data-testid="wh-phase">{phase}</b></div>
          <div><small>{t('DENETLEYİCİ', 'CONTROLLER')}</small><b>{hud.src === 'external' ? 'Python' : t('Yerleşik', 'Built-in')}</b></div>
        </div>
        <p className="wh-laps">{t('Turlar (s): ', 'Laps (s): ')}{hud.lapList.length ? hud.lapList.map((l, i) => `${i + 1}) ${nf(lang, l)}`).join('   ') : '–'}{hud.hits ? `   · ${t('çerçeveye temas', 'frame hits')}: ${hud.hits}` : ''}</p>
      </div>

      <div className="wh-panel wh-ctl" hidden={gl !== 'ok'}>
        <button type="button" className="btn btn-primary" onClick={() => api.current?.restart()} data-testid="wh-restart">{t('Yeniden başlat', 'Restart')}</button>
        <label>{t('Hız', 'Speed')} <input type="range" min={1} max={3.5} step={0.1} value={speed} onChange={(e) => { setSpeed(+e.target.value); api.current?.setSpeed(+e.target.value) }} /><span>{nf(lang, speed, 1)} m/s</span></label>
        <label>{t('Tur', 'Laps')} <select value={laps} onChange={(e) => { setLaps(+e.target.value); api.current?.setLaps(+e.target.value) }}><option>3</option><option>5</option><option>10</option></select></label>
        <label>{t('Zaman', 'Time')} <select defaultValue="1" onChange={(e) => api.current?.setTimeScale(+e.target.value)}><option value="1">1×</option><option value="0.5">0.5×</option><option value="0.25">0.25×</option></select></label>
        <span className="wh-grp">
          <span>{t('Seçili', 'Selected')}: G{hud.sel}</span>
          <button type="button" className="btn btn-ghost" aria-label={t('Seçili kapıyı sola döndür', 'Rotate selected gate left')} onClick={() => api.current?.rot(Math.PI / 12)}>⟲</button>
          <button type="button" className="btn btn-ghost" aria-label={t('Seçili kapıyı sağa döndür', 'Rotate selected gate right')} onClick={() => api.current?.rot(-Math.PI / 12)}>⟳</button>
          <button type="button" className="btn btn-ghost" onClick={() => api.current?.add()}>{t('+ Kapı', '+ Gate')}</button>
          <button type="button" className="btn btn-ghost" onClick={() => api.current?.del()}>{t('Kapıyı sil', 'Delete gate')}</button>
          <button type="button" className="btn btn-ghost" onClick={() => api.current?.resetLayout()}>{t('Düzeni sıfırla', 'Reset layout')}</button>
        </span>
      </div>

      <div className="wh-panel" hidden={gl !== 'ok'}><span className="wh-tag">{t('STİCKLER · son 6 s', 'STICKS · last 6 s')}</span><canvas ref={strip} width={1100} height={120} className="wh-strip" aria-label={t('Gaz, yuvarlanma, yunuslama ve sapma komutları', 'Throttle, roll, pitch and yaw commands')} /></div>

      <section className="wh-panel wh-py" hidden={gl !== 'ok'} aria-label={t('Python ile kontrol', 'Control with Python')}>
        <h3>{t("Python'dan kontrol", 'Control from Python')}</h3>
        <p>{t('Otopilot konumunu yalnızca kamera pikselleri, IMU duruşu ve ivmeölçerden bulur (kapı haritası bilinir). Yerleşik denetleyici varsayılandır; aşağıdaki Python işlevini yazarsan simülatör her ~20 ms\'de ona durumu (kestirim) gönderir, o da istenen ivmeyi döndürür. Eğim sınırı ve itki çevirisi her zaman simülatörde kalır. Hata ya da sonsuz döngüde yerleşik denetleyiciye dönülür.',
          'The autopilot finds its position only from camera pixels, the IMU attitude and the accelerometer (the gate map is known). The built-in controller is the default; write the Python function below and the simulator sends it the estimated state about every 20 ms and uses the acceleration it returns. Tilt limits and thrust conversion always stay in the simulator. On an error or an infinite loop it falls back to the built-in controller.')}</p>
        <textarea className="wh-code" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} rows={26} aria-label={t('Python kodu', 'Python code')} data-testid="wh-code" />
        <p className="wh-actions">
          <button type="button" className="btn btn-primary" disabled={pyBusy} onClick={() => api.current?.setCtl('python', code)} data-testid="wh-py-run">{pyBusy ? t('Python yükleniyor…', 'Loading Python…') : ctl === 'python' ? t('Kodu yeniden yükle ve uç', 'Reload code and fly') : t('Python ile uç', 'Fly with Python')}</button>
          {ctl === 'python' && <button type="button" className="btn btn-ghost" onClick={() => api.current?.setCtl('builtin')}>{t('Yerleşik denetleyiciye dön', 'Back to built-in controller')}</button>}
          <button type="button" className="btn btn-ghost" onClick={() => setCode(lang === 'en' ? WHOOP_PY_EXAMPLE_EN : WHOOP_PY_EXAMPLE_TR)}>{t('Örnek kod', 'Example code')}</button>
          <small>{pyBusy ? t('Python çalışma zamanı yükleniyor (ilk seferde birkaç saniye)…', 'Loading the Python runtime (a few seconds the first time)…') : ctl === 'python' && py.status === 'running' ? t(`Python çalışıyor · ${py.calls} çağrı · ortalama ${py.ms} ms`, `Python running · ${py.calls} calls · avg ${py.ms} ms`) : ''}</small>
        </p>
        {py.error && <pre className="wh-err" role="alert">{py.error}{'\n'}{t('→ Yerleşik denetleyiciye dönüldü.', '→ Fell back to the built-in controller.')}</pre>}
        {py.out.length > 0 && <pre className="wh-out">{py.out.join('\n')}</pre>}
      </section>
    </div>
  )
}
