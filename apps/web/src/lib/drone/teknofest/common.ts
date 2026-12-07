// TEKNOFEST parkurları: ortak tipler. DOM yok. Kaynak: docs/drone-akademi/teknofest-parkurlari.md (2026 şartnameleri).
// Ölçüsü şartnamede olmayan her değer `source: 'varsayilan'` ile işaretlenir ve arayüzde öyle etiketlenir.

export type Bi = { tr: string; en: string }
export type ParamSource = 'sartname' | 'varsayilan'

export interface ParamDef {
  id: string
  label: Bi
  value: number | string
  unit?: string
  source: ParamSource
}

export const SOURCE_LABEL: Record<ParamSource, Bi> = {
  sartname: { tr: 'şartname', en: 'rulebook' },
  varsayilan: { tr: 'varsayılan, şartnamede yok', en: 'default, not in the rulebook' },
}

export const p = (id: string, tr: string, en: string, value: number | string, source: ParamSource, unit?: string): ParamDef => ({ id, label: { tr, en }, value, unit, source })

/** Şartnamede olmayan (varsayılan) parametreler. */
export const defaultsOf = (ps: readonly ParamDef[]) => ps.filter((x) => x.source === 'varsayilan')

export type V3 = [number, number, number]

/** Sıçrama/dolaşma güvenli açı farkı, rad (-π, π]. */
export const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
