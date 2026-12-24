// 2WD akrilik şasili robotların (çizgi izleyen, kıskaçlı) ortak ölçüleri (mm, three.js'siz). Parça modelleri
// (components/rover/parts3d*) ve kitlerin 3B yuva verisi aynı sayıları kullanır. Kit verisinde ölçü yoktur; değerler
// yaygın 2WD kit şasisi, TT motor, 65 mm teker ve döner sarhoş teker için TİPİK değerlerdir.
// Eksenler: +x ön, +y yukarı, +z sağ; başlangıç şasi plakasının üst yüzünün merkezi.

const thick = 3, wheelR = 32.5
/** Motor şasinin altında: gövde üstü (yerel y 22) plakaya değer, mil yerel y 11'de. */
const motorY = -thick - 22
const axleY = motorY + 11

export const DIM_2WD = {
  len: 200, wid: 140, thick, wheelR,
  /** Arka tahrik milinin x'i, motor gövdesinin ve tekerin z'si. */
  axleX: -65, motorZ: 54, wheelZ: 87.2,
  motorY, axleY,
  /** Zemin (şasi çerçevesinde y). */
  ground: axleY - wheelR,
  /** Motor bağlantı kulaklarının x'i ve motor eksenine göre z'si. */
  tabX: -55, tabZ: 11.2,
  /** Sarhoş tekerin yeri, vida delikleri ve plaka alt yüzünden zemine yüksekliği. */
  casterX: 45, casterHole: [13, 10] as const,
  casterDrop: -thick - (axleY - wheelR),
  /** IR çizgi sensörünün en alt noktasının zeminden yüksekliği. */
  irClear: 8,
} as const
