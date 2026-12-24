import { field, pickOne, shuffle, times, until, type OsModule } from './common'

interface Input { disk_boyutu: number; baslangic: number; yon: 'yukari' | 'asagi'; kuyruk: number[] }
const ALGS = ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK', 'C-LOOK'] as const
type Alg = (typeof ALGS)[number]
type Solution = Record<Alg, { sira: number[]; hareket: number }>

/** Servis sırası ve uğranan noktalar (uçlar dahil). */
function plan(inp: Input, alg: Alg): { sira: number[]; yol: number[] } {
  const q = inp.kuyruk
  if (alg === 'FCFS') return { sira: [...q], yol: q }
  if (alg === 'SSTF') {
    const rest = [...q]
    const sira: number[] = []
    let h = inp.baslangic
    while (rest.length) {
      rest.sort((a, b) => Math.abs(a - h) - Math.abs(b - h) || a - b)
      h = rest.shift()!
      sira.push(h)
    }
    return { sira, yol: sira }
  }
  const up = inp.yon === 'yukari'
  const asc = [...q].sort((a, b) => a - b)
  const above = asc.filter((c) => c > inp.baslangic)
  const below = asc.filter((c) => c < inp.baslangic)
  const ahead = up ? above : [...below].reverse()
  const circular = alg.startsWith('C-')
  const behindAsc = up ? below : above
  // C türlerinde geri kalanlar aynı yönde, diğerlerinde ters yönde servis edilir.
  const behind = circular === up ? behindAsc : [...behindAsc].reverse()
  const ends = alg === 'SCAN' || alg === 'C-SCAN'
  const near = up ? inp.disk_boyutu - 1 : 0
  const far = up ? 0 : inp.disk_boyutu - 1
  const turn = behind.length && ends ? (circular ? [near, far] : [near]) : []
  return { sira: [...ahead, ...behind], yol: [...ahead, ...turn, ...behind] }
}

function solve(inp: Input): Solution {
  return Object.fromEntries(ALGS.map((a) => {
    const { sira, yol } = plan(inp, a)
    let h = inp.baslangic
    let hareket = 0
    for (const c of yol) { hareket += Math.abs(c - h); h = c }
    return [a, { sira, hareket }]
  })) as Solution
}

export const disk: OsModule<Input, Solution> = {
  gen(r) {
    const disk_boyutu = pickOne(r, [200, 500, 1000])
    const n = r.int(8, 14)
    const all = times(disk_boyutu - 2, (i) => i + 1)
    return until(
      () => {
        const [baslangic, ...kuyruk] = shuffle(r, all).slice(0, n + 1)
        return { disk_boyutu, baslangic, yon: pickOne(r, ['yukari', 'asagi'] as const), kuyruk }
      },
      (i) => i.kuyruk.filter((c) => c > i.baslangic).length >= 3 && i.kuyruk.filter((c) => c < i.baslangic).length >= 3,
    )
  },
  solve,
  fields: () => ALGS.flatMap((a) => [
    field([a, 'sira'], `${a}: servis sırası`, `${a}: service order`),
    field([a, 'hareket'], `${a}: toplam kafa hareketi`, `${a}: total head movement`),
  ]),
  brief: {
    tr: `Disk kafası zamanlama algoritmalarını benzet.

GİRDİ (girdi.json)
  disk_boyutu: silindir sayısı (0 .. disk_boyutu-1)
  baslangic: kafanın ilk silindiri
  yon: "yukari" (büyüyen numaralar) ya da "asagi"
  kuyruk: istekler, geliş sırasıyla (hepsi farklı ve baslangic'tan farklı; hepsi baştan bekliyor)

ALGORİTMALAR
  FCFS   : geliş sırası.
  SSTF   : kafaya en yakın istek; eşitlikte KÜÇÜK silindir.
  SCAN   : yon yönünde istekleri servis et; geride istek kaldıysa diskin UCUNA (0 ya da disk_boyutu-1) git, dön, kalanları servis et.
  C-SCAN : yon yönünde servis et; istek kaldıysa uca git, karşı uca atla (bu atlama harekete DAHİL), AYNI yönde devam et.
  LOOK   : SCAN gibi ama uca gitmez, son istekte döner.
  C-LOOK : C-SCAN gibi ama uçlara gitmez: son istekten, kalanların en uzaktakine atlar (atlama DAHİL).
Son istek servis edilince kafa durur.

ÇIKTI (cikti.json)  (sira yalnız istek silindirlerini içerir: başlangıç ve disk uçları yazılmaz)
{"FCFS": {"sira": [..], "hareket": 0}, "SSTF": {...}, "SCAN": {...}, "C-SCAN": {...}, "LOOK": {...}, "C-LOOK": {...}}`,
    en: `Simulate disk head scheduling.

INPUT (girdi.json)
  disk_boyutu: number of cylinders (0 .. disk_boyutu-1)
  baslangic: initial head cylinder
  yon: direction, "yukari" (increasing numbers) or "asagi" (decreasing)
  kuyruk: requests in arrival order (distinct, different from the start; all pending from the beginning)

ALGORITHMS
  FCFS   : arrival order.
  SSTF   : closest request first; on a tie the SMALLER cylinder.
  SCAN   : serve in the direction; if requests remain behind, go to the disk END (0 or disk_boyutu-1), reverse, serve the rest.
  C-SCAN : serve in the direction; if requests remain, go to the end, jump to the other end (the jump COUNTS), continue in the SAME direction.
  LOOK   : like SCAN but reverse at the last request instead of the end.
  C-LOOK : like C-SCAN without the ends: jump from the last request to the farthest remaining one (the jump COUNTS).
The head stops after the last request.

OUTPUT (cikti.json)  (sira = service order, request cylinders only; hareket = total head movement)
{"FCFS": {"sira": [..], "hareket": 0}, "SSTF": {...}, "SCAN": {...}, "C-SCAN": {...}, "LOOK": {...}, "C-LOOK": {...}}`,
  },
  starter: `import json


def zamanla(algoritma, g):
    """algoritma: 'FCFS' | 'SSTF' | 'SCAN' | 'C-SCAN' | 'LOOK' | 'C-LOOK'
    Donus: {"sira": [...], "hareket": int}"""
    # TODO
    return None


with open("girdi.json") as f:
    g = json.load(f)

cikti = {a: zamanla(a, g) for a in ["FCFS", "SSTF", "SCAN", "C-SCAN", "LOOK", "C-LOOK"]}

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
