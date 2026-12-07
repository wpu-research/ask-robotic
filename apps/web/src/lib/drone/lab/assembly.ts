// Montaj durum makinesi (saf mantık): hangi parça hangi yuvaya takıldı, pervane yönü doğru mu, adım sırası.
// Seçim (chosen) ile takılı olma (placed) ayrıdır: öğrenci tepsiden parçayı değiştirebilir, sonra yuvaya takar.
import { PART_CATEGORIES, partById, type PartCategory, type Selection } from '@/lib/drone/garaj'
import { intentById, type IntentId } from './intents'
import { bi, type Bi } from './stages'

export type Spin = 'cw' | 'ccw'
/** Yuva sırası model ile aynı: sağ ön, sol ön, sağ arka, sol arka. */
export const SLOT_COUNT = 4
/** Her yuvadaki motor/pervane dönüş yönü (PX4 Quad X: M1 sağ ön CCW, M3 sol ön CW, M4 sağ arka CW, M2 sol arka CCW). */
export const EXPECTED_SPIN: readonly Spin[] = ['ccw', 'cw', 'cw', 'ccw']
/** Yuva → PX4 motor numarası (M1..M4). */
export const SLOT_MOTOR: readonly number[] = [1, 3, 4, 2]
export const SLOT_NAME: readonly Bi[] = [bi('sağ ön', 'front right'), bi('sol ön', 'front left'), bi('sağ arka', 'rear right'), bi('sol arka', 'rear left')]
export const slotLabel = (slot: number, lang: 'tr' | 'en') => `M${SLOT_MOTOR[slot]} ${SLOT_NAME[slot][lang]}`
/** Test sırası: M1, M2, M3, M4 (yuva indeksleri). */
export const TEST_ORDER: readonly number[] = [0, 3, 1, 2]

export type SlotId = 'motor0' | 'motor1' | 'motor2' | 'motor3' | 'prop0' | 'prop1' | 'prop2' | 'prop3' | 'strap' | 'esc' | 'fc' | 'rx' | 'vtx' | 'battery'
export const SLOT_IDS: SlotId[] = ['motor0', 'motor1', 'motor2', 'motor3', 'prop0', 'prop1', 'prop2', 'prop3', 'strap', 'esc', 'fc', 'rx', 'vtx', 'battery']
export const isSlotId = (s: unknown): s is SlotId => typeof s === 'string' && (SLOT_IDS as string[]).includes(s)

/** Tepsideki "tutulan" parça türü: slot kabul kuralı bunu kullanır. */
export type Held = 'motor' | 'prop-cw' | 'prop-ccw' | 'strap' | 'esc' | 'fc' | 'rx' | 'vtx' | 'battery'
export const HELD_KINDS: Held[] = ['motor', 'prop-cw', 'prop-ccw', 'strap', 'esc', 'fc', 'rx', 'vtx', 'battery']
export const isHeld = (s: unknown): s is Held => typeof s === 'string' && (HELD_KINDS as string[]).includes(s)

export interface Assembly {
  intent: IntentId | null
  /** Seçili parçalar (hepsi 8 kategori; amaç seçilince dolar). */ chosen: Selection
  motors: boolean[]
  props: Array<Spin | null>
  strap: boolean
  esc: boolean; fc: boolean; rx: boolean; vtx: boolean; battery: boolean
  /** Kablolama onaylandı mı (3B'de kablolar görünür). */ wired: boolean
}

export const emptyAssembly = (): Assembly => ({
  intent: null, chosen: {}, motors: [false, false, false, false], props: [null, null, null, null], strap: false,
  esc: false, fc: false, rx: false, vtx: false, battery: false, wired: false,
})

/** Amaç seçimi: çerçeve "takılır", geri kalan yuvalar boşalır. */
export function chooseIntent(id: IntentId): Assembly {
  const it = intentById(id)
  if (!it) return emptyAssembly()
  return { ...emptyAssembly(), intent: id, chosen: { ...it.sel } }
}

