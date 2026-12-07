// Drone araçları arasında gezinme: Garaj, Uçuş, Kod, Whoop, Seyrüsefer, Görüş, TEKNOFEST. Bulunulan sayfa vurgulanır.
import Link from 'next/link'

const TOOLS = [
  { slug: 'lab', tr: 'Drone Lab: tek ekran', en: 'Drone Lab: one screen' },
  { slug: 'garaj', tr: 'Garaj: drone kur', en: 'Garage: build' },
  { slug: 'ucus', tr: 'Uçuş: FPV parkur', en: 'Flight: FPV course' },
  { slug: 'kod', tr: 'Kod: Python ile uçur', en: 'Code: fly with Python' },
  { slug: 'whoop', tr: 'Whoop: otonom kapı', en: 'Whoop: autonomous gates' },
  { slug: 'seyrusefer', tr: 'Seyrüsefer ve haberleşme', en: 'Navigation and links' },
  { slug: 'gorus', tr: 'Gören drone', en: 'Seeing drone' },
  { slug: 'teknofest', tr: 'TEKNOFEST parkurları', en: 'TEKNOFEST courses' },
] as const

export function DroneToolsNav({ lang, current }: { lang: 'tr' | 'en'; current: (typeof TOOLS)[number]['slug'] }) {
  const en = lang === 'en'
  return (
    <nav className="dr-tools-nav" aria-label={en ? 'Drone tools' : 'Drone araçları'} data-testid="drone-tools-nav">
      {TOOLS.map((x) => x.slug === current
        ? <span key={x.slug} className="btn btn-primary" aria-current="page">{en ? x.en : x.tr}</span>
        : <Link key={x.slug} className={x.slug === 'lab' ? 'btn btn-primary dr-lab-link' : 'btn btn-ghost'} href={`/muhendislik/drone/${x.slug}`}>{en ? x.en : x.tr}</Link>)}
    </nav>
  )
}
