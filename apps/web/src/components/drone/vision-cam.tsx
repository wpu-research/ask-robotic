'use client'
// Sanal kamera bölümü: aşağı bakan kameradan kare, HSV renk takibi, Sobel kenar, 4×4 işaretleyici tespiti, işarete hassas iniş,
// ve (isteğe bağlı) aynı renk takibini Python ile yapma (mevcut whoop Pyodide worker'ı yeniden kullanılır).
// Mantık lib/drone/vision/ içinde; burada yalnız canvas çizimi ve giriş vardır.
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BLUE, CAM_H, CAM_W, DEFAULT_LANDING, DEFAULT_SCENE, GREEN, RED, camFpx, detectMarkers, edgeMask, hsvMask, initialLanding, largestBlob, parsePyColor, pyColorObs,
  renderDownCamera, sobel, stepLanding, toGray, VISION_PY_EXAMPLE_EN, VISION_PY_EXAMPLE_TR, type CamPose, type HsvRange, type LandingState,
} from '@/lib/drone/vision'
import type { WhoopPyClient } from '@/lib/drone/whoop/py-client'
import { mkT, nf, putGray, putImg, type Lang } from './vision-ui'

const START: CamPose = { x: 0.2, y: -0.1, z: 2.0, yaw: 0 }
const MAP_S = 56, MAP_W = 392, MAP_H = 280 // px/m; 7 × 5 m
const PRESETS: { key: string; tr: string; en: string; r: HsvRange }[] = [
  { key: 'red', tr: 'Kırmızı', en: 'Red', r: RED }, { key: 'blue', tr: 'Mavi', en: 'Blue', r: BLUE }, { key: 'green', tr: 'Yeşil', en: 'Green', r: GREEN },
]
const mx = (x: number) => MAP_W / 2 + x * MAP_S, my = (y: number) => MAP_H / 2 - y * MAP_S

