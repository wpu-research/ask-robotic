'use client'
// Kod laboratuvarının 3B oynatıcısı: worker'dan dönen izi (Sample[]) oynatır. three.js yalnız istemcide, dinamik import ile yüklenir
// (Drone3D ile aynı sahne kiti: createP3Stage, makeQuadModel, CamRig). İz değişince oynatma baştan başlar; kaldırılınca her şey
// serbest bırakılır. Hareket azaltma tercihinde kendiliğinden oynamaz.
import { useEffect, useRef, useState } from 'react'
import type { Sample } from '@/lib/drone/pyodide/bridge'
import type { CamMode } from './scene3d/kit'
import type { Selection } from '@/lib/drone/garaj'

const SPEEDS = [0.5, 1, 2, 4]
const CAMS: Array<[CamMode, string, string]> = [['chase', 'Takip', 'Chase'], ['top', 'Üstten', 'Top'], ['free', 'Serbest', 'Free']]

interface Handle { load(traj: Sample[], markers: Array<[number, number, number]>): void; seek(t: number): void; dispose(): void; setCam(m: CamMode): void; end(): number; time(): number }

/** parts verilirse (Drone Lab) sahnede öğrencinin kendi drone'u (garaj modeli) çizilir; yoksa genel quad. */
export function CodeDrone3D({ traj, markers, lang, parts }: { traj: Sample[]; markers: Array<[number, number, number]>; lang: 'tr' | 'en'; parts?: Selection }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const host = useRef<HTMLDivElement>(null)
  const hudRef = useRef<HTMLPreElement>(null)
  const sc = useRef<Handle | null>(null)
  const [gl, setGl] = useState<'wait' | 'ok' | 'none'>('wait')
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [cam, setCam] = useState<CamMode>('free')
  const [pos, setPos] = useState(0)
  const live = useRef({ playing, speed, traj, markers })
  live.current = { playing, speed, traj, markers }
  const [ready, setReady] = useState(0)
  const partsKey = parts ? JSON.stringify(parts) : ''

  useEffect(() => {
    let disposed = false, cleanup: (() => void) | null = null
    ;(async () => {
      const [{ createP3Stage, webglOk }, THREE, kit, { makeQuadModel, QUAD_X_ROTOR }, { DEG }, quadMod] = await Promise.all([
        import('@/components/ml/projeler/stage3d'), import('three'), import('./scene3d/kit'),
        import('@/components/ml/projeler/scenes/drone-model'), import('@/lib/drone/physics'),
        partsKey ? Promise.all([import('./scene3d/quad/quad'), import('./scene3d/quad/mats')]) : Promise.resolve(null),
      ])
      if (disposed || !host.current) return
      if (!webglOk()) { setGl('none'); return }
      const stage = createP3Stage(host.current, { shadows: false })
      stage.scene.background = new THREE.Color(0xdfe9f3)
      stage.scene.fog = new THREE.Fog(0xdfe9f3, 18, 45)
      stage.scene.add(kit.makeGround(40, 1))
      const pad = kit.makePad(0.9); stage.scene.add(pad.group)
      let model: { group: import('three').Group; rotors: import('three').Group[] }
      if (quadMod && partsKey) {
        // öğrencinin drone'u: gerçek ölçekli garaj modeli (HDRI ışık); sahnede okunur olsun diye 2× büyütülür
        const [{ buildQuad }, { applyLook }] = quadMod
        const lk = applyLook({ renderer: stage.renderer, scene: stage.scene, shadowRadius: 1.2, ground: [] })
        const qm = buildQuad(JSON.parse(partsKey) as Selection, lk.mats)
        model = qm; model.group.scale.setScalar(2)
        const prevDispose = stage.dispose; stage.dispose = () => { lk.dispose(); prevDispose() }
      } else { model = makeQuadModel({ motors: 4 }); model.group.scale.setScalar(0.35) }
      const holder = new THREE.Group(); holder.add(model.group); stage.scene.add(holder)
      const dropMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3, depthWrite: false })
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), dropMat); shadow.rotation.x = -Math.PI / 2; stage.scene.add(shadow)
      const mk = new THREE.Group(); stage.scene.add(mk)
      const trailMat = new THREE.LineBasicMaterial({ color: 0xf97316 })
      let trail: import('three').Line | null = null
      const cr = new kit.CamRig(stage, 2.6, 1.1)
      cr.home([2.6, 1.6, 3.6], new THREE.Vector3(0, 0.8, 0))
      cr.onUser = () => setCam('free')
      let data: Sample[] = [], time = 0, endT = 0, last = 0
      const spin = [0, 0, 0, 0]
      const v = new THREE.Vector3()

      const clearMarkers = () => { mk.traverse((o) => { const m = o as import('three').Mesh; m.geometry?.dispose() }); mk.clear() }
      const handle: Handle = {
        load(traj, marks) {
          data = traj; time = 0; endT = traj.length ? traj[traj.length - 1].t : 0
          if (trail) { stage.scene.remove(trail); trail.geometry.dispose(); trail = null }
          if (traj.length > 1) {
            const g = new THREE.BufferGeometry().setFromPoints(traj.map((s) => kit.enTo(s.x, s.y, s.z)))
            trail = new THREE.Line(g, trailMat); stage.scene.add(trail)
          }
          clearMarkers()
          for (const [x, y, z] of marks) {
            const m = kit.mesh(new THREE.TorusGeometry(0.25, 0.015, 6, 32), kit.std(0x22c55e, { transparent: true, opacity: 0.8 }), [0, 0, 0], false)
            m.rotation.x = Math.PI / 2; kit.enTo(x, y, z, m.position); mk.add(m)
          }
          if (!traj.length) { holder.position.set(0, 0.04, 0); holder.quaternion.identity() }
        },
        seek(tt) { time = Math.max(0, Math.min(endT, tt)) },
        setCam(m) { cr.setMode(m) },
        end: () => endT,
        time: () => time,
        dispose() { clearMarkers(); stage.dispose() },
      }
      const frameAt = () => {
        if (!data.length) return
        let lo = 0, hi = data.length - 1
        while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (data[mid].t <= time) lo = mid; else hi = mid - 1 }
        const a = data[lo], b = data[Math.min(lo + 1, data.length - 1)]
        const k = b.t > a.t ? Math.min(1, (time - a.t) / (b.t - a.t)) : 0
        const L = (p: number, q: number) => p + (q - p) * k
        kit.enTo(L(a.x, b.x), L(a.y, b.y), L(a.z, b.z), v)
        holder.position.copy(v); holder.position.y += 0.04
        // NED Euler: [roll, pitch, yaw] (rad); sapmada kısa yoldan interpolasyon gerekmez (örnekler sık)
        kit.attQuat([L(a.roll, b.roll) * DEG, L(a.pitch, b.pitch) * DEG, L(a.yaw, b.yaw) * DEG], holder.quaternion)
        shadow.position.set(v.x, 0.02, v.z); shadow.scale.setScalar(Math.max(0.3, 1 - v.y / 8)); dropMat.opacity = 0.3 * Math.max(0.2, 1 - v.y / 8)
        const m = a.m
        model.rotors.forEach((r, ri) => {
          const mi = QUAD_X_ROTOR.indexOf(ri as 0 | 1 | 2 | 3)
          const u = m[mi] ?? 0
          spin[ri] += (mi === 0 || mi === 1 ? 1 : -1) * (u > 0.005 ? 12 + 60 * Math.sqrt(u) : 0) * 0.016
          r.rotation.y = spin[ri]
        })
        if (trail) trail.geometry.setDrawRange(0, lo + 2)
        cr.update(v, a.yaw * DEG, 0.016)
      }
      stage.onFrame = (dt) => {
        const { playing: p, speed: sp } = live.current
        if (p && data.length) { time += dt * sp; if (time >= endT) { time = endT; setPlaying(false) } }
        frameAt()
        const n = performance.now()
        if (n - last > 120) {
          last = n
          setPos(endT > 0 ? time / endT : 0)
          const s = data.length ? data.reduce((acc, d) => (d.t <= time ? d : acc), data[0]) : null
          if (hudRef.current && s) hudRef.current.textContent = `t ${s.t.toFixed(1)} s\nx ${s.x.toFixed(2)}  y ${s.y.toFixed(2)}  z ${s.z.toFixed(2)} m\nroll ${s.roll.toFixed(0)}°  pitch ${s.pitch.toFixed(0)}°`
        }
      }
      sc.current = handle
      handle.load(live.current.traj, live.current.markers)
      setGl('ok'); setReady((r) => r + 1)
      cleanup = () => { sc.current = null; handle.dispose() }
    })()
    return () => { disposed = true; cleanup?.() }
  }, [partsKey])

  // iz ya da hedefler değişince yeniden yükle ve (hareket azaltma yoksa) oynat
  useEffect(() => {
    if (!sc.current) return
    sc.current.load(traj, markers)
    setPos(0)
    if (traj.length > 1 && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) setPlaying(true)
  }, [traj, markers, ready])

  const pickCam = (m: CamMode) => { setCam(m); sc.current?.setCam(m) }

  return (
    <div className="dr-3d" data-testid="drone-code-3d" data-gl={gl}>
      <div className="dr-3d-stage">
        <div className="dr-3d-view" ref={host}>
          {gl === 'wait' && <p className="dr-3d-msg">{t('3B sahne yükleniyor…', 'Loading the 3D scene…')}</p>}
          {gl === 'none' && <p className="dr-3d-msg">{t('3B görünüm için WebGL gerekli; sonuç paneli yine de çalışır.', '3D view needs WebGL; the result panel still works.')}</p>}
        </div>
        {gl === 'ok' && <pre className="dr-3d-hud" ref={hudRef} aria-live="off" />}
      </div>
      {gl === 'ok' && (
        <div className="dr-3d-bar">
          <button type="button" className="dr-btn" disabled={!traj.length} onClick={() => { if (sc.current && sc.current.time() >= sc.current.end()) sc.current.seek(0); setPlaying((x) => !x) }}>{playing ? t('Duraklat', 'Pause') : t('Oynat', 'Play')}</button>
          <button type="button" className="dr-btn ghost" disabled={!traj.length} onClick={() => { sc.current?.seek(0); setPlaying(true) }}>{t('Baştan', 'Restart')}</button>
          <input type="range" min={0} max={1000} value={Math.round(pos * 1000)} disabled={!traj.length} aria-label={t('Zaman', 'Time')}
            onChange={(e) => { const f = +e.target.value / 1000; sc.current?.seek(f * (sc.current?.end() ?? 0)); setPos(f) }} />
          <div className="dr-seg" role="group" aria-label={t('Hız', 'Speed')}>
            {SPEEDS.map((v) => <button key={v} type="button" aria-pressed={speed === v} onClick={() => setSpeed(v)}>{String(v).replace('.', lang === 'en' ? '.' : ',')}×</button>)}
          </div>
          <div className="dr-seg" role="group" aria-label={t('Kamera', 'Camera')}>
            {CAMS.map(([m, tr, en]) => <button key={m} type="button" aria-pressed={cam === m} onClick={() => pickCam(m)}>{t(tr, en)}</button>)}
          </div>
        </div>
      )}
    </div>
  )
}
