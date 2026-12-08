import type { NextConfig } from 'next'

// Content-Security-Policy: ÖNCE Report-Only (kırmadan izle). 'unsafe-inline' Next.js'in satır içi betikleri/bootScript için,
// 'wasm-unsafe-eval' Pyodide/MuJoCo/MediaPipe wasm'ı için; Pyodide dosyaları cdn.jsdelivr.net'ten (drone worker'ları).
// Tarayıcı konsolundaki "[Report Only]" ihlalleri temizlenince Content-Security-Policy'ye taşınır.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob: https://cdn.jsdelivr.net",
  "worker-src 'self' blob:",
  'frame-src https://www.youtube-nocookie.com https://www.youtube.com',
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  // Sitenin kendi sayfaları gömülmüyor (tek iframe YouTube'a çıkıyor); SAMEORIGIN yeterli ve güvenli
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Kamera (OpenCV/yüz dersleri) ve mikrofon (Robi sesli giriş) yalnız kendi sayfamız
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(), payment=(self), usb=(), interest-cohort=()' },
  { key: 'Content-Security-Policy-Report-Only', value: csp },
]

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@ask/db'],
  // Sınav kâğıdındaki devre görüntüsü (SVG → PNG): yerel (native) modül, paketlenmez
  serverExternalPackages: ['@resvg/resvg-js'],
  // Sürümlü Pyodide dosyaları (public/pyodide/v<sürüm>/) değişmez: uzun süreli önbellek
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/pyodide/:version(v\\d[^/]*)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
  // Pyodide tabanı (varsayılan /pyodide/v<sürüm>/full/): src/lib/pyodide-config.ts
  env: { NEXT_PUBLIC_PYODIDE_BASE: process.env.PYODIDE_BASE ?? process.env.NEXT_PUBLIC_PYODIDE_BASE ?? '' },
  // Eski Railway adresi kalıcı olarak yeni alan adına
  async redirects() {
    // Drone dersi 10'dan 24 üniteye geçti: eski /unite/N adresleri yeni /ders/M adresine (eşleme: lib/drone/course.ts OLD_UNIT_REDIRECTS)
    const droneOld: [number, number][] = [[1, 2], [2, 5], [3, 5], [4, 11], [5, 12], [6, 13], [7, 15], [8, 17], [9, 23], [10, 24]]
    return [
      ...droneOld.map(([from, to]) => ({ source: `/muhendislik/drone/unite/${from}`, destination: `/muhendislik/drone/ders/${to}`, permanent: true })),
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'web-production-06ee9.up.railway.app' }],
        destination: 'https://robotix.macademia.com.tr/:path*',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
