// ESOF 301 Pi terminali için saf yardımcılar: benzetim dosya sistemine (lib/rpi/terminal.ts) yazma/okuma, ~/final'i kurma ve
// toplama, projeye özel kabuk komutları (tree, mkdir -p, mv, cp -r), betik ve `python3` satırlarını ayrıştırma, Python
// çalıştırmasının sonucunu geri işleme. React ve worker yok.
import type { Lang } from '@/lib/gomulu/types'
import { HOME, exec, getNode, resolvePath, tokenize, type DirNode, type ExecResult, type Node, type TermState } from '@/lib/rpi/terminal'
import { FINAL_DIR, type CheckResult, type OsData } from './contract'

export const MAX_HISTORY = 500
type TermData = OsData['terminal']

export const inDir = (path: string, dir: string) => path === dir || path.startsWith(`${dir}/`)
const split = (path: string) => { const i = path.lastIndexOf('/'); return [path.slice(0, i) || '/', path.slice(i + 1)] as const }
const writable = (n: Node, sudo: boolean) => sudo || (n.owner === 'pi' ? (n.mode & 0o200) !== 0 : (n.mode & 0o002) !== 0)
const byName = ([a]: readonly [string, unknown], [b]: readonly [string, unknown]) => (a < b ? -1 : a > b ? 1 : 0)

/** Klasörü (ara klasörleriyle) oluşturur; yolda dosya varsa null. İzin denetimi yok. */
export function ensureDir(st: TermState, path: string): DirNode | null {
  let dir: DirNode = st.root
  for (const s of resolvePath('/', path).split('/').filter(Boolean)) {
    const next = (dir.children[s] ??= { type: 'dir', children: {}, mode: 0o755, owner: 'pi' })
    if (next.type !== 'dir') return null
    dir = next
  }
  return dir
}

/** Ara klasörleri oluşturup dosya yazar (izin denetimi yok: sistemin kendi yazması). Yol klasörle çakışırsa false. */
export function putFile(st: TermState, path: string, content: string, mode?: number): boolean {
  const [parent, name] = split(resolvePath('/', path))
  const dir = name ? ensureDir(st, parent) : null
  if (!dir) return false
  const cur = dir.children[name]
  if (cur?.type === 'dir') return false
  dir.children[name] = { type: 'file', content, mode: mode ?? cur?.mode ?? 0o644, owner: cur?.owner ?? 'pi' }
  return true
}

export function readFile(st: TermState, path: string): string | null {
  const n = getNode(st, path)
  return n?.type === 'file' ? n.content : null
}

export interface TreeEntry { path: string; name: string; depth: number; dir: boolean; mode: number; content: string }

/** Klasörün altındaki her şey (derinlik öncelikli, ada göre; yollar klasöre göre). `__pycache__` atlanır. */
export function listTree(st: TermState, root: string = FINAL_DIR): TreeEntry[] {
  const out: TreeEntry[] = []
  const walk = (d: DirNode, prefix: string, depth: number) => {
    for (const [name, n] of Object.entries(d.children).sort(byName)) {
      if (name === '__pycache__') continue
      out.push({ path: prefix + name, name, depth, dir: n.type === 'dir', mode: n.mode, content: n.type === 'file' ? n.content : '' })
      if (n.type === 'dir') walk(n, `${prefix}${name}/`, depth + 1)
    }
  }
  const r = getNode(st, root)
  if (r?.type === 'dir') walk(r, '', 0)
  return out
}

/** Bir klasörün altındaki bütün dosyalar: yol → içerik. */
export const collectFiles = (st: TermState, dir: string = FINAL_DIR): Record<string, string> =>
  Object.fromEntries(listTree(st, dir).filter((e) => !e.dir).map((e) => [e.path, e.content] as const).sort(byName))

/** Kaydedilecek dosyalar: ~/final altındakiler, girdi dosyaları dışında. */
export function userFiles(st: TermState, inputs: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(collectFiles(st)).filter(([p]) => !Object.hasOwn(inputs, p)))
}

/** Kaydedilecek terminal verisi: komut geçmişi, klasörler (boşlar dahil) ve varsayılandan (644) farklı dosya kipleri. */
export function terminalData(st: TermState, inputs: Record<string, string>): TermData {
  const tree = listTree(st)
  return {
    history: st.history.slice(-MAX_HISTORY),
    dirs: tree.filter((e) => e.dir).map((e) => e.path),
    modes: Object.fromEntries(tree.filter((e) => !e.dir && e.mode !== 0o644 && !Object.hasOwn(inputs, e.path)).map((e) => [e.path, e.mode])),
  }
}

/**
 * ~/final'i kurar (klasörler, öğrenci dosyaları ve kipleri, sonra salt okunur girdiler), geçmişi yükler ve terminali orada
 * başlatır. `locked`: her şey salt okunur.
 */
