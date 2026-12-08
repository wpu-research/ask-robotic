import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@ask/db'],
  // Sınav kâğıdındaki devre görüntüsü (SVG → PNG): yerel (native) modül, paketlenmez
  serverExternalPackages: ['@resvg/resvg-js'],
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
