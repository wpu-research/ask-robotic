import { field, pickOne, shuffle, times, until, type OsModule } from './common'

interface Input { referans: number[]; cerceveler: number[] }
const ALGS = ['FIFO', 'LRU', 'OPT', 'CLOCK'] as const
type Alg = (typeof ALGS)[number]
type Solution = Record<Alg, Record<string, number>> & { belady: boolean }

function faults(ref: number[], n: number, alg: Alg): number {
  let count = 0
  if (alg === 'CLOCK') {
    const slots: (number | null)[] = Array(n).fill(null)
    const use: number[] = Array(n).fill(0)
    let hand = 0
    for (const p of ref) {
      const at = slots.indexOf(p)
      if (at >= 0) { use[at] = 1; continue }
      count++
      while (use[hand]) { use[hand] = 0; hand = (hand + 1) % n }
      slots[hand] = p
      use[hand] = 1
      hand = (hand + 1) % n
    }
    return count
  }
  const mem: number[] = [] // FIFO: yükleme sırası, LRU: kullanım sırası
  ref.forEach((p, i) => {
    const at = mem.indexOf(p)
    if (at >= 0) {
      if (alg === 'LRU') { mem.splice(at, 1); mem.push(p) }
      return
    }
    count++
    if (mem.length === n) {
      let victim = 0
      if (alg === 'OPT') {
        const next = mem.map((q) => { const k = ref.indexOf(q, i + 1); return k < 0 ? Infinity : k })
        victim = next.indexOf(Math.max(...next))
      }
      mem.splice(victim, 1)
    }
    mem.push(p)
  })
  return count
}

const belady = (ref: number[], frames: number[]) => frames.some((a) => frames.some((b) => a < b && faults(ref, b, 'FIFO') > faults(ref, a, 'FIFO')))

export const sayfa: OsModule<Input, Solution> = {
  gen(r) {
    const cerceveler = [...pickOne(r, [[2, 3, 4], [3, 4, 5]])]
    const anomaly = r.next() < 0.5
    const make = () => {
      const len = r.int(17, 25)
      if (!anomaly) return times(len, () => r.int(0, 7))
      // Klasik Belady dizisi, sayfaları yeniden adlandırılmış + rastgele baş ve son.
      const names = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7])
      const core = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5].map((p) => names[p - 1])
      const head = times(r.int(0, 3), () => r.int(0, 7))
      return [...head, ...core, ...times(len - 12 - head.length, () => r.int(0, 7))]
    }
    return { referans: until(make, (ref) => belady(ref, cerceveler) === anomaly), cerceveler }
  },
  solve(inp) {
    const table = (a: Alg) => Object.fromEntries(inp.cerceveler.map((n) => [String(n), faults(inp.referans, n, a)]))
    return { FIFO: table('FIFO'), LRU: table('LRU'), OPT: table('OPT'), CLOCK: table('CLOCK'), belady: belady(inp.referans, inp.cerceveler) }
  },
  fields: (inp) => [
    ...ALGS.flatMap((a) => inp.cerceveler.map((n) => field([a, String(n)], `${a}: ${n} çerçevede hata sayısı`, `${a}: faults with ${n} frames`))),
    field(['belady'], 'FIFO Belady anomalisi', 'FIFO Belady anomaly'),
  ],
  brief: {
    tr: `Sayfa değiştirme algoritmalarını benzet.

GİRDİ (girdi.json)
  referans: sayfa referans dizisi
  cerceveler: denenecek çerçeve sayıları

Bellek her denemede BOŞ başlar; ilk yüklemeler de sayfa hatasıdır.
  FIFO  : en önce yüklenen çıkar.
  LRU   : en uzun süredir kullanılmayan çıkar.
  OPT   : gelecekte en geç kullanılacak (ya da hiç kullanılmayacak) sayfa çıkar.
  CLOCK : n yuva, her yuvada kullanım biti (başta 0), ibre yuva 0'da. İsabette biti 1 yap (ibre oynamaz).
          Hatada: ibredeki bit 1 iken biti 0 yap ve ibreyi ilerlet; sonra sayfayı ibredeki yuvaya koy, bitini 1 yap, ibreyi bir ilerlet.
belady: cerceveler içinde a < b iken FIFO hatası b çerçevede a'dakinden FAZLA olan bir çift varsa true.

ÇIKTI (cikti.json)  (anahtarlar çerçeve sayısı, metin olarak)
{"FIFO": {"3": 0, "4": 0}, "LRU": {...}, "OPT": {...}, "CLOCK": {...}, "belady": false}`,
    en: `Simulate page replacement algorithms.

INPUT (girdi.json)
  referans: page reference string
  cerceveler: frame counts to try

Memory starts EMPTY for every run; initial loads are faults too.
  FIFO  : evict the oldest loaded page.
  LRU   : evict the least recently used page.
  OPT   : evict the page used farthest in the future (or never again).
  CLOCK : n slots, each with a use bit (initially 0), hand at slot 0. On a hit set the bit to 1 (the hand does not move).
          On a fault: while the bit under the hand is 1, clear it and advance; then put the page in that slot, set its bit to 1, advance once.
belady: true if there is a pair a < b in cerceveler where FIFO has MORE faults with b frames than with a.

OUTPUT (cikti.json)  (keys are frame counts, as strings)
{"FIFO": {"3": 0, "4": 0}, "LRU": {...}, "OPT": {...}, "CLOCK": {...}, "belady": false}`,
  },
  starter: `import json


def hata_say(algoritma, referans, cerceve):
    """algoritma: 'FIFO' | 'LRU' | 'OPT' | 'CLOCK' -> sayfa hatasi sayisi"""
    # TODO
    return None


def belady_var_mi(fifo_sonuclari):
    """fifo_sonuclari: {"3": hata, "4": hata, ...} -> True / False"""
    # TODO
    return None


with open("girdi.json") as f:
    g = json.load(f)

cikti = {a: {str(n): hata_say(a, g["referans"], n) for n in g["cerceveler"]} for a in ["FIFO", "LRU", "OPT", "CLOCK"]}
cikti["belady"] = belady_var_mi(cikti["FIFO"])

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
