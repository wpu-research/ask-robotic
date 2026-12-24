import { field, pickOne, shuffle, times, until, type OsModule } from './common'

interface Input {
  sayfa_boyutu: number
  p1_bit: number
  p2_bit: number
  tlb_boyutu: number
  sayfa_tablosu: Record<string, Record<string, number>>
  adresler: number[]
}
interface Solution { adresler: (number | 'fault')[]; tlb_isabet: number }

function solve(inp: Input): Solution {
  const cache: number[] = [] // sayfa numaraları; sonda en yeni
  let hits = 0
  const adresler = inp.adresler.map((va): number | 'fault' => {
    const vpn = Math.floor(va / inp.sayfa_boyutu)
    const p2n = 2 ** inp.p2_bit
    const frame = inp.sayfa_tablosu[String(Math.floor(vpn / p2n))]?.[String(vpn % p2n)]
    const at = cache.indexOf(vpn)
    if (at >= 0) { hits++; cache.splice(at, 1); cache.push(vpn) }
    else if (frame !== undefined) { cache.push(vpn); if (cache.length > inp.tlb_boyutu) cache.shift() }
    return frame === undefined ? 'fault' : frame * inp.sayfa_boyutu + (va % inp.sayfa_boyutu)
  })
  return { adresler, tlb_isabet: hits }
}

export const tlb: OsModule<Input, Solution> = {
  gen(r) {
    const sayfa_boyutu = pickOne(r, [256, 512, 1024, 4096])
    const p1_bit = r.int(2, 3)
    const p2_bit = r.int(3, 4)
    const pages = 2 ** (p1_bit + p2_bit)
    const all = shuffle(r, times(pages, (i) => i))
    const mapped = all.slice(0, r.int(8, 12))
    const unmapped = all.slice(mapped.length, mapped.length + 3)
    const frames = shuffle(r, times(64, (i) => i))
    const sayfa_tablosu: Input['sayfa_tablosu'] = {}
    mapped.forEach((v, i) => {
      const p1 = String(Math.floor(v / 2 ** p2_bit))
      ;(sayfa_tablosu[p1] ??= {})[String(v % 2 ** p2_bit)] = frames[i]
    })
    const base = { sayfa_boyutu, p1_bit, p2_bit, tlb_boyutu: r.int(3, 5), sayfa_tablosu }
    const hot = mapped.slice(0, 4)
    return until(
      () => ({
        ...base,
        adresler: times(r.int(16, 24), () => {
          const u = r.next()
          const v = u < 0.6 ? pickOne(r, hot) : u < 0.86 ? pickOne(r, mapped) : pickOne(r, unmapped)
          return v * sayfa_boyutu + r.int(0, sayfa_boyutu - 1)
        }),
      }),
      (inp) => { const s = solve(inp); return s.tlb_isabet >= 3 && s.adresler.filter((a) => a === 'fault').length >= 2 },
    )
  },
  solve,
  fields: (inp) => [
    ...inp.adresler.map((a, i) => field(['adresler', i], `${i + 1}. adres (${a})`, `address #${i + 1} (${a})`)),
    field(['tlb_isabet'], 'TLB isabet sayısı', 'TLB hit count'),
  ],
  brief: {
    tr: `İki seviyeli sayfa tablosu ve TLB ile adres çevirisi yap.

GİRDİ (girdi.json)  (bütün sayılar onluk tabanda)
  sayfa_boyutu: bayt (2'nin kuvveti)
  p1_bit, p2_bit: sanal adres = [p1 | p2 | ofset]  (ofset = adres % sayfa_boyutu; p2 sayfa numarasının alt p2_bit biti)
  tlb_boyutu: TLB giriş sayısı (LRU)
  sayfa_tablosu: {"p1": {"p2": çerçeve}}  (olmayan giriş = sayfa bellekte yok)
  adresler: sanal adresler, sırayla işlenir

KURALLAR
  Fiziksel adres = çerçeve * sayfa_boyutu + ofset. Girişi olmayan adres için "fault" yaz.
  TLB boş başlar, anahtarı sanal sayfa numarasıdır. İsabette giriş en yeni olur. Iskada sayfa tablodaysa TLB'ye eklenir
  (doluysa en uzun süredir kullanılmayan çıkar). "fault" veren adres TLB'ye EKLENMEZ.

ÇIKTI (cikti.json)
{"adresler": [1234, "fault", ...], "tlb_isabet": 0}`,
    en: `Translate addresses with a two-level page table and a TLB.

INPUT (girdi.json)  (all numbers are decimal)
  sayfa_boyutu: page size in bytes (power of 2)
  p1_bit, p2_bit: virtual address = [p1 | p2 | offset]  (offset = address % page size; p2 is the low p2_bit bits of the page number)
  tlb_boyutu: number of TLB entries (LRU)
  sayfa_tablosu: {"p1": {"p2": frame}}  (a missing entry = page not in memory)
  adresler: virtual addresses, processed in order

RULES
  Physical address = frame * page size + offset. Write "fault" for an unmapped address.
  The TLB starts empty and is keyed by virtual page number. A hit makes the entry most recent. On a miss a mapped page is inserted
  (evicting the least recently used if full). A faulting address is NOT inserted.

OUTPUT (cikti.json)
{"adresler": [1234, "fault", ...], "tlb_isabet": 0}   (tlb_isabet = number of TLB hits)`,
  },
  starter: `import json


def cevir(g):
    """Donus: (her adres icin fiziksel adres ya da "fault" listesi, TLB isabet sayisi)"""
    # TODO
    return None, None


with open("girdi.json") as f:
    g = json.load(f)

adresler, isabet = cevir(g)

with open("cikti.json", "w") as f:
    json.dump({"adresler": adresler, "tlb_isabet": isabet}, f, indent=2)
print("cikti.json yazildi")
`,
}
