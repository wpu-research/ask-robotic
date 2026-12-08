'use client'
// Çerezsiz sayfa görüntüleme sayacı (bkz. lib/analytics.ts). Çerez/yerel depolama yok; kimlik yok.
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export function post(k: 'view' | 'quote_open', p: string, r?: string) {
  try {
    const body = JSON.stringify({ k, p, r })
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/event', new Blob([body], { type: 'application/json' })))) {
      void fetch('/api/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {})
    }
  } catch { /* yut */ }
}

export function AnalyticsTracker() {
  const pathname = usePathname()
  const first = useRef(true)
  useEffect(() => {
    // İlk yüklemede gerçek yönlendiren, sonraki uygulama içi geçişlerde 'internal'
    post('view', pathname, first.current ? document.referrer : 'internal')
    first.current = false
  }, [pathname])
  return null
}
