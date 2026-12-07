import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/hesap', '/panel', '/ogretmen', '/sinif', '/odeme', '/sinav', '/muhendislik/robotik'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
