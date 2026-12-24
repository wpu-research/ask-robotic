// Rover projesinin tek kaynağı: `rover_projects.data` alanının biçimi. Montaj → devre → kod → sonuçlar.
// Rapor ayrı alanda (`rover_projects.report`). Bütün rover bileşenleri bu tipleri kullanır.
import type { Circuit } from '@/lib/lab/contract'
import type { MikroProject } from '@/lib/mikro/types'

/** Montaj adımı kimlikleri, kurulum sırasıyla. */
export const ASSEMBLY_STEPS = ['alt-kat', 'motorlar', 'tekerler', 'pil', 'ara-parca', 'ust-kat', 'arduino', 'surucu', 'servo-mesafe', 'cizgi', 'renk', 'tampon', 'ldr', 'imu', 'buzzer'] as const
export type AssemblyStepId = (typeof ASSEMBLY_STEPS)[number]

export interface AssemblyState {
  /** Tamamlanan adımlar (sırayla). */
  done: AssemblyStepId[]
  /** Yanlış yere koyma denemeleri (rapora ve öğretmene bilgi). */
  mistakes: number
}

/** Rover'ın Arduino pin rolleri. Değer Uno pin adı ('D5', 'A0'...) ya da bağlı değilse null. */
export const PIN_ROLES = ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'TRIG', 'ECHO', 'SERVO', 'LINE_L', 'LINE_R', 'BUMPER', 'LDR_L', 'LDR_R', 'BUZZER', 'LED', 'SDA', 'SCL'] as const
export type PinRole = (typeof PIN_ROLES)[number]
export type RoverPins = Record<PinRole, string | null>

/** Kablolamadan çıkan durum: pin haritası + simülasyona yansıyan hatalar. */
export interface WiringResult {
  pins: RoverPins
  /** Sol (OUT1/OUT2) ya da sağ (OUT3/OUT4) motor ters bağlı. */
  invertL: boolean
  invertR: boolean
  /** Çalışan sensörler (rover profili bunlara indirgenir). */
  sensors: Array<'distance' | 'servo' | 'line' | 'color' | 'force' | 'ldr' | 'gyro' | 'buzzer'>
  /** Sürüş çalışıyor mu (sürücü beslemesi, iki taraf motor bağlı). */
  driveOk: boolean
  /** Kontrol listesi: her satır bir denetim. */
  checks: Array<{ id: string; ok: boolean; tr: string; en: string }>
}

export interface ScenarioResult {
  /** Görev kimliği (atanan görev için `task`, alıştırmalar için `rover-<tür>`). */
  missionId: string
  done: number
  total: number
  /** Benzetim süresi (ms) ve çarpışma sayısı. */
  timeMs: number
  collisions: number
  at: string
}

export interface RoverData {
  v: 1
  assembly: AssemblyState
  circuit: Circuit | null
  /** Blok programı (Mikro proje biçimi). */
  code: MikroProject | null
  /** Arduino C++ kodu (rover IDE'si; öğrencinin yazdığı .ino). Eski kayıtlarda yoktur. */
  sketch?: string | null
  results: ScenarioResult[]
}

export const emptyData = (): RoverData => ({ v: 1, assembly: { done: [], mistakes: 0 }, circuit: null, code: null, results: [] })

/** Rapor bölümleri (sırayla). Her bölüm düz metin; `images` küçük base64 görseller (en çok 3, her biri ≤ 60 KB). */
export const REPORT_SECTIONS = [
  { id: 'amac', tr: 'Amaç', en: 'Goal', hint: 'Rover ne yapacak? Atanan görevini kendi cümlelerinle anlat.' },
  { id: 'mekanik', tr: 'Mekanik tasarım', en: 'Mechanical design', hint: 'Hangi parçaları hangi sırayla kurdun? Ağırlık ve denge için ne düşündün?' },
  { id: 'elektronik', tr: 'Elektronik', en: 'Electronics', hint: 'Hangi sensör hangi pine bağlı? Güç nereden geliyor?' },
  { id: 'yazilim', tr: 'Yazılım', en: 'Software', hint: 'Programının adımları (algoritma). Hangi kararları sensörlere göre veriyor?' },
  { id: 'test', tr: 'Test ve sonuçlar', en: 'Tests and results', hint: 'Simülasyon sonuçların aşağıya kendiliğinden eklenir. Kaç denemede başardın?' },
  { id: 'sorunlar', tr: 'Karşılaşılan sorunlar', en: 'Problems', hint: 'Neler ters gitti, nasıl çözdün?' },
  { id: 'sonuc', tr: 'Sonuç', en: 'Conclusion', hint: 'Ne öğrendin? Gerçek bir rover\'da neyi farklı yapardın?' },
] as const
export type ReportSectionId = (typeof REPORT_SECTIONS)[number]['id']

export interface RoverReport {
  v: 1
  sections: Partial<Record<ReportSectionId, string>>
  images: Array<{ id: string; caption: string; dataUrl: string }>
}
export const emptyReport = (): RoverReport => ({ v: 1, sections: {}, images: [] })
