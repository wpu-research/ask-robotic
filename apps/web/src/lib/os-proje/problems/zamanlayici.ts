import { field, times, type OsModule } from './common'

interface Proc { id: string; gelis: number; sure: number; oncelik: number }
interface Input { kuantum: number; surecler: Proc[] }
const ALGS = ['FCFS', 'SJF', 'SRTF', 'RR', 'ONCELIK'] as const
type Alg = (typeof ALGS)[number]
interface Result { surecler: Record<string, { bitis: number; bekleme: number; donus: number }>; ort_bekleme: number; ort_donus: number }

function finishTimes(inp: Input, alg: Alg): number[] {
  const p = inp.surecler
  const left = p.map((x) => x.sure)
  const end = p.map(() => -1)
  let t = 0
  let done = 0
  if (alg === 'RR') {
    const queue: number[] = []
    const seen = p.map(() => false)
    const arrive = () => {
      p.map((_, i) => i)
        .filter((i) => !seen[i] && p[i].gelis <= t)
        .sort((a, b) => p[a].gelis - p[b].gelis || a - b)
        .forEach((i) => { seen[i] = true; queue.push(i) })
    }
    arrive()
    while (done < p.length) {
      const i = queue.shift()
      if (i === undefined) { t++; arrive(); continue }
      const run = Math.min(inp.kuantum, left[i])
      t += run
      left[i] -= run
      arrive()
      if (left[i] === 0) { end[i] = t; done++ } else queue.push(i)
    }
    return end
  }
  const key = (i: number) => (alg === 'FCFS' ? p[i].gelis : alg === 'SJF' ? p[i].sure : alg === 'SRTF' ? left[i] : p[i].oncelik)
  while (done < p.length) {
    const ready = p.map((_, i) => i).filter((i) => end[i] < 0 && p[i].gelis <= t)
    if (!ready.length) { t++; continue }
    const i = ready.sort((a, b) => key(a) - key(b) || p[a].gelis - p[b].gelis || a - b)[0]
    const run = alg === 'SRTF' ? 1 : left[i]
    t += run
    left[i] -= run
    if (left[i] === 0) { end[i] = t; done++ }
  }
  return end
}

function solve(inp: Input): Record<Alg, Result> {
  return Object.fromEntries(ALGS.map((alg) => {
    const end = finishTimes(inp, alg)
    const rows = inp.surecler.map((x, i) => [x.id, { bitis: end[i], bekleme: end[i] - x.gelis - x.sure, donus: end[i] - x.gelis }] as const)
    const avg = (k: 'bekleme' | 'donus') => rows.reduce((s, [, v]) => s + v[k], 0) / rows.length
    return [alg, { surecler: Object.fromEntries(rows), ort_bekleme: avg('bekleme'), ort_donus: avg('donus') }]
  })) as Record<Alg, Result>
}

export const zamanlayici: OsModule<Input, Record<Alg, Result>> = {
  gen(r) {
    const n = r.int(5, 8)
    return {
      kuantum: r.int(2, 4),
      surecler: times(n, (i) => ({ id: `P${i + 1}`, gelis: i === 0 ? 0 : r.int(0, 12), sure: r.int(1, 10), oncelik: r.int(1, 5) })),
    }
  },
  solve,
  fields: (inp) => ALGS.flatMap((a) => [
    ...inp.surecler.map((p) => field([a, 'surecler', p.id], `${a}: ${p.id} bitiş/bekleme/dönüş`, `${a}: ${p.id} finish/waiting/turnaround`)),
    field([a, 'ort_bekleme'], `${a}: ortalama bekleme`, `${a}: average waiting`),
    field([a, 'ort_donus'], `${a}: ortalama dönüş`, `${a}: average turnaround`),
  ]),
  brief: {
    tr: `İşlemci zamanlayıcı benzetimi yaz.

GİRDİ (girdi.json)
  kuantum: RR zaman dilimi
  surecler: [{id, gelis, sure, oncelik}]  (liste sırası = süreç indeksi; oncelik'te KÜÇÜK sayı YÜKSEK önceliktir)

ALGORİTMALAR
  FCFS     : kesintisiz, geliş sırası.
  SJF      : kesintisiz; CPU boşaldığında hazır süreçlerden süresi en kısa olan.
  SRTF     : kesintili; HER zaman biriminde kalan süresi en az olan.
  RR       : FIFO hazır kuyruğu, dilim = kuantum. Dilim sırasında ya da dilimin bittiği anda gelen süreçler, kesilen süreçten ÖNCE kuyruğa girer.
  ONCELIK  : kesintisiz; CPU boşaldığında hazır süreçlerden oncelik sayısı en küçük olan.
Eşitlikte (her algoritmada): önce gelis'i küçük olan, sonra listede önce gelen. Bağlam değiştirme süresi 0'dır. Hazır süreç yoksa CPU bekler.
donus = bitis - gelis; bekleme = donus - sure. Ortalamaları yuvarlamadan ya da en az 2 ondalıkla yaz.

ÇIKTI (cikti.json)
{
  "FCFS": {"surecler": {"P1": {"bitis": 0, "bekleme": 0, "donus": 0}, ...}, "ort_bekleme": 0.0, "ort_donus": 0.0},
  "SJF": {...}, "SRTF": {...}, "RR": {...}, "ONCELIK": {...}
}`,
    en: `Write a CPU scheduler simulator.

INPUT (girdi.json)
  kuantum: RR time slice
  surecler: [{id, gelis (arrival), sure (burst), oncelik (priority)}]  (list order = process index; a SMALLER priority number is HIGHER priority)

ALGORITHMS
  FCFS     : non-preemptive, by arrival.
  SJF      : non-preemptive; when the CPU is free pick the ready process with the shortest burst.
  SRTF     : preemptive; at EVERY time unit pick the smallest remaining time.
  RR       : FIFO ready queue, slice = kuantum. Processes arriving during a slice or exactly when it ends are queued BEFORE the preempted process.
  ONCELIK  : non-preemptive priority; smallest oncelik number first.
Ties (all algorithms): smaller arrival first, then earlier in the list. Context switches cost 0. The CPU idles if nothing is ready.
donus (turnaround) = bitis (finish) - gelis; bekleme (waiting) = donus - sure. Write averages unrounded or with at least 2 decimals.

OUTPUT (cikti.json)
{
  "FCFS": {"surecler": {"P1": {"bitis": 0, "bekleme": 0, "donus": 0}, ...}, "ort_bekleme": 0.0, "ort_donus": 0.0},
  "SJF": {...}, "SRTF": {...}, "RR": {...}, "ONCELIK": {...}
}`,
  },
  starter: `import json


def zamanla(algoritma, surecler, kuantum):
    """algoritma: 'FCFS' | 'SJF' | 'SRTF' | 'RR' | 'ONCELIK'
    Dönüş: {"surecler": {id: {"bitis", "bekleme", "donus"}}, "ort_bekleme", "ort_donus"}"""
    # TODO
    return None


with open("girdi.json") as f:
    g = json.load(f)

cikti = {a: zamanla(a, g["surecler"], g["kuantum"]) for a in ["FCFS", "SJF", "SRTF", "RR", "ONCELIK"]}

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
