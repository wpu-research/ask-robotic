import { field, pickOne, round4, times, until, type OsModule } from './common'

type Op = { op: 'malloc'; id: string; boyut: number } | { op: 'free'; id: string }
interface Input { yigin_boyutu: number; min_blok: number; islemler: Op[] }
const ALGS = ['first', 'best', 'worst', 'buddy'] as const
type Alg = (typeof ALGS)[number]
interface Result { adresler: (number | null)[]; bos_liste: [number, number][]; ic_parcalanma: number; dis_parcalanma: number }
type Solution = Record<Alg, Result>

function simulate(inp: Input, alg: Alg): Result {
  let free: [number, number][] = [[0, inp.yigin_boyutu]] // [adres, boyut], adrese göre sıralı
  const live = new Map<string, { at: number; size: number; asked: number }>()
  const adresler: (number | null)[] = []
  const sort = () => free.sort((a, b) => a[0] - b[0])
  for (const o of inp.islemler) {
    if (o.op === 'malloc') {
      let size = o.boyut
      if (alg === 'buddy') { size = inp.min_blok; while (size < o.boyut) size *= 2 }
      const fit = free.filter((b) => b[1] >= size)
      if (!fit.length) { adresler.push(null); continue }
      const block =
        alg === 'first' ? fit[0]
        : alg === 'worst' ? fit.reduce((a, b) => (b[1] > a[1] ? b : a))
        : fit.reduce((a, b) => (b[1] < a[1] ? b : a))
      const at = block[0]
      free = free.filter((b) => b !== block)
      if (alg === 'buddy') {
        for (let s = block[1]; s > size; s /= 2) free.push([at + s / 2, s / 2])
      } else if (block[1] > size) free.push([at + size, block[1] - size])
      sort()
      live.set(o.id, { at, size, asked: o.boyut })
      adresler.push(at)
      continue
    }
    const a = live.get(o.id)
    if (!a) continue
    live.delete(o.id)
    let at = a.at
    let size = a.size
    if (alg === 'buddy') {
      while (size < inp.yigin_boyutu) {
        const buddy = at ^ size
        const k = free.findIndex((b) => b[0] === buddy && b[1] === size)
        if (k < 0) break
        free.splice(k, 1)
        at = Math.min(at, buddy)
        size *= 2
      }
      free.push([at, size])
      sort()
    } else {
      free.push([at, size])
      sort()
      free = free.reduce<[number, number][]>((out, b) => {
        const last = out[out.length - 1]
        if (last && last[0] + last[1] === b[0]) last[1] += b[1]
        else out.push([b[0], b[1]])
        return out
      }, [])
    }
  }
  const total = free.reduce((s, b) => s + b[1], 0)
  const largest = Math.max(0, ...free.map((b) => b[1]))
  return {
    adresler,
    bos_liste: free,
    ic_parcalanma: [...live.values()].reduce((s, a) => s + a.size - a.asked, 0),
    dis_parcalanma: total ? round4(1 - largest / total) : 0,
  }
}

const solve = (inp: Input): Solution => Object.fromEntries(ALGS.map((a) => [a, simulate(inp, a)])) as Solution

