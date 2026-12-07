// Ortak Blockly altyapısı: tembel yükleme + Türkçe/İngilizce yerelleştirme + boyutlandırma/test tutamacı.
// Blok editörleri (sahne, oyun, jr, mikro, mujoco, drone, games) bu yardımcıları paylaşır; tema, blok ve araç kutusu
// tanımları her editörde kendine özgü kalır.
import type * as BlocklyNS from 'blockly'

export type BlocklyLib = typeof BlocklyNS
export type BlocklyLocale = 'tr' | 'en'

/**
 * Blockly'yi dinamik yükler ve dil mesajlarını uygular. `stale()` true dönerse (bileşen söküldü ya da host yok)
 * yerelleştirme uygulanmadan `null` döner.
 */
export async function loadBlockly(locale: string, stale: () => boolean): Promise<BlocklyLib | null> {
  const Blockly = await import('blockly')
  const Msg = await (locale === 'en' ? import('blockly/msg/en') : import('blockly/msg/tr')).catch(() => null)
  if (stale()) return null
  if (Msg) Blockly.setLocale(Msg as unknown as Parameters<typeof Blockly.setLocale>[0])
  return Blockly
}

/** Çalışma alanını test/hata ayıklama için host'a bağlar ve host boyutu değişince yeniden boyutlandırır. */
export function observeWorkspace(Blockly: BlocklyLib, host: HTMLElement, ws: BlocklyNS.WorkspaceSvg): ResizeObserver {
  ;(host as HTMLElement & { __blocklyWs?: unknown }).__blocklyWs = ws
  const ro = new ResizeObserver(() => Blockly.svgResize(ws))
  ro.observe(host)
  return ro
}
