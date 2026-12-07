// Python hatalarını öğrenci dostu, sade Türkçe (ya da kısa İngilizce) iletiye çevirir. DOM yok, saf işlevler.
// Girdi: worker'ın verdiği hata metni (Traceback ... `File "<exec>", line N` ... SonSatır) ve öğrencinin kodu.
// NameError/AttributeError'da en yakın API adı önerilir; SyntaxError/IndentationError Türkçe açıklanır.

/** macx_drone API'si (bridge.ts MACX_DRONE_PY) + sabitler + sık kullanılan Python adları. */
export const API_NAMES = [
  'takeoff', 'goto', 'land', 'position', 'velocity', 'turn_to', 'wait', 'set_attitude', 'set_velocity', 'set_motors', 'step', 'now', 'imu', 'baro', 'attitude',
  'DT', 'MASS', 'GRAVITY', 'HOVER', 'MAX_THRUST',
]
const PY_NAMES = ['print', 'range', 'len', 'abs', 'min', 'max', 'round', 'sum', 'int', 'float', 'str', 'list', 'tuple', 'True', 'False', 'None', 'import', 'math']

/** Damerau-Levenshtein (komşu harf değişimi dahil) uzaklığı. */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/** Yazılan adın en yakın bilinen karşılığı (yoksa null). Büyük/küçük harf farkı yok sayılır. */
export function closestName(name: string, pool: readonly string[] = [...API_NAMES, ...PY_NAMES]): string | null {
  const n = name.toLowerCase()
  let best: string | null = null, bd = Infinity
  for (const c of pool) {
    const dist = editDistance(n, c.toLowerCase())
    if (dist < bd) { bd = dist; best = c }
  }
  if (best === null || best === name) return null
  const limit = Math.max(1, Math.min(3, Math.floor(Math.max(name.length, best.length) / 3)))
  return bd <= limit ? best : null
}

export interface FriendlyError {
  /** Kullanıcı kodundaki hata satırı (1 tabanlı); bulunamazsa null. */ line: number | null
  /** Tek cümlelik sade açıklama; satır öneki dahil ("Satır 3: ..."). */ message: string
  /** Hata türü (NameError, SyntaxError...). */ kind: string
}

/** Hata metninden kullanıcı koduna ait SON satır numarası (en içteki kullanıcı çerçevesi). */
export function userErrorLine(raw: string): number | null {
  let n: number | null = null
  for (const m of raw.matchAll(/File "<exec>", line (\d+)/g)) n = Number(m[1])
  if (n !== null) return n
  const m = raw.match(/(?:line|satır)\s+(\d+)/i)
  return m ? Number(m[1]) : null
}