export function setupFinal(st: TermState, files: Record<string, string>, inputs: Record<string, string>, locked = false, terminal?: TermData): TermState {
  ensureDir(st, FINAL_DIR)
  for (const p of terminal?.dirs ?? []) if (inDir(resolvePath(FINAL_DIR, p), FINAL_DIR)) ensureDir(st, `${FINAL_DIR}/${p}`)
  for (const [p, c] of Object.entries(files)) {
    if (Object.hasOwn(inputs, p)) continue
    const mode = terminal?.modes?.[p] ?? 0o644
    putFile(st, `${FINAL_DIR}/${p}`, c, locked ? mode & ~0o222 : mode)
  }
  for (const [p, c] of Object.entries(inputs)) putFile(st, `${FINAL_DIR}/${p}`, c, 0o444)
  if (locked) {
    const lock = (d: DirNode) => { d.mode = 0o555; for (const n of Object.values(d.children)) if (n.type === 'dir') lock(n) }
    lock(getNode(st, FINAL_DIR) as DirNode)
  }
  st.history = [...(terminal?.history ?? [])]
  st.cwd = FINAL_DIR
  return st
}

function treeLines(st: TermState, arg: string | undefined): string[] {
  const root = resolvePath(st.cwd, arg ?? '.')
  if (getNode(st, root)?.type !== 'dir') return [`${arg}  [error opening dir]`]
  const entries = listTree(st, root).filter((e) => !e.path.split('/').some((s) => s.startsWith('.')))
  const last = (i: number) => {
    for (let j = i + 1; j < entries.length; j++) {
      if (entries[j].depth < entries[i].depth) return true
      if (entries[j].depth === entries[i].depth) return false
    }
    return true
  }
  const open: boolean[] = []
  const lines = entries.map((e, i) => {
    const end = last(i)
    open[e.depth] = !end
    return `${open.slice(0, e.depth).map((o) => (o ? '│   ' : '    ')).join('')}${end ? '└── ' : '├── '}${e.name}`
  })
  const dirs = entries.filter((e) => e.dir).length, files = entries.length - dirs
  return [arg ?? '.', ...lines, '', `${dirs} director${dirs === 1 ? 'y' : 'ies'}, ${files} file${files === 1 ? '' : 's'}`]
}

/** terminal.ts'de olmayan ya da eksik olan komutlar (tree, mkdir -p, mv, cp -r); gerisi `exec`'e gider. */
export function execShell(st: TermState, raw: string, lang: Lang = 'tr'): ExecResult {
  const line = raw.trim()
  let t = tokenize(line)
  const sudo = t[0] === 'sudo'
  if (sudo) t = t.slice(1)
  const [cmd, ...args] = t
  const flags = args.filter((a) => a.startsWith('-')).join('')
  const rest = args.filter((a) => !a.startsWith('-'))
  const out: string[] = []
  const done = () => { st.history.push(line); return { out } }
  if (line.includes('>')) return exec(st, raw, lang)

  if (cmd === 'tree') { out.push(...treeLines(st, rest[0])); return done() }

  if (cmd === 'mkdir' && flags.includes('p')) {
    for (const a of rest) {
      let path = ''
      for (const s of resolvePath(st.cwd, a).split('/').filter(Boolean)) {
        const parent = getNode(st, path || '/') as DirNode
        path += `/${s}`
        const n = parent.children[s]
        if (n?.type === 'dir') continue
        if (n) { out.push(`mkdir: cannot create directory '${a}': Not a directory`); break }
        if (!writable(parent, sudo)) { out.push(`mkdir: cannot create directory '${a}': Permission denied`); break }
        parent.children[s] = { type: 'dir', children: {}, mode: 0o755, owner: sudo ? 'root' : 'pi' }
      }
    }
    return done()
  }

  if (cmd === 'mv' || (cmd === 'cp' && /[rR]/.test(flags))) {
    if (rest.length < 2) { out.push(`${cmd}: missing file operand`); return done() }
    const last = rest[rest.length - 1]
    const target = resolvePath(st.cwd, last)
    const intoDir = getNode(st, target)?.type === 'dir'
    if (rest.length > 2 && !intoDir) { out.push(`${cmd}: target '${last}' is not a directory`); return done() }
    for (const a of rest.slice(0, -1)) {
      const from = resolvePath(st.cwd, a)
      const node = getNode(st, from)
      if (!node) { out.push(`${cmd}: cannot stat '${a}': No such file or directory`); continue }
      const [fromDir, fromName] = split(from)
      const to = intoDir ? `${target}/${fromName}` : target
      const [toDir, toName] = split(to)
      const src = getNode(st, fromDir) as DirNode, dst = getNode(st, toDir)
      if (to === from) { out.push(`${cmd}: '${a}' and '${last}' are the same file`); continue }
      if (node.type === 'dir' && inDir(to, from)) { out.push(`${cmd}: cannot move '${a}' to a subdirectory of itself`); continue }
      if (!dst || dst.type !== 'dir') { out.push(`${cmd}: cannot create '${last}': No such file or directory`); continue }
      const cur = dst.children[toName]
      if (cur && cur.type !== node.type) { out.push(`${cmd}: cannot overwrite '${last}'`); continue }
      if (!writable(dst, sudo) || (cur && !writable(cur, sudo)) || (cmd === 'mv' && !writable(src, sudo))) { out.push(`${cmd}: cannot move '${a}': Permission denied`); continue }
      dst.children[toName] = cmd === 'mv' ? node : structuredClone(node)
      if (cmd === 'mv') delete src.children[fromName]
    }
    return done()
  }
  return exec(st, raw, lang)
}

