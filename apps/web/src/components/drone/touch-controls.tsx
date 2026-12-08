'use client'
// Dokunmatik uçuş kumandası: sol çubuk (gaz/sapma), sağ çubuk (yunuslama/yuvarlanma), Kalk / İn düğmeleri. Pointer events ile
// çoklu dokunuş: her çubuk kendi işaretçisini yakalar. Dokunmatik cihaz algılanınca görünür; klavye/gamepad etkilenmez.
// Eşleme saf fonksiyondadır: lib/drone/sim/touch-sticks.ts.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { stickFromOffset, type StickVec, type TouchSticks } from '@/lib/drone/sim/touch-sticks'
import './touch-controls.css'

type Lang = 'tr' | 'en'

/** Dokunmatik ekran var mı (kaba işaretçi / dokunma noktası) ya da ilk dokunuş geldi mi. */
export function useTouchDevice(): boolean {
  const [touch, setTouch] = useState(false)
  useEffect(() => {
    const has = () => !!window.matchMedia?.('(any-pointer: coarse)').matches || (navigator.maxTouchPoints ?? 0) > 0
    const on = () => { setTouch(true); document.documentElement.setAttribute('data-touch-ui', '') }
    if (has()) on()
    const onPtr = (e: PointerEvent) => { if (e.pointerType === 'touch') on() }
    window.addEventListener('pointerdown', onPtr, { passive: true })
    return () => window.removeEventListener('pointerdown', onPtr)
  }, [])
  return touch
}

function Pad({ side, label, onChange, testId }: { side: 'l' | 'r'; label: string; onChange(v: StickVec | null): void; testId: string }) {
  const el = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), id = useRef<number | null>(null)
  const move = (e: RPointerEvent) => {
    const r = el.current!.getBoundingClientRect(), rad = r.width / 2
    const v = stickFromOffset(e.clientX - (r.left + rad), e.clientY - (r.top + r.height / 2), rad * 0.7)
    onChange(v)
    // topuz: yarıçapın %70'ine kadar gider (stickFromOffset aynı yarıçapla kırpar)
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + rad)) / (rad * 0.7))), dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (rad * 0.7)))
    const m = Math.hypot(dx, dy) || 1, k = m > 1 ? 1 / m : 1
    if (knob.current) knob.current.style.transform = `translate(${dx * k * rad * 0.7}px, ${dy * k * rad * 0.7}px)`
  }
  const end = (e: RPointerEvent) => {
    if (id.current !== e.pointerId) return
    id.current = null; onChange(null)
    if (knob.current) knob.current.style.transform = ''
    el.current?.removeAttribute('data-down')
  }
  return (
    <div ref={el} className={`dr-tpad ${side}`} role="group" aria-label={label} data-testid={testId}
      onPointerDown={(e) => { if (id.current !== null) return; id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); el.current?.setAttribute('data-down', ''); move(e); e.preventDefault() }}
      onPointerMove={(e) => { if (id.current === e.pointerId) move(e) }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}>
      <div className="dr-tpad-ring" aria-hidden="true" />
      <div ref={knob} className="dr-tpad-knob" aria-hidden="true" />
    </div>
  )
}

/** Sahnenin üstüne (position: relative kapsayıcı içine) biner. `show` false ise hiçbir şey çizmez. */
export function TouchControls({ lang, sticks, show, onTakeoff, onLand }: { lang: Lang; sticks: TouchSticks | null | undefined; show: boolean; onTakeoff?(): void; onLand?(): void }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  // bileşen kalkarsa çubukları bırak (takılı kalan gaz olmasın)
  useEffect(() => () => sticks?.reset(), [sticks])
  // sahnenin alt kenarı (çubuklar orada) ekran dışındaysa bir kez görünür alana getir
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = root.current?.parentElement
    if (show && host && host.getBoundingClientRect().bottom > window.innerHeight) host.scrollIntoView({ block: 'nearest' })
  }, [show, sticks])
  if (!show || !sticks) return null
  return (
    <div className="dr-touch" data-testid="touch-controls" ref={root}>
      <Pad side="l" testId="touch-left" label={t('Sol çubuk: gaz (yukarı/aşağı) ve sapma (sol/sağ)', 'Left stick: throttle (up/down) and yaw (left/right)')} onChange={(v) => sticks.setLeft(v)} />
      <div className="dr-touch-mid">
        <button type="button" className="dr-touch-btn up" aria-label={t('Kalk: drone\'u yaklaşık 1,5 metreye kaldır ve askıda tut', 'Take off: climb to about 1.5 metres and hover')} data-testid="touch-takeoff" onClick={() => { sticks.takeoff(); onTakeoff?.() }}>{t('Kalk', 'Take off')}</button>
        <button type="button" className="dr-touch-btn down" aria-label={t('İn: drone\'u yavaşça yere indir', 'Land: descend slowly to the ground')} data-testid="touch-land" onClick={() => { sticks.land(); onLand?.() }}>{t('İn', 'Land')}</button>
      </div>
      <Pad side="r" testId="touch-right" label={t('Sağ çubuk: yunuslama (yukarı/aşağı) ve yuvarlanma (sol/sağ)', 'Right stick: pitch (up/down) and roll (left/right)')} onChange={(v) => sticks.setRight(v)} />
    </div>
  )
}
