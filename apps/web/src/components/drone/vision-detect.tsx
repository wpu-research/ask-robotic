'use client'
// Nesne tanıma bölümü: model indirmeden. Sentetik sahnede algılayıcı çıktısı gibi kutular; IoU, NMS ve güven eşiği kaydırıcıları
// etkileşimli. Gerçek YOLO yok. Mantık lib/drone/vision/detect.ts içinde (testli).
import { useEffect, useMemo, useRef, useState } from 'react'
import { CLASSES, SCENE_H, SCENE_W, evaluate, iou, makeTruth, nms, simulateDetections, type Box } from '@/lib/drone/vision'
import { mkT, nf, type Lang } from './vision-ui'

const col = (cls: string) => (CLASSES as Record<string, { color: string }>)[cls]?.color ?? '#888'
const label = (lang: Lang, cls: string) => { const c = (CLASSES as Record<string, { tr: string; en: string }>)[cls]; return c ? (lang === 'en' ? c.en : c.tr) : cls }

function drawScene(ctx: CanvasRenderingContext2D, truth: Box[]) {
  ctx.fillStyle = '#9aa3a8'; ctx.fillRect(0, 0, SCENE_W, SCENE_H)
  ctx.fillStyle = '#b4bcc0'; ctx.fillRect(0, SCENE_H * 0.55, SCENE_W, SCENE_H * 0.45)
  for (const b of truth) {
    if (b.cls === 'person') {
      ctx.fillStyle = '#3b3f46'; ctx.fillRect(b.x + b.w * 0.15, b.y + b.h * 0.25, b.w * 0.7, b.h * 0.75)
      ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h * 0.13, b.w * 0.3, 0, 7); ctx.fill()
    } else {
      ctx.fillStyle = '#c0392b'; ctx.fillRect(b.x, b.y + b.h * 0.3, b.w, b.h * 0.6)
      ctx.fillStyle = '#e8d4d0'; ctx.fillRect(b.x + b.w * 0.22, b.y, b.w * 0.5, b.h * 0.4)
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(b.x + b.w * 0.2, b.y + b.h * 0.9, b.h * 0.14, 0, 7); ctx.arc(b.x + b.w * 0.8, b.y + b.h * 0.9, b.h * 0.14, 0, 7); ctx.fill()
    }
  }
}

