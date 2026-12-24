import { field, pickOne, round4, shuffle, times, until, type OsModule } from './common'

type Kind = 'bitisik' | 'bagli' | 'indeksli'
type Op = { op: 'create' | 'write'; ad: string; boyut: number } | { op: 'delete'; ad: string }
interface Input { blok_boyutu: number; blok_sayisi: number; ayirma: Kind; islemler: Op[] }
interface File { bloklar: number[]; indeks?: number }
interface Solution {
  dosyalar: Record<string, File>
  harita: (string | null)[]
  bos_blok: number
  basarisiz: number[]
  dis_parcalanma: number
}

function solve(inp: Input): Solution {
  const map: (string | null)[] = Array(inp.blok_sayisi).fill(null)
  const files = new Map<string, File & { boyut: number }>()
  const failed: number[] = []
  const need = (bytes: number) => Math.ceil(bytes / inp.blok_boyutu)
  const lowest = (n: number) => {
    const out: number[] = []
    for (let i = 0; i < map.length && out.length < n; i++) if (map[i] === null) out.push(i)
    return out.length === n ? out : null
  }
  const run = (n: number) => {
    for (let s = 0; s + n <= map.length; s++) if (map.slice(s, s + n).every((b) => b === null)) return times(n, (k) => s + k)
    return null
  }
  const mark = (blocks: number[], v: string | null) => blocks.forEach((b) => (map[b] = v))
  inp.islemler.forEach((o, i) => {
    const f = files.get(o.ad)
    if (o.op === 'create') {
      if (f) return void failed.push(i + 1)
      const n = need(o.boyut)
      const got = inp.ayirma === 'bitisik' ? run(n) : lowest(inp.ayirma === 'indeksli' ? n + 1 : n)
      if (!got) return void failed.push(i + 1)
      mark(got, o.ad)
      files.set(o.ad, inp.ayirma === 'indeksli' ? { boyut: o.boyut, indeks: got[0], bloklar: got.slice(1) } : { boyut: o.boyut, bloklar: got })
      return
    }
    if (!f) return void failed.push(i + 1)
    if (o.op === 'delete') {
      mark(f.bloklar, null)
      if (f.indeks !== undefined) map[f.indeks] = null
      files.delete(o.ad)
      return
    }
    const size = f.boyut + o.boyut
    const extra = need(size) - f.bloklar.length
    if (extra > 0) {
      if (inp.ayirma === 'bitisik') {
        const after = f.bloklar[f.bloklar.length - 1] + 1
        const tail = times(extra, (k) => after + k)
        if (tail.every((b) => b < map.length && map[b] === null)) {
          mark(tail, o.ad)
          f.bloklar = [...f.bloklar, ...tail]
        } else {
          mark(f.bloklar, null)
          const moved = run(need(size))
          if (!moved) { mark(f.bloklar, o.ad); return void failed.push(i + 1) }
          mark(moved, o.ad)
          f.bloklar = moved
        }
      } else {
        const got = lowest(extra)
        if (!got) return void failed.push(i + 1)
        mark(got, o.ad)
        f.bloklar = [...f.bloklar, ...got]
      }
    }
    f.boyut = size
  })
  let free = 0
  let cur = 0
  let largest = 0
  for (const b of map) {
    cur = b === null ? cur + 1 : 0
    if (b === null) free++
    largest = Math.max(largest, cur)
  }
  const dosyalar = Object.fromEntries([...files].map(([ad, f]) => [ad, f.indeks === undefined ? { bloklar: f.bloklar } : { indeks: f.indeks, bloklar: f.bloklar }]))
  return { dosyalar, harita: map, bos_blok: free, basarisiz: failed, dis_parcalanma: free ? round4(1 - largest / free) : 0 }
}