export function VisionCam({ lang }: { lang: Lang }) {
  const t = mkT(lang)
  const [pose, setPose] = useState<CamPose>(START)
  const [range, setRange] = useState<HsvRange>(RED)
  const [edgeFrac, setEdgeFrac] = useState(0.35)
  const [landing, setLanding] = useState(false)
  const [info, setInfo] = useState<{ errM: number | null; det: boolean; t: number; done: boolean; finalErr: number | null } | null>(null)
  const land = useRef<LandingState | null>(null)
  const trail = useRef<{ x: number; y: number }[]>([])
  const src = useRef<HTMLCanvasElement>(null), msk = useRef<HTMLCanvasElement>(null), edg = useRef<HTMLCanvasElement>(null), map = useRef<HTMLCanvasElement>(null)

  const f = useMemo(() => {
    const img = renderDownCamera(DEFAULT_SCENE, pose)
    const mask = hsvMask(img, range), blob = largestBlob(mask, CAM_W, CAM_H)
    const { mag, max } = sobel(toGray(img), CAM_W, CAM_H)
    return { img, mask, blob, mag, max, markers: detectMarkers(img) }
  }, [pose, range])

  useEffect(() => {
    putImg(src.current, f.img)
    const ctx = src.current?.getContext('2d')
    if (ctx) {
      if (f.blob) {
        ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 1.5
        ctx.strokeRect(f.blob.minX, f.blob.minY, f.blob.maxX - f.blob.minX + 1, f.blob.maxY - f.blob.minY + 1)
        ctx.beginPath(); ctx.moveTo(f.blob.cx - 5, f.blob.cy); ctx.lineTo(f.blob.cx + 5, f.blob.cy); ctx.moveTo(f.blob.cx, f.blob.cy - 5); ctx.lineTo(f.blob.cx, f.blob.cy + 5); ctx.stroke()
      }
      for (const m of f.markers) {
        ctx.strokeStyle = '#00d26a'; ctx.lineWidth = 1.5; ctx.beginPath()
        m.corners.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)))
        ctx.closePath(); ctx.stroke()
        ctx.fillStyle = '#ff3b6b'; ctx.fillRect(m.corners[0].x - 2, m.corners[0].y - 2, 4, 4) // sol-üst köşe: yönü gösterir
        ctx.fillStyle = '#00d26a'; ctx.font = 'bold 10px monospace'; ctx.fillText(`ID ${m.id}`, m.cx - 8, m.cy + 3)
      }
    }
    putGray(msk.current, CAM_W, CAM_H, (i) => (f.mask[i] ? 255 : 20))
    const em = edgeMask(f.mag, f.max * edgeFrac)
    putGray(edg.current, CAM_W, CAM_H, (i) => (em[i] ? 255 : 20))
  }, [f, edgeFrac])

  // üstten harita
  useEffect(() => {
    const c = map.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    c.width = MAP_W; c.height = MAP_H
    ctx.fillStyle = '#cdcdc8'; ctx.fillRect(0, 0, MAP_W, MAP_H)
    ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1
    for (let x = -3.5; x <= 3.5; x += 0.5) { ctx.beginPath(); ctx.moveTo(mx(x), 0); ctx.lineTo(mx(x), MAP_H); ctx.stroke() }
    for (let y = -2.5; y <= 2.5; y += 0.5) { ctx.beginPath(); ctx.moveTo(0, my(y)); ctx.lineTo(MAP_W, my(y)); ctx.stroke() }
    for (const d of DEFAULT_SCENE.discs) { ctx.fillStyle = `rgb(${d.rgb.join(',')})`; ctx.beginPath(); ctx.arc(mx(d.x), my(d.y), d.r * MAP_S, 0, 7); ctx.fill() }
    for (const m of DEFAULT_SCENE.markers) {
      ctx.save(); ctx.translate(mx(m.x), my(m.y)); ctx.rotate(-m.yaw)
      ctx.fillStyle = '#141416'; ctx.fillRect(-m.size * MAP_S / 2, -m.size * MAP_S / 2, m.size * MAP_S, m.size * MAP_S)
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(-m.size * MAP_S / 3, -m.size * MAP_S / 3, m.size * MAP_S * 2 / 3, m.size * MAP_S * 2 / 3)
      ctx.restore()
    }
    // kameranın yerdeki ayak izi
    const half = (CAM_W / 2 / camFpx()) * pose.z, halfH = half * (CAM_H / CAM_W)
    ctx.save(); ctx.translate(mx(pose.x), my(pose.y)); ctx.rotate(-pose.yaw)
    ctx.strokeStyle = '#1f6feb'; ctx.lineWidth = 1.5; ctx.strokeRect(-halfH * MAP_S, -half * MAP_S, halfH * 2 * MAP_S, half * 2 * MAP_S) // x ekseni ön (sağa) çizilir
    ctx.fillStyle = '#1f6feb'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, 5); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill()
    ctx.restore()
    if (trail.current.length > 1) { ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 1.5; ctx.beginPath(); trail.current.forEach((p, i) => (i ? ctx.lineTo(mx(p.x), my(p.y)) : ctx.moveTo(mx(p.x), my(p.y)))); ctx.stroke() }
  }, [pose])

  useEffect(() => {
    if (!landing) return
    const id = setInterval(() => {
      const s = land.current!
      const r = stepLanding(s, DEFAULT_SCENE, DEFAULT_LANDING, 0.1)
      trail.current.push({ x: s.pose.x, y: s.pose.y })
      setPose({ ...s.pose })
      const m = DEFAULT_SCENE.markers[0]
      setInfo({ errM: r.errM, det: !!r.det, t: s.t, done: s.landed, finalErr: s.landed ? Math.hypot(s.pose.x - m.x, s.pose.y - m.y) : null })
      if (s.landed || s.t > 40) setLanding(false)
    }, 100)
    return () => clearInterval(id)
  }, [landing])

  const startLanding = () => {
    land.current = initialLanding(pose.x, pose.y, Math.max(pose.z, 1), pose.yaw)
    trail.current = [{ x: pose.x, y: pose.y }]
    setInfo(null); setLanding(true)
  }
  const reset = () => { setLanding(false); trail.current = []; setInfo(null); setPose(START) }
  const set = (k: keyof CamPose, v: number) => setPose((p) => ({ ...p, [k]: v }))
  const rangeSet = (k: keyof HsvRange, v: number) => setRange((r) => ({ ...r, [k]: v }))

  // ---------- Python ----------
  const [code, setCode] = useState(lang === 'en' ? VISION_PY_EXAMPLE_EN : VISION_PY_EXAMPLE_TR)
  const [py, setPy] = useState<{ status: 'idle' | 'loading' | 'done' | 'error'; error: string | null; res: { cx: number; cy: number; count: number } | null; ms: number }>({ status: 'idle', error: null, res: null, ms: 0 })
  const client = useRef<WhoopPyClient | null>(null)
  useEffect(() => () => client.current?.stop(), [])
  const runPy = async () => {
    setPy({ status: 'loading', error: null, res: null, ms: 0 })
    try {
      const { WhoopPyClient } = await import('@/lib/drone/whoop/py-client')
      const c = client.current ?? (client.current = new WhoopPyClient())
      await c.start(code)
      const t0 = performance.now()
      const out = await c.call(JSON.stringify(pyColorObs(f.img)))
      setPy({ status: 'done', error: null, res: parsePyColor(out), ms: Math.round(performance.now() - t0) })
    } catch (e) { setPy({ status: 'error', error: String((e as Error)?.message ?? e), res: null, ms: 0 }) }
  }

  const b = f.blob
  const eR = b ? ((b.cx - CAM_W / 2) / camFpx()) * pose.z : null, eF = b ? ((CAM_H / 2 - b.cy) / camFpx()) * pose.z : null
  const mk = f.markers[0]

  return (
    <div className="vs-lab">
      <div className="vs-trio">
        <figure className="vs-fig"><canvas ref={src} aria-label={t('Kamera karesi', 'Camera frame')} /><figcaption>{t('Kamera karesi (160×120) + algılar', 'Camera frame (160×120) + detections')}</figcaption></figure>
        <figure className="vs-fig"><canvas ref={msk} aria-label={t('HSV maskesi', 'HSV mask')} /><figcaption>{t('HSV maskesi', 'HSV mask')}</figcaption></figure>
        <figure className="vs-fig"><canvas ref={edg} aria-label={t('Sobel kenarları', 'Sobel edges')} /><figcaption>{t('Sobel kenarları', 'Sobel edges')}</figcaption></figure>
      </div>

      <div className="vs-panel vs-ctl">
        <label>{t('Drone x (m)', 'Drone x (m)')} <input type="range" min={-3} max={3} step={0.05} value={pose.x} disabled={landing} onChange={(e) => set('x', +e.target.value)} /><output>{nf(lang, pose.x)}</output></label>
        <label>{t('y (m)', 'y (m)')} <input type="range" min={-2.2} max={2.2} step={0.05} value={pose.y} disabled={landing} onChange={(e) => set('y', +e.target.value)} /><output>{nf(lang, pose.y)}</output></label>
        <label>{t('Yükseklik (m)', 'Altitude (m)')} <input type="range" min={0.6} max={3} step={0.05} value={pose.z} disabled={landing} onChange={(e) => set('z', +e.target.value)} /><output>{nf(lang, pose.z)}</output></label>
        <label>{t('Yön (°)', 'Heading (°)')} <input type="range" min={-180} max={180} step={1} value={Math.round((pose.yaw * 180) / Math.PI)} disabled={landing} onChange={(e) => set('yaw', (+e.target.value * Math.PI) / 180)} /><output>{Math.round((pose.yaw * 180) / Math.PI)}</output></label>
      </div>

      <div className="vs-panel vs-ctl" role="group" aria-label={t('Renk eşiği', 'Colour threshold')}>
        <span className="vs-chips">{PRESETS.map((p) => <button key={p.key} type="button" className="btn btn-ghost" onClick={() => setRange(p.r)}>{t(p.tr, p.en)}</button>)}</span>
        <label>{t('Ton min', 'Hue min')} <input type="range" min={0} max={360} value={range.hMin} onChange={(e) => rangeSet('hMin', +e.target.value)} /><output>{range.hMin}°</output></label>
        <label>{t('Ton maks', 'Hue max')} <input type="range" min={0} max={360} value={range.hMax} onChange={(e) => rangeSet('hMax', +e.target.value)} /><output>{range.hMax}°</output></label>
        <label>{t('Doygunluk min', 'Saturation min')} <input type="range" min={0} max={1} step={0.05} value={range.sMin} onChange={(e) => rangeSet('sMin', +e.target.value)} /><output>{nf(lang, range.sMin)}</output></label>
        <label>{t('Parlaklık min', 'Value min')} <input type="range" min={0} max={1} step={0.05} value={range.vMin} onChange={(e) => rangeSet('vMin', +e.target.value)} /><output>{nf(lang, range.vMin)}</output></label>
        <label>{t('Kenar eşiği', 'Edge threshold')} <input type="range" min={0.05} max={0.9} step={0.05} value={edgeFrac} onChange={(e) => setEdgeFrac(+e.target.value)} /><output>{nf(lang, edgeFrac)}</output></label>
      </div>
      <p className="vs-note">{t('Ton aralığı 0°\'yi sarabilir (kırmızı: 340°–20°). Eşikler kırmızı için varsayılan değerlerdir.', 'The hue range may wrap through 0° (red: 340°–20°). The thresholds are defaults for red.')}</p>

      <div className="vs-stats" data-testid="vs-cam-stats">
        <div><small>{t('HEDEF PİKSELİ', 'TARGET PIXELS')}</small><b>{b ? b.area : '–'}</b></div>
        <div><small>{t('HEDEF MERKEZİ (px)', 'TARGET CENTRE (px)')}</small><b>{b ? `${nf(lang, b.cx, 0)}, ${nf(lang, b.cy, 0)}` : '–'}</b></div>
        <div><small>{t('YERDE: SAĞ / ÖN (m)', 'ON GROUND: RIGHT / FWD (m)')}</small><b>{eR !== null && eF !== null ? `${nf(lang, eR)} / ${nf(lang, eF)}` : '–'}</b></div>
        <div><small>{t('İŞARETLEYİCİ', 'MARKER')}</small><b>{mk ? `ID ${mk.id}` : t('yok', 'none')}</b></div>
        <div><small>{t('İŞARET MERKEZİ (px)', 'MARKER CENTRE (px)')}</small><b>{mk ? `${nf(lang, mk.cx, 0)}, ${nf(lang, mk.cy, 0)}` : '–'}</b></div>
      </div>

      <div className="vs-panel">
        <h3>{t('İşarete hassas iniş', 'Precision landing on the marker')}</h3>
        <p>{t('Drone işareti görünce merkezinin görüntü hatasını metreye çevirir (hata × yükseklik ÷ odak uzaklığı), buna orantılı + integral hız komutu verir. Hata küçükse alçalır; işaret kaybolursa durup yükselir. Sabit rüzgâr (0,3 / 0,15 m/s, varsayılan) integral terimiyle yenilir.',
          'When the drone sees the marker it turns the pixel error of its centre into metres (error × altitude ÷ focal length) and commands a proportional + integral velocity. It descends only while the error is small; if the marker is lost it stops and climbs. A steady wind (0.3 / 0.15 m/s, default) is beaten by the integral term.')}</p>
        <div className="vs-map"><canvas ref={map} aria-label={t('Üstten görünüm', 'Top view')} data-testid="vs-land-map" /></div>
        <div className="vs-actions">
          <button type="button" className="btn btn-primary" disabled={landing} onClick={startLanding} data-testid="vs-land">{t('İnişi başlat', 'Start landing')}</button>
          <button type="button" className="btn btn-ghost" onClick={reset}>{t('Sıfırla', 'Reset')}</button>
          <small>{info ? (info.done
            ? t(`İndi: işaret merkezine ${nf(lang, (info.finalErr ?? 0) * 100, 1)} cm, ${nf(lang, info.t, 1)} s`, `Landed: ${nf(lang, (info.finalErr ?? 0) * 100, 1)} cm from the marker centre, ${nf(lang, info.t, 1)} s`)
            : t(`t = ${nf(lang, info.t, 1)} s · yükseklik ${nf(lang, pose.z)} m · hata ${info.errM === null ? '–' : nf(lang, info.errM * 100, 1) + ' cm'} · ${info.det ? 'işaret görünüyor' : 'işaret kayıp'}`,
              `t = ${nf(lang, info.t, 1)} s · altitude ${nf(lang, pose.z)} m · error ${info.errM === null ? '–' : nf(lang, info.errM * 100, 1) + ' cm'} · ${info.det ? 'marker visible' : 'marker lost'}`)) : ''}</small>
        </div>
      </div>

      <div className="vs-panel vs-py">
        <h3>{t('Python görevi: renk takibi', 'Python task: colour tracking')}</h3>
        <p>{t('İsteğe bağlı. Kodun, kameranın küçültülmüş karesini (40×30) alır ve kırmızı hedefin merkezini bulur; sonuç yukarıdaki TypeScript sonucuyla karşılaştırılır. Python çalışma zamanı (Pyodide) ilk seferde indirilir; internet gerekir.',
          'Optional. Your code gets the downsized camera frame (40×30) and finds the centre of the red target; the result is compared with the TypeScript result above. The Python runtime (Pyodide) is downloaded the first time; internet is required.')}</p>
        <textarea className="vs-code" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} rows={22} aria-label={t('Python kodu', 'Python code')} data-testid="vs-code" />
        <div className="vs-actions">
          <button type="button" className="btn btn-primary" disabled={py.status === 'loading'} onClick={runPy} data-testid="vs-py-run">{py.status === 'loading' ? t('Python çalışıyor…', 'Running Python…') : t('Python ile çalıştır', 'Run with Python')}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setCode(lang === 'en' ? VISION_PY_EXAMPLE_EN : VISION_PY_EXAMPLE_TR)}>{t('Örnek kodu geri yükle', 'Restore example code')}</button>
          <small>{py.status === 'done' ? (py.res
            ? t(`Python: merkez (${nf(lang, py.res.cx, 0)}, ${nf(lang, py.res.cy, 0)}) px, ${py.res.count} küçük piksel (${py.ms} ms) · TypeScript: ${b ? `(${nf(lang, b.cx, 0)}, ${nf(lang, b.cy, 0)})` : 'hedef yok'}`,
              `Python: centre (${nf(lang, py.res.cx, 0)}, ${nf(lang, py.res.cy, 0)}) px, ${py.res.count} small pixels (${py.ms} ms) · TypeScript: ${b ? `(${nf(lang, b.cx, 0)}, ${nf(lang, b.cy, 0)})` : 'no target'}`)
            : t('Python: hedef bulunamadı', 'Python: no target found')) : ''}</small>
        </div>
        {py.error && <pre className="vs-err" role="alert">{py.error}</pre>}
      </div>
    </div>
  )
}