const SYNTAX_TR: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/'(.)' was never closed/, (m) => `\`${m[1]}\` açılmış ama kapatılmamış. Kapatan \`${({ '(': ')', '[': ']', '{': '}' } as Record<string, string>)[m[1]] ?? ''}\` eksik olabilir.`],
  [/unmatched '(.)'/, (m) => `Fazladan \`${m[1]}\` var: açan eşi yok.`],
  [/expected ':'/, () => 'Satırın sonunda iki nokta (`:`) eksik (if, for, while, def satırları `:` ile biter).'],
  [/expected an indented block after (.+?) (?:on|at) line (\d+)/, (m) => `${m[1].replace(/'/g, '`')} satırından sonra girintili bir satır gelmeli (4 boşluk ya da Tab).`],
  [/expected an indented block/, () => 'Bu satırdan sonra girintili bir satır gelmeli (4 boşluk ya da Tab).'],
  [/unexpected indent/, () => 'Bu satır gereksiz girintili. Girintiyi sil ya da üstteki satırla hizala.'],
  [/unindent does not match/, () => 'Girinti diğer satırlarla uyuşmuyor. Aynı blokta aynı sayıda boşluk kullan.'],
  [/unterminated string literal/, () => 'Metin (tırnak) kapatılmamış: sonuna da tırnak koy.'],
  [/unterminated triple-quoted/, () => 'Üç tırnaklı metin kapatılmamış.'],
  [/Missing parentheses in call to 'print'/, () => '`print` bir işlevdir: `print("merhaba")` gibi parantezle yaz.'],
  [/Perhaps you forgot a comma/, () => 'Değerler arasında virgül (`,`) eksik olabilir.'],
  [/cannot assign to (.+?)(?: here)?\. Maybe you meant '==' instead of '='/, () => 'Karşılaştırmak için `==`, değer atamak için `=` kullanılır; burada `==` demek istemiş olabilirsin.'],
  [/cannot assign to/, () => 'Bu ifadeye değer atanamaz; `=` işaretinin solunda bir değişken adı olmalı.'],
  [/invalid decimal literal/, () => 'Sayının hemen yanında harf var. Değişken adları rakamla başlayamaz; sayıyı ve adı ayır.'],
  [/leading zeros/, () => 'Sayı 0 ile başlayamaz (örnek: `05` yerine `5`).'],
  [/invalid character/, () => 'Koda yazılamayacak bir karakter var (genelde yanlış tırnak ya da özel işaret). Elle yeniden yaz.'],
  [/'return' outside function/, () => '`return` yalnız bir `def` işlevinin içinde kullanılır.'],
  [/invalid syntax/, () => 'Bu satırda yazım hatası var. Parantez, tırnak ve `:` işaretlerini kontrol et.'],
]
const SYNTAX_EN: Array<[RegExp, string]> = [
  [/was never closed/, 'A bracket was opened but never closed.'],
  [/unmatched/, 'There is an extra closing bracket.'],
  [/expected ':'/, 'A colon (`:`) is missing at the end of the line.'],
  [/indent/, 'Check the indentation: use the same 4 spaces inside a block.'],
  [/unterminated string/, 'A string is missing its closing quote.'],
  [/invalid syntax/, 'Syntax error on this line: check brackets, quotes and colons.'],
]

const q = (s: string) => `\`${s}\``

/**
 * Ham Python hata metnini sade iletiye çevirir (Satır N: ... biçiminde).
 */
