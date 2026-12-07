// Tek parça kaydı: ansiklopedi (PART_GUIDES), Mühendislik yolu (ENG_PARTS), devre laboratuvarı (PartType) ve
// drone parçaları (DRONE_PARTS) aynı parçayı ayrı kataloglarda tutar. Bu dosya veri kopyalamaz; kaynakları
// olduğu gibi okuyup parça başına tek bir çapraz başvuru üretir. Kaynak kataloglar değişmeden kalır.
import { PART_GUIDES, type ComponentGuide } from '@/lib/parca-rehberi'
import { ENG_PARTS, type EngPart } from '@/lib/muhendislik/catalog'
import { DRONE_PARTS, type DronePart } from '@/lib/drone/parts'
import type { PartType } from '@/lib/lab/contract'

export interface PartRef {
  /** Kararlı anahtar: Mühendislik slug'ı varsa o, yoksa ansiklopedi slug'ı. */
  id: string
  title: string
  guide?: ComponentGuide
  eng?: EngPart
  /** Devre laboratuvarı parça türü (ansiklopedi girdisinin partType'ı). */
  lab?: PartType
  drone: DronePart[]
}

function build(): PartRef[] {
  const out = new Map<string, PartRef>()
  for (const e of ENG_PARTS) {
    out.set(e.slug, { id: e.slug, title: e.name, eng: e, drone: DRONE_PARTS.filter((d) => d.hyvex.includes(e.slug)) })
  }
  for (const g of PART_GUIDES) {
    const hit = out.get(g.slug)
    if (hit) { hit.guide = g; hit.lab = g.partType as PartType; continue }
    out.set(g.slug, { id: g.slug, title: g.title, guide: g, lab: g.partType as PartType, drone: [] })
  }
  return [...out.values()]
}

let cache: PartRef[] | null = null
export const partRegistry = (): readonly PartRef[] => (cache ??= build())

/** Mühendislik slug'ı, ansiklopedi slug'ı ya da laboratuvar parça türüyle arar. */
export function partRef(key: string): PartRef | undefined {
  const all = partRegistry()
  return all.find((p) => p.id === key) ?? all.find((p) => p.lab === key)
}
