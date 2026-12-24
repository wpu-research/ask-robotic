// ESOF 301 (İşletim Sistemleri) final projesi: tek kaynak sözleşme. Her öğrenciye 10 başlıktan biri rastgele atanır;
// başlığın girdisi öğrenciye özel tohumla üretilir. Öğrenci Pi terminali benzetiminde Python yazar (Pyodide ile gerçekten çalışır),
// ~/final altına kaydeder, `cikti.json` üretir; denetleyici çıktıyı tohumdan hesaplanan doğru cevapla karşılaştırır.
// Sonra rapor yazar ve teslim eder; öğretmen rubrikle notlar. Saf modül (DB ve React yok).

export interface Text { tr: string; en: string }

export const OS_KINDS = ['zamanlayici', 'sayfa', 'tlb', 'senkron', 'kilitlenme', 'disk', 'dosya', 'surec', 'ayirici', 'cekirdek'] as const
export type OsKind = (typeof OS_KINDS)[number]

export const OS_TITLES: Record<OsKind, Text> = {
  zamanlayici: { tr: 'İşlemci zamanlayıcı tasarımı', en: 'CPU scheduler design' },
  sayfa: { tr: 'Sayfa değiştirme algoritmaları', en: 'Page replacement algorithms' },
  tlb: { tr: 'Sanal bellek ve TLB', en: 'Virtual memory and TLB' },
  senkron: { tr: 'Senkronizasyon', en: 'Synchronization' },
  kilitlenme: { tr: 'Kilitlenme ve Banker algoritması', en: "Deadlock and the Banker's algorithm" },
  disk: { tr: 'Disk zamanlama', en: 'Disk scheduling' },
  dosya: { tr: 'Küçük dosya sistemi', en: 'A tiny file system' },
  surec: { tr: 'Süreçler ve süreçler arası iletişim', en: 'Processes and IPC' },
  ayirici: { tr: 'Bellek ayırıcı', en: 'Memory allocator' },
  cekirdek: { tr: 'Mini çekirdek: kesme ve bağlam değiştirme', en: 'Mini kernel: interrupts and context switching' },
}

export interface OsTask { kind: OsKind; seed: number }

/** Denetimin tek satırı. */
export interface CheckItem { id: string; ok: boolean; tr: string; en: string }
export interface CheckResult { score: number; total: number; items: CheckItem[] }

/** Öğrenciye özel problem. */
export interface OsProblem {
  task: OsTask
  title: Text
  /** Görev yönergesi (düz metin, satır sonları korunur). Girdi biçimi ve beklenen `cikti.json` şeması burada anlatılır. */
  brief: Text
  /** ~/final altına konan girdi dosyaları (ör. 'girdi.json', 'BENIOKU.txt'). Öğrenci bunları okur, değiştirmesi puanı etkilemez. */
  inputs: Record<string, string>
  /** main.py iskeleti (girdiyi okur, cikti.json yazar; algoritmalar boş). */
  starter: string
  /** Öğrencinin programının yazdığı `cikti.json` içeriği → puan. Geçersiz JSON 0 puan ve açıklayıcı satır. */
  check(cikti: string): CheckResult
}

/** Projenin kayıtlı verisi (`os_projects.data`). Dosya yolları ~/final'e göredir ('main.py', 'lib/fifo.py'). */
export interface OsData {
  v: 1
  files: Record<string, string>
  /** Son çalıştırmalar ve denetimler (en çok 30). */
  runs: Array<{ at: string; cmd: string; ok: boolean; score: number | null; total: number | null; tail: string }>
  /** Terminalde çalıştırılan komutlar (en çok 500, en yeni sonda) ve ~/final altındaki boş klasörler ile dosya kipleri.
   *  Terminal adımları (TERM_STEPS) bunlardan ve `files`tan puanlanır. */
  terminal: { history: string[]; dirs: string[]; modes: Record<string, number> }
}
export const emptyOsData = (): OsData => ({ v: 1, files: {}, runs: [], terminal: { history: [], dirs: [], modes: {} } })

export const OS_REPORT_SECTIONS = [
  { id: 'problem', tr: 'Problem', en: 'Problem', hint: 'Sana atanan problemi ve girdini kendi cümlelerinle anlat.' },
  { id: 'tasarim', tr: 'Tasarım', en: 'Design', hint: 'Hangi veri yapılarını ve algoritmaları seçtin, neden?' },
  { id: 'uygulama', tr: 'Uygulama', en: 'Implementation', hint: 'Programının dosyaları ve önemli işlevleri. Kısa kod parçaları ekleyebilirsin.' },
  { id: 'sonuclar', tr: 'Sonuçlar', en: 'Results', hint: 'Denetim sonucun aşağıya kendiliğinden eklenir. Algoritmaları karşılaştır (tablo).' },
  { id: 'analiz', tr: 'Analiz', en: 'Analysis', hint: 'Hangi algoritma neden daha iyi? Karmaşıklık ve sınırlar.' },
  { id: 'sonuc', tr: 'Sonuç', en: 'Conclusion', hint: 'Ne öğrendin? Gerçek bir işletim sisteminde bu nasıl yapılıyor?' },
] as const
export type OsReportSectionId = (typeof OS_REPORT_SECTIONS)[number]['id']
export interface OsReport { v: 1; sections: Partial<Record<OsReportSectionId, string>> }
export const emptyOsReport = (): OsReport => ({ v: 1, sections: {} })

export const OS_RUBRIC = [
  { id: 'tasarim', tr: 'Tasarım', en: 'Design', weight: 10 },
  { id: 'uygulama', tr: 'Uygulama (kod)', en: 'Implementation', weight: 25 },
  { id: 'dogruluk', tr: 'Doğruluk (otomatik denetim)', en: 'Correctness (auto check)', weight: 25 },
  { id: 'terminal', tr: 'Terminal adımları (otomatik)', en: 'Terminal steps (auto)', weight: 15 },
  { id: 'analiz', tr: 'Analiz', en: 'Analysis', weight: 10 },
  { id: 'rapor', tr: 'Rapor', en: 'Report', weight: 15 },
] as const
export type OsRubricId = (typeof OS_RUBRIC)[number]['id']

export const MAX_OS_DATA_BYTES = 300_000
export const MAX_OS_REPORT_BYTES = 120_000
export const FINAL_DIR = '/home/pi/final'
