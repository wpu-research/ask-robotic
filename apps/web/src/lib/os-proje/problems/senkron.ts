import { field, pickOne, shuffle, times, until, type OsModule, type Rng } from './common'

type Sem = 'bos' | 'dolu' | 'mutex'
interface Step { adim: number; is: string; islem: 'wait' | 'signal' | 'koy' | 'al'; sem?: Sem; oge?: number }
type Bare = Omit<Step, 'adim'>
interface Trace { kapasite: number; adimlar: Step[] }
interface Input { izler: Trace[] }
interface Verdict { gecerli: boolean; ihlal_adimi: number | null; kural: string | null; tampon: number[] }
interface Solution { izler: Verdict[] }

function run(t: Trace): Verdict {
  const sem: Record<Sem, number> = { bos: t.kapasite, dolu: 0, mutex: 1 }
  let owner: string | null = null
  const buf: number[] = []
  for (const s of t.adimlar) {
    let rule: string | null = null
    if (s.islem === 'wait') {
      if (sem[s.sem!] === 0) rule = 'R1'
      else { sem[s.sem!]--; if (s.sem === 'mutex') owner = s.is }
    } else if (s.islem === 'signal') {
      if (s.sem === 'mutex' && owner !== s.is) rule = 'R2'
      else { sem[s.sem!]++; if (s.sem === 'mutex') owner = null }
    } else if (owner !== s.is) rule = 'R3'
    else if (s.islem === 'koy') {
      if (buf.length >= t.kapasite) rule = 'R4'
      else buf.push(s.oge!)
    } else if (!buf.length) rule = 'R4'
    else buf.shift()
    if (rule) return { gecerli: false, ihlal_adimi: s.adim, kural: rule, tampon: buf }
  }
  return { gecerli: true, ihlal_adimi: null, kural: null, tampon: buf }
}

const number = (steps: Bare[]): Step[] => steps.map((s, i) => ({ adim: i + 1, ...s }))

/** Semaforlara uyan iş parçacıklarının rastgele serpiştirilmesi. */
function validSteps(r: Rng, cap: number, len: number): Bare[] {
  const names = ['U1', 'U2', ...(r.next() < 0.5 ? ['U3'] : []), 'T1', 'T2']
  const pc = names.map(() => 0)
  const sem = { bos: cap, dolu: 0, mutex: 1 }
  const out: Bare[] = []
  let item = r.int(10, 50)
  const program = (n: string): Bare[] => {
    const producer = n.startsWith('U')
    return [
      { is: n, islem: 'wait', sem: producer ? 'bos' : 'dolu' },
      { is: n, islem: 'wait', sem: 'mutex' },
      { is: n, islem: producer ? 'koy' : 'al' },
      { is: n, islem: 'signal', sem: 'mutex' },
      { is: n, islem: 'signal', sem: producer ? 'dolu' : 'bos' },
    ]
  }
  while (out.length < len) {
    const enabled = names.map((_, i) => i).filter((i) => {
      const s = program(names[i])[pc[i]]
      return s.islem !== 'wait' || sem[s.sem!] > 0
    })
    const i = pickOne(r, enabled)
    const s = program(names[i])[pc[i]]
    if (s.islem === 'wait') sem[s.sem!]--
    if (s.islem === 'signal') sem[s.sem!]++
    if (s.islem === 'koy') s.oge = item += r.int(1, 9)
    out.push(s)
    pc[i] = (pc[i] + 1) % 5
  }
  return out
}

/** Geçerli izi tek bir hatayla bozar (adım sil, yer değiştir, tekrarla, ileri al). */
function mutate(r: Rng, steps: Bare[]): Bare[] {
  const a = [...steps]
  const i = r.int(5, a.length - 3)
  const kind = r.int(0, 3)
  if (kind === 0) a.splice(i, 1)
  else if (kind === 1) [a[i], a[i + 1]] = [a[i + 1], a[i]]
  else if (kind === 2) a.splice(i, 0, { ...a[i], ...(a[i].islem === 'koy' ? { oge: a[i].oge! + 100 } : {}) })
  else {
    const [moved] = a.splice(i, 1)
    a.splice(r.int(3, i - 1), 0, moved)
  }
  return a
}

