// ESOF 301 final projesi: tohumdan öğrenciye özel problem, referans çözüm ve denetim. Saf modül (DB ve React yok).
import { kitRng } from '@/lib/rover/kit'
import { OS_TITLES, type OsKind, type OsProblem, type OsTask } from './contract'
import { ayirici } from './problems/ayirici'
import { cekirdek } from './problems/cekirdek'
import { checkOutput, type OsModule } from './problems/common'
import { disk } from './problems/disk'
import { dosya } from './problems/dosya'
import { kilitlenme } from './problems/kilitlenme'
import { sayfa } from './problems/sayfa'
import { senkron } from './problems/senkron'
import { surec } from './problems/surec'
import { tlb } from './problems/tlb'
import { zamanlayici } from './problems/zamanlayici'

/** Deneme (not verilmeyen) alıştırması için sabit tohum. */
export const OS_PRACTICE_SEED = 301

// Her modül kendi girdi/çözüm tipini kullanır; burada yalnız ortak arayüz gerekir.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MODULES: Record<OsKind, OsModule<any, any>> = { zamanlayici, sayfa, tlb, senkron, kilitlenme, disk, dosya, surec, ayirici, cekirdek }

function build(t: OsTask) {
  const m = MODULES[t.kind]
  const input = m.gen(kitRng(t.seed))
  return { m, input, solution: m.solve(input) as unknown }
}

/** Referans çözüm (cikti.json'un beklenen içeriği). Öğretmen anahtarı ve testler için. */
export const osSolution = (t: OsTask): unknown => build(t).solution

export function osProblem(t: OsTask): OsProblem {
  const { m, input, solution } = build(t)
  const fields = m.fields(input, solution)
  const title = OS_TITLES[t.kind]
  return {
    task: t,
    title,
    brief: m.brief,
    inputs: {
      'girdi.json': JSON.stringify(input, null, 1) + '\n',
      'BENIOKU.txt': `${title.tr}\n\n${m.brief.tr}\n\nÇalıştır: python3 main.py\n\n----------------------------------------\n\n${title.en}\n\n${m.brief.en}\n\nRun: python3 main.py\n`,
    },
    starter: m.starter,
    check: (cikti) => checkOutput(cikti, solution, fields),
  }
}