export function VisionDetect({ lang }: { lang: Lang }) {
  const t = mkT(lang)
  const [seed, setSeed] = useState(11)
  const [jitter, setJitter] = useState(0.12)
  const [thr, setThr] = useState(0.5)
  const [iouThr, setIouThr] = useState(0.5)
  const [showRaw, setShowRaw] = useState(true)
  const cv = useRef<HTMLCanvasElement>(null)
  const truth = useMemo(() => makeTruth(seed), [seed])
  const dets = useMemo(() => simulateDetections(truth, { seed: seed + 1, jitter }), [truth, seed, jitter])
  const res = useMemo(() => nms(dets, thr, iouThr), [dets, thr, iouThr])
  const m = useMemo(() => evaluate(res.kept, truth), [res.kept, truth])

  useEffect(() => {
    const c = cv.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    c.width = SCENE_W * 2; c.height = SCENE_H * 2
    ctx.scale(2, 2)
    drawScene(ctx, truth)
    ctx.font = 'bold 9px sans-serif'
    if (showRaw) { // ham aday kutular (eşik altı soluk gri, bastırılanlar kırmızı kesik)
      ctx.lineWidth = 1
      for (const b of res.belowThreshold) { ctx.setLineDash([2, 2]); ctx.strokeStyle = 'rgba(70,70,70,.45)'; ctx.strokeRect(b.x, b.y, b.w, b.h) }
      for (const s of res.suppressed) { ctx.setLineDash([3, 2]); ctx.strokeStyle = 'rgba(215,48,39,.9)'; ctx.strokeRect(s.box.x, s.box.y, s.box.w, s.box.h) }
      ctx.setLineDash([])
    }
    for (const b of res.kept) {
      ctx.lineWidth = 2; ctx.strokeStyle = col(b.cls); ctx.strokeRect(b.x, b.y, b.w, b.h)
      const txt = `${label(lang, b.cls)} ${nf(lang, b.score)}`
      const w = ctx.measureText(txt).width + 4
      ctx.fillStyle = col(b.cls); ctx.fillRect(b.x, b.y - 10, w, 10)
      ctx.fillStyle = '#fff'; ctx.fillText(txt, b.x + 2, b.y - 2)
    }
  }, [truth, res, showRaw, lang])

  return (
    <div className="vs-lab">
      <div className="vs-lidar">
        <figure className="vs-fig vs-fig-map">
          <canvas ref={cv} aria-label={t('Sentetik sahne ve kutular', 'Synthetic scene and boxes')} data-testid="vs-det-canvas" />
          <figcaption className="vs-legend">
            <span><i style={{ background: CLASSES.person.color }} />{t('tutulan (kişi)', 'kept (person)')}</span>
            <span><i style={{ background: CLASSES.car.color }} />{t('tutulan (araç)', 'kept (vehicle)')}</span>
            <span><i style={{ background: 'transparent', border: '2px dashed #d73027' }} />{t('NMS ile bastırılan', 'suppressed by NMS')}</span>
            <span><i style={{ background: 'transparent', border: '2px dashed #666' }} />{t('güven eşiği altı', 'below confidence')}</span>
          </figcaption>
        </figure>
        <IouLab lang={lang} />
      </div>

      <div className="vs-panel vs-ctl">
        <label>{t('Güven eşiği', 'Confidence threshold')} <input type="range" min={0} max={1} step={0.01} value={thr} onChange={(e) => setThr(+e.target.value)} data-testid="vs-thr" /><output>{nf(lang, thr)}</output></label>
        <label>{t('NMS IoU eşiği', 'NMS IoU threshold')} <input type="range" min={0.05} max={1} step={0.01} value={iouThr} onChange={(e) => setIouThr(+e.target.value)} /><output>{nf(lang, iouThr)}</output></label>
        <label>{t('Kutu gürültüsü', 'Box noise')} <input type="range" min={0.02} max={0.4} step={0.01} value={jitter} onChange={(e) => setJitter(+e.target.value)} /><output>{nf(lang, jitter)}</output></label>
        <label><input type="checkbox" checked={showRaw} onChange={(e) => setShowRaw(e.target.checked)} /> {t('Elenen kutuları göster', 'Show discarded boxes')}</label>
        <button type="button" className="btn btn-ghost" onClick={() => setSeed((s) => s + 7)}>{t('Yeni sahne', 'New scene')}</button>
      </div>
      <p className="vs-note">{t('Kutular gerçek bir ağdan gelmez: her nesne için birkaç titreşimli aday ve birkaç düşük skorlu yanlış alarm tohumlu rastgelelikle üretilir (varsayılan: gürültü 0,12). Eşleme ölçütü IoU ≥ 0,5 (varsayılan).',
        'The boxes do not come from a real network: for each object a few jittered candidates and a few low-score false alarms are generated with seeded randomness (default noise 0.12). The matching criterion is IoU ≥ 0.5 (default).')}</p>

      <div className="vs-stats" data-testid="vs-det-stats">
        <div><small>{t('HAM KUTU', 'RAW BOXES')}</small><b>{dets.length}</b></div>
        <div><small>{t('EŞİK ALTI', 'BELOW THRESHOLD')}</small><b>{res.belowThreshold.length}</b></div>
        <div><small>{t('NMS BASTIRDI', 'NMS SUPPRESSED')}</small><b>{res.suppressed.length}</b></div>
        <div><small>{t('TUTULAN', 'KEPT')}</small><b>{res.kept.length}</b></div>
        <div><small>{t('GERÇEK NESNE', 'TRUE OBJECTS')}</small><b>{truth.length}</b></div>
        <div><small>{t('DOĞRU / YANLIŞ / KAÇAN', 'TP / FP / FN')}</small><b>{m.tp} / {m.fp} / {m.fn}</b></div>
        <div><small>{t('KESİNLİK · ANMA', 'PRECISION · RECALL')}</small><b>{nf(lang, m.precision)} · {nf(lang, m.recall)}</b></div>
      </div>
      <p className="vs-note">{t('Eşiği yükseltince yanlış alarmlar (FP) azalır ama zayıf doğru kutular da gider (FN artar). NMS IoU eşiği çok yüksekse aynı nesne için çift kutu kalır, çok düşükse yan yana duran gerçek nesneler birbirini bastırır.',
        'Raising the threshold removes false alarms (FP) but also weak true boxes (FN rises). If the NMS IoU threshold is too high, duplicate boxes stay for one object; if too low, real objects standing side by side suppress each other.')}</p>
      <p className="vs-note vs-future">{t('İleride: gerçek YOLO modeli ONNX Runtime Web ile (WebGPU varsa GPU, yoksa WASM) tarayıcıda çalıştırılacak; model çıktısı bu bölümdeki aynı IoU/NMS koduyla süzülecek. Şimdilik hiçbir model indirilmiyor.',
        'Later: a real YOLO model will run in the browser with ONNX Runtime Web (GPU via WebGPU if available, otherwise WASM); the model output will be filtered by the same IoU/NMS code used in this section. For now no model is downloaded.')}</p>
    </div>
  )
}

