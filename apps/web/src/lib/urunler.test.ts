// Ürün kataloğu: her ürün tek adreste ve tek kademede; menü, komut paleti ve büyüklükler katalogla aynı.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isActive, NAV } from '@/components/shell/nav-items'
import { STATIC_ITEMS } from './command-palette'
import { DRONE_UNIT_TOTAL, UNITS as DRONE_UNITS } from './drone/course'
import { ALANLAR, isAlan, isKademe, katalogHref, kademeUrunleri, suzUrunler, TUM_GRUPLAR, URUNLER, type Kademe } from './urunler'
import { urunBoyutlari } from './urunler-boyut'
import { boyutText } from './urunler-boyut-metin'

const BEKLENEN: Record<Kademe, string[]> = {
  ilkokul: ['/moduller/scratchjr', '/moduller/robot-gibi-dusun', '/atolye', '/oyunlar', '/moduller/scratch', '/sahne-atolyesi'],
  ortaokul: ['/mikro-kart', '/oyun-atolyesi', '/robot-atolyesi', '/robot-atolyesi/tasarla', '/robot-atolyesi/sezonlar', '/robot-atolyesi/yuz', '/robotun-gozleri', '/moduller/yapay-zeka-tanis'],
  lise: ['/moduller/arduino-temelleri', '/moduller/sensorler-ve-projeler', '/moduller/robotik', '/ai-atolyesi', '/moduller/ai-muhendisligi', '/rover'],
  universite: ['/muhendislik', '/muhendislik/arm-stm32', '/muhendislik/raspberry-pi', '/muhendislik/iot', '/muhendislik/drone', '/muhendislik/robot-kolu', '/muhendislik/insansi', '/muhendislik/mujoco', '/muhendislik/robotik', '/makine-ogrenmesi', '/muhendislik/pytorch', '/muhendislik/opencv', '/muhendislik/llm', '/muhendislik/sensor-ml', '/robotun-gozleri/demolar'],
  arac: ['/laboratuvar', '/arena', '/parcalar', '/basla'],
  yol: ['/konular', '/yol-haritasi', '/programlar'],
}
const APP = join(__dirname, '../app')

describe('ürün kataloğu', () => {
  it('adresler ve anahtarlar benzersiz; her ürün tam bir kademede', () => {
    for (const k of ['href', 'key'] as const) expect(new Set(URUNLER.map((x) => x[k])).size, k).toBe(URUNLER.length)
    expect(TUM_GRUPLAR.flatMap((g) => kademeUrunleri(g.key))).toHaveLength(URUNLER.length)
  })
  it('sınıflandırmadaki bütün ürünler var', () => {
    for (const [k, hrefs] of Object.entries(BEKLENEN)) expect(kademeUrunleri(k as Kademe).map((x) => x.href).sort(), k).toEqual([...hrefs].sort())
  })
  it('alan yalnız ve her 16+ ürününde; iki dilde metin; adresler gerçek sayfa', () => {
    for (const x of URUNLER) {
      expect(!!x.alan, x.href).toBe(x.kademe === 'universite')
      for (const l of ['tr', 'en'] as const) expect(x.title[l] && x.text[l] && x.yas[l], `${x.key} ${l}`).toBeTruthy()
      const page = x.href.startsWith('/moduller/') ? join(APP, 'moduller', '[slug]') : join(APP, ...x.href.split('/').filter(Boolean))
      expect(existsSync(join(page, 'page.tsx')), x.href).toBe(true)
    }
  })
  it('süzgeç ve paylaşılabilir adres', () => {
    expect(suzUrunler(URUNLER, {})).toHaveLength(URUNLER.length)
    expect(suzUrunler(URUNLER, { kademe: 'lise' }).map((x) => x.href)).toEqual(BEKLENEN.lise)
    for (const a of ALANLAR) expect(suzUrunler(URUNLER, { alan: a.key }).every((x) => x.kademe === 'universite' && x.alan === a.key)).toBe(true)
    expect(katalogHref()).toBe('/konular')
    expect(katalogHref({ kademe: 'universite', alan: 'robotik' })).toBe('/konular?kademe=universite&alan=robotik')
    expect(isKademe('lise') && isAlan('robotik')).toBe(true)
    expect(isKademe('x') || isAlan(null)).toBe(false)
  })
  it('menü ve komut paleti bütün ürünleri içerir; palet kimlikleri benzersiz', () => {
    const nav = NAV.flatMap((g) => g.items.map((i) => i.href))
    const palette = STATIC_ITEMS.map((i) => i.href)
    for (const x of URUNLER) { expect(nav.filter((h) => h === x.href), x.href).toHaveLength(1); expect(palette, x.href).toContain(x.href) }
    expect(new Set(STATIC_ITEMS.map((i) => i.id)).size).toBe(STATIC_ITEMS.length)
  })
  it('her ürün sayfasında (ve altında) menüde yalnız kendi öğesi işaretli', () => {
    const nav = NAV.flatMap((g) => g.items.map((i) => i.href))
    for (const x of URUNLER) expect(nav.filter((h) => isActive(h, x.href)), x.href).toEqual([x.href])
    expect(nav.filter((h) => isActive(h, '/moduller/mikro-kart'))).toEqual(['/konular'])
    expect(nav.filter((h) => isActive(h, '/ders/5'))).toEqual(['/konular'])
    expect(nav.filter((h) => isActive(h, '/muhendislik/drone/ders/3'))).toEqual(['/muhendislik/drone'])
  })
  it('büyüklükler veri modüllerinden; modül ders sayısı katalogdan', () => {
    expect(DRONE_UNIT_TOTAL).toBe(DRONE_UNITS.length)
    const catalog = [{ slug: 'scratchjr', weeks: [{ lessons: [1, 2, 3] }, { lessons: [4] }] }] as never
    const s = urunBoyutlari(catalog)
    expect(s.drone).toEqual({ n: DRONE_UNITS.length, birim: 'unite' })
    expect(s.scratchjr).toEqual({ n: 4, birim: 'ders' })
    expect(s.scratch).toBeUndefined()
    for (const [k, v] of Object.entries(s)) { expect(URUNLER.some((x) => x.key === k), k).toBe(true); expect(v.n, k).toBeGreaterThan(0) }
    expect(boyutText(s.drone!, 'tr')).toBe(`${DRONE_UNITS.length} ünite`)
    expect(boyutText({ n: 1, birim: 'ders' }, 'en')).toBe('1 lesson')
  })
})
