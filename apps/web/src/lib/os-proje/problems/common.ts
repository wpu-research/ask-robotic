// Problem modüllerinin ortak arayüzü ve denetim yardımcıları. Saf modül.
import { kitRng } from '@/lib/rover/kit'
import type { CheckItem, CheckResult, Text } from '../contract'

export type Rng = ReturnType<typeof kitRng>

/** Denetlenen tek alt alan. `pick` verilirse iki taraftaki değer önce ondan geçirilir. */
export interface Field { path: (string | number)[]; tr: string; en: string; pick?: (v: unknown) => unknown }

export interface OsModule<I, S> {
  gen(r: Rng): I
  solve(input: I): S
  fields(input: I, solution: S): Field[]
  brief: Text
  starter: string
}

export const field = (path: (string | number)[], tr: string, en: string = tr, pick?: Field['pick']): Field => ({ path, tr, en, pick })

export const pickOne = <T>(r: Rng, list: readonly T[]): T => list[r.int(0, list.length - 1)]
export const times = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i))
export function shuffle<T>(r: Rng, list: readonly T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** Koşulu sağlayan ilk örneği üretir (aynı rng akışı: belirlenimci). Bulunamazsa son örnek döner. */
export function until<T>(make: () => T, ok: (v: T) => boolean, tries = 500): T {
  let v = make()
  for (let i = 1; i < tries && !ok(v); i++) v = make()
  return v
}
export const round4 = (n: number) => Math.round(n * 10000) / 10000

function same(a: unknown, b: unknown): boolean {
  if (typeof b === 'number') return typeof a === 'number' && Math.abs(a - b) <= 0.01 + 1e-9
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length && b.every((v, i) => same(a[i], v))
  if (b !== null && typeof b === 'object') {
    if (a === null || typeof a !== 'object' || Array.isArray(a)) return false
    const keys = Object.keys(b)
    return Object.keys(a).length === keys.length && keys.every((k) => Object.hasOwn(a, k) && same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  }
  return a === b
}

function get(obj: unknown, path: (string | number)[]): unknown {
  let v = obj
  for (const k of path) {
    if (v === null || typeof v !== 'object' || !Object.hasOwn(v, k)) return undefined
    v = (v as Record<string | number, unknown>)[k]
  }
  return v
}

export function checkOutput(cikti: string, solution: unknown, fields: Field[]): CheckResult {
  let out: unknown
  try {
    out = JSON.parse(cikti)
  } catch {
    out = undefined
  }
  if (out === null || typeof out !== 'object' || Array.isArray(out)) {
    return {
      score: 0,
      total: fields.length,
      items: [{ id: 'json', ok: false, tr: 'cikti.json geçerli bir JSON nesnesi değil (json.dump ile yazdığından emin ol).', en: 'cikti.json is not a valid JSON object (make sure you write it with json.dump).' }],
    }
  }
  const items: CheckItem[] = fields.map((f) => {
    let got = get(out, f.path)
    let want = get(solution, f.path)
    if (f.pick) {
      got = got === undefined ? undefined : f.pick(got)
      want = f.pick(want)
    }
    return { id: f.path.join('.') + (f.pick ? '#' : ''), ok: same(got, want), tr: f.tr, en: f.en }
  })
  return { score: items.filter((i) => i.ok).length, total: items.length, items }
}
