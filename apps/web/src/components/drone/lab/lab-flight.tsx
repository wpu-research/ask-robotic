'use client'
// Drone Lab uçuş arayüzü: ortak 3B sahnenin üstüne binen HUD, iz oynatma çubuğu ve kumanda paneli. Sahne lab-scene'dedir;
// buradaki bileşenler yalnız LabSceneApi komutlarını gönderir ve sahnenin verdiği durumu gösterir.
import { useState } from 'react'
import type { PadProfile } from '@/lib/drone/sim/input'
import type { FlyHud, PlaybackInfo, TraceCam } from './flight-layer'
import type { LabSceneApi } from './lab-scene'
import { TouchControls, useTouchDevice } from '../touch-controls'

type Lang = 'tr' | 'en'
const SPEEDS = [0.5, 1, 2, 4]
const nf = (lang: Lang, v: number, d = 1) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })

/** İz oynatma kipinde sahnenin altındaki çubuk: oynat/duraklat, baştan, zaman, hız, kamera. */
export function TraceBar({ lang, api, info, cam, onCam }: { lang: Lang; api: LabSceneApi | null; info: PlaybackInfo | null; cam: TraceCam; onCam(c: TraceCam): void }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const has = !!info && info.end > 0
  const CAMS: Array<[TraceCam, string, string]> = [['chase', 'Takip', 'Chase'], ['top', 'Üstten', 'Top'], ['free', 'Serbest', 'Free']]
  return (
    <div className="dr-3d-bar lab-tracebar" data-testid="lab-tracebar">
      <button type="button" className="dr-btn" disabled={!has} onClick={() => api?.togglePlay()} data-testid="lab-play">{info?.playing ? t('Duraklat', 'Pause') : t('Oynat', 'Play')}</button>
      <button type="button" className="dr-btn ghost" disabled={!has} onClick={() => api?.restart()}>{t('Baştan', 'Restart')}</button>
      <input type="range" min={0} max={1000} value={Math.round((info?.pos ?? 0) * 1000)} disabled={!has} aria-label={t('Zaman', 'Time')} onChange={(e) => api?.seek(+e.target.value / 1000)} />
      <div className="dr-seg" role="group" aria-label={t('Hız', 'Speed')}>
        {SPEEDS.map((v) => <button key={v} type="button" aria-pressed={(info?.speed ?? 1) === v} onClick={() => api?.setSpeed(v)}>{String(v).replace('.', lang === 'en' ? '.' : ',')}×</button>)}
      </div>
      <div className="dr-seg" role="group" aria-label={t('Kamera', 'Camera')}>
        {CAMS.map(([m, tr, en]) => <button key={m} type="button" aria-pressed={cam === m} onClick={() => { onCam(m); api?.setTraceCam(m) }}>{t(tr, en)}</button>)}
      </div>
    </div>
  )
}

/** İz kipinde sahnenin köşesindeki sayısal gösterge (t, konum, yatış). */
export function TraceHud({ info }: { info: PlaybackInfo | null }) {
  if (!info?.hud) return null
  return <pre className="dr-3d-hud" aria-live="off" data-testid="lab-trace-hud">{info.hud}</pre>
}

/** Serbest uçuş HUD'u (sahnenin üstüne biner). */
export function FlyOverlay({ lang, hud, hasPad, api }: { lang: Lang; hud: FlyHud | null; hasPad?: boolean; api?: LabSceneApi | null }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const touch = useTouchDevice()
  if (!hud) return null
  return (
    <>
      <div className="dr-fpv-hud" aria-live="off" data-testid="drone-fpv-hud">
        <div><small>{t('Süre', 'Time')}</small><b data-testid="fpv-time">{nf(lang, hud.time, 2)} s</b></div>
        <div><small>{hud.phase === 'training' ? t('Eğitim kapısı', 'Training gate') : t('Kapı', 'Gates')}</small><b data-testid="fpv-gates">{hud.passed}/{hud.total}</b></div>
        <div><small>{t('Hız', 'Speed')}</small><b data-testid="fpv-speed">{nf(lang, hud.speed * 3.6, 0)} km/h</b></div>
        <div><small>{t('İrtifa', 'Alt')}</small><b>{nf(lang, hud.alt, 1)} m</b></div>
        <div><small>{t('Kip', 'Mode')}</small><b>{hud.mode === 'angle' ? 'ANGLE' : 'ACRO'}</b></div>
      </div>
      {!touch && <div className="dr-fpv-thr" aria-hidden="true"><i style={{ height: `${Math.round(hud.thr * 100)}%` }} /></div>}
      <TouchControls lang={lang} sticks={api?.touch} show={touch} />
      {!hud.flown && <p className="dr-fpv-tip lab-flytip" data-testid="fpv-tip">{touch ? t('Kalk\'a bas · sol çubuk: gaz/sapma · sağ çubuk: yön', 'Tap Take off · left: throttle/yaw · right: direction') : hud.pad || hasPad ? t('Sol çubuğu yukarı it: kalk · sağ çubuk: yön', 'Push the left stick up: take off · right stick: direction') : t('W\'yi basılı tut: kalk · ok tuşları: yön · S: in', 'Hold W: take off · arrow keys: direction · S: descend')}</p>}
      {hud.msg && <p className="dr-fpv-msg" role="status">{hud.msg}</p>}
    </>
  )
}