export const senkron: OsModule<Input, Solution> = {
  gen(r) {
    const n = r.int(4, 6)
    const nValid = r.int(1, 2)
    const flags = shuffle(r, times(n, (i) => i < nValid))
    return {
      izler: flags.map((valid) => {
        const kapasite = r.int(2, 4)
        const len = r.int(24, 36)
        const make = (): Trace => {
          const steps = validSteps(r, kapasite, len)
          return { kapasite, adimlar: number(valid ? steps : mutate(r, steps)) }
        }
        return until(make, (t) => { const v = run(t); return valid ? v.tampon.length > 0 : !v.gecerli && v.ihlal_adimi! >= 6 })
      }),
    }
  },
  solve: (inp) => ({ izler: inp.izler.map(run) }),
  fields: (inp) => inp.izler.flatMap((_, i) => [
    field(['izler', i, 'gecerli'], `${i + 1}. iz: geçerli mi`, `trace ${i + 1}: valid?`),
    field(['izler', i, 'ihlal_adimi'], `${i + 1}. iz: ilk ihlal adımı`, `trace ${i + 1}: first violating step`),
    field(['izler', i, 'kural'], `${i + 1}. iz: çiğnenen kural`, `trace ${i + 1}: broken rule`),
    field(['izler', i, 'tampon'], `${i + 1}. iz: tampon içeriği`, `trace ${i + 1}: buffer content`),
  ]),
  brief: {
    tr: `Üretici-tüketici olay izlerini denetleyen bir program yaz. Gerçek thread açma: izi adım adım benzet.

GİRDİ (girdi.json)
  izler: [{kapasite, adimlar: [{adim, is, islem, sem?, oge?}]}]
    is: iş parçacığı adı (U* üretici, T* tüketici); islem: "wait" | "signal" | "koy" | "al"
    sem (wait/signal için): "bos" (başlangıç = kapasite), "dolu" (başlangıç 0), "mutex" (başlangıç 1)
    oge: "koy" adımında tampona eklenen sayı. Tampon FIFO'dur ("al" en eski öğeyi çıkarır) ve boş başlar.
  Her iz bağımsızdır. İzdeki her adım "gerçekleşmiş" sayılır.

KURALLAR (ihlal)
  R1: değeri 0 olan semaforda wait.
  R2: mutex'i tutmayan iş parçacığının signal(mutex) yapması (mutex'i tutan = wait(mutex) yapıp henüz signal etmemiş olan).
  R3: mutex'i tutmadan koy ya da al.
  R4: dolu tampona (öğe sayısı = kapasite) koy ya da boş tampondan al.
  Bir adımda hem R3 hem R4 varsa R3 yazılır. İlk ihlalde o iz durur; ihlalli adım UYGULANMAZ.

ÇIKTI (cikti.json)  (izler girdideki sırayla)
{"izler": [{"gecerli": true, "ihlal_adimi": null, "kural": null, "tampon": [12, 19]},
           {"gecerli": false, "ihlal_adimi": 9, "kural": "R3", "tampon": []}]}
tampon: iz bittiğinde (ya da ihlalden hemen önce) tampondaki öğeler, eskiden yeniye.`,
    en: `Write a checker for producer-consumer event traces. Do not start real threads: simulate the trace step by step.

INPUT (girdi.json)
  izler (traces): [{kapasite (capacity), adimlar (steps): [{adim (step no), is (thread), islem (operation), sem?, oge?}]}]
    is: thread name (U* producer, T* consumer); islem: "wait" | "signal" | "koy" (put) | "al" (take)
    sem (for wait/signal): "bos" (empty, initially = capacity), "dolu" (full, initially 0), "mutex" (initially 1)
    oge: the number added to the buffer by "koy". The buffer is FIFO ("al" removes the oldest) and starts empty.
  Traces are independent. Every step in a trace is assumed to have happened.

RULES (violations)
  R1: wait on a semaphore whose value is 0.
  R2: signal(mutex) by a thread that does not hold the mutex (the holder did wait(mutex) and has not signalled yet).
  R3: koy or al without holding the mutex.
  R4: koy into a full buffer (items = capacity) or al from an empty one.
  If both R3 and R4 apply, report R3. A trace stops at its first violation; the violating step is NOT applied.

OUTPUT (cikti.json)  (traces in input order)
{"izler": [{"gecerli": true, "ihlal_adimi": null, "kural": null, "tampon": [12, 19]},
           {"gecerli": false, "ihlal_adimi": 9, "kural": "R3", "tampon": []}]}
gecerli = valid, ihlal_adimi = first violating step, kural = rule, tampon = buffer content (oldest first) at the end or just before the violation.`,
  },
  starter: `import json


def izi_incele(kapasite, adimlar):
    """Donus: {"gecerli": bool, "ihlal_adimi": int|None, "kural": "R1".."R4"|None, "tampon": [...]}"""
    # TODO
    return None


with open("girdi.json") as f:
    g = json.load(f)

cikti = {"izler": [izi_incele(iz["kapasite"], iz["adimlar"]) for iz in g["izler"]]}

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
