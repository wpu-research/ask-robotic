import { field, pickOne, until, type OsModule, type Rng } from './common'

type Event =
  | { pid: number; op: 'fork'; cocuk: number }
  | { pid: number; op: 'exec'; program: string }
  | { pid: number; op: 'wait' }
  | { pid: number; op: 'exit' }
  | { pid: number; op: 'kill'; hedef: number }
interface Input { olaylar: Event[] }
interface Solution {
  agac: Record<string, number>
  programlar: Record<string, string>
  zombiler: number[]
  yetimler: number[]
  evlat_edinilenler: number[]
  waitler: (number | null)[]
}
interface Proc { ppid: number; program: string; zombie: number | null; waiting: number | null }

const PROGRAMS = ['ls', 'sh', 'grep', 'python3', 'gcc', 'nginx', 'vim', 'sort'] as const

class Table {
  procs = new Map<number, Proc>([[1, { ppid: 0, program: 'init', zombie: null, waiting: null }]])
  adopted = new Set<number>()
  waits: (number | null)[] = []
  private clock = 0

  apply(e: Event) {
    const p = this.procs.get(e.pid)!
    if (e.op === 'fork') this.procs.set(e.cocuk, { ppid: e.pid, program: p.program, zombie: null, waiting: null })
    else if (e.op === 'exec') p.program = e.program
    else if (e.op === 'exit') this.terminate(e.pid)
    else if (e.op === 'kill') {
      const t = this.procs.get(e.hedef)
      if (e.hedef !== 1 && t && t.zombie === null) this.terminate(e.hedef)
    } else {
      const kids = [...this.procs].filter(([, c]) => c.ppid === e.pid)
      const dead = kids.filter(([, c]) => c.zombie !== null).sort((a, b) => a[1].zombie! - b[1].zombie!)
      if (dead.length) { this.procs.delete(dead[0][0]); this.waits.push(dead[0][0]) }
      else if (!kids.length) this.waits.push(-1)
      else { p.waiting = this.waits.length; this.waits.push(null) }
    }
  }

  /** Süreç sonlanır: çocuklar init'e geçer; ebeveyn init ya da wait'teyse hemen toplanır. */
  private terminate(pid: number) {
    const p = this.procs.get(pid)!
    p.zombie = ++this.clock
    p.waiting = null
    for (const [k, c] of [...this.procs]) {
      if (c.ppid !== pid) continue
      c.ppid = 1
      this.adopted.add(k)
      if (c.zombie !== null) this.procs.delete(k)
    }
    const parent = this.procs.get(p.ppid)!
    if (p.ppid === 1) this.procs.delete(pid)
    else if (parent.waiting !== null) {
      this.waits[parent.waiting] = pid
      parent.waiting = null
      this.procs.delete(pid)
    }
  }

  solution(): Solution {
    const rest = [...this.procs].filter(([k]) => k !== 1).sort((a, b) => a[0] - b[0])
    return {
      agac: Object.fromEntries(rest.map(([k, p]) => [String(k), p.ppid])),
      programlar: Object.fromEntries(rest.map(([k, p]) => [String(k), p.program])),
      zombiler: rest.filter(([, p]) => p.zombie !== null).map(([k]) => k),
      yetimler: rest.filter(([k, p]) => p.zombie === null && this.adopted.has(k)).map(([k]) => k),
      evlat_edinilenler: [...this.adopted].sort((a, b) => a - b),
      waitler: this.waits,
    }
  }
}

function solve(inp: Input): Solution {
  const t = new Table()
  inp.olaylar.forEach((e) => t.apply(e))
  return t.solution()
}

function random(r: Rng, len: number): Input {
  const t = new Table()
  const olaylar: Event[] = []
  let pid = r.int(100, 900)
  while (olaylar.length < len) {
    const live = [...t.procs].filter(([, p]) => p.zombie === null && p.waiting === null).map(([k]) => k)
    const who = pickOne(r, live)
    const u = r.next()
    let e: Event
    if (olaylar.length < 4 || u < 0.34) e = { pid: who, op: 'fork', cocuk: (pid += r.int(1, 4)) }
    else if (u < 0.45) e = { pid: who, op: 'exec', program: pickOne(r, PROGRAMS) }
    else if (u < 0.66) { if (who === 1) continue; e = { pid: who, op: 'wait' } }
    else if (u < 0.88) { if (who === 1) continue; e = { pid: who, op: 'exit' } }
    else {
      const targets = [...t.procs].filter(([k, p]) => k !== 1 && k !== who && p.zombie === null).map(([k]) => k)
      if (!targets.length) continue
      e = { pid: who, op: 'kill', hedef: pickOne(r, targets) }
    }
    t.apply(e)
    olaylar.push(e)
  }
  return { olaylar }
}