export const dosya: OsModule<Input, Solution> = {
  gen(r) {
    const blok_boyutu = pickOne(r, [512, 1024, 4096])
    const blok_sayisi = r.int(8, 12) * 4
    const ayirma = pickOne(r, ['bitisik', 'bagli', 'indeksli'] as const)
    const count = r.int(14, 20)
    const bytes = (lo: number, hi: number) => r.int(lo * blok_boyutu + 1, hi * blok_boyutu)
    const make = (): Input => {
      const unused = shuffle(r, 'abcdefghijklmnopqrst'.split('').map((c) => `${c}.dat`))
      const live: string[] = []
      const islemler = times(count, (i): Op => {
        const u = r.next()
        if (live.length < 3 || (u < 0.45 && i < count - 2)) {
          const ad = unused.pop()!
          live.push(ad)
          return { op: 'create', ad, boyut: bytes(0, 7) }
        }
        if (u < 0.72) return { op: 'write', ad: pickOne(r, live), boyut: bytes(0, 3) }
        return { op: 'delete', ad: live.splice(r.int(0, live.length - 1), 1)[0] }
      })
      return { blok_boyutu, blok_sayisi, ayirma, islemler }
    }
    return until(make, (inp) => {
      const s = solve(inp)
      return Object.keys(s.dosyalar).length >= 3 && s.dis_parcalanma > 0 && inp.islemler.filter((o) => o.op === 'delete').length >= 2
    })
  },
  solve,
  fields: (_, s) => [
    field(['dosyalar'], 'Kalan dosyaların adları', 'Names of the remaining files', (v) => (v && typeof v === 'object' ? Object.keys(v).sort() : v)),
    ...Object.keys(s.dosyalar).map((ad) => field(['dosyalar', ad], `${ad} blokları`, `blocks of ${ad}`)),
    field(['harita'], 'Blok haritası', 'Block map'),
    field(['bos_blok'], 'Boş blok sayısı', 'Free block count'),
    field(['basarisiz'], 'Başarısız işlemler', 'Failed operations'),
    field(['dis_parcalanma'], 'Dış parçalanma', 'External fragmentation'),
  ],
  brief: {
    tr: `Küçük bir dosya sisteminin blok ayırıcısını yaz.

GİRDİ (girdi.json)
  blok_boyutu (bayt), blok_sayisi (bloklar 0'dan başlar, başta hepsi boş)
  ayirma: "bitisik" | "bagli" | "indeksli"
  islemler: [{op: "create"|"write"|"delete", ad, boyut?}]  sırayla (numaralar 1'den)
    create: boyut baytlık yeni dosya.  write: dosyanın SONUNA boyut bayt ekler.  delete: dosyayı ve bloklarını siler.

KURALLAR
  Veri bloğu sayısı = ceil(dosya boyutu / blok_boyutu). Bağlı listede işaretçi yeri hesaba katılmaz.
  bitisik : create ilk uyan (en küçük başlangıçlı) bitişik boşluğa. write yeni blok gerektirirse: hemen arkasındaki bloklar boşsa yerinde uzat;
            değilse dosyanın eski bloklarını boş say, yeni boyut için ilk uyan boşluğa taşı.
  bagli   : en küçük numaralı boş bloklar alınır (write da).
  indeksli: create önce en küçük boş bloğu indeks bloğu yapar, sonra veri blokları en küçük boşlardan; write yalnız veri bloğu ekler.
  Yer yetmezse işlem tümüyle BAŞARISIZ olur (hiçbir şey değişmez). Var olmayan dosyaya write/delete de başarısızdır.
  dis_parcalanma = 1 - (en uzun bitişik boş blok dizisi / boş blok sayısı); boş blok yoksa 0. En az 2 ondalıkla yaz. (Her ayirma türü için aynı tanım.)

ÇIKTI (cikti.json)
{"dosyalar": {"a.dat": {"bloklar": [0, 1]}},   (indeksli ise {"indeks": 0, "bloklar": [1, 2]})
 "harita": ["a.dat", "a.dat", null, ...],      (blok_sayisi uzunlukta; indeks bloğu da dosya adıyla)
 "bos_blok": 0, "basarisiz": [7], "dis_parcalanma": 0.25}`,
    en: `Write the block allocator of a tiny file system.

INPUT (girdi.json)
  blok_boyutu (block size, bytes), blok_sayisi (number of blocks, numbered from 0, all free at start)
  ayirma (allocation): "bitisik" (contiguous) | "bagli" (linked) | "indeksli" (indexed)
  islemler (operations): [{op: "create"|"write"|"delete", ad (name), boyut? (size)}] in order (numbered from 1)
    create: new file of that many bytes.  write: APPENDS that many bytes.  delete: removes the file and frees its blocks.

RULES
  Data blocks = ceil(file size / block size). Ignore pointer overhead for linked allocation.
  contiguous: create uses first fit (lowest start). If write needs more blocks: extend in place when the following blocks are free;
              otherwise treat the old blocks as free and move the whole file to the first fit for the new size.
  linked    : take the lowest-numbered free blocks (also on write).
  indexed   : create takes the lowest free block as the index block, then the lowest free data blocks; write adds data blocks only.
  If there is not enough space the operation FAILS entirely (nothing changes). write/delete on a missing file also fails.
  dis_parcalanma (external fragmentation) = 1 - (longest run of free blocks / free blocks); 0 if none are free. At least 2 decimals. (Same definition for all types.)

OUTPUT (cikti.json)
{"dosyalar": {"a.dat": {"bloklar": [0, 1]}},   (indexed: {"indeks": 0, "bloklar": [1, 2]})
 "harita": ["a.dat", "a.dat", null, ...],      (length blok_sayisi; the index block also carries the file name)
 "bos_blok": 0, "basarisiz": [7], "dis_parcalanma": 0.25}   (bos_blok = free blocks, basarisiz = failed operation numbers)`,
  },
  starter: `import json


def benzet(g):
    """Donus: {"dosyalar", "harita", "bos_blok", "basarisiz", "dis_parcalanma"}"""
    # TODO
    return {}


with open("girdi.json") as f:
    g = json.load(f)

cikti = benzet(g)

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
