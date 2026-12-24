import { field, round4, times, type OsModule } from './common'

interface Proc { id: string; gelis: number; patlamalar: number[] }
interface Input { dilim: number; baglam_maliyeti: number; surecler: Proc[] }
interface Solution {
  gantt: [string, number, number][]
  baglam_sayisi: number
  toplam_sure: number
  cpu_kullanim: number
  bitis: Record<string, number>
}

function solve(inp: Input): Solution {
  const s = inp.surecler.map((p) => ({ id: p.id, bursts: p.patlamalar, i: 0, left: p.patlamalar[0], wake: p.gelis as number | null, end: -1 }))
  type P = (typeof s)[number]
  const queue: P[] = []
  const gantt: Solution['gantt'] = []
  let running = null as P | null
  let switching = null as P | null
  let last = null as P | null
  let switchLeft = 0
  let used = 0
  let switches = 0
  let busy = 0
  let t = 0
  for (;;) {
    for (const p of s) if (p.wake === t) { queue.push(p); p.wake = null }
    if (running && running.left === 0) {
      if (running.i + 1 < running.bursts.length) {
        running.wake = t + running.bursts[running.i + 1]
        running.i += 2
        running.left = running.bursts[running.i]
      } else running.end = t
      running = null
    } else if (running && used === inp.dilim) {
      if (queue.length) { queue.push(running); running = null }
      else used = 0
    }
    if (s.every((p) => p.end >= 0)) break
    if (!running && !switching && queue.length) {
      const p: P = queue.shift()!
      if (p !== last) { switching = p; switchLeft = inp.baglam_maliyeti; switches++ }
      else { running = p; used = 0 }
    }
    if (switching && switchLeft === 0) { running = switching; last = switching; switching = null; used = 0 }
    let label = 'IDLE'
    if (switching) { label = 'CS'; switchLeft-- }
    else if (running) { label = running.id; running.left--; used++; busy++ }
    const seg = gantt[gantt.length - 1]
    if (seg && seg[0] === label) seg[2] = t + 1
    else gantt.push([label, t, t + 1])
    t++
  }
  return {
    gantt,
    baglam_sayisi: switches,
    toplam_sure: t,
    cpu_kullanim: round4(busy / t),
    bitis: Object.fromEntries(s.map((p) => [p.id, p.end])),
  }
}

export const cekirdek: OsModule<Input, Solution> = {
  gen(r) {
    return {
      dilim: r.int(2, 5),
      baglam_maliyeti: r.int(1, 2),
      surecler: times(r.int(4, 5), (i) => ({
        id: `P${i + 1}`,
        gelis: i === 0 ? 0 : r.int(0, 10),
        // cpu, g/ç, cpu, ... (tek sayıda; CPU ile başlar ve biter)
        patlamalar: times(r.int(1, 2) * 2 + 1, (k) => (k % 2 ? r.int(2, 9) : r.int(1, 8))),
      })),
    }
  },
  solve,
  fields: (inp) => [
    field(['gantt'], 'Zaman çizelgesi (gantt)', 'Timeline (gantt)'),
    field(['baglam_sayisi'], 'Bağlam değiştirme sayısı', 'Context switch count'),
    field(['toplam_sure'], 'Toplam süre', 'Total time'),
    field(['cpu_kullanim'], 'CPU kullanım oranı', 'CPU utilization'),
    ...inp.surecler.map((p) => field(['bitis', p.id], `${p.id} bitiş zamanı`, `${p.id} finish time`)),
  ],
  brief: {
    tr: `Zamanlayıcı kesmesi ve bağlam değiştirme yapan mini bir çekirdek benzet (tek CPU).

GİRDİ (girdi.json)
  dilim: zamanlayıcı kesmesi periyodu (bir süreç kesintisiz en çok bu kadar çalışır)
  baglam_maliyeti: bir bağlam değiştirmenin süresi
  surecler: [{id, gelis, patlamalar: [cpu, gc, cpu, ...]}]  (CPU ile başlar ve biter; her sürecin G/Ç aygıtı ayrıdır, G/Ç'ler koşut yürür)

HER t ANINDA SIRAYLA
  1) t anında gelen ve G/Ç'si biten süreçler hazır kuyruğunun sonuna eklenir (aynı anda birden çoksa listedeki sırayla).
  2) Çalışan süreç: CPU patlaması bittiyse G/Ç'ye gider (süre t'den başlar) ya da sonlanır (bitis = t).
     Bitmediyse ve dilimi dolduysa: kuyruk boş değilse kuyruğun sonuna gider; boşsa yeni dilimle devam eder.
  3) CPU boşsa ve geçiş sürmüyorsa kuyruğun başı seçilir. Seçilen, CPU'da EN SON çalışan süreçten farklıysa (ilk seçim dahil)
     baglam_maliyeti birim "CS" harcanır, sonra çalışır (geçiş kesilmez). Aynı süreçse hemen çalışır, CS yoktur.
  Dilim, süreç çalışmaya başladığında (CS'den sonra) sıfırdan sayılır. Çalışacak süreç yoksa "IDLE".
  Benzetim son süreç sonlandığı an biter.

ÇIKTI (cikti.json)
{"gantt": [["CS", 0, 1], ["P1", 1, 4], ["IDLE", 4, 6], ...],   [etiket, başlangıç, bitiş]; art arda aynı etiket TEK parça
 "baglam_sayisi": 0,     CS parçası sayısı
 "toplam_sure": 0,       son sürecin bitiş zamanı
 "cpu_kullanim": 0.75,   süreçlerin çalıştığı birim / toplam_sure (CS ve IDLE hariç), 0..1, en az 2 ondalık
 "bitis": {"P1": 0, ...}}`,
    en: `Simulate a mini kernel with timer interrupts and context switches (single CPU).

INPUT (girdi.json)
  dilim: timer interrupt period (a process runs at most this long without preemption)
  baglam_maliyeti: duration of one context switch
  surecler: [{id, gelis (arrival), patlamalar (bursts): [cpu, io, cpu, ...]}]  (starts and ends with CPU; each process has its own I/O device)

AT EVERY INSTANT t, IN ORDER
  1) Processes arriving at t or finishing I/O at t are appended to the ready queue (several at once: list order).
  2) Running process: if its CPU burst is over it goes to I/O (starting at t) or terminates (finish = t).
     Else if its slice is used up: go to the queue tail if the queue is not empty; otherwise continue with a new slice.
  3) If the CPU is free and no switch is in progress, take the queue head. If it differs from the process that LAST ran (including the very first),
     spend baglam_maliyeti units of "CS", then run it (a switch is never interrupted). If it is the same process it runs at once, no CS.
  The slice counts from zero when the process starts running (after CS). With nothing to run the CPU is "IDLE".
  The simulation ends when the last process terminates.

OUTPUT (cikti.json)
{"gantt": [["CS", 0, 1], ["P1", 1, 4], ["IDLE", 4, 6], ...],   [label, start, end]; consecutive equal labels are ONE segment
 "baglam_sayisi": 0,     number of CS segments
 "toplam_sure": 0,       finish time of the last process
 "cpu_kullanim": 0.75,   units spent running processes / toplam_sure (CS and IDLE excluded), 0..1, at least 2 decimals
 "bitis": {"P1": 0, ...}}   finish times`,
  },
  starter: `import json


def benzet(g):
    """Donus: {"gantt", "baglam_sayisi", "toplam_sure", "cpu_kullanim", "bitis"}"""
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
