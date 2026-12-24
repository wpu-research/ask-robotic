import { field, pickOne, times, until, type OsModule } from './common'

interface Input {
  kaynaklar: string[]
  allocation: number[][]
  max: number[][]
  available: number[]
  istekler: { surec: number; istek: number[] }[]
  ek_durumlar: number[][]
}
interface Safety { guvenli: boolean; sira: number[] }
interface Solution { need: number[][]; guvenli: boolean; guvenli_sira: number[]; istekler: ('kabul' | 'ret')[]; ek_durumlar: Safety[] }

const le = (a: number[], b: number[]) => a.every((v, i) => v <= b[i])

function safety(alloc: number[][], need: number[][], available: number[]): Safety {
  const work = [...available]
  const done = alloc.map(() => false)
  const sira: number[] = []
  for (;;) {
    const i = need.findIndex((n, k) => !done[k] && le(n, work))
    if (i < 0) break
    done[i] = true
    sira.push(i)
    alloc[i].forEach((v, k) => (work[k] += v))
  }
  const guvenli = sira.length === alloc.length
  return { guvenli, sira: guvenli ? sira : [] }
}

function solve(inp: Input): Solution {
  const need = inp.max.map((row, i) => row.map((v, k) => v - inp.allocation[i][k]))
  const first = safety(inp.allocation, need, inp.available)
  const alloc = inp.allocation.map((r) => [...r])
  const left = need.map((r) => [...r])
  let av = [...inp.available]
  const istekler = inp.istekler.map(({ surec: s, istek }) => {
    if (!le(istek, left[s]) || !le(istek, av)) return 'ret' as const
    const a2 = alloc.map((r, i) => (i === s ? r.map((v, k) => v + istek[k]) : r))
    const n2 = left.map((r, i) => (i === s ? r.map((v, k) => v - istek[k]) : r))
    const av2 = av.map((v, k) => v - istek[k])
    if (!safety(a2, n2, av2).guvenli) return 'ret' as const
    alloc[s] = a2[s]
    left[s] = n2[s]
    av = av2
    return 'kabul' as const
  })
  return { need, guvenli: first.guvenli, guvenli_sira: first.sira, istekler, ek_durumlar: inp.ek_durumlar.map((a) => safety(inp.allocation, need, a)) }
}

