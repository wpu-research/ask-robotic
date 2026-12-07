'use client'
// GPS + IMU füzyonu laboratuvarı: ham GPS (5-10 Hz, gürültülü), IMU entegrasyonu (100 Hz, kayan), füzyon izi, GPS kesintisi.
import { useMemo, useState } from 'react'
import { FUSION_DEFAULT, OUTAGE_DEFAULT, runFusion } from '@/lib/drone/nav/fusion'
import { NvLine, NvXY } from './nav-chart'

type Lang = 'tr' | 'en'
const nf = (lang: Lang, v: number, d = 2) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })

export function NavFusion({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [gpsHz, setGpsHz] = useState(FUSION_DEFAULT.gpsHz)
  const [gpsSigma, setGpsSigma] = useState(FUSION_DEFAULT.gpsSigma)
  const [bias, setBias] = useState(FUSION_DEFAULT.biasX)
  const [outage, setOutage] = useState(false)
  const [estBias, setEstBias] = useState(true)
  const [seed, setSeed] = useState(FUSION_DEFAULT.seed)
  const run = useMemo(() => runFusion({ ...FUSION_DEFAULT, gpsHz, gpsSigma, biasX: bias, biasY: -bias * 0.625, estimateBias: estBias, outage: outage ? OUTAGE_DEFAULT : null, seed }), [gpsHz, gpsSigma, bias, estBias, outage, seed])
  const step = 5 // çizimi seyrelt: 100 Hz → 20 Hz
  const thin = <T,>(a: T[]) => a.filter((_, i) => i % step === 0)
  const tt = thin(run.t)
  const bounds = { x0: -60, x1: 60, y0: -40, y1: 40 }
  return (
    <div className="nv-lab" data-testid="nv-fusion">
      <div className="nv-ctl">
        <label>{t('GPS hızı', 'GPS rate')} <select value={gpsHz} onChange={(e) => setGpsHz(+e.target.value)} aria-label={t('GPS güncelleme hızı', 'GPS update rate')}><option value={5}>5 Hz</option><option value={10}>10 Hz</option></select></label>
        <label>{t('GPS gürültüsü σ', 'GPS noise σ')} <input type="range" min={0.3} max={5} step={0.1} value={gpsSigma} onChange={(e) => setGpsSigma(+e.target.value)} aria-label={t('GPS gürültüsü', 'GPS noise')} /><b>{nf(lang, gpsSigma, 1)}</b> m</label>
        <label>{t('IMU sapması', 'IMU bias')} <input type="range" min={0} max={0.3} step={0.01} value={bias} onChange={(e) => setBias(+e.target.value)} aria-label={t('IMU ivme sapması', 'IMU acceleration bias')} /><b>{nf(lang, bias, 2)}</b> m/s²</label>
        <button type="button" className={`btn ${outage ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={outage} onClick={() => setOutage((o) => !o)} data-testid="nv-outage">{outage ? t('GPS kesintisi: AÇIK (25-40 sn)', 'GPS outage: ON (25-40 s)') : t('GPS kesintisi uygula', 'Apply GPS outage')}</button>
        <label className="nv-ck"><input type="checkbox" checked={estBias} onChange={(e) => setEstBias(e.target.checked)} /> {t('Süzgeç IMU sapmasını kestirsin', 'Filter estimates IMU bias')}</label>
        <button type="button" className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>{t('Yeni gürültü', 'New noise')}</button>
      </div>
      <p className="nv-note">{t('Varsayılanlar: GPS 5 Hz, σ = 1,5 m; IMU 100 Hz, gürültü 0,1 m/s², sapma 0,08 m/s²; 60 s uçuş, 8 şeklinde yol.', 'Defaults: GPS 5 Hz, σ = 1.5 m; IMU 100 Hz, noise 0.1 m/s², bias 0.08 m/s²; 60 s flight on a figure-eight path.')}</p>
      <NvXY title={t('Üstten görünüm: gerçek yol, GPS, yalnız IMU ve füzyon', 'Top view: true path, GPS, IMU-only and fused')} unit={t('eşit ölçek, ±60 m × ±40 m (IMU çerçeve dışına kayabilir)', 'equal scale, ±60 m × ±40 m (IMU may drift out of frame)')} bounds={bounds}
        series={[
          { id: 'tr', pts: thin(run.truth), cls: 'a', label: t('gerçek yol', 'true path') },
          { id: 'gps', pts: run.gps, cls: 'c', dots: true, label: t('GPS (ham)', 'GPS (raw)') },
          { id: 'imu', pts: thin(run.imu), cls: 'd', label: t('yalnız IMU (kayar)', 'IMU only (drifts)') },
          { id: 'fu', pts: thin(run.fused), cls: 'b', label: t('füzyon', 'fused') },
        ]} />
      <NvLine title={t('Konum hatası zamanla', 'Position error over time')} xLabel={t('zaman (s)', 'time (s)')} yLabel={t('hata (m, en çok 30)', 'error (m, capped at 30)')} yMin={0} yMax={30}
        series={[{ id: 'imu', xs: tt, ys: thin(run.err.imu), cls: 'd', label: t('yalnız IMU', 'IMU only') }, { id: 'fu', xs: tt, ys: thin(run.err.fused), cls: 'b', label: t('füzyon', 'fused') }]}>
        {run.outage && <rect x={44 + (run.outage.start / 60) * 506} y={8} width={((run.outage.end - run.outage.start) / 60) * 506} height={164} className="nv-band" />}
      </NvLine>
      <div className="nv-stats" data-testid="nv-fusion-stats">
        <div><small>{t('GPS RMS', 'GPS RMS')}</small><b>{nf(lang, run.rmse.gps)}</b> m</div>
        <div><small>{t('YALNIZ IMU RMS', 'IMU-ONLY RMS')}</small><b>{nf(lang, run.rmse.imu, 1)}</b> m</div>
        <div><small>{t('FÜZYON RMS', 'FUSED RMS')}</small><b>{nf(lang, run.rmse.fused)}</b> m</div>
        {run.rmse.fusedOutage !== null && <div><small>{t('KESİNTİDE FÜZYON', 'FUSED IN OUTAGE')}</small><b>{nf(lang, run.rmse.fusedOutage)}</b> m</div>}
        <div><small>{t('SON 1σ BELİRSİZLİK', 'FINAL 1σ UNCERTAINTY')}</small><b>{nf(lang, run.sigma[run.sigma.length - 1])}</b> m</div>
      </div>
      <p className="nv-note">{t('IMU bir kez entegre edildiğinde hız, iki kez entegre edildiğinde konum verir; ivme sapması t² ile büyüyen konum hatasına dönüşür. GPS kayma yapmaz ama gürültülü ve yavaştır. Kalman süzgeci ikisini belirsizliklerine göre karıştırır: IMU ile aralarda ilerler, GPS ile düzeltir. Kesintide süzgeç yalnız IMU\'ya kalır; belirsizlik (1σ) büyür. "Sapmayı kestirsin" kutusunu kapat: süzgeç sapmayı bilmeyince füzyon da kayar. Gerçek EKF (PX4 EKF2) bu 3 durumun yerine duruş, rüzgâr, manyetik alan gibi 20+ durum taşır.',
        'Integrating the IMU once gives velocity, twice gives position; an acceleration bias becomes a position error growing with t². GPS does not drift but is noisy and slow. The Kalman filter blends the two by their uncertainties: it advances with the IMU between fixes and corrects with GPS. In an outage the filter has only the IMU and the uncertainty (1σ) grows. Untick "Filter estimates IMU bias": without knowing the bias the fused track drifts too. A real EKF (PX4 EKF2) carries 20+ states (attitude, wind, magnetic field) instead of these 3.')}</p>
    </div>
  )
}