/** İki kutunun IoU'sunu kaydırıcılarla görmek için küçük laboratuvar. */
function IouLab({ lang }: { lang: Lang }) {
  const t = mkT(lang)
  const [dx, setDx] = useState(40), [dy, setDy] = useState(20), [sc, setSc] = useState(1)
  const cv = useRef<HTMLCanvasElement>(null)
  const A: Box = { x: 80, y: 60, w: 100, h: 80, score: 1, cls: 'a' }
  const B: Box = { x: A.x + dx, y: A.y + dy, w: 100 * sc, h: 80 * sc, score: 1, cls: 'a' }
  const v = iou(A, B)
  const ix = Math.max(0, Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x)), iy = Math.max(0, Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y))
  useEffect(() => {
    const c = cv.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    c.width = 300; c.height = 240
    ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, 300, 240)
    ctx.fillStyle = 'rgba(56,189,248,.35)'; ctx.fillRect(A.x, A.y, A.w, A.h)
    ctx.fillStyle = 'rgba(251,146,60,.35)'; ctx.fillRect(B.x, B.y, B.w, B.h)
    ctx.fillStyle = 'rgba(250,250,250,.6)'; ctx.fillRect(Math.max(A.x, B.x), Math.max(A.y, B.y), ix, iy)
    ctx.lineWidth = 2; ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(A.x, A.y, A.w, A.h); ctx.strokeStyle = '#fb923c'; ctx.strokeRect(B.x, B.y, B.w, B.h)
  })
  return (
    <figure className="vs-fig vs-fig-polar">
      <canvas ref={cv} aria-label={t('IoU laboratuvarı', 'IoU lab')} />
      <figcaption>
        <b>IoU = {nf(lang, v)}</b> = {t('kesişim', 'intersection')} {nf(lang, ix * iy, 0)} ÷ {t('birleşim', 'union')} {nf(lang, A.w * A.h + B.w * B.h - ix * iy, 0)}
      </figcaption>
      <div className="vs-ctl vs-ctl-tight">
        <label>{t('Yatay kayma', 'Shift x')} <input type="range" min={-120} max={120} value={dx} onChange={(e) => setDx(+e.target.value)} /></label>
        <label>{t('Düşey kayma', 'Shift y')} <input type="range" min={-90} max={90} value={dy} onChange={(e) => setDy(+e.target.value)} /></label>
        <label>{t('Ölçek', 'Scale')} <input type="range" min={0.4} max={1.8} step={0.05} value={sc} onChange={(e) => setSc(+e.target.value)} /></label>
      </div>
    </figure>
  )
}