export const ayirici: OsModule<Input, Solution> = {
  gen(r) {
    const yigin_boyutu = pickOne(r, [1024, 2048, 4096])
    const min_blok = pickOne(r, [16, 32])
    const count = r.int(18, 26)
    const make = (): Input => {
      let n = 0
      const live: string[] = []
      const islemler = times(count, (): Op => {
        if (live.length < 3 || r.next() < 0.58) {
          const id = `p${++n}`
          live.push(id)
          return { op: 'malloc', id, boyut: r.int(8, yigin_boyutu / 4) }
        }
        return { op: 'free', id: live.splice(r.int(0, live.length - 1), 1)[0] }
      })
      return { yigin_boyutu, min_blok, islemler }
    }
    return until(make, (inp) => {
      const s = solve(inp)
      const distinct = new Set((['first', 'best', 'worst'] as const).map((a) => JSON.stringify(s[a].adresler))).size
      return distinct === 3 && s.first.dis_parcalanma > 0
    })
  },
  solve,
  fields: () => ALGS.flatMap((a) => [
    field([a, 'adresler'], `${a}: malloc adresleri`, `${a}: malloc addresses`),
    field([a, 'bos_liste'], `${a}: son boş liste`, `${a}: final free list`),
    field([a, 'ic_parcalanma'], `${a}: iç parçalanma`, `${a}: internal fragmentation`),
    field([a, 'dis_parcalanma'], `${a}: dış parçalanma`, `${a}: external fragmentation`),
  ]),
  brief: {
    tr: `Bir yığın (heap) bellek ayırıcısını dört stratejiyle benzet.

GİRDİ (girdi.json)
  yigin_boyutu: bayt (2'nin kuvveti), adresler 0'dan başlar
  min_blok: buddy için en küçük blok
  islemler: [{op: "malloc", id, boyut} | {op: "free", id}]

KURALLAR  (blok başlığı ve hizalama yok; her strateji ayrı ayrı, boş yığından başlar)
  first : adrese göre ilk yeten boş blok.
  best  : yeten en küçük boş blok;  worst: en büyük boş blok.  Eşitlikte küçük adres.
  first/best/worst: blok başından ayrılır, artan boş kalır; free sonrası bitişik boşluklar birleştirilir.
  buddy : istek, max(boyut, min_blok)'tan büyük-eşit en küçük 2 kuvvetine yuvarlanır. Yeten EN KÜÇÜK boş blok (eşitlikte küçük adres) alınır,
          istenen boya gelene dek ikiye bölünür, ALT yarı kullanılır. free'de eşi (adres XOR boyut) aynı boyda boşsa birleştir, tekrarla.
  Yer yoksa malloc adresi null; o id için sonraki free yok sayılır.
  ic_parcalanma: sonda hâlâ ayrılmış bloklarda (verilen blok - istenen boyut) toplamı, bayt.
  dis_parcalanma: 1 - (en büyük boş blok / toplam boş bayt); boş yoksa 0. En az 2 ondalıkla yaz.

ÇIKTI (cikti.json)
{"first": {"adresler": [0, 120, null, ...],   (her malloc için, sırayla)
           "bos_liste": [[adres, boyut], ...], (adrese göre sıralı)
           "ic_parcalanma": 0, "dis_parcalanma": 0.25},
 "best": {...}, "worst": {...}, "buddy": {...}}`,
    en: `Simulate a heap allocator with four strategies.

INPUT (girdi.json)
  yigin_boyutu: heap size in bytes (power of 2), addresses start at 0
  min_blok: smallest buddy block
  islemler (operations): [{op: "malloc", id, boyut (size)} | {op: "free", id}]

RULES  (no block headers or alignment; each strategy runs separately from an empty heap)
  first : first free block by address that fits.
  best  : smallest free block that fits;  worst: largest free block.  Ties: lower address.
  first/best/worst: allocate from the start of the block, the remainder stays free; after free merge adjacent free blocks.
  buddy : round the request up to the smallest power of 2 >= max(size, min_blok). Take the SMALLEST free block that fits (tie: lower address),
          halve it until it has that size, use the LOWER half. On free, merge with the buddy (address XOR size) if it is free with the same size; repeat.
  If there is no room the address is null; a later free of that id is ignored.
  ic_parcalanma (internal): sum of (granted block - requested size) over blocks still allocated at the end, in bytes.
  dis_parcalanma (external): 1 - (largest free block / total free bytes); 0 if nothing is free. At least 2 decimals.

OUTPUT (cikti.json)
{"first": {"adresler": [0, 120, null, ...],     (one per malloc, in order)
           "bos_liste": [[address, size], ...], (sorted by address)
           "ic_parcalanma": 0, "dis_parcalanma": 0.25},
 "best": {...}, "worst": {...}, "buddy": {...}}`,
  },
  starter: `import json


def benzet(strateji, g):
    """strateji: 'first' | 'best' | 'worst' | 'buddy'
    Donus: {"adresler", "bos_liste", "ic_parcalanma", "dis_parcalanma"}"""
    # TODO
    return None


with open("girdi.json") as f:
    g = json.load(f)

cikti = {s: benzet(s, g) for s in ["first", "best", "worst", "buddy"]}

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
