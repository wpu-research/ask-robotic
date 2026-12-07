'use client'
// Ara nokta görevi: haritaya tıkla → ara nokta, geofence çokgeni, RTL (pil / bağlantı kaybı / çit ihlali), noktasal model drone.
// Mantık lib/drone/nav/mission.ts. Harita 200 × 140 m, SVG; y yukarı.
import { useEffect, useRef, useState } from 'react'
import { FENCES, MISSION_DEFAULT, drainRate, initState, startMission, stepMission, returnCostPct, segmentBreach, validateWaypoint, type MissionCfg, type MissionState, type Reason, type V2 } from '@/lib/drone/nav/mission'

type Lang = 'tr' | 'en'
type FenceKey = keyof typeof FENCES
const W = 200, H = 140
const HOME: V2 = { x: 20, y: 20 }
const nf = (lang: Lang, v: number, d = 0) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })
const DEF_WP: V2[] = [{ x: 80, y: 40 }, { x: 150, y: 100 }, { x: 60, y: 110 }]

export function NavMission({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [fenceKey, setFenceKey] = useState<FenceKey>('rect')
  const [wps, setWps] = useState<V2[]>(DEF_WP)
  const [battery0, setBattery0] = useState(100)
  const [drain, setDrain] = useState(1)
  const [speed, setSpeed] = useState(4)
  const [warn, setWarn] = useState<string | null>(null)
  const [, force] = useState(0)
  const [running, setRunning] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const fence = FENCES[fenceKey]
  const cfg: MissionCfg = { ...MISSION_DEFAULT, drainScale: drain, home: HOME, waypoints: wps, fence }
  const cfgRef = useRef(cfg); cfgRef.current = cfg
  const speedRef = useRef(speed); speedRef.current = speed
  const st = useRef<MissionState>(initState(cfg, 100))

  // animasyon: gerçek 1/60 s → benzetim hızı kadar ilerle
  useEffect(() => {
    if (!running) return
    let raf = 0, last = performance.now()
    const loop = (now: number) => {
      const real = Math.min(0.1, (now - last) / 1000); last = now
      const sim = real * speedRef.current
      const n = Math.max(1, Math.ceil(sim / 0.05))
      for (let i = 0; i < n; i++) stepMission(st.current, cfgRef.current, sim / n)
      force((k) => k + 1)
      if (st.current.mode === 'landed') { setRunning(false); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  const reset = () => { setRunning(false); st.current = initState(cfgRef.current, battery0); force((k) => k + 1) }
  const start = () => {
    if (st.current.mode === 'landed') st.current = initState(cfgRef.current, battery0)
    if (st.current.mode === 'idle') { st.current = initState(cfgRef.current, battery0); startMission(st.current, cfgRef.current) }
    setRunning(true); force((k) => k + 1)
  }
  const idle = st.current.mode === 'idle'
  const toMap = (e: { clientX: number; clientY: number }): V2 | null => {
    const el = svg.current; if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(((e.clientX - r.left) / r.width) * W), y: Math.round(H - ((e.clientY - r.top) / r.height) * H) }
  }
  const onMap = (e: React.MouseEvent) => {
    if (!idle) return
    const p = toMap(e); if (!p) return
    if (!validateWaypoint(p, { fence })) { setWarn(t('Bu nokta geofence dışında: yerleştirilmedi.', 'That point is outside the geofence: not placed.')); return }
    const prev = wps.length ? wps[wps.length - 1] : HOME
    const br = segmentBreach(prev, p, fence)
    setWarn(br ? t('Uyarı: önceki noktaya giden düz yol çiti kesiyor; drone çit ihlalinde RTL\'ye geçer.', 'Warning: the straight leg from the previous point crosses the fence; the drone will RTL on breach.') : null)
    setWps([...wps, p])
  }
  const s = st.current
  const modeName: Record<string, string> = { idle: t('Bekliyor', 'Idle'), mission: t('Görev', 'Mission'), rtl: 'RTL', land: t('İniş', 'Landing'), landed: t('İndi', 'Landed') }
  const reasonName: Record<Reason, string> = { complete: t('görev bitti', 'mission complete'), battery: t('pil düşük', 'low battery'), link: t('bağlantı kaybı', 'link loss'), geofence: t('geofence ihlali', 'geofence breach'), 'battery-critical': t('pil kritik', 'critical battery') }
  const evText = (e: MissionState['events'][number]) => {
    const when = `${nf(lang, e.t, 1)} s`
    switch (e.code) {
      case 'start': return `${when}: ${t('görev başladı', 'mission started')}`
      case 'wp': return `${when}: ${t('nokta', 'waypoint')} ${(e.idx ?? 0) + 1} ${t('alındı', 'reached')}`
      case 'rtl': return `${when}: RTL (${reasonName[e.reason ?? 'complete']})`
      case 'land': return `${when}: ${t('iniş başladı', 'landing')}`
      default: return `${when}: ${t('indi', 'landed')}`
    }
  }
  const Y = (y: number) => H - y
  const speedNow = Math.hypot(s.vel.x, s.vel.y)
  const cost = returnCostPct(s.pos, cfg)
  return (
    <div className="nv-lab" data-testid="nv-mission">
      <div className="nv-ctl">
        <label>{t('Geofence', 'Geofence')} <select value={fenceKey} disabled={!idle} onChange={(e) => { setFenceKey(e.target.value as FenceKey); setWps([]); setWarn(null) }} aria-label="Geofence">
          <option value="rect">{t('Dikdörtgen', 'Rectangle')}</option><option value="ell">{t('L şekli', 'L shape')}</option><option value="tri">{t('Üçgen', 'Triangle')}</option></select></label>
        <label>{t('Başlangıç pili', 'Start battery')} <input type="range" min={15} max={100} step={1} value={battery0} disabled={!idle} onChange={(e) => { setBattery0(+e.target.value); st.current.battery = +e.target.value }} aria-label={t('Başlangıç pil yüzdesi', 'Start battery percentage')} /><b>{battery0}</b> %</label>
        <label>{t('Pil tüketimi', 'Battery drain')} <select value={drain} onChange={(e) => setDrain(+e.target.value)} aria-label={t('Pil tüketim çarpanı', 'Battery drain multiplier')}><option value={1}>1×</option><option value={5}>5×</option><option value={15}>15×</option></select></label>
        <label>{t('Benzetim hızı', 'Sim speed')} <select value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label={t('Benzetim hızı', 'Simulation speed')}><option value={1}>1×</option><option value={4}>4×</option><option value={10}>10×</option></select></label>
      </div>
      <div className="nv-ctl">
        <button type="button" className="btn btn-primary" onClick={running ? () => setRunning(false) : start} data-testid="nv-start">{running ? t('Duraklat', 'Pause') : s.mode === 'landed' ? t('Yeniden başlat', 'Restart') : s.mode === 'idle' ? t('Görevi başlat', 'Start mission') : t('Devam', 'Resume')}</button>
        <button type="button" className="btn btn-ghost" onClick={reset}>{t('Sıfırla', 'Reset')}</button>
        <button type="button" className="btn btn-ghost" disabled={!idle || wps.length === 0} onClick={() => setWps(wps.slice(0, -1))}>{t('Son noktayı sil', 'Undo last point')}</button>
        <button type="button" className="btn btn-ghost" disabled={!idle || wps.length === 0} onClick={() => setWps([])}>{t('Noktaları temizle', 'Clear points')}</button>
        <button type="button" className={`btn ${s.linkUp ? 'btn-ghost' : 'btn-primary'}`} disabled={s.mode === 'idle' || s.mode === 'landed'} aria-pressed={!s.linkUp} onClick={() => { s.linkUp = !s.linkUp; force((k) => k + 1) }} data-testid="nv-link">{s.linkUp ? t('Bağlantıyı kes', 'Cut link') : t('Bağlantıyı geri ver', 'Restore link')}</button>
      </div>
      {warn && <p className="nv-warn" role="status">{warn}</p>}
      <div className="nv-map-wrap">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={`nv-map ${idle ? 'nv-click' : ''}`} onClick={onMap} role="img" aria-label={t('Görev haritası: ev, ara noktalar, geofence ve drone', 'Mission map: home, waypoints, geofence and drone')} data-testid="nv-map">
          <rect x={0} y={0} width={W} height={H} className="nv-bg" />
          <polygon points={fence.map((p) => `${p.x},${Y(p.y)}`).join(' ')} className="nv-fence" />
          {wps.length > 0 && <polyline points={[HOME, ...wps].map((p) => `${p.x},${Y(p.y)}`).join(' ')} className="nv-route" fill="none" />}
          {s.trail.length > 1 && <polyline points={s.trail.map((p) => `${p.x.toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')} className={`nv-trail ${s.mode === 'rtl' || s.mode === 'land' ? 'rtl' : ''}`} fill="none" />}
          {wps.map((p, i) => <g key={i} className={s.wp > i || (s.mode !== 'idle' && s.mode !== 'mission' && s.events.some((e) => e.code === 'wp' && e.idx === i)) ? 'nv-wp done' : 'nv-wp'}><circle cx={p.x} cy={Y(p.y)} r={3.4} /><text x={p.x} y={Y(p.y) + 1.4} textAnchor="middle">{i + 1}</text></g>)}
          <g className="nv-home"><rect x={HOME.x - 3} y={Y(HOME.y) - 3} width={6} height={6} /><text x={HOME.x + 5} y={Y(HOME.y) + 1.5}>H</text></g>
          <g className={`nv-drone ${s.mode}`}><circle cx={s.pos.x} cy={Y(s.pos.y)} r={2.6} /><circle cx={s.pos.x} cy={Y(s.pos.y)} r={cfg.accept} className="nv-acc" /></g>
        </svg>
        <p className="nv-hint">{idle ? t('Haritaya tıkla: ara nokta ekle. Çit dışındaki noktalar kabul edilmez.', 'Click the map to add a waypoint. Points outside the fence are rejected.') : t('Görev sürüyor. Bağlantıyı kes ya da pil tüketimini artır ve RTL\'yi izle.', 'Mission running. Cut the link or raise battery drain and watch RTL.')}</p>
      </div>
      <div className="nv-stats" data-testid="nv-mission-stats">
        <div><small>{t('KİP', 'MODE')}</small><b data-testid="nv-mode">{modeName[s.mode]}</b>{s.reason && <span className="nv-why"> ({reasonName[s.reason]})</span>}</div>
        <div><small>{t('PİL', 'BATTERY')}</small><b>{nf(lang, s.battery, 1)}</b> %</div>
        <div><small>{t('HIZ', 'SPEED')}</small><b>{nf(lang, speedNow, 1)}</b> m/s</div>
        <div><small>{t('EVE DÖNÜŞ MALİYETİ', 'RETURN COST')}</small><b>{nf(lang, cost, 1)}</b> %</div>
        <div><small>{t('BAĞLANTI', 'LINK')}</small><b>{s.linkUp ? 'OK' : `${t('KOPUK', 'LOST')} ${nf(lang, s.linkLostFor, 1)} s`}</b></div>
      </div>
      <ol className="nv-events" aria-label={t('Olay günlüğü', 'Event log')}>{s.events.length ? s.events.map((e, i) => <li key={i}>{evText(e)}</li>) : <li>{t('Henüz olay yok.', 'No events yet.')}</li>}</ol>
      <p className="nv-note">{t(`Varsayılanlar (varsayımsal): azami hız ${MISSION_DEFAULT.vmax} m/s, ivme ${MISSION_DEFAULT.amax} m/s², varış yarıçapı ${MISSION_DEFAULT.accept} m, RTL pil eşiği %${MISSION_DEFAULT.rtlPct}, kritik %${MISSION_DEFAULT.critPct} (olduğu yerde iner), bağlantı zaman aşımı ${MISSION_DEFAULT.linkTimeout} s; asılı tüketim ${MISSION_DEFAULT.drainBase} %/s, 8 m/s'de ${nf(lang, drainRate(8, { ...cfg, drainScale: 1 }), 2)} %/s. Failsafe öncelik sırası: kritik pil > pil düşük > bağlantı > geofence. RTL başladıktan sonra bağlantı gelse de eve dönüş sürer (ArduPilot ve PX4 böyle yapar). Gerçek RTL ayrıca güvenli bir irtifaya çıkar; bu 2B modelde irtifa yoktur.`,
        `Defaults (assumed): max speed ${MISSION_DEFAULT.vmax} m/s, accel ${MISSION_DEFAULT.amax} m/s², acceptance radius ${MISSION_DEFAULT.accept} m, RTL battery threshold ${MISSION_DEFAULT.rtlPct} %, critical ${MISSION_DEFAULT.critPct} % (lands in place), link timeout ${MISSION_DEFAULT.linkTimeout} s; hover drain ${MISSION_DEFAULT.drainBase} %/s, ${nf(lang, drainRate(8, { ...cfg, drainScale: 1 }), 2)} %/s at 8 m/s. Failsafe priority: critical battery > low battery > link > geofence. Once RTL starts it continues even if the link returns (as in ArduPilot and PX4). A real RTL also climbs to a safe altitude; this 2D model has none.`)}</p>
    </div>
  )
}