/** Tepsiden parçayı değiştir. Bağlı yuvalar boşalır (yeni parça yeniden takılmalı). */
export function swapPart(a: Assembly, cat: PartCategory, id: string): Assembly {
  if (!partById(cat, id)) return a
  const next: Assembly = { ...a, chosen: { ...a.chosen, [cat]: id }, wired: false }
  if (cat === 'motor') { next.motors = [false, false, false, false]; next.props = [null, null, null, null] }
  if (cat === 'prop') next.props = [null, null, null, null]
  if (cat === 'esc') { next.esc = false; next.fc = false; next.rx = false; next.vtx = false }
  if (cat === 'fc') { next.fc = false; next.rx = false; next.vtx = false }
  if (cat === 'rx') next.rx = false
  if (cat === 'vtx') next.vtx = false
  if (cat === 'battery') next.battery = false
  if (cat === 'frame') return { ...next, motors: [false, false, false, false], props: [null, null, null, null], strap: false, esc: false, fc: false, rx: false, vtx: false, battery: false }
  return next
}

/** Yuva şu an (bağımlılıklar tamam mı) takılabilir mi; değilse nedeni. */
export function slotBlocker(a: Assembly, slot: SlotId): Bi | null {
  if (!a.intent) return bi('Önce bir amaç (gövde) seç.', 'Pick a purpose (frame) first.')
  if (slot.startsWith('prop')) { const i = Number(slot[4]); if (!a.motors[i]) return bi('Pervane için önce bu kola motor tak.', 'Fit the motor on this arm first.') }
  if (slot === 'fc' && !a.esc) return bi('FC, ESC\'nin üstüne gelir: önce ESC\'yi tak.', 'The FC sits on top of the ESC: fit the ESC first.')
  if ((slot === 'rx' || slot === 'vtx') && !a.fc) return bi('Alıcı ve kamera FC\'ye bağlanır: önce FC\'yi tak.', 'The receiver and camera connect to the FC: fit the FC first.')
  if (slot === 'battery' && !a.strap) return bi('Batarya askıyla tutulur: önce askıyı tak (Mekanik).', 'The battery is held by the strap: fit the strap first (Mechanics).')
  return null
}

/** Tutulan parça bu yuvaya girer mi? (tür uyumu) */
export function accepts(slot: SlotId, held: Held): boolean {
  if (slot.startsWith('motor')) return held === 'motor'
  if (slot.startsWith('prop')) return held === 'prop-cw' || held === 'prop-ccw'
  return slot === held
}
/** Yuva için doğru tutulan tür (tek örnekli yuvalarda). */
export const heldFor = (slot: SlotId): Held | null => (slot.startsWith('motor') ? 'motor' : slot.startsWith('prop') ? null : (slot as Held))

export type PlaceResult = { ok: true; a: Assembly } | { ok: false; why: Bi }

export function place(a: Assembly, slot: SlotId, held: Held): PlaceResult {
  if (!accepts(slot, held)) return { ok: false, why: bi('Bu parça bu yuvaya girmez.', 'This part does not fit this slot.') }
  const block = slotBlocker(a, slot)
  if (block) return { ok: false, why: block }
  const n: Assembly = { ...a, motors: [...a.motors], props: [...a.props], wired: false }
  if (slot.startsWith('motor')) n.motors[Number(slot[5])] = true
  else if (slot.startsWith('prop')) n.props[Number(slot[4])] = held === 'prop-cw' ? 'cw' : 'ccw'
  else (n as unknown as Record<string, boolean>)[slot] = true
  return { ok: true, a: n }
}

/** Yuvayı boşalt. Altındakiler de boşalır (motor → pervane; ESC → FC → alıcı/VTX; askı → batarya). */
export function remove(a: Assembly, slot: SlotId): Assembly {
  const n: Assembly = { ...a, motors: [...a.motors], props: [...a.props], wired: false }
  if (slot.startsWith('motor')) { const i = Number(slot[5]); n.motors[i] = false; n.props[i] = null }
  else if (slot.startsWith('prop')) n.props[Number(slot[4])] = null
  else if (slot === 'esc') { n.esc = false; n.fc = false; n.rx = false; n.vtx = false }
  else if (slot === 'fc') { n.fc = false; n.rx = false; n.vtx = false }
  else if (slot === 'strap') { n.strap = false; n.battery = false }
  else (n as unknown as Record<string, boolean>)[slot] = false
  return n
}

