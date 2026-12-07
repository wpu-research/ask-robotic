// Menzil sezgisi: serbest uzay yol kaybı (Friis) ve bağlantı bütçesi. Sayılar yaklaşık ve varsayımsaldır;
// gerçek menzil engel, anten, çok yollu yayılma ve gürültü tabanına bağlı olarak çok daha kısadır.
export interface RfRate { name: string; hz: number; sensDbm: number }

/** Örnek ExpressLRS 2.4 GHz paket hızları ve yaklaşık alıcı duyarlılıkları (varsayılan, yaklaşık). */
export const RF_RATES: RfRate[] = [
  { name: '50 Hz', hz: 50, sensDbm: -115 },
  { name: '150 Hz', hz: 150, sensDbm: -112 },
  { name: '250 Hz', hz: 250, sensDbm: -108 },
  { name: '500 Hz', hz: 500, sensDbm: -105 },
]

/** Serbest uzay yol kaybı, dB. d km, f MHz. */
export const fspl = (dKm: number, fMHz: number) => 20 * Math.log10(dKm) + 20 * Math.log10(fMHz) + 32.44

export interface LinkBudget { txDbm: number; gainDb: number; fMHz: number; sensDbm: number; fadeDb: number }

/** Tolerans payı bırakarak serbest uzayda en uzun menzil, km. */
export function rangeKm(b: LinkBudget): number {
  const allowed = b.txDbm + b.gainDb - b.sensDbm - b.fadeDb // izin verilen yol kaybı
  return Math.pow(10, (allowed - 20 * Math.log10(b.fMHz) - 32.44) / 20)
}

/** Verilen mesafede kalan pay (dB): pozitif = bağlantı kurulur. */
export function marginDb(dKm: number, b: LinkBudget): number {
  return b.txDbm + b.gainDb - fspl(dKm, b.fMHz) - b.sensDbm
}

/** Yol kaybında her 6 dB ≈ mesafede 2×; duyarlılıkta her 6 dB kazanç menzili 2× yapar. */
export const DB_PER_DOUBLING = 20 * Math.log10(2)
