'use client'
// FPV uçuş simülatörü: klavye (WASD + oklar) ya da Gamepad ile Angle/Acro uçuş, 10 kapılı parkur, HUD (süre, kapı, hız).
// Fizik lib/drone/sim/FpvSim içinde sabit 500 Hz alt adımla çalışır; burada yalnız giriş toplanır ve sahne çizilir (rAF).
// three.js ve sahne yalnız istemcide, dinamik import ile yüklenir; kaldırılınca her şey serbest bırakılır.
import { useEffect, useRef, useState } from 'react'
import type { MeshStandardMaterial } from 'three'
import type { FlightMode } from '@/lib/drone/sim/params'
import { TouchSticks } from '@/lib/drone/sim/touch-sticks'
import { TouchControls, useTouchDevice } from './touch-controls'

type Lang = 'tr' | 'en'
type CamKind = 'chase' | 'fpv'
type PadProfile = 'standard' | 'rc'
interface Hud { time: number; passed: number; total: number; speed: number; alt: number; thr: number; msg: string; best: number | null; crashes: number; pad: string }

const nf = (lang: Lang, v: number, d = 1) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })

/** useGaraj: ?garaj=1 olmadan da kayıtlı drone'u (Drone Lab) kullan. onProgress: kalkış/kapı/bitiş (başarımlar için). */
export function FpvFlight({ lang, useGaraj, onProgress }: { lang: Lang; useGaraj?: boolean; onProgress?: (p: { alt: number; passed: number; total: number; finished: boolean }) => void }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const host = useRef<HTMLDivElement>(null)
  const [gl, setGl] = useState<'wait' | 'ok' | 'none'>('wait')
  const [mode, setMode] = useState<FlightMode>('angle')
  const [cam, setCam] = useState<CamKind>('chase')
  const [flown, setFlown] = useState(false) // ilk kalkıştan sonra ipucu kaybolur
  const touch = useTouchDevice()
  const [touchSticks] = useState(() => new TouchSticks())
  const [profile, setProfile] = useState<PadProfile>('standard')
  const [hud, setHud] = useState<Hud>({ time: 0, passed: 0, total: 10, speed: 0, alt: 0, thr: 0, msg: '', best: null, crashes: 0, pad: '' })
  // canlı değerler: animasyon döngüsü yeniden kurulmadan okunur
  const api = useRef<{ setMode(m: FlightMode): void; setCam(c: CamKind): void; reset(): void } | null>(null)
  /** Garajdan gelen drone (?garaj=1): ad, kütle, TWR; yoksa varsayılan 5" FPV. */
  const [garaj, setGaraj] = useState<{ name: string; kg: number; twr: number } | null>(null)
  const live = useRef({ profile })
  live.current = { profile }

  useEffect(() => {
    let disposed = false, cleanup: (() => void) | null = null
    ;(async () => {
      const [THREE, { createP3Stage, webglOk }, { QUAD_X_ROTOR }, kit, { FpvSim }, { KeyboardSticks, CONTROL_KEYS, padToSticks }, { QUAD_X }, { buildQuad, DEFAULT_FLIGHT_BUILD }, { applyLook }] = await Promise.all([
        import('three'), import('@/components/ml/projeler/stage3d'), import('@/components/ml/projeler/scenes/drone-model'), import('./scene3d/kit'),
        import('@/lib/drone/sim/fpv-sim'), import('@/lib/drone/sim/input'), import('@/lib/drone/physics'), import('./scene3d/quad/quad'), import('./scene3d/quad/mats'),
      ])
      if (disposed || !host.current) return
      if (!webglOk()) { setGl('none'); return }

      const stage = createP3Stage(host.current, { shadows: false })
      // kamerayı bu sahne yönetir: OrbitControls devre dışı (yoksa her karede kamerayı yeniden yönlendirir)
      stage.controls.enabled = false
      stage.controls.update = () => false
      const sc = stage.scene, camera = stage.camera
      sc.background = new THREE.Color(0xbcd4ea)
      sc.fog = new THREE.Fog(0xbcd4ea, 80, 260)
      const ground = kit.makeGround(500, 5, { color: 0x9db38f })
      sc.add(ground)
      const pad = kit.makePad(1.2)
      sc.add(pad.group)
      // fotogerçekçiye yakın drone: HDRI ortam, ACES, yumuşak gölge (zayıf GPU'da kendiliğinden kapanır; ?dq=low|high)
      const lk = applyLook({ renderer: stage.renderer, scene: sc, shadowRadius: 1.1, ground: [ground, pad.group] })

      // kapılar
      let quad: import('@/lib/drone/flight3d').QuadParams | undefined
      let parts: import('@/lib/drone/garaj').Selection = DEFAULT_FLIGHT_BUILD
      if (useGaraj || new URLSearchParams(window.location.search).get('garaj') === '1') {
        const { loadForFlight } = await import('@/lib/drone/garaj/handoff')
        const got = loadForFlight(window.localStorage)
        if (got) {
          quad = got.params
          parts = got.build.parts
          setGaraj({ name: got.build.name, kg: quad.massKg, twr: (4 * quad.maxThrustN) / (quad.massKg * 9.81) })
        }
      }
      if (disposed) return
      const sim = new FpvSim(quad)
      const gateMats: MeshStandardMaterial[] = []
      sim.gates.forEach((g, i) => {
        const grp = new THREE.Group()
        const mat = kit.std(0xf97316, { emissive: new THREE.Color(0x7c2d12), emissiveIntensity: 0.4 })
        gateMats.push(mat)
        const H = g.half, F = g.frame, W = 2 * (H + F)
        const bar = (w: number, h: number, x: number, y: number) => grp.add(kit.mesh(new THREE.BoxGeometry(w, h, F), mat, [x, y, 0], false))
        bar(W, F, 0, H + F / 2); bar(W, F, 0, -H - F / 2); bar(F, 2 * H, -H - F / 2, 0); bar(F, 2 * H, H + F / 2, 0)
        const h0 = -g.pos[2]
        const post = kit.mesh(new THREE.CylinderGeometry(0.035, 0.035, h0 - H - F, 8), kit.std(0x475569), [0, -(h0 + H + F) / 2, 0], false)
        grp.add(post)
        const lab = kit.makeLabel(String(i + 1), { size: 0.3 })
        lab.sprite.position.set(0, H + F + 0.45, 0)
        grp.add(lab.sprite)
        grp.position.copy(kit.nedTo(g.pos)); grp.rotation.y = -g.yaw
        sc.add(grp)
      })
      const paint = () => gateMats.forEach((m, i) => {
        const done = i < sim.course.next, nxt = i === sim.course.next && !sim.course.finished
        m.color.set(done ? 0x64748b : nxt ? 0x22c55e : 0xf97316)
        m.emissive.set(done ? 0x1e293b : nxt ? 0x15803d : 0x7c2d12)
        m.emissiveIntensity = nxt ? 0.9 : 0.35
      })
      let paintedNext = -2

      // drone: garajdaki yapı (yoksa varsayılan 5" FPV) gerçek ölçüsünde (metre) kurulur
      const model = buildQuad(parts, lk.mats)
      const holder = new THREE.Group()
      holder.add(model.group)
      sc.add(holder)
      const rotAng = model.rotors.map(() => 0)

      // giriş
      const kb = new KeyboardSticks()
      const ts = touchSticks
      let padUsed = false, padBase: number[] | null = null, prevBtn: boolean[] = []
      const onDown = (e: KeyboardEvent) => {
        if (!CONTROL_KEYS.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return
        e.preventDefault()
        if (!e.repeat) {
          if (e.code === 'KeyR') { sim.reset(); kb.resetThrottle(); ts.reset() }
          else if (e.code === 'KeyM') toggleMode()
          else if (e.code === 'KeyC') toggleCam()
          else if (e.code === 'Space') { sim.reset(); kb.resetThrottle(); ts.reset() }
          else { padUsed = false; ts.reset(); kb.press(e.code) }
        }
      }
      const onUp = (e: KeyboardEvent) => kb.release(e.code)
      const onBlur = () => kb.clear()
      window.addEventListener('keydown', onDown)
      window.addEventListener('keyup', onUp)
      window.addEventListener('blur', onBlur)

      let camKind: CamKind = 'chase'
      const toggleMode = () => { const m: FlightMode = sim.mode === 'angle' ? 'acro' : 'angle'; sim.setMode(m); setMode(m) }
      const setCamKind = (c: CamKind) => {
        camKind = c; setCam(c)
        camera.fov = c === 'fpv' ? 105 : 62
        camera.updateProjectionMatrix()
        model.group.visible = c !== 'fpv'
      }
      const toggleCam = () => setCamKind(camKind === 'chase' ? 'fpv' : 'chase')
      api.current = { setMode: (m) => { sim.setMode(m); setMode(m) }, setCam: setCamKind, reset: () => { sim.reset(); kb.resetThrottle(); ts.reset() } }

      // kamera
      const aq = new THREE.Quaternion(), tilt = new THREE.Quaternion(), yawFix = new THREE.Quaternion()
      yawFix.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)
      tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 25 * Math.PI / 180)
      const tmp = new THREE.Vector3(), look = new THREE.Vector3()
      let smoothYaw = 0, camInit = false

      let msg = '', msgUntil = 0, lastHud = 0, flownRef = false
      const say = (m: string, sec = 1.6) => { msg = m; msgUntil = performance.now() + sec * 1000 }

      stage.onFrame = (dt) => {
        // giriş: kullanılmış gamepad varsa o, yoksa klavye
        let sticks = kb.read(dt), padName = ''
        const pads = navigator.getGamepads?.() ?? []
        const gp = Array.from(pads).find((p) => p && p.connected)
        if (gp) {
          padName = gp.id.slice(0, 28)
          if (!padBase) padBase = gp.axes.slice()
          if (gp.axes.some((a, i) => Math.abs(a - (padBase![i] ?? 0)) > 0.2)) padUsed = true
          const b = gp.buttons.map((x) => x.pressed)
          if (b[0] && !prevBtn[0]) toggleMode()
          if (b[3] && !prevBtn[3]) toggleCam()
          if ((b[9] && !prevBtn[9]) || (b[8] && !prevBtn[8])) { sim.reset(); kb.resetThrottle(); ts.reset() }
          prevBtn = b
          if (padUsed) sticks = padToSticks(gp, live.current.profile)
        } else { padBase = null; padUsed = false }
        if (!padUsed && ts.active) sticks = ts.read(dt, { alt: sim.altitude() })

        const evs = sim.advance(dt, sticks)
        for (const e of evs) {
          if (e === 'pass') say(t(`Kapı ${sim.course.passed}/${sim.gates.length}`, `Gate ${sim.course.passed}/${sim.gates.length}`), 0.8)
          else if (e === 'finish') say(t(`Parkur bitti: ${nf(lang, sim.time, 2)} s`, `Course complete: ${nf(lang, sim.time, 2)} s`), 6)
          else if (e === 'crash-gate') say(t('Kapıya çarptın: sıfırlandı', 'Hit a gate: reset'), 2)
          else if (e === 'crash-ground') say(t('Sert iniş: sıfırlandı', 'Crash landing: reset'), 2)
          else if (e === 'crash-bounds') say(t('Alan dışına çıktın: sıfırlandı', 'Out of bounds: reset'), 2)
          if (e === 'reset') { kb.resetThrottle(); ts.reset() }
        }
        if (paintedNext !== sim.course.next + (sim.course.finished ? 100 : 0)) { paintedNext = sim.course.next + (sim.course.finished ? 100 : 0); paint() }

        // sahne
        const q = sim.q
        kit.nedTo(q.pos, holder.position)
        holder.position.y += 0.07 // pistin (0,06 m) üstünde dursun
        kit.attQuat(q.att, holder.quaternion)
        if (q.q) { // takla sırasında Euler yerine kuaterniyondan doğrudan: gövde → dünya (NED/FRD) → three
          const [w, x, y, z] = q.q
          const m = new THREE.Matrix4(), R = rot(w, x, y, z)
          const CR = [R[1], R[2].map((v) => -v), R[0].map((v) => -v)], Q = CR.map((r) => [r[0], -r[2], r[1]])
          m.set(Q[0][0], Q[0][1], Q[0][2], 0, Q[1][0], Q[1][1], Q[1][2], 0, Q[2][0], Q[2][1], Q[2][2], 0, 0, 0, 0, 1)
          holder.quaternion.setFromRotationMatrix(m)
        }
        model.rotors.forEach((r, ri) => {
          const mi = QUAD_X_ROTOR.indexOf(ri as 0 | 1 | 2 | 3), u = q.cmd[mi] ?? 0
          rotAng[ri] += (QUAD_X[mi].spin === 'ccw' ? 1 : -1) * dt * (u > 0.005 ? 30 + 150 * Math.sqrt(u) : 0)
          r.rotation.y = rotAng[ri]
        })
        model.setSpin(q.cmd.reduce((a, c) => a + Math.max(0, c), 0) / Math.max(1, q.cmd.length))
        lk.followShadow(holder.position)
        if (camKind === 'fpv') {
          camera.position.copy(holder.position)
          camera.quaternion.copy(holder.quaternion).multiply(yawFix).multiply(tilt)
          camera.position.addScaledVector(tmp.set(0, 0, -1).applyQuaternion(camera.quaternion), 0.05)
          camInit = false
        } else {
          const ψ = q.att[2]
          let dy = ψ - smoothYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy))
          smoothYaw = camInit ? smoothYaw + dy * Math.min(1, dt * 3) : ψ
          const fx = Math.sin(smoothYaw), fz = -Math.cos(smoothYaw)
          tmp.set(holder.position.x - fx * 1.5, Math.max(0.4, holder.position.y + 0.6), holder.position.z - fz * 1.5)
          if (camInit) camera.position.lerp(tmp, Math.min(1, dt * 6)); else camera.position.copy(tmp)
          look.set(holder.position.x + fx * 2, holder.position.y + 0.1, holder.position.z + fz * 2)
          camera.lookAt(look)
          camInit = true
        }

        if (!flownRef && (sim.altitude() > 0.4 || sticks.throttle > 0.7)) { flownRef = true; setFlown(true) }
        const now = performance.now()
        if (now - lastHud > 100) {
          lastHud = now
          setHud({ time: sim.time, passed: sim.course.passed, total: sim.gates.length, speed: sim.speed(), alt: sim.altitude(), thr: sticks.throttle, msg: now < msgUntil ? msg : '', best: sim.bestTime, crashes: sim.crashes, pad: padUsed ? padName : '' })
        }
      }
      setGl('ok')
      cleanup = () => {
        window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur)
        api.current = null
        lk.dispose()
        stage.dispose()
      }
    })()
    return () => { disposed = true; cleanup?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])

  const progressRef = useRef(onProgress)
  progressRef.current = onProgress
  useEffect(() => { progressRef.current?.({ alt: hud.alt, passed: hud.passed, total: hud.total, finished: hud.passed >= hud.total && hud.total > 0 }) }, [hud.alt, hud.passed, hud.total])

  const pick = (m: FlightMode) => api.current?.setMode(m)
  const kmh = hud.speed * 3.6
  return (
    <div className="dr-fpv" data-testid="drone-fpv" data-gl={gl}>
      <div className="dr-fpv-stage">
        <div className="dr-3d-view dr-fpv-view" ref={host}>
          {gl === 'wait' && <p className="dr-3d-msg">{t('3B sahne yükleniyor…', 'Loading the 3D scene…')}</p>}
          {gl === 'none' && <p className="dr-3d-msg">{t('Uçuş simülatörü için WebGL gerekli.', 'The flight simulator needs WebGL.')}</p>}
        </div>
        {gl === 'ok' && (
          <>
            <div className="dr-fpv-hud" aria-live="off" data-testid="drone-fpv-hud">
              <div><small>{t('Süre', 'Time')}</small><b data-testid="fpv-time">{nf(lang, hud.time, 2)} s</b></div>
              <div><small>{t('Kapı', 'Gates')}</small><b data-testid="fpv-gates">{hud.passed}/{hud.total}</b></div>
              <div><small>{t('Hız', 'Speed')}</small><b data-testid="fpv-speed">{nf(lang, kmh, 0)} km/h</b></div>
              <div><small>{t('İrtifa', 'Alt')}</small><b>{nf(lang, hud.alt, 1)} m</b></div>
              <div><small>{t('Kip', 'Mode')}</small><b>{mode === 'angle' ? 'ANGLE' : 'ACRO'}</b></div>
            </div>
            <div className="dr-fpv-thr" aria-hidden="true"><i style={{ height: `${Math.round(hud.thr * 100)}%` }} /></div>
            <TouchControls lang={lang} sticks={touchSticks} show={touch} />
            {!flown && <p className="dr-fpv-tip" data-testid="fpv-tip">{touch ? t('Kalk\'a bas · sol çubuk: gaz/sapma · sağ çubuk: yön', 'Tap Take off · left: throttle/yaw · right: direction') : hud.pad ? t('Sol çubuğu yukarı it: kalk · sağ çubuk: yön', 'Push the left stick up: take off · right stick: direction') : t('W\'yi basılı tut: kalk · ok tuşları: yön · S: in', 'Hold W: take off · arrow keys: direction · S: descend')}</p>}
            {hud.msg && <p className="dr-fpv-msg" role="status">{hud.msg}</p>}
          </>
        )}
      </div>
      {gl === 'ok' && (
        <div className="dr-3d-bar">
          <div className="dr-seg" role="group" aria-label={t('Uçuş kipi', 'Flight mode')}>
            <button type="button" aria-pressed={mode === 'angle'} onClick={() => pick('angle')} data-testid="fpv-mode-angle">Angle</button>
            <button type="button" aria-pressed={mode === 'acro'} onClick={() => pick('acro')} data-testid="fpv-mode-acro">Acro</button>
          </div>
          <div className="dr-seg" role="group" aria-label={t('Kamera', 'Camera')}>
            <button type="button" aria-pressed={cam === 'chase'} onClick={() => api.current?.setCam('chase')}>{t('Takip', 'Chase')}</button>
            <button type="button" aria-pressed={cam === 'fpv'} onClick={() => api.current?.setCam('fpv')}>FPV</button>
          </div>
          <button type="button" className="dr-btn ghost" onClick={() => api.current?.reset()} data-testid="fpv-reset">{t('Sıfırla (R)', 'Reset (R)')}</button>
          <label className="dr-3d-sel">
            <span>{t('Kumanda eşlemesi', 'Controller map')}</span>
            <select value={profile} onChange={(e) => setProfile(e.target.value as PadProfile)}>
              <option value="standard">{t('Gamepad (standart)', 'Gamepad (standard)')}</option>
              <option value="rc">{t('USB kumanda (AETR)', 'USB radio (AETR)')}</option>
            </select>
          </label>
          <span className="dr-3d-hint">
            {t(`${hud.crashes} çarpma`, `${hud.crashes} crashes`)}{hud.best !== null && ` · ${t('en iyi', 'best')} ${nf(lang, hud.best, 2)} s`}{hud.pad && ` · 🎮 ${hud.pad}`}
          </span>
        </div>
      )}
      {gl === 'ok' && (
        <p className="dr-3d-hint" data-testid="fpv-airframe">
          {garaj
            ? t(`Garajdaki drone uçuyor: ${nf(lang, garaj.kg * 1000, 0)} g, itki/ağırlık ${nf(lang, garaj.twr, 1)}.`, `Flying your garage build: ${nf(lang, garaj.kg * 1000, 0)} g, thrust/weight ${nf(lang, garaj.twr, 1)}.`)
            : t('Varsayılan 5" FPV drone uçuyor. Kendi drone\'unu Garaj\'da kur, "Uçuşta dene" ile buraya getir.', 'Flying the default 5" FPV quad. Build your own in the Garage and bring it here with "Try in flight".')}
        </p>
      )}
      <ul className="dr-fpv-help">
        <li><kbd>W</kbd>/<kbd>S</kbd> {t('gaz (tutulur; Angle: ortası irtifa sabit, yukarı tırman, aşağı in)', 'throttle (held; Angle: mid holds altitude, up climbs, down descends)')}</li>
        <li><kbd>A</kbd>/<kbd>D</kbd> {t('sapma', 'yaw')}</li>
        <li><kbd>↑</kbd><kbd>↓</kbd> {t('yunuslama', 'pitch')} · <kbd>←</kbd><kbd>→</kbd> {t('yuvarlanma', 'roll')}</li>
        <li><kbd>M</kbd> {t('Angle/Acro', 'Angle/Acro')} · <kbd>C</kbd> {t('kamera', 'camera')} · <kbd>R</kbd>/<kbd>Space</kbd> {t('sıfırla', 'reset')} · <kbd>X</kbd> {t('gazı kes', 'cut throttle')}</li>
        <li>{t('Gamepad: sol çubuk gaz+sapma, sağ çubuk yunuslama+yuvarlanma; A kip, Y kamera, Start sıfırla.', 'Gamepad: left stick throttle+yaw, right stick pitch+roll; A mode, Y camera, Start reset.')}</li>
      </ul>
    </div>
  )
}

/** Birim kuaterniyon [w, x, y, z] → 3×3 dönüş matrisi (satır sıralı). */
function rot(w: number, x: number, y: number, z: number): number[][] {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ]
}
