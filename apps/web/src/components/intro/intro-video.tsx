'use client'

import { useEffect, useRef, useState } from 'react'

// Tanıtım videosu: sayfa açılınca kendiliğinden başlar. Tarayıcı sesli otomatik oynatmaya
// izin vermezse sessiz başlar ve "Sesi aç" düğmesi çıkar (tarayıcı kuralı, aşılamaz).
export function IntroVideo({ src, poster, unmuteLabel }: { src: string; poster: string; unmuteLabel: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.muted = false
    v.play().catch(() => {
      v.muted = true
      setMuted(true)
      v.play().catch(() => {})
    })
    const sync = () => setMuted(v.muted)
    v.addEventListener('volumechange', sync)
    return () => v.removeEventListener('volumechange', sync)
  }, [])

  const unmute = () => {
    const v = ref.current
    if (!v) return
    v.muted = false
    v.currentTime = 0
    void v.play()
  }

  return (
    <div className="in-player">
      <video ref={ref} controls playsInline autoPlay preload="auto" poster={poster}>
        <source src={src} type="video/mp4" />
      </video>
      {muted && (
        <button type="button" className="in-unmute" onClick={unmute}>🔊 {unmuteLabel}</button>
      )}
    </div>
  )
}
