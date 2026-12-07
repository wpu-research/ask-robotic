'use client'
// 1B Kalman laboratuvarı: gürültülü yükseklik ölçümü, Q/R kaydırıcıları, kazanç ve kovaryans grafiği. Mantık lib/drone/nav/kalman1d.ts.
import { useMemo, useState } from 'react'
import { K1_DEFAULT, runKalman1D } from '@/lib/drone/nav/kalman1d'
import { NvLine } from './nav-chart'

type Lang = 'tr' | 'en'
const nf = (lang: Lang, v: number, d = 2) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })

export function NavKalman({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  // kaydırıcılar log ölçekli: değer = 10^s
  const [lq, setLq] = useState(Math.log10(K1_DEFAULT.q))
  const [lr, setLr] = useState(Math.log10(K1_DEFAULT.r))
  const [sig, setSig] = useState(K1_DEFAULT.trueSigma)
  const [seed, setSeed] = useState(K1_DEFAULT.seed)
  const q = 10 ** lq, r = 10 ** lr
  const res = useMemo(() => runKalman1D({ ...K1_DEFAULT, q, r, trueSigma: sig, seed }), [q, r, sig, seed])
  const trueR = sig * sig
  const verdict = res.steadyK > 0.6 ? t('Süzgeç ölçüme çok güveniyor: hızlı ama gürültüyü geçiriyor.', 'The filter trusts the measurement a lot: fast but lets noise through.')
    : res.steadyK < 0.08 ? t('Süzgeç modele çok güveniyor: pürüzsüz ama basamakta ve rampada geç kalıyor.', 'The filter trusts the model a lot: smooth but late on the ramp and step.')
    : t('Dengeli: gürültü azalıyor, gecikme makul.', 'Balanced: noise is reduced and lag is moderate.')
  return (
    <div className="nv-lab" data-testid="nv-kalman">
      <div className="nv-ctl">
        <label>Q ({t('süreç gürültüsü', 'process noise')}) <input type="range" min={-4} max={1} step={0.05} value={lq} onChange={(e) => setLq(+e.target.value)} aria-label="Q" data-testid="nv-q" /><b>{nf(lang, q, q < 0.01 ? 4 : 3)}</b> m²/s</label>
        <label>R ({t('ölçüm gürültüsü', 'measurement noise')}) <input type="range" min={-2} max={2} step={0.05} value={lr} onChange={(e) => setLr(+e.target.value)} aria-label="R" data-testid="nv-r" /><b>{nf(lang, r, 2)}</b> m²</label>
        <label>{t('Sensörün gerçek σ', 'Sensor true σ')} <input type="range" min={0.2} max={2.5} step={0.05} value={sig} onChange={(e) => setSig(+e.target.value)} aria-label={t('Sensörün gerçek standart sapması', 'Sensor true standard deviation')} /><b>{nf(lang, sig, 2)}</b> m</label>
        <button type="button" className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>{t('Yeni gürültü', 'New noise')}</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setLq(Math.log10(K1_DEFAULT.q)); setLr(Math.log10(K1_DEFAULT.r)); setSig(K1_DEFAULT.trueSigma) }}>{t('Varsayılana dön', 'Reset to default')}</button>
      </div>
      <p className="nv-note">{t('Varsayılan: Q = 0,05 m²/s, R = 0,64 m² (σ = 0,8 m). Süzgeç R\'yi kendi bilir; gerçek σ ile uyuşmazsa neler olduğuna bak.', 'Default: Q = 0.05 m²/s, R = 0.64 m² (σ = 0.8 m). The filter uses its own R; try mismatching it with the true σ.')} {Math.abs(Math.log10(r / trueR)) > 0.3 && <b>{r > trueR ? t('R gerçek gürültüden büyük: aşırı temkinli.', 'R is above the real noise: over-cautious.') : t('R gerçek gürültüden küçük: aşırı güvenli.', 'R is below the real noise: over-confident.')}</b>}</p>
      <NvLine title={t('Yükseklik: gerçek, ölçüm ve süzgeç tahmini', 'Altitude: truth, measurement and filter estimate')} xLabel={t('zaman (s)', 'time (s)')} yLabel={t('yükseklik (m)', 'altitude (m)')}
        series={[{ id: 'z', xs: res.t, ys: res.z, cls: 'c', dots: true, label: t('ölçüm (barometre)', 'measurement (baro)') }, { id: 'tr', xs: res.t, ys: res.truth, cls: 'a', label: t('gerçek', 'truth') }, { id: 'x', xs: res.t, ys: res.xhat, cls: 'b', label: t('tahmin x̂', 'estimate x̂') }]} />
      <div className="nv-two">
        <NvLine title={t('Kalman kazancı K', 'Kalman gain K')} h={150} xLabel={t('zaman (s)', 'time (s)')} yLabel="K" yMin={0} yMax={1} series={[{ id: 'k', xs: res.t, ys: res.k, cls: 'd', label: 'K' }]} />
        <NvLine title={t('Kovaryans P (belirsizlik)', 'Covariance P (uncertainty)')} h={150} xLabel={t('zaman (s)', 'time (s)')} yLabel="P (m²)" yMin={0} series={[{ id: 'p', xs: res.t, ys: res.p, cls: 'e', label: 'P' }]} />
      </div>
      <div className="nv-stats" data-testid="nv-kalman-stats">
        <div><small>{t('ÖLÇÜM RMS HATASI', 'MEAS. RMS ERROR')}</small><b>{nf(lang, res.rmseZ)}</b> m</div>
        <div><small>{t('SÜZGEÇ RMS HATASI', 'FILTER RMS ERROR')}</small><b>{nf(lang, res.rmseX)}</b> m</div>
        <div><small>{t('DURAĞAN KAZANÇ', 'STEADY GAIN')}</small><b>{nf(lang, res.steadyK, 3)}</b></div>
      </div>
      <p className="nv-note">{verdict} {t('K, "yeni ölçüme ne kadar güveneyim?" demektir: x̂ = x̂ + K (z − x̂). P başta büyüktür (ilk tahminden emin değiliz), ölçümler geldikçe düşer ve Q ile R\'nin belirlediği bir değerde durur. Basamak değişimlerinde (14. sn) süzgeç yeniden uyum sağlar.', 'K answers "how much should I trust the new measurement?": x̂ = x̂ + K (z − x̂). P starts large (we are unsure of the first guess), falls as measurements arrive and settles at a value set by Q and R. The filter re-adapts at the step change (t = 14 s).')}</p>
    </div>
  )
}