export function friendlyPyError(raw: string | null | undefined, lang: 'tr' | 'en' = 'tr'): FriendlyError | null {
  if (!raw) return null
  const lines = raw.split('\n').map((l) => l.trimEnd()).filter(Boolean)
  const last = lines[lines.length - 1] ?? raw
  const km = last.match(/^(?:[\w.]+\.)?(\w*(?:Error|Exception|Warning|Interrupt|Exit))(?::\s*(.*))?$/)
  const kind = km?.[1] ?? 'Error', detail = km?.[2] ?? last
  const line = userErrorLine(raw)
  const pre = line ? (lang === 'en' ? `Line ${line}: ` : `Satır ${line}: `) : ''
  const out = (msg: string): FriendlyError => ({ line, kind, message: pre + msg })
  const tr = lang === 'tr'

  // benzetim hataları ("Türkçe / English" biçiminde gelir): dile göre yarısını al
  if (kind === 'DroneError') {
    const parts = detail.split(' / ')
    return out(parts.length > 1 ? (tr ? parts[0] : parts.slice(1).join(' / ')) : detail)
  }
  if (/^(Zaman aşımı|Pyodide yüklenemedi|Çalışma süresi|Benzetim)/.test(raw) || !km) {
    const parts = raw.split(' / ')
    return { line: null, kind: 'Error', message: parts.length > 1 ? (tr ? parts[0] : parts.slice(1).join(' / ')) : raw.split('\n').slice(-1)[0] }
  }

  if (kind === 'NameError') {
    const name = detail.match(/name '(.+?)' is not defined/)?.[1] ?? ''
    const sug = name ? closestName(name) : null
    if (name && sug) return out(tr ? `${q(name)} yok. ${q(sug)} mu demek istedin?` : `${q(name)} does not exist. Did you mean ${q(sug)}?`)
    if (name) return out(tr ? `${q(name)} tanımlı değil. Yazımı kontrol et ya da kullanmadan önce ona bir değer ata (\`${name} = ...\`).` : `${q(name)} is not defined. Check the spelling or assign it a value first.`)
  }
  if (kind === 'AttributeError') {
    const name = detail.match(/has no attribute '(.+?)'/)?.[1] ?? ''
    const sug = name ? closestName(name, API_NAMES) : null
    if (name && sug) return out(tr ? `${q(name)} yok. ${q(sug)} mu demek istedin?` : `${q(name)} does not exist. Did you mean ${q(sug)}?`)
    if (name) return out(tr ? `${q(name)} diye bir işlev ya da özellik yok. Kullanılabilir komutlar: takeoff, goto, land, wait, turn_to...` : `There is no ${q(name)}. Available commands: takeoff, goto, land, wait, turn_to...`)
  }
  if (kind === 'ImportError' || kind === 'ModuleNotFoundError') {
    const name = detail.match(/No module named '(.+?)'/)?.[1] ?? detail.match(/cannot import name '(.+?)'/)?.[1] ?? ''
    const sug = name ? closestName(name, [...API_NAMES, 'macx_drone', 'math']) : null
    return out(tr ? `${q(name || 'modül')} bulunamadı.${sug ? ` ${q(sug)} mu demek istedin?` : ' Drone komutları için `from macx_drone import *` yaz.'}` : `${q(name || 'module')} not found.${sug ? ` Did you mean ${q(sug)}?` : ''}`)
  }
  if (kind === 'TypeError') {
    const m = detail.match(/(\w+)\(\) (?:takes|missing) (.+)/)
    if (/missing \d+ required positional argument/.test(detail)) return out(tr ? `${q(detail.match(/(\w+)\(\)/)?.[1] ?? 'işlev')} için eksik değer var: ${detail.replace(/.*missing \d+ required positional arguments?: /, '')} değer(ler)ini ver.` : `Missing argument(s): ${detail.replace(/.*: /, '')}.`)
    if (/takes .* positional arguments? but \d+ (?:was|were) given/.test(detail)) return out(tr ? `${q(m?.[1] ?? 'işlev')} çok fazla ya da az değer aldı. Parantez içindeki değerlerin sayısını kontrol et.` : 'Wrong number of arguments in this call.')
    if (/not callable/.test(detail)) return out(tr ? 'Bir değer işlev gibi çağrıldı (`()`). Değişken adı ile işlev adı karışmış olabilir.' : 'A value was called like a function.')
    if (/unsupported operand|can only concatenate|must be str|not supported between/.test(detail)) return out(tr ? 'Sayı ile metin ya da uyumsuz iki değer birleştirildi. Sayıları `str(...)` ile metne çevir ya da türleri kontrol et.' : 'Incompatible types were combined (for example a number and text).')
    if (/is not iterable|not subscriptable|object is not/.test(detail)) return out(tr ? 'Bu değerle bu işlem yapılamaz (tür uyumsuz).' : 'This value does not support that operation.')
  }
  if (kind === 'ZeroDivisionError') return out(tr ? 'Sıfıra bölme: bölen 0 oldu.' : 'Division by zero.')
  if (kind === 'IndexError') return out(tr ? 'Listede olmayan bir sıraya erişildi (liste bundan kısa).' : 'The list is shorter than that index.')
  if (kind === 'KeyError') return out(tr ? `Sözlükte ${detail} anahtarı yok.` : `No key ${detail} in the dictionary.`)
  if (kind === 'ValueError') return out(tr ? 'Değer bu işlem için uygun değil (örneğin sayıya çevrilemeyen metin).' : 'The value is not suitable for this operation.')
  if (kind === 'RecursionError') return out(tr ? 'Bir işlev kendini sonsuz çağırıyor. Durma koşulunu kontrol et.' : 'A function keeps calling itself without stopping.')
  if (kind === 'KeyboardInterrupt') return out(tr ? 'Program durduruldu.' : 'The program was stopped.')

  if (kind === 'SyntaxError' || kind === 'IndentationError' || kind === 'TabError') {
    if (kind === 'TabError') return out(tr ? 'Girintide Tab ile boşluk karışmış. Hepsini boşluk (4) yap.' : 'Tabs and spaces are mixed in the indentation.')
    if (tr) {
      for (const [re, f] of SYNTAX_TR) { const m = detail.match(re); if (m) return out(f(m)) }
      return out(`Yazım hatası: ${detail}. Satırı ve çevresini kontrol et.`)
    }
    for (const [re, s] of SYNTAX_EN) if (re.test(detail)) return out(s)
    return out(`Syntax error: ${detail}.`)
  }
  return out(`${kind}: ${detail}`)
}
