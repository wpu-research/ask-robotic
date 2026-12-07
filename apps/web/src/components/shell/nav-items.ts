import type { MessageKey } from '@/i18n'
import type { IconName } from './icons'

export interface NavItem { href: string; /** Türkçe ad (testler ve dil bağımsız tüketiciler); arayüz `key` ile çevirir. */ label: string; key: MessageKey; icon: IconName; soon?: boolean; /** Üstteki öğenin alt bağlantısı. */ sub?: boolean; /** Öne çıkan ders. */ featured?: boolean; /** Alt çubukta (mobil) görünür. */ tab?: boolean }
export interface NavGroup { title: string; key: MessageKey; items: NavItem[]; /** Atölyeler panelindeki alt başlık ve renk tonu. */ desc?: MessageKey; tone?: 'primary' | 'middle' | 'high' | 'advanced' | 'learning' }

/** Macademia ana sitesi: MacademiaX onun robotik ve mühendislik programıdır. */
export const MACADEMIA_URL = 'https://www.macademia.com.tr/'

/**
 * Üst menü, macademia.online ile aynı sırada: Anasayfa · Hakkımızda · Yöntemimiz · Eğitimler ▾ · Kurumsal Eğitimler · İletişim.
 * Hakkımızda, Yöntemimiz ve İletişim Macademia'nın kendi bölümleridir; Kurumsal Eğitimler MacademiaX'in okul sayfasıdır.
 * `drop`: Eğitimler mega menüsünün yeri.
 */
