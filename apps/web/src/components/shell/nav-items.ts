import type { MessageKey } from '@/i18n'
import type { IconName } from './icons'
import { ALANLAR, URUNLER, urunByHref, type Kademe, type Urun } from '@/lib/urunler'

export interface NavItem { href: string; /** Türkçe ad (testler ve dil bağımsız tüketiciler); arayüz `key` ile çevirir. */ label: string; key: MessageKey; icon: IconName; soon?: boolean; /** Üstteki öğenin alt bağlantısı. */ sub?: boolean; /** Öne çıkan ders. */ featured?: boolean; /** Alt çubukta (mobil) görünür. */ tab?: boolean; /** Bu öğeden önce yazılan alt başlık (16+ alanları). */ heading?: MessageKey }
export interface NavGroup { title: string; key: MessageKey; items: NavItem[]; /** Atölyeler panelindeki alt başlık ve renk tonu. */ desc?: MessageKey; tone?: 'primary' | 'middle' | 'high' | 'advanced' | 'tools' | 'paths' | 'learning'; /** Mega menüdeki sütun. */ column: number }

/** Eski Macademia ana sitesi (TUS/HMGS/YDS/matematik); 2026-12-08'den beri akademi alt alanında. */
export const MACADEMIA_URL = 'https://www.macademia.com.tr/'

/**
 * Üst menü: Anasayfa · Hakkımızda · Yöntemimiz · Eğitimler ▾ · Okullar için · İletişim. Hakkımızda ve Yöntemimiz ana sayfanın bölümleri,
 * İletişim okul teklif formudur. "Okullar için" /okullar sayfasıdır.
 * `drop`: Eğitimler mega menüsünün yeri.
 */
export interface MainLink { key: MessageKey; href: string; external?: boolean; drop?: boolean }
export const MAIN_NAV: MainLink[] = [
  { key: 'shell.mnav.home', href: '/' },
  { key: 'shell.mnav.about', href: '/#hakkimizda' },
  { key: 'shell.mnav.method', href: '/#yontem' },
  { key: 'shell.mnav.programs', href: '/konular', drop: true },
  { key: 'shell.mnav.corporate', href: '/okullar' },
  { key: 'shell.mnav.contact', href: '/okullar#teklif' },
]

/** Eğitimler mega menüsünün son sütunu: Macademia'nın diğer programları. */
export const MACADEMIA_PROGRAMS: Array<{ key: MessageKey; href: string }> = [
  { key: 'shell.macademia.kodlama', href: `${MACADEMIA_URL}#p-kodlama` },
  { key: 'shell.macademia.matematik', href: `${MACADEMIA_URL}#p-matematik` },
  { key: 'shell.macademia.tus', href: `${MACADEMIA_URL}#p-tus` },
  { key: 'shell.macademia.hmgs', href: `${MACADEMIA_URL}#p-hmgs` },
  { key: 'shell.macademia.yds', href: `${MACADEMIA_URL}#p-yds` },
  { key: 'shell.macademia.all', href: MACADEMIA_URL },
]

// Ürün öğeleri lib/urunler.ts'ten üretilir; burada yalnız gruplama ve ürün olmayan hesap öğeleri vardır.
// `soon: true` işaretli öğeler devre dışı görünür ("Yakında"); şu an hepsi aktiftir.
// `sub`: üstteki öğenin alt bağlantısı (girintili gösterilir). `featured`: öne çıkan ders.
// /sinav bilerek menüde yoktur (rota çalışır).
const toItem = (x: Urun): NavItem => ({
  href: x.href, label: x.title.tr, key: `shell.nav.${x.navKey}`, icon: x.icon,
  ...(x.sub ? { sub: true } : {}), ...(x.featured ? { featured: true } : {}), ...(x.tab ? { tab: true } : {}),
})
const items = (k: Kademe) => URUNLER.filter((x) => x.kademe === k).map(toItem)
const HEADING: Record<string, MessageKey> = { elektronik: 'shell.fields.elektronik', robotik: 'shell.fields.robotik', 'yapay-zeka': 'shell.fields.ai' }
const advanced: NavItem[] = ALANLAR.flatMap((a) => URUNLER.filter((x) => x.kademe === 'universite' && x.alan === a.key)
  .map((x, i) => (i === 0 ? { ...toItem(x), heading: HEADING[a.key] } : toItem(x))))

