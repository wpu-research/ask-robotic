// Sitedeki bütün ürünlerin TEK listesi: ana eksen yaş kademesi, ikincil eksen (16+) alan. Menü, alt bilgi, ana sayfa,
// /konular ve komut paleti buradan beslenir. İstemci paketine girdiği için ders/ünite içeriği İÇE AKTARILMAZ;
// büyüklükler (ders, ünite sayısı) lib/urunler-boyut.ts'te veri modüllerinden sunucuda hesaplanır.
import type { IconName } from '@/components/shell/icons'
import { shell as trShell } from '@/i18n/tr/shell'
import { shell as enShell } from '@/i18n/en/shell'

export type Lang = 'tr' | 'en'
export type Metin = Record<Lang, string>
/** Yaş kademeleri; 'arac' (her yaş) ve 'yol' (yol bulma sayfaları) kademeden bağımsız gruplardır. */
export type Kademe = 'ilkokul' | 'ortaokul' | 'lise' | 'universite' | 'arac' | 'yol'
export type Alan = 'elektronik' | 'robotik' | 'yapay-zeka'
export type Tur = 'kurs' | 'atolye' | 'laboratuvar' | 'proje' | 'arac'
export type NavKey = keyof typeof trShell.nav

export interface Urun {
  key: string
  href: string
  navKey: NavKey
  title: Metin
  /** Tek cümlelik açıklama. */
  text: Metin
  kademe: Kademe
  /** Yalnız 16+ ('universite') ürünlerinde. */
  alan?: Alan
  tur: Tur
  yas: Metin
  icon: IconName
  /** Bağlı ders modülü: ders sayısı ve ilerleme katalogdan (getCatalog) gelir. */
  modul?: string
  /** Üstteki ürünün alt öğesi. */
  sub?: boolean
  featured?: boolean
  /** Alt çubukta (mobil) görünür. */
  tab?: boolean
  /** Açıklamaya eklenen ikinci bağlantı. */
  ek?: { href: string } & Metin
}

export interface KademeBilgi { key: Kademe; title: Metin; yas: Metin }

/** Yaş kademeleri (ana sayfa kartları ve /konular filtresi). */
export const KADEMELER: readonly KademeBilgi[] = [
  { key: 'ilkokul', title: { tr: 'İlkokul', en: 'Primary school' }, yas: { tr: '5–10 yaş', en: 'Ages 5–10' } },
  { key: 'ortaokul', title: { tr: 'Ortaokul', en: 'Middle school' }, yas: { tr: '10–13 yaş', en: 'Ages 10–13' } },
  { key: 'lise', title: { tr: 'Lise', en: 'High school' }, yas: { tr: '13–16 yaş', en: 'Ages 13–16' } },
  { key: 'universite', title: { tr: 'Üniversite ve yetişkin', en: 'University and adults' }, yas: { tr: '16+ yaş', en: 'Ages 16+' } },
]
/** Kademeden bağımsız gruplar. */
export const DIGER_GRUPLAR: readonly KademeBilgi[] = [
  { key: 'arac', title: { tr: 'Araçlar', en: 'Tools' }, yas: { tr: 'Her yaş', en: 'All ages' } },
  { key: 'yol', title: { tr: 'Yol bulma', en: 'Find your way' }, yas: { tr: 'Her yaş', en: 'All ages' } },
]
export const TUM_GRUPLAR: readonly KademeBilgi[] = [...KADEMELER, ...DIGER_GRUPLAR]

export const ALANLAR: readonly { key: Alan; title: Metin }[] = [
  { key: 'elektronik', title: { tr: trShell.fields.elektronik, en: enShell.fields.elektronik } },
  { key: 'robotik', title: { tr: trShell.fields.robotik, en: enShell.fields.robotik } },
  { key: 'yapay-zeka', title: { tr: trShell.fields.ai, en: enShell.fields.ai } },
]

export const TUR_ADI: Record<Tur, Metin> = {
  kurs: { tr: 'Kurs', en: 'Course' },
  atolye: { tr: 'Atölye', en: 'Workshop' },
  laboratuvar: { tr: 'Laboratuvar', en: 'Lab' },
  proje: { tr: 'Proje', en: 'Project' },
  arac: { tr: 'Araç', en: 'Tool' },
}

type Ek = Partial<Pick<Urun, 'alan' | 'modul' | 'sub' | 'featured' | 'tab' | 'ek' | 'yas'>>