/**
 * `./betik.sh`, `bash betik.sh`, `sh betik.sh`: çalıştırılacak satırlar ya da hata çıktısı. Betik satırı değilse null
 * (`./x.py` de null: onu parsePython alır).
 */
export function parseScript(st: TermState, line: string, lang: Lang = 'tr'): { lines: string[] } | { error: string[] } | null {
  const t = tokenize(line.trim())
  const viaShell = t[0] === 'bash' || t[0] === 'sh'
  const name = viaShell ? t[1] : t[0]?.startsWith('./') ? t[0] : undefined
  if (!name || name.startsWith('-') || (!viaShell && name.endsWith('.py'))) return null
  const n = getNode(st, resolvePath(st.cwd, name))
  const who = viaShell ? `${t[0]}: ${name}` : `bash: ${name}`
  if (!n) return { error: [`${who}: No such file or directory`] }
  if (n.type === 'dir') return { error: [`${who}: Is a directory`] }
  if (!viaShell && !(n.mode & 0o100)) return { error: [`bash: ${name}: Permission denied`, lang === 'en' ? '(hint: chmod +x first)' : '(ipucu: önce chmod +x)'] }
  return { lines: n.content.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !/^set\s/.test(l)) }
}

export interface PyCommand { script: string; args: string[]; cwd: string; redirect: { path: string; append: boolean } | null }

/**
 * Satır gerçek Python ile çalıştırılacak mı? Yalnız ~/final altındaki var olan bir betik için (`python3 x.py …` ya da
 * çalıştırılabilir `./x.py`); diğer her şey terminal benzetimine bırakılır (null).
 */
export function parsePython(st: TermState, line: string): PyCommand | null {
  const redir = line.trim().match(/^(.*?)\s*(>>?)\s*(\S+)$/)
  let t = tokenize(redir ? redir[1] : line.trim())
  if (t[0] === 'sudo') t = t.slice(1)
  if (!t.length) return null
  const direct = t[0].startsWith('./')
  if (!direct && t[0] !== 'python3' && t[0] !== 'python') return null
  const [name, ...args] = direct ? t : t.slice(1)
  if (!name || name.startsWith('-')) return null
  const script = resolvePath(st.cwd, name)
  const n = getNode(st, script)
  if (!inDir(script, FINAL_DIR) || n?.type !== 'file') return null
  if (direct && (!script.endsWith('.py') || !(n.mode & 0o100))) return null
  return { script, args, cwd: st.cwd, redirect: redir ? { path: resolvePath(st.cwd, redir[3]), append: redir[2] === '>>' } : null }
}

/** Worker'a gidecek dosyalar ve klasörler (mutlak yol). */
export function runFiles(st: TermState, inputs: Record<string, string>): { files: Array<{ path: string; text: string; ro: boolean }>; dirs: string[] } {
  return {
    files: Object.entries(collectFiles(st)).map(([p, text]) => ({ path: `${FINAL_DIR}/${p}`, text, ro: Object.hasOwn(inputs, p) })),
    dirs: [FINAL_DIR, ...listTree(st).filter((e) => e.dir).map((e) => `${FINAL_DIR}/${e.path}`)],
  }
}

export interface RunChanges { changed: Record<string, string>; deleted: string[]; newDirs: string[]; deletedDirs: string[] }

/** Programın yazdığı / sildiği dosya ve klasörleri benzetim dosya sistemine işler (yalnız ev dizini altında). */
export function applyRun(st: TermState, r: RunChanges, locked = false): void {
  const drop = (p: string, dir: boolean) => {
    if (!inDir(p, HOME) || p === HOME) return
    const [parent, name] = split(p)
    const d = getNode(st, parent)
    if (d?.type !== 'dir') return
    const n = d.children[name]
    if (!n) return
    if (dir ? n.type === 'dir' && !Object.keys(n.children).length : n.type === 'file') delete d.children[name]
  }
  for (const p of r.deleted) drop(p, false)
  for (const p of [...r.deletedDirs].sort((a, b) => b.length - a.length)) drop(p, true)
  for (const p of r.newDirs) if (inDir(p, HOME)) ensureDir(st, p)
  for (const [p, c] of Object.entries(r.changed)) if (inDir(p, HOME)) putFile(st, p, c, locked ? 0o444 : undefined)
}

export function checkLines(r: CheckResult, en: boolean): string[] {
  return [...r.items.map((i) => `${i.ok ? '✅' : '❌'} ${en ? i.en : i.tr}`), `${en ? 'Score' : 'Puan'}: ${r.score}/${r.total}`]
}

/** Çalıştırma kaydındaki `tail`: çıktının son 600 karakteri. */
export const tailOf = (lines: string[]) => lines.join('\n').slice(-600)