export const NAV: NavGroup[] = [
  { title: 'İlkokul', key: 'shell.groups.primary', desc: 'shell.groupDesc.primary', tone: 'primary', column: 0, items: items('ilkokul') },
  { title: 'Ortaokul', key: 'shell.groups.middle', desc: 'shell.groupDesc.middle', tone: 'middle', column: 1, items: items('ortaokul') },
  { title: 'Lise', key: 'shell.groups.high', desc: 'shell.groupDesc.high', tone: 'high', column: 2, items: items('lise') },
  { title: 'Üniversite ve yetişkin', key: 'shell.groups.advanced', desc: 'shell.groupDesc.advanced', tone: 'advanced', column: 3, items: advanced },
  { title: 'Araçlar (her yaş)', key: 'shell.groups.tools', tone: 'tools', column: 4, items: items('arac') },
  { title: 'Yol bulma', key: 'shell.groups.wayfinding', tone: 'paths', column: 4, items: items('yol') },
  {
    title: 'Hesabım', key: 'shell.groups.account', desc: 'shell.groupDesc.learning', tone: 'learning', column: 4,
    items: [
      { href: '/panel', label: 'Panelim', key: 'shell.nav.dashboard', icon: 'panel', tab: true },
      { href: '/bugun', label: 'Bugün çalış', key: 'shell.nav.today', icon: 'target' },
      { href: '/ilerleme', label: 'İlerlemem', key: 'shell.nav.progress', icon: 'ilerleme' },
      { href: '/okullar', label: 'Okullar için', key: 'shell.nav.schools', icon: 'book' },
      { href: '/fiyatlar', label: 'Fiyatlar', key: 'shell.nav.pricing', icon: 'spark' },
    ],
  },
]

/** Yapay zekâ yolunun ileri adımları: /makine-ogrenmesi sayfasından bağlanır (menüde de kendi kademelerinde durur). */
export const ML_NEXT: NavItem[] = ['/moduller/ai-muhendisligi', '/muhendislik/llm', '/muhendislik/sensor-ml', '/muhendislik/pytorch'].map((href) => toItem(urunByHref(href)!))

const ALL_HREFS = NAV.flatMap((g) => g.items.map((i) => i.href))
const under = (href: string, pathname: string) => pathname === href || pathname.startsWith(`${href}/`)

/** Menüde işaretli öğe: "/" yalnız tam eşleşme, diğerleri önek; daha özel bir menü öğesi eşleşiyorsa yalnız o işaretlenir. */
export function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/'
  // Panel: giriş yapmış kullanıcıda "/" da paneldir
  if (href === '/panel') return pathname === '/panel' || pathname === '/'
  // Mühendislik yolu yalnız merkez sayfada (ve parça/seviye sayfalarında); dersler kendi öğelerinde işaretlenir
  if (href === '/muhendislik') return pathname === '/muhendislik' || pathname.startsWith('/muhendislik/parca/') || pathname.startsWith('/muhendislik/seviye/')
  // Bütün eğitimler: ders sayfaları ve kendi menü öğesi olmayan modüller de buraya sayılır
  if (href === '/konular') return under(href, pathname) || pathname.startsWith('/ders') || (pathname.startsWith('/moduller') && !ALL_HREFS.some((h) => h.startsWith('/moduller/') && under(h, pathname)))
  if (ALL_HREFS.some((h) => h.startsWith(`${href}/`) && under(h, pathname))) return false
  return under(href, pathname)
}