/** Serbest uçuş paneli (sahnenin altında): kip, kamera, sıfırla, kumanda eşlemesi, tuş yardımı. */
export function FlyPanel({ lang, api, hud, mine, summary }: { lang: Lang; api: LabSceneApi | null; hud: FlyHud | null; mine: boolean; summary: string }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [profile, setProfile] = useState<PadProfile>('standard')
  const mode = hud?.mode ?? 'angle', cam = hud?.cam ?? 'chase'
  return (
    <div className="lab-fly" data-testid="lab-embed-ucus">
      <div className="dr-3d-bar">
        <div className="dr-seg" role="group" aria-label={t('Uçuş kipi', 'Flight mode')}>
          <button type="button" aria-pressed={mode === 'angle'} onClick={() => api?.setFlyMode('angle')} data-testid="fpv-mode-angle">Angle</button>
          <button type="button" aria-pressed={mode === 'acro'} onClick={() => api?.setFlyMode('acro')} data-testid="fpv-mode-acro">Acro</button>
        </div>
        <div className="dr-seg" role="group" aria-label={t('Kamera', 'Camera')}>
          <button type="button" aria-pressed={cam === 'chase'} onClick={() => api?.setFlyCam('chase')}>{t('Takip', 'Chase')}</button>
          <button type="button" aria-pressed={cam === 'fpv'} onClick={() => api?.setFlyCam('fpv')}>FPV</button>
        </div>
        <button type="button" className="dr-btn ghost" onClick={() => api?.resetFly()} data-testid="fpv-reset">{t('Sıfırla (R)', 'Reset (R)')}</button>
        <label className="dr-3d-sel">
          <span>{t('Kumanda eşlemesi', 'Controller map')}</span>
          <select value={profile} onChange={(e) => { const p = e.target.value as PadProfile; setProfile(p); api?.setPadProfile(p) }}>
            <option value="standard">{t('Gamepad (standart)', 'Gamepad (standard)')}</option>
            <option value="rc">{t('USB kumanda (AETR)', 'USB radio (AETR)')}</option>
          </select>
        </label>
        <span className="dr-3d-hint">{t(`${hud?.crashes ?? 0} çarpma`, `${hud?.crashes ?? 0} crashes`)}{hud?.best != null && ` · ${t('en iyi', 'best')} ${nf(lang, hud.best, 2)} s`}{hud?.pad && ` · ${hud.pad}`}</span>
      </div>
      <p className="dr-3d-hint" data-testid="fpv-airframe">{mine ? summary : t('Varsayılan 5" FPV drone uçuyor. Mekanik, Elektronik ve Ayar aşamalarını bitirince kendi drone\'un uçar.', 'The default 5" FPV quad is flying. Finish Mechanics, Electronics and Setup to fly your own.')}</p>
      <ul className="dr-fpv-help">
        <li>{t('Dokunmatik: ekrandaki sol çubuk gaz+sapma, sağ çubuk yunuslama+yuvarlanma; Kalk / İn düğmeleri. Çubuk ortada ya da bırakılınca irtifa sabit kalır.', 'Touch: on-screen left stick throttle+yaw, right stick pitch+roll; Take off / Land buttons. Centred or released keeps altitude.')}</li>
        <li><kbd>W</kbd>/<kbd>S</kbd> {t('gaz (tutulur; Angle: ortası irtifa sabit, yukarı tırman, aşağı in)', 'throttle (held; Angle: mid holds altitude, up climbs, down descends)')}</li>
        <li><kbd>A</kbd>/<kbd>D</kbd> {t('sapma', 'yaw')}</li>
        <li><kbd>↑</kbd><kbd>↓</kbd> {t('yunuslama', 'pitch')} · <kbd>←</kbd><kbd>→</kbd> {t('yuvarlanma', 'roll')}</li>
        <li><kbd>M</kbd> Angle/Acro · <kbd>C</kbd> {t('kamera', 'camera')} · <kbd>R</kbd>/<kbd>Space</kbd> {t('sıfırla', 'reset')} · <kbd>X</kbd> {t('gazı kes', 'cut throttle')}</li>
        <li>{t('Gamepad: sol çubuk gaz+sapma, sağ çubuk yunuslama+yuvarlanma; A kip, Y kamera, Start sıfırla.', 'Gamepad: left stick throttle+yaw, right stick pitch+roll; A mode, Y camera, Start reset.')}</li>
      </ul>
    </div>
  )
}