export const kilitlenme: OsModule<Input, Solution> = {
  gen(r) {
    const nP = r.int(5, 6)
    const nR = r.int(3, 4)
    const base = until(
      () => {
        const max = times(nP, () => times(nR, () => r.int(0, 7)))
        const allocation = max.map((row) => row.map((v) => r.int(0, Math.min(v, 3))))
        const available = times(nR, () => r.int(1, 4))
        return { kaynaklar: ['A', 'B', 'C', 'D'].slice(0, nR), allocation, max, available, istekler: [] as Input['istekler'], ek_durumlar: [] as number[][] }
      },
      (s) => { const x = solve(s); return x.guvenli && x.guvenli_sira.some((p, i) => p !== i) },
    )
    const need = solve(base).need
    const request = () => {
      const surec = r.int(0, nP - 1)
      // Çoğunlukla Need sınırında, arada bir sınırı aşan istek.
      const istek = need[surec].map((n) => (r.next() < 0.5 ? r.int(0, Math.min(n, 2)) : 0))
      if (r.next() < 0.12) { const k = r.int(0, nR - 1); istek[k] = need[surec][k] + r.int(1, 2) }
      if (!istek.some((v) => v > 0)) istek[r.int(0, nR - 1)] = 1
      return { surec, istek }
    }
    const nQ = r.int(4, 6)
    const istekler = until(
      () => times(nQ, request),
      (q) => { const x = solve({ ...base, istekler: q }).istekler; return x.includes('kabul') && x.includes('ret') },
    )
    // Ek durumlar: en az biri güvenli, en az biri güvensiz.
    const ek = until(
      () => times(3, () => times(nR, () => pickOne(r, [0, 0, 1, 1, 2, 3, 4]))),
      (e) => { const x = solve({ ...base, ek_durumlar: e }).ek_durumlar; return x.some((d) => d.guvenli) && x.some((d) => !d.guvenli) },
    )
    return { ...base, istekler, ek_durumlar: ek }
  },
  solve,
  fields: (inp) => [
    ...inp.max.map((_, i) => field(['need', i], `P${i} Need satırı`, `P${i} Need row`)),
    field(['guvenli'], 'Başlangıç durumu güvenli mi', 'Is the initial state safe'),
    field(['guvenli_sira'], 'Güvenli sıra', 'Safe sequence'),
    ...inp.istekler.map((q, i) => field(['istekler', i], `${i + 1}. istek (P${q.surec})`, `request ${i + 1} (P${q.surec})`)),
    ...inp.ek_durumlar.flatMap((_, i) => [
      field(['ek_durumlar', i, 'guvenli'], `${i + 1}. ek durum: güvenli mi`, `extra state ${i + 1}: safe?`),
      field(['ek_durumlar', i, 'sira'], `${i + 1}. ek durum: güvenli sıra`, `extra state ${i + 1}: safe sequence`),
    ]),
  ],
  brief: {
    tr: `Banker algoritmasını uygula.

GİRDİ (girdi.json)
  kaynaklar: kaynak türü adları
  allocation, max: süreç x kaynak matrisleri (satır i = Pi, indeks 0'dan başlar)
  available: boştaki kaynaklar
  istekler: [{surec, istek}]  sırayla değerlendirilir
  ek_durumlar: başka "available" vektörleri

KURALLAR
  Need = Max - Allocation.
  Güvenli sıra TEKTİR: her adımda, henüz bitmemiş ve Need <= Work olan EN KÜÇÜK indeksli süreci seç (her seçimden sonra baştan, P0'dan tara).
  Güvensizse sıra boş liste [] olur.
  İstek: istek <= Need, istek <= Available ve verildikten sonraki durum güvenli ise "kabul", aksi halde "ret".
  Kabul edilen istek durumu KALICI olarak değiştirir (sonraki istekler yeni duruma göre); ret hiçbir şeyi değiştirmez.
  ek_durumlar: her biri için BAŞLANGIÇ allocation/max ile (istekler uygulanmadan), available yerine o vektörü kullanarak güvenlik denetimi yap.

ÇIKTI (cikti.json)  (süreçler sayı olarak: 0, 1, 2...)
{"need": [[...], ...], "guvenli": true, "guvenli_sira": [1, 3, 0, 2, 4],
 "istekler": ["kabul", "ret", ...], "ek_durumlar": [{"guvenli": false, "sira": []}, ...]}`,
    en: `Implement the Banker's algorithm.

INPUT (girdi.json)
  kaynaklar: resource type names
  allocation, max: process x resource matrices (row i = Pi, 0-based)
  available: free resources
  istekler (requests): [{surec (process), istek (request)}], evaluated in order
  ek_durumlar (extra states): other "available" vectors

RULES
  Need = Max - Allocation.
  The safe sequence is UNIQUE: at each step pick the unfinished process with the SMALLEST index whose Need <= Work (rescan from P0 after every pick).
  If unsafe the sequence is [].
  A request is "kabul" (granted) if request <= Need, request <= Available and the resulting state is safe; otherwise "ret" (denied).
  A granted request changes the state PERMANENTLY; a denied one changes nothing.
  ek_durumlar: for each, check safety of the INITIAL allocation/max (no requests applied) with that vector as available.

OUTPUT (cikti.json)  (processes as numbers: 0, 1, 2...)
{"need": [[...], ...], "guvenli": true, "guvenli_sira": [1, 3, 0, 2, 4],
 "istekler": ["kabul", "ret", ...], "ek_durumlar": [{"guvenli": false, "sira": []}, ...]}`,
  },
  starter: `import json


def guvenlik(allocation, need, available):
    """Donus: (guvenli_mi, sira)"""
    # TODO
    return None, None


def istekleri_isle(g, need):
    """Donus: ["kabul" | "ret", ...]"""
    # TODO
    return None


with open("girdi.json") as f:
    g = json.load(f)

need = None  # TODO: Max - Allocation
guvenli, sira = guvenlik(g["allocation"], need, g["available"])
ek = []
for av in g["ek_durumlar"]:
    ok, s = guvenlik(g["allocation"], need, av)
    ek.append({"guvenli": ok, "sira": s})

cikti = {"need": need, "guvenli": guvenli, "guvenli_sira": sira,
         "istekler": istekleri_isle(g, need), "ek_durumlar": ek}

with open("cikti.json", "w") as f:
    json.dump(cikti, f, indent=2)
print("cikti.json yazildi")
`,
}