export const isPlaced = (a: Assembly, slot: SlotId): boolean =>
  slot.startsWith('motor') ? a.motors[Number(slot[5])] : slot.startsWith('prop') ? a.props[Number(slot[4])] !== null : (a as unknown as Record<string, boolean>)[slot]

// ------------------------------------------------------------------ pervane yönü

export interface PropIssue { slot: number; placed: Spin; expected: Spin; tr: string; en: string }
const spinTr = (s: Spin) => (s === 'cw' ? 'saat yönünde (CW)' : 'saat yönünün tersine (CCW)')
const spinEn = (s: Spin) => (s === 'cw' ? 'clockwise (CW)' : 'counter-clockwise (CCW)')

/** Yanlış yönlü pervaneler. Açıklama: neden yanlış, ne olur. */
export function propIssues(a: Assembly): PropIssue[] {
  const out: PropIssue[] = []
  a.props.forEach((p, i) => {
    if (!p || p === EXPECTED_SPIN[i]) return
    const m = SLOT_MOTOR[i], e = EXPECTED_SPIN[i]
    out.push({
      slot: i, placed: p, expected: e,
      tr: `${slotLabel(i, 'tr')}: M${m} motoru ${spinTr(e)} döner, ama ${p.toUpperCase()} pervane taktın. Pervanenin kanat eğimi yanlış yöne bakıyor: havayı yukarı değil kenara savurur, itki neredeyse kaybolur, drone ters devrilir ve somun gevşeyip pervane fırlayabilir. ${e.toUpperCase()} pervane tak.`,
      en: `${slotLabel(i, 'en')}: motor M${m} spins ${spinEn(e)}, but you fitted a ${p.toUpperCase()} propeller. The blade pitch faces the wrong way: it throws air sideways instead of down, thrust almost vanishes, the drone flips and the nut can loosen so the prop flies off. Fit a ${e.toUpperCase()} propeller.`,
    })
  })
  return out
}

/** CW ve CCW komşu dönüşler birbirini dengeler: sapma torku için kısa açıklama (ipucu metni). */
export const SPIN_WHY: Bi = bi(
  'Karşılıklı çapraz motorlar aynı yöne döner; komşular ters. Böylece dönme torkları birbirini götürür ve drone kendi etrafında dönmez. Sapma (yaw) için bir çift motoru hafifçe hızlandırırsın.',
  'Diagonal motors spin the same way, neighbours opposite. Their reaction torques cancel so the drone does not spin. To yaw you speed up one diagonal pair slightly.',
)

// ------------------------------------------------------------------ tamamlanma

export const mechanicalDone = (a: Assembly): boolean =>
  !!a.intent && a.motors.every(Boolean) && a.props.every((p, i) => p === EXPECTED_SPIN[i]) && a.strap
export const electronicsPlaced = (a: Assembly): boolean => a.esc && a.fc && a.rx && a.vtx && a.battery

/** Sahnede çizilecek seçim: ESC/FC yalnız takılınca (yığın modeli tek parça), diğerleri her zaman (görünürlük ayrı yönetilir). */
export function renderSelection(a: Assembly): Selection {
  const c = a.chosen
  const s: Selection = {}
  for (const k of PART_CATEGORIES) s[k] = c[k] ?? null
  s.prop = null // pervaneler lab sahnesinde yön ile ayrıca kurulur
  if (!a.intent) return { frame: null, motor: null, esc: null, fc: null, battery: null, rx: null, vtx: null, prop: null }
  if (!a.esc) s.esc = null
  if (!a.fc) s.fc = null
  return s
}

/** Seçilmiş (takılmış değil) parçaların tam seçimi: uyumluluk ve metrikler için. */
export const fullSelection = (a: Assembly): Selection => {
  const s: Selection = {}
  for (const k of PART_CATEGORIES) s[k] = a.chosen[k] ?? null
  return s
}
