// Rapor için saf yardımcılar: güvenli okuma (veri öğrenciden gelir), sonuç etiketleri, yazdırılabilir HTML.
import { REPORT_SECTIONS, type RoverReport, type ScenarioResult } from '@/lib/rover/contract'
import type { KitTask as RoverTask } from '@/lib/rover/kit'
import { kitOf } from '@/lib/rover/kits'

export const MAX_SECTION_CHARS = 4000
export const MAX_IMAGES = 3
/** dataUrl uzunluk sınırı: 3 görsel + metin, MAX_REPORT_BYTES (200 000) altında kalsın. */
export const MAX_IMAGE_CHARS = 55_000

const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Bozuk ya da kötü niyetli rapor verisini zararsız biçime indirger (yalnız gömülü görseller kalır). */
export function safeReport(v: unknown): RoverReport {
  const o = isObj(v) ? v : {}
  const s = isObj(o.sections) ? o.sections : {}
  const sections: RoverReport['sections'] = {}
  for (const { id } of REPORT_SECTIONS) {
    const text = s[id]
    if (typeof text === 'string') sections[id] = text
  }
  const images = (Array.isArray(o.images) ? o.images : [])
    .filter((i): i is Record<string, unknown> => isObj(i) && typeof i.dataUrl === 'string' && IMAGE_RE.test(i.dataUrl))
    .slice(0, MAX_IMAGES)
    .map((i, n) => ({ id: typeof i.id === 'string' ? i.id : `g${n}`, caption: typeof i.caption === 'string' ? i.caption : '', dataUrl: i.dataUrl as string }))
  return { v: 1, sections, images }
}

export function safeResults(v: unknown): ScenarioResult[] {
  if (!Array.isArray(v)) return []
  return v.filter((r): r is ScenarioResult => isObj(r) && typeof r.missionId === 'string' && typeof r.at === 'string'
    && [r.done, r.total, r.timeMs, r.collisions].every((n) => typeof n === 'number' && Number.isFinite(n)))
}

/** Atanan görevin sonucu mu? (`task` ya da o göreve özel sahne kimliği) */
/** Öğrencinin .ino kodu; boşsa ya da yoksa null (eski kayıtlar, bloklu akış). */
export const MAX_SKETCH_CHARS = 40_000
export function safeSketch(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.slice(0, MAX_SKETCH_CHARS) : null
}

export const isTaskResult = (r: ScenarioResult, task: RoverTask) => r.missionId.endsWith(`-${task.kind}-${task.seed}`)

export function lastTaskResult(results: ScenarioResult[], task: RoverTask): ScenarioResult | null {
  return results.filter((r) => isTaskResult(r, task)).reduce<ScenarioResult | null>((last, r) => (!last || r.at >= last.at ? r : last), null)
}

export function resultLabel(r: ScenarioResult, task: RoverTask, en: boolean): string {
  const lang = en ? 'en' : 'tr'
  if (isTaskResult(r, task)) return `${en ? 'Assigned task' : 'Atanan görev'}: ${kitOf(task.robot).taskTitles[task.kind]?.[lang] ?? task.kind}`
  const kind = r.missionId.replace(/^[a-z]+-/, '').replace(/-\d+$/, '')
  if (kitOf(task.robot).taskTitles[kind]) return `${en ? 'Practice' : 'Alıştırma'}: ${kitOf(task.robot).taskTitles[kind][lang]}`
  return r.missionId
}

export const formatDate = (iso: string | null | undefined, en: boolean) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(en ? 'en-GB' : 'tr-TR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Istanbul' }) : '—'
}

export const resultHeads = (en: boolean) => (en ? ['Task', 'Goals', 'Time', 'Collisions', 'Date'] : ['Görev', 'Hedef', 'Süre', 'Çarpışma', 'Tarih'])
export const resultCells = (r: ScenarioResult, task: RoverTask, en: boolean) =>
  [resultLabel(r, task, en), `${r.done}/${r.total}`, `${(r.timeMs / 1000).toFixed(1)} s`, String(r.collisions), formatDate(r.at, en)]

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Yazdır / PDF olarak kaydet için HTML belgesi. */
export function reportHtml({ report, results, task, studentName, en, sketch }: { report: RoverReport; results: ScenarioResult[]; task: RoverTask; studentName: string; en: boolean; sketch?: string | null }): string {
  const r = safeReport(report)
  const rows = safeResults(results)
  const title = en ? 'Rover Term Project Report' : 'Rover Dönem Sonu Proje Raporu'
  const table = rows.length
    ? `<table><thead><tr>${resultHeads(en).map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((x) => `<tr>${resultCells(x, task, en).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    : `<p>${en ? 'No simulation results yet.' : 'Henüz simülasyon sonucu yok.'}</p>`
  const ino = safeSketch(sketch)
  const code = ino ? `<h3>${en ? 'Arduino C++ code (.ino)' : 'Arduino C++ kodu (.ino)'}</h3><pre class="code">${esc(ino)}</pre>` : ''
  const sections = REPORT_SECTIONS.map((s) => `<section><h2>${esc(en ? s.en : s.tr)}</h2><p class="text">${esc(r.sections[s.id]?.trim() || '—')}</p>${s.id === 'test' ? table : s.id === 'yazilim' ? code : ''}</section>`).join('')
  const images = r.images.map((i) => `<figure><img src="${i.dataUrl}" alt="${esc(i.caption)}"><figcaption>${esc(i.caption)}</figcaption></figure>`).join('')
  return `<!doctype html><html lang="${en ? 'en' : 'tr'}"><head><meta charset="utf-8"><title>${esc(`${title} - ${studentName}`)}</title><style>
body{font:12pt/1.5 system-ui,sans-serif;color:#111;margin:24px}h1{font-size:18pt;margin:0 0 4px}h2{font-size:13pt;margin:18px 0 6px;break-after:avoid}
.text{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}table{border-collapse:collapse;width:100%;margin-top:8px;font-size:10pt}th,td{border:1px solid #999;padding:4px 6px;text-align:left}
h3{font-size:11pt;margin:10px 0 4px;break-after:avoid}.code{font:9pt/1.35 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid #999;padding:8px;margin:0}
figure{margin:12px 0;break-inside:avoid}img{max-width:100%;max-height:18cm}figcaption{font-size:10pt;color:#444}@page{margin:18mm}
</style></head><body><h1>${title}</h1><p>${en ? 'Student' : 'Öğrenci'}: <b>${esc(studentName)}</b><br>${en ? 'Task' : 'Görev'}: <b>${esc(`${kitOf(task.robot).title[en ? 'en' : 'tr']}: ${kitOf(task.robot).taskTitles[task.kind]?.[en ? 'en' : 'tr'] ?? task.kind}`)}</b></p>${sections}${images ? `<section><h2>${en ? 'Images' : 'Görseller'}</h2>${images}</section>` : ''}</body></html>`
}
