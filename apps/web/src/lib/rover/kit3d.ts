// Kitin 3B yetenek sözleşmesi (`RobotKit.three`). Her alan isteğe bağlıdır: verilmeyen adım eski görünümünde kalır
// (2B montaj şeması, devre tuvali, blok editörü). Saf modül. three.js model kurucuları components/rover/kit-models.ts'te.
import type { PartType } from '@/lib/lab/contract'
import type { ArenaGoal, RoverScene } from '../arena/types'
import type { KitMission, KitWiring, Text } from './kit'

export type Vec3 = [number, number, number]

export interface BenchSeat<K extends string = string, S extends string = string> {
  /** Parça türü (kit-models.ts'teki kurucu ve kutunun anahtarı). */
  kind: K
  /** Ait olduğu montaj adımı (assembly.order). */
  step: S
  /** Robot çerçevesinde oturma noktası (parçanın yerel başlangıcı buraya gelir). */
  pos: Vec3
  /** Oturduğunda y ekseni etrafında dönüş (radyan). */
  rotY: number
  /** Mat üzerindeki başlangıç yeri [x, z] (mat merkezine göre) ve dönüşü. */
  mat: [number, number]
  matRotY: number
  /** Matta yatık durması gereken parçalar (teker): x ekseni etrafında dönüş. */
  matRotX?: number
  /** Matta parçanın yerel başlangıcının mattan yüksekliği. */
  matY: number
}

/** 3B montaj tezgâhı. Adım sırası ve adımın yuvaları `kit.assembly`den gelir. */
export interface KitBench3D {
  partKinds: readonly string[]
  /** Yuva kimliği → yeri (anahtarlar assembly.slots ile aynı). */
  seats: Record<string, BenchSeat>
  /** Kesim matının boyu (mm). */
  mat: { w: number; d: number }
  /** Robotun mat üzerinde kurulduğu yer [x, z]. */
  assemblyAt: [number, number]
  /** Sürüklenen parçanın mattan yüksekliği. */
  carryHeight: number
  /** Yuvanın takılabilmesi için önce bitmiş olması gereken adım (taşıyıcı); yoksa null. */
  support(slot: string): string | null
  /** Tamamlanan adımlara göre gövdenin mattan yüksekliği. */
  bodyLift(done: readonly string[]): number
  /** Patlatılmış görünümde yuvanın kayma payı. */
  explode(seat: BenchSeat): Vec3
  /** 2B şemanın (400×530) yazıları ve kılavuz çizgileri; kutular ve tepsi `assembly.boxes` / `assembly.tray`. */
  diagram?: { labels: Array<Text & { x: number; y: number; anchor?: 'end' }>; guides: string[] }
  /** Montaj bitince söylenen ilk cümle. */
  ready: Text
}

export interface Place { type: PartType; x: number; z: number; rotY: number; tr: string; en: string }

/** 3B kablolama tezgâhı. Pin yerleri parça türüne aittir (wiring3d.ts PIN_MM). */
export interface KitWiring3D {
  /** Devredeki parça kimliği → tezgâhtaki yeri. */
  places: Record<string, Place>
  board: { w: number; d: number }
  /** Renk bantları için direnç değerleri (parça kimliği → Ω); listede olmayan `defaultOhms`. */
  resistorOhms: Record<string, number>
  defaultOhms: number
}

/** Arena modeli kimliği (kit-models.ts ARENA_MODELS). */
export type KitModelId = `${string}-kit`

/** Arduino IDE + arena köprüsü. */
export interface KitArena {
  /** IDE'de çözülebilen görev türleri. */
  kinds: readonly string[]
  /** 3B arenadaki robot modeli. */
  model: KitModelId
  /** Metinlerde robotun kısa adı. */
  noun: Text
  /** İndirilen ve sekmede görünen dosya adı. */
  sketchFile: string
  /** IDE'nin yeni taslağı. */
  blankSketch: string
  /** Öğrencinin pinleri ve görevin hazır fonksiyonlarıyla başlangıç kodu. */
  skeleton(m: KitMission, pins: KitWiring['pins'], en?: boolean): string
  /** Pin → donanım: kablolamadan benzetim donanımı ve çalışan sensörler. */
  hardware(w: KitWiring): { hardware: NonNullable<RoverScene['hardware']>; sensors: RoverScene['sensors'] }
  /** Görev sahnesi (robotun fizik profili ve model kimliğiyle). */
  scene(m: KitMission, w: KitWiring, en?: boolean): RoverScene
  goals(m: KitMission, en?: boolean): ArenaGoal[]
}

export interface KitThree {
  assembly?: KitBench3D
  wiring?: KitWiring3D
  arena?: KitArena
}

/** Arduino IDE'nin boş taslağı: kodun tamamını öğrenci yazar (pinler de dahil; pin haritası elektronik adımında). */
export const BLANK_SKETCH = 'void setup() {\n  \n}\n\nvoid loop() {\n  \n}\n'