export interface MainLink { key: MessageKey; href: string; external?: boolean; drop?: boolean }
export const MAIN_NAV: MainLink[] = [
  { key: 'shell.mnav.home', href: '/' },
  { key: 'shell.mnav.about', href: `${MACADEMIA_URL}#hakkimizda`, external: true },
  { key: 'shell.mnav.method', href: `${MACADEMIA_URL}#yontem`, external: true },
  { key: 'shell.mnav.programs', href: '/konular', drop: true },
  { key: 'shell.mnav.corporate', href: '/okullar' },
  { key: 'shell.mnav.contact', href: `${MACADEMIA_URL}#iletisim`, external: true },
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

// `soon: true` işaretli öğeler devre dışı görünür ("Yakında"); şu an hepsi aktiftir.
// `sub`: üstteki öğenin alt bağlantısı (girintili gösterilir). `featured`: öne çıkan ders.
// Kademeler (2026-12-07 sadeleştirme): İlkokul · Ortaokul · Lise / kolej · İleri · Ortak.
// ESOF 323 Robotik dersi (/muhendislik/robotik) ve /sinav bilerek menüde yoktur (üniversite dersi için gizli, rotalar çalışır).
export const NAV: NavGroup[] = [
  {
    title: 'İlkokul', key: 'shell.groups.primary', desc: 'shell.groupDesc.primary', tone: 'primary',
    items: [
      { href: '/atolye', label: 'Bloklarla kodlama', key: 'shell.nav.blocks', icon: 'atolye', tab: true },
      { href: '/oyunlar', label: 'Oyunlar', key: 'shell.nav.games', icon: 'oyun', sub: true },
      { href: '/sahne-atolyesi', label: 'Sahne atölyesi', key: 'shell.nav.stage', icon: 'sahne' },
      { href: '/mikro-kart', label: 'Mikro Kart atölyesi', key: 'shell.nav.microCard', icon: 'mikro' },
      { href: '/oyun-atolyesi', label: 'Oyun atölyesi', key: 'shell.nav.gameStudio', icon: 'oyun' },
    ],
  },
  {
    title: 'Ortaokul', key: 'shell.groups.middle', desc: 'shell.groupDesc.middle', tone: 'middle',
    items: [
      { href: '/robot-atolyesi', label: 'Robot atölyesi', key: 'shell.nav.robotStudio', icon: 'arena' },
      { href: '/robot-atolyesi/tasarla', label: 'Robotunu Tasarla', key: 'shell.nav.robotDesign', icon: 'arena', sub: true },
      { href: '/robot-atolyesi/sezonlar', label: 'Yarışma sezonları', key: 'shell.nav.seasons', icon: 'target', sub: true },
      { href: '/robotun-gozleri', label: 'Robotun Gözleri', key: 'shell.nav.vision', icon: 'eye' },
      { href: '/robotun-gozleri/demolar', label: 'Gelişmiş: gerçek hayat demoları', key: 'shell.nav.cvDemos', icon: 'eye', sub: true },
      { href: '/laboratuvar', label: 'Arduino lab', key: 'shell.nav.lab', icon: 'laboratuvar', tab: true },
      { href: '/ai-atolyesi', label: 'AI atölyesi', key: 'shell.nav.ai', icon: 'ai' },
    ],
  },
  {
    title: 'Lise / kolej', key: 'shell.groups.high', desc: 'shell.groupDesc.high', tone: 'high',
    items: [
      { href: '/arena', label: 'Robotik arena', key: 'shell.nav.arena', icon: 'arena', tab: true },
      { href: '/moduller/sensorler-ve-projeler', label: 'Sensörler', key: 'shell.nav.sensors', icon: 'mikro' },
      { href: '/makine-ogrenmesi', label: 'Yapay Zekâ', key: 'shell.nav.ml', icon: 'ai' },
      { href: '/muhendislik/drone', label: 'Drone', key: 'shell.nav.drone', icon: 'drone', featured: true },
      { href: '/muhendislik/robot-kolu', label: 'Robot kolu', key: 'shell.nav.robotArm', icon: 'arena' },
      { href: '/muhendislik/mujoco', label: 'Fizik lab (MuRoKo)', key: 'shell.nav.mujoco', icon: 'arena', sub: true },
    ],
  },
  {
    title: 'İleri', key: 'shell.groups.advanced', desc: 'shell.groupDesc.advanced', tone: 'advanced',
    items: [
      { href: '/muhendislik', label: 'Mühendislik yolu', key: 'shell.nav.engineering', icon: 'drone' },
      { href: '/muhendislik/opencv', label: 'Görü (OpenCV)', key: 'shell.nav.opencv', icon: 'eye' },
      { href: '/muhendislik/raspberry-pi', label: 'Raspberry Pi', key: 'shell.nav.rpi', icon: 'code' },
      { href: '/muhendislik/arm-stm32', label: 'STM32', key: 'shell.nav.stm32', icon: 'mikro' },
      { href: '/muhendislik/iot', label: 'IoT (ESP32)', key: 'shell.nav.iot', icon: 'mikro' },
      { href: '/muhendislik/insansi', label: 'İnsansı robot', key: 'shell.nav.humanoid', icon: 'arena' },
      { href: '/robot-atolyesi/yuz', label: 'Konuşan Yüz', key: 'shell.nav.talkingFace', icon: 'ai' },
    ],
  },
  {
    title: 'Ortak', key: 'shell.groups.shared', desc: 'shell.groupDesc.learning', tone: 'learning',
    items: [
      { href: '/konular', label: 'Konular', key: 'shell.nav.topics', icon: 'moduller', tab: true },
      { href: '/panel', label: 'Panelim', key: 'shell.nav.dashboard', icon: 'panel', tab: true },
      { href: '/bugun', label: 'Bugün çalış', key: 'shell.nav.today', icon: 'target' },
      { href: '/ilerleme', label: 'İlerlemem', key: 'shell.nav.progress', icon: 'ilerleme' },
      { href: '/testler', label: 'Testlerim', key: 'shell.nav.tests', icon: 'testler', sub: true },
      { href: '/lig', label: 'Sınıf ligi', key: 'shell.nav.league', icon: 'target', sub: true },
      { href: '/parcalar', label: 'Parçalar', key: 'shell.nav.parts', icon: 'parcalar' },
      { href: '/programlar', label: 'Yollar (programlar)', key: 'shell.nav.paths', icon: 'book' },
      { href: '/yol-haritasi', label: 'Yol haritası', key: 'shell.nav.roadmap', icon: 'target', sub: true },
      { href: '/okullar', label: 'Okullar / Öğretmen', key: 'shell.nav.schools', icon: 'book' },
      { href: '/fiyatlar', label: 'Fiyatlar', key: 'shell.nav.pricing', icon: 'spark' },
    ],
  },
]

/**
 * Yapay Zekâ (ML) yolunun ileri adımları: menüde yoktur, /makine-ogrenmesi sayfasından bağlanır.
 * (AI Mühendisliği, LLM uygulamaları, Sensör verisinden ML, PyTorch.)
 */
export const ML_NEXT: NavItem[] = [
  { href: '/moduller/ai-muhendisligi', label: 'AI Mühendisliği', key: 'shell.nav.aiEng', icon: 'ai' },
  { href: '/muhendislik/llm', label: 'LLM uygulamaları', key: 'shell.nav.llm', icon: 'ai' },
  { href: '/muhendislik/sensor-ml', label: 'Sensör verisinden ML', key: 'shell.nav.sensorMl', icon: 'ai' },
  { href: '/muhendislik/pytorch', label: 'PyTorch ile derin öğrenme', key: 'shell.nav.pytorch', icon: 'ai' },
]

/** Menüde işaretli öğe: "/" yalnız tam eşleşme, diğerleri önek (ders sayfası Modüller altında sayılır). */
export function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/'
  // Panel: giriş yapmış kullanıcıda "/" da paneldir
  if (href === '/panel') return pathname === '/panel' || pathname === '/'
  // Konular: ders sayfaları da buraya sayılır; Sensörler kendi öğesinde işaretlenir
  if (href === '/konular') return pathname.startsWith('/konular') || pathname.startsWith('/ders') || (pathname.startsWith('/moduller') && !pathname.startsWith('/moduller/sensorler-ve-projeler') && !pathname.startsWith('/moduller/ai-muhendisligi'))
  // Mühendislik yolu yalnız merkez sayfada (ve parça/seviye sayfalarında); dersler kendi öğelerinde işaretlenir
  if (href === '/muhendislik') return pathname === '/muhendislik' || pathname.startsWith('/muhendislik/parca/') || pathname.startsWith('/muhendislik/seviye/')
  // Robot atölyesinin alt bağlantıları (tasarla, sezonlar) ve Konuşan Yüz kendi öğelerinde işaretlenir
  if (href === '/robot-atolyesi' && (pathname.startsWith('/robot-atolyesi/tasarla') || pathname.startsWith('/robot-atolyesi/yuz') || pathname.startsWith('/robot-atolyesi/sezonlar'))) return false
  // Gerçek hayat demoları (Gelişmiş) kendi öğesinde işaretlenir, "Robotun Gözleri"nde değil
  if (href === '/robotun-gozleri' && pathname.startsWith('/robotun-gozleri/demolar')) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}