export const surec: OsModule<Input, Solution> = {
  gen(r) {
    const len = r.int(20, 30)
    return until(
      () => random(r, len),
      (inp) => {
        const s = solve(inp)
        return s.zombiler.length >= 1 && s.yetimler.length >= 1 && s.waitler.filter((w) => w !== null && w > 0).length >= 2
      },
      4000,
    )
  },
  solve,
  fields: (_, s) => [
    field(['agac'], 'Süreç tablosundaki pid\'ler', 'PIDs in the process table', (v) => (v && typeof v === 'object' ? Object.keys(v).sort() : v)),
    ...Object.keys(s.agac).map((k) => field(['agac', k], `${k} sürecinin ebeveyni`, `parent of ${k}`)),
    field(['programlar'], 'Süreçlerin programları (exec)', 'Programs of the processes (exec)'),
    field(['zombiler'], 'Zombiler', 'Zombies'),
    field(['yetimler'], 'Yetimler', 'Orphans'),
    field(['evlat_edinilenler'], "init'in evlat edindikleri", 'Adopted by init'),
    ...s.waitler.map((_, i) => field(['waitler', i], `${i + 1}. wait dönüşü`, `return of wait #${i + 1}`)),
    field(['waitler'], 'wait dönüş listesi (tamamı)', 'Full list of wait returns'),
  ],
  brief: {
    tr: `Unix süreç yaşam döngüsünü (fork/exec/wait/exit/kill) benzet. Gerçek fork çağırma; olayları işle.

GİRDİ (girdi.json)
  olaylar: [{pid, op, ...}] sırayla. Başta yalnız pid 1 (init, program "init") vardır.
    fork : {cocuk}   pid'in yeni çocuğu; programı ebeveyninkiyle aynı.
    exec : {program} pid'in programı değişir.
    wait : pid bir çocuğunu bekler.
    exit : pid sonlanır.
    kill : {hedef}   hedef sonlanır (exit gibi). Hedef init, zombi ya da yok ise etkisiz.

KURALLAR
  Sonlanan süreç, ebeveyni toplayana dek zombi olarak tabloda kalır.
  init çocuklarını her zaman ANINDA toplar. Ebeveyni wait'te bekleyen süreç de anında toplanır ve o wait onun pid'ini döndürür.
  Sonlanan sürecin çocukları init'e evlat edinilir (ppid = 1); bunlardan zombi olanlar hemen toplanır.
  wait: zombi çocuk varsa EN ÖNCE sonlanmış olanı toplar ve pid'ini döndürür; hiç çocuğu yoksa -1; çocukları yaşıyorsa bloklanır.
  Bloklu süreç öldürülürse wait'i hiç dönmez (null). Girdide bloklu/zombi süreçler kendileri olay üretmez; init wait/exit olayı üretmez.

ÇIKTI (cikti.json)  (init hiçbir listede yer almaz; listeler küçükten büyüğe)
{"agac": {"123": 1, "130": 123},          sondaki tablodaki her süreç (zombiler dahil): pid -> ppid
 "programlar": {"123": "sh", "130": "ls"}, aynı süreçlerin programı
 "zombiler": [..],
 "yetimler": [..],                         init'e evlat edinilmiş ve hâlâ YAŞAYAN süreçler
 "evlat_edinilenler": [..],                herhangi bir anda init'e evlat edinilmiş bütün pid'ler (sonradan sonlananlar dahil)
 "waitler": [105, -1, null]}               her wait olayı için (olay sırasıyla) dönen pid; hiç dönmediyse null`,
    en: `Simulate the Unix process life cycle (fork/exec/wait/exit/kill). Do not call real fork; process the events.

INPUT (girdi.json)
  olaylar (events): [{pid, op, ...}] in order. Initially only pid 1 exists (init, program "init").
    fork : {cocuk (child)}   new child of pid, running the same program.
    exec : {program}         pid's program changes.
    wait : pid waits for a child.
    exit : pid terminates.
    kill : {hedef (target)}  target terminates (like exit). No effect if the target is init, a zombie or missing.

RULES
  A terminated process stays in the table as a zombie until its parent reaps it.
  init always reaps its children IMMEDIATELY. A process whose parent is blocked in wait is also reaped at once and that wait returns its pid.
  Children of a terminated process are adopted by init (ppid = 1); the zombie ones are reaped immediately.
  wait: if there is a zombie child, reap the one that terminated EARLIEST and return its pid; with no children return -1; otherwise block.
  If a blocked process is killed its wait never returns (null). Blocked/zombie processes produce no events in the input; init never issues wait or exit.

OUTPUT (cikti.json)  (init appears in no list; lists in ascending order)
{"agac": {"123": 1, "130": 123},           every process left in the table (zombies too): pid -> ppid
 "programlar": {"123": "sh", "130": "ls"}, programs of the same processes
 "zombiler": [..],                         zombies
 "yetimler": [..],                         orphans: adopted by init and still ALIVE
 "evlat_edinilenler": [..],                every pid ever adopted by init (including ones that ended later)
 "waitler": [105, -1, null]}               per wait event (in order) the returned pid; null if it never returned`,
  },
  starter: `import json


def benzet(olaylar):
    """Donus: {"agac", "programlar", "zombiler", "yetimler", "evlat_edinilenler", "waitler"}"""
    # TODO
    return {}


with open("girdi.json") as f:
    g = json.load(f)

cikti = benzet(g["olaylar"])

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