function u(key: string, href: string, navKey: NavKey, kademe: Kademe, tur: Tur, icon: IconName, tr: string, en: string, ek: Ek = {}): Urun {
  const yas = TUM_GRUPLAR.find((k) => k.key === kademe)!.yas
  return { key, href, navKey, title: { tr: trShell.nav[navKey], en: enShell.nav[navKey] }, text: { tr, en }, kademe, tur, icon, yas, ...ek }
}
const yas = (tr: string, en: string): Ek => ({ yas: { tr, en } })

/** Sıra, menüde ve kataloglarda görünen sıradır. */
export const URUNLER: readonly Urun[] = [
  // İlkokul (5–10)
  u('scratchjr', '/moduller/scratchjr', 'scratchjr', 'ilkokul', 'kurs', 'book', 'Blokları sürükleyerek sıra, tekrar, olay ve hikâye kur.', 'Drag blocks to build order, repeats, events and stories.', { modul: 'scratchjr', ...yas('5–7 yaş', 'Ages 5–7') }),
  u('robot-gibi-dusun', '/moduller/robot-gibi-dusun', 'robotThink', 'ilkokul', 'kurs', 'book', 'Kâğıt, kalem ve hareketle algoritma, örüntü ve yön komutları.', 'Algorithms, patterns and directions with paper, pencil and movement.', { modul: 'robot-gibi-dusun', ...yas('6–8 yaş', 'Ages 6–8') }),
  u('atolye', '/atolye', 'blocks', 'ilkokul', 'atolye', 'atolye', 'Karakterini bloklarla serbestçe programla.', 'Program your character freely with blocks.', { tab: true }),
  u('oyunlar', '/oyunlar', 'games', 'ilkokul', 'atolye', 'oyun', 'Bloklarla çözülen öğretici bulmaca oyunları.', 'Puzzle games you solve with blocks.', { sub: true }),
  u('scratch', '/moduller/scratch', 'scratch', 'ilkokul', 'kurs', 'book', 'Animasyon ve oyun yaparak değişken, mesaj ve klon öğren.', 'Learn variables, messages and clones by making animations and games.', { modul: 'scratch', ...yas('8–10 yaş', 'Ages 8–10') }),
  u('sahne-atolyesi', '/sahne-atolyesi', 'stage', 'ilkokul', 'atolye', 'sahne', 'Karakterlerini bloklarla canlandır, hikâye anlat.', 'Animate your characters with blocks and tell stories.'),
  // Ortaokul (10–13)
  u('mikro-kart', '/mikro-kart', 'microCard', 'ortaokul', 'atolye', 'mikro', 'Işık, ses ve sensörlü sanal kartı bloklarla programla.', 'Program a virtual board with light, sound and sensors using blocks.', { modul: 'mikro-kart' }),
  u('oyun-atolyesi', '/oyun-atolyesi', 'gameStudio', 'ortaokul', 'atolye', 'oyun', 'Sprite, çarpışma ve skorla kendi oyununu tasarla.', 'Design your own game with sprites, collisions and scores.', { modul: 'oyun-atolyesi' }),
  u('robot-atolyesi', '/robot-atolyesi', 'robotStudio', 'ortaokul', 'atolye', 'arena', 'Robotunu bloklarla görevlere gönder.', 'Send your robot on missions with blocks.'),
  u('robot-tasarla', '/robot-atolyesi/tasarla', 'robotDesign', 'ortaokul', 'atolye', 'arena', 'Parçalardan robot kur, görevde dene.', 'Build a robot from parts and try it on a mission.', { sub: true }),
  u('sezonlar', '/robot-atolyesi/sezonlar', 'seasons', 'ortaokul', 'proje', 'target', 'Takımınla sezon görevlerinde yarış.', 'Compete with your team in season missions.', { sub: true }),
  u('konusan-yuz', '/robot-atolyesi/yuz', 'talkingFace', 'ortaokul', 'atolye', 'ai', '3B robot yüzünde duygu, göz hareketi ve konuşma.', 'Emotions, eye movement and speech on a 3D robot face.', { sub: true }),
  u('robotun-gozleri', '/robotun-gozleri', 'vision', 'ortaokul', 'atolye', 'eye', 'Robotların nasıl gördüğünü kamera oyunlarıyla keşfet.', 'Discover how robots see through camera games.'),
  u('yapay-zeka-tanis', '/moduller/yapay-zeka-tanis', 'aiIntro', 'ortaokul', 'kurs', 'ai', 'Makinenin örneklerden nasıl öğrendiğini dene.', 'Try how a machine learns from examples.', { modul: 'yapay-zeka-tanis' }),
  // Lise (13–16)
  u('arduino', '/moduller/arduino-temelleri', 'arduino', 'lise', 'kurs', 'laboratuvar', "LED'den termostata devre kur ve Arduino ile kodla.", 'Build circuits from an LED to a thermostat and code them with Arduino.', { modul: 'arduino-temelleri' }),
  u('sensorler', '/moduller/sensorler-ve-projeler', 'sensors', 'lise', 'kurs', 'mikro', 'Mesafe, hareket ve ortam sensörleriyle her hafta bir proje.', 'A project every week with distance, motion and environment sensors.', { modul: 'sensorler-ve-projeler' }),
  u('robotik-kursu', '/moduller/robotik', 'robotCourse', 'lise', 'kurs', 'arena', 'Sanal arenada sürüş, engel, çizgi, PID ve denge.', 'Driving, obstacles, line following, PID and balance in a virtual arena.', { modul: 'robotik' }),
  u('ai-atolyesi', '/ai-atolyesi', 'ai', 'lise', 'atolye', 'ai', 'Token, prompt, RAG ve ajan araçlarını dene.', 'Try token, prompt, RAG and agent tools.'),
  u('ai-muhendisligi', '/moduller/ai-muhendisligi', 'aiEng', 'lise', 'kurs', 'ai', 'Dil modellerinin içine bak, ölç ve güvenli kullan.', 'Look inside language models, evaluate them and use them safely.', { modul: 'ai-muhendisligi' }),
  u('rover', '/rover', 'rover', 'lise', 'proje', 'arena', 'Gezgin robotu 3B parçalardan kur, kablola ve kodla.', 'Assemble, wire and code a rover from 3D parts.', { featured: true }),
  // 16+ Elektronik ve gömülü
  u('muhendislik', '/muhendislik', 'engineering', 'universite', 'kurs', 'drone', "Temel bileşenden drone'a seviye seviye mühendislik yolu.", 'A level-by-level engineering path from basic components to drones.', { alan: 'elektronik' }),
  u('stm32', '/muhendislik/arm-stm32', 'stm32', 'universite', 'kurs', 'mikro', 'ARM mikrodenetleyicide yazmaçlar, PWM, kesmeler ve FreeRTOS.', 'Registers, PWM, interrupts and FreeRTOS on an ARM microcontroller.', { alan: 'elektronik' }),
  u('raspberry-pi', '/muhendislik/raspberry-pi', 'rpi', 'universite', 'kurs', 'code', 'Linux, GPIO, kamera ve ROS 2 ile robotik programlama.', 'Robotics programming with Linux, GPIO, camera and ROS 2.', { alan: 'elektronik' }),
  u('iot', '/muhendislik/iot', 'iot', 'universite', 'kurs', 'mikro', 'ESP32 ile Wi-Fi, MQTT, canlı pano ve derin uyku.', 'Wi-Fi, MQTT, live dashboards and deep sleep with ESP32.', { alan: 'elektronik' }),
  // 16+ Robotik ve drone
  u('drone', '/muhendislik/drone', 'drone', 'universite', 'kurs', 'drone', 'Multirotoru parçaları, fiziği ve yazılımıyla öğren.', 'Learn a multirotor through its parts, physics and software.', { alan: 'robotik', featured: true }),
  u('robot-kolu', '/muhendislik/robot-kolu', 'robotArm', 'universite', 'kurs', 'arena', 'Sanal 6 eksenli kolda kinematik, planlama ve hücre güvenliği.', 'Kinematics, planning and cell safety on a virtual 6-axis arm.', { alan: 'robotik' }),
  u('insansi', '/muhendislik/insansi', 'humanoid', 'universite', 'kurs', 'arena', 'İnsansı robotta kinematik, denge ve yürüyüş.', 'Kinematics, balance and walking for a humanoid robot.', { alan: 'robotik' }),
  u('mujoco', '/muhendislik/mujoco', 'mujoco', 'universite', 'laboratuvar', 'arena', 'Tarayıcıda fizik benzetimli robotları blok ve Python ile sür.', 'Drive physics-simulated robots in the browser with blocks and Python.', { alan: 'robotik' }),
  u('robotik-dersi', '/muhendislik/robotik', 'robotics', 'universite', 'kurs', 'book', 'Üniversite dersi: kontrol, kinematik, görü ve ROS 2.', 'University course: control, kinematics, vision and ROS 2.', { alan: 'robotik' }),
  // 16+ Yapay zekâ
  u('makine-ogrenmesi', '/makine-ogrenmesi', 'ml', 'universite', 'kurs', 'ai', 'Regresyondan sinir ağına, kodu tarayıcıda adım adım yaz.', 'From regression to neural networks, coding step by step in the browser.', { alan: 'yapay-zeka' }),
  u('pytorch', '/muhendislik/pytorch', 'pytorch', 'universite', 'kurs', 'ai', 'Tensörden CNN ve transformer yapılarına PyTorch.', 'PyTorch from tensors to CNNs and transformers.', { alan: 'yapay-zeka' }),
  u('opencv', '/muhendislik/opencv', 'opencv', 'universite', 'kurs', 'eye', 'Görüntü işlemeyi tarayıcıda dene, Python cv2 ile yaz.', 'Try image processing in the browser and write it in Python cv2.', { alan: 'yapay-zeka' }),
  u('llm', '/muhendislik/llm', 'llm', 'universite', 'kurs', 'ai', 'Büyük dil modeliyle RAG, ajan, değerlendirme ve güvenlik.', 'RAG, agents, evaluation and safety with large language models.', { alan: 'yapay-zeka' }),
  u('sensor-ml', '/muhendislik/sensor-ml', 'sensorMl', 'universite', 'kurs', 'ai', 'Sensör verisini temizle, modeli eğit, cihaza taşı.', 'Clean sensor data, train a model and move it to the device.', { alan: 'yapay-zeka' }),
  u('cv-demolar', '/robotun-gozleri/demolar', 'cvDemos', 'universite', 'proje', 'eye', 'Düşme, nabız, trafik gibi gerçek hayat demolarını kamerayla çalıştır.', 'Run real-world demos such as falls, pulse and traffic with your camera.', { alan: 'yapay-zeka' }),
  // Araçlar (her yaş)
  u('laboratuvar', '/laboratuvar', 'lab', 'arac', 'laboratuvar', 'laboratuvar', 'Sanal Arduino ile devre kur ve kodla.', 'Build and code circuits with a virtual Arduino.', { tab: true }),
  u('arena', '/arena', 'arena', 'arac', 'laboratuvar', 'arena', 'Robotu kodla sür, engelden kaçır.', 'Drive a robot with code and dodge obstacles.', { tab: true }),
  u('parcalar', '/parcalar', 'parts', 'arac', 'arac', 'parcalar', 'Elektronik parçaların ne işe yaradığını öğren.', 'Learn what each electronic part does.', { ek: { href: '/muhendislik#parcalar', tr: '128 parçalık mühendislik kataloğu', en: '128-part engineering catalogue' } }),
  u('basla', '/basla', 'level', 'arac', 'arac', 'spark', 'Yaşına ve ilgine göre nereden başlayacağını bul.', 'Find where to start for your age and interests.'),
  // Yol bulma
  u('konular', '/konular', 'topics', 'yol', 'arac', 'moduller', 'Bütün kurs, atölye ve laboratuvarlar tek katalogda.', 'Every course, workshop and lab in one catalogue.', { tab: true }),
  u('yol-haritasi', '/yol-haritasi', 'roadmap', 'yol', 'arac', 'target', 'Ne olmak istediğine göre sıralı dersler.', 'Courses in order, based on what you want to become.'),
  u('programlar', '/programlar', 'paths', 'yol', 'arac', 'book', 'Dersleri bir hedefe bağlayan hazır programlar.', 'Ready-made programmes that link courses to a goal.'),
]

export const urunByHref = (href: string): Urun | undefined => URUNLER.find((x) => x.href === href)
export const kademeUrunleri = (k: Kademe): Urun[] => URUNLER.filter((x) => x.kademe === k)

export const isKademe = (v: unknown): v is Kademe => TUM_GRUPLAR.some((k) => k.key === v)
export const isAlan = (v: unknown): v is Alan => ALANLAR.some((a) => a.key === v)

/** /konular filtresi; boş değer "tümü" demektir. Alan yalnız 16+ ürünlerinde bulunur. */
export function suzUrunler<T extends Pick<Urun, 'kademe' | 'alan'>>(list: readonly T[], f: { kademe?: Kademe | null; alan?: Alan | null }): T[] {
  return list.filter((x) => (!f.kademe || x.kademe === f.kademe) && (!f.alan || x.alan === f.alan))
}

/** Paylaşılabilir katalog adresi. */
export function katalogHref(f: { kademe?: Kademe | null; alan?: Alan | null } = {}): string {
  const q = new URLSearchParams()
  if (f.kademe) q.set('kademe', f.kademe)
  if (f.alan) q.set('alan', f.alan)
  const s = q.toString()
  return s ? `/konular?${s}` : '/konular'
}
