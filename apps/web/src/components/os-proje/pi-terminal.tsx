'use client'
// ESOF 301 final projesi: Pi terminali benzetimi + her zaman görünen dosya ağacı ve kod düzenleyici. Kabuk komutları
// lib/rpi/terminal.ts + lib/os-proje/term.ts'den; ~/final altındaki `python3 x.py` (betik içinden de) Pyodide ile gerçekten
// çalışır (public/pyodide/os-worker.js, 30 sn, Ctrl+C ile durur). Tek doğruluk kaynağı benzetim dosya sistemidir (düzenleyici
// doğrudan oraya yazar); `onFiles` / `onTerminal` kaydetmede ve komutlardan sonra, yalnız değişiklik varsa çağrılır.
// Düzenleyicide yazılanlar 1 sn sonra ve bileşen kalkarken de kaydedilir. `files` / `inputs` / `starter` / `terminal` yalnız açılışta okunur: dışarıdan yeniden yüklemek için bileşene yeni bir `key` ver.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { PyEditor } from '@/components/drone/lab/py-editor'
import { FINAL_DIR, MAX_OS_DATA_BYTES, type CheckResult, type OsData } from '@/lib/os-proje/contract'
import {
  MAX_HISTORY, applyRun, checkLines, execShell, inDir, listTree, parsePython, parseScript, readFile, runFiles, setupFinal,
  tailOf, terminalData, userFiles, type PyCommand, type RunChanges,
} from '@/lib/os-proje/term'
import { pyodideWorkerUrl } from '@/lib/pyodide-config'
import { getNode, initialState, modeString, prettyCwd, prompt, saveFile, type TermState } from '@/lib/rpi/terminal'
import './pi-terminal.css'

const TIMEOUT_MS = 30_000
const MAX_SCREEN = 800

type Run = OsData['runs'][number]
type Line = { text: string; kind: 'in' | 'out' | 'err' | 'info' }
type Open = { path: string; sudo: boolean }
type Done = RunChanges & { code: number; skipped: string[]; error?: string }
/** Girilen tek komut: betikse birden çok satır. `py`: şu an worker'da çalışan satır. */
type Job = { line: string; cwd: string; queue: string[]; py: { id: number; cmd: PyCommand; stdout: string[] } | null; all: string[]; ok: boolean; ran: boolean }

export function PiTerminal(props: {
  en: boolean
  files: Record<string, string>
  inputs: Record<string, string>
  /** `files` boşsa (ilk açılış) main.py olarak yazılır ve `onFiles` ile kaydedilir. */
  starter: string
  terminal: OsData['terminal']
  locked: boolean
  onFiles(files: Record<string, string>): void
  onTerminal(t: OsData['terminal']): void
  onRun(r: Run): void
  onCheck?: () => CheckResult | null
}) {
  const { en, inputs, locked } = props
  const lang = en ? 'en' : 'tr'
  const t = (tr: string, eng: string) => (en ? eng : tr)
  // Worker geri çağrıları ve gecikmeli denetim her zaman güncel prop'ları görür
  const latest = useRef(props)
  latest.current = props

  const boot = useRef<TermState | null>(null)
  const seeded = useRef(false)
  if (!boot.current) {
    seeded.current = !Object.keys(props.files).length
    boot.current = setupFinal(initialState(), seeded.current ? { 'main.py': props.starter } : props.files, inputs, locked, props.terminal)
  }
  const st = boot.current
  const saved = useRef<{ files: string; term: string } | null>(null)
  saved.current ??= { files: JSON.stringify(userFiles(st, inputs)), term: JSON.stringify(terminalData(st, inputs)) }

  const [lines, setLines] = useState<Line[]>(() => [{ kind: 'info', text: t('Raspberry Pi OS benzetimi. Proje klasörün ~/final. "help" yaz.', 'Raspberry Pi OS simulation. Your project folder is ~/final. Type "help".') }])
  const [input, setInput] = useState('')
  const [hist, setHist] = useState(-1)
  const [open, setOpen] = useState<Open | null>(() => (getNode(st, `${FINAL_DIR}/main.py`) ? { path: `${FINAL_DIR}/main.py`, sudo: false } : null))
  const [busy, setBusy] = useState<'idle' | 'loading' | 'running' | 'checking'>('idle')
  const [, setTick] = useState(0)
  const force = () => setTick((x) => x + 1)

  const worker = useRef<Worker | null>(null)
  const job = useRef<Job | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const checking = useRef<ReturnType<typeof setTimeout> | null>(null)
  const seq = useRef(0)
  const scroller = useRef<HTMLDivElement>(null)
  const inputEl = useRef<HTMLInputElement>(null)
  const editorBox = useRef<HTMLDivElement>(null)
  const autosave = useRef<ReturnType<typeof setTimeout> | null>(null)
  const persistRef = useRef<() => void>(() => {})

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }) }, [lines, busy])
  useEffect(() => {
    if (seeded.current && !latest.current.locked) latest.current.onFiles(userFiles(st, inputs))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız ilk açılışta
  }, [])
  useEffect(() => () => {
    // üst sayfa adım değiştirince bileşen kalkar: yazılanlar kaybolmasın
    persistRef.current()
    if (autosave.current) clearTimeout(autosave.current)
    worker.current?.terminate()
    worker.current = null
    job.current = null
    if (timer.current) clearTimeout(timer.current)
    if (checking.current) clearTimeout(checking.current)
  }, [])

  const dirty = !locked && JSON.stringify(userFiles(st, inputs)) !== saved.current.files
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const print = (texts: string[], kind: Line['kind'] = 'out') => {
    if (texts.length) setLines((ls) => [...ls, ...texts.map((text) => ({ text, kind }))].slice(-MAX_SCREEN))
  }

  /** ~/final ya da terminal verisi değiştiyse kaydeder. */
  const persist = () => {
    if (locked || !saved.current) return
    if (st.history.length > MAX_HISTORY) st.history.splice(0, st.history.length - MAX_HISTORY)
    const files = userFiles(st, inputs), term = terminalData(st, inputs)
    const fj = JSON.stringify(files), tj = JSON.stringify(term)
    const filesChanged = fj !== saved.current.files, termChanged = tj !== saved.current.term
    saved.current = { files: fj, term: tj }
    if (filesChanged && new TextEncoder().encode(fj + tj).length > MAX_OS_DATA_BYTES) print([t('Uyarı: ~/final çok büyük, kaydedilemeyebilir. Gereksiz dosyaları sil.', 'Warning: ~/final is too large and may not be saved. Delete unneeded files.')], 'err')
    if (filesChanged) latest.current.onFiles(files)
    if (termChanged) latest.current.onTerminal(term)
    if (filesChanged || termChanged) force()
  }

  persistRef.current = persist

  const record = (cmd: string, ok: boolean, output: string[], result: CheckResult | null = null) => {
    if (locked) return
    latest.current.onRun({ at: new Date().toISOString(), cmd, ok, score: result?.score ?? null, total: result?.total ?? null, tail: tailOf(output) })
  }

  /** Terminalde tek bir satır (Python dışı). */
  const shell = (line: string) => {
    const r = execShell(st, line, lang)
    if (r.clear) setLines([])
    else print(r.out)
    return r
  }

  const endJob = () => {
    const j = job.current
    if (!j) return
    job.current = null
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    st.cwd = j.cwd // betik içindeki cd dışarıyı etkilemez
    setBusy('idle')
    persist()
    if (j.ran) record(j.line, j.ok, j.all)
    force()
  }

  /** Sıradaki satırları çalıştırır; Python satırında worker'ı bekler. */
  const step = () => {
    const j = job.current
    if (!j) return
    let next: string | undefined
    while ((next = j.queue.shift()) !== undefined) {
      const cmd = parsePython(st, next)
      if (cmd) { runPython(j, cmd); return }
      const n = st.history.length
      const r = shell(next)
      st.history.length = Math.min(st.history.length, n) // betik satırları geçmişe girmez
      j.all.push(...r.out)
    }
    endJob()
  }

  /** Python satırı bitti (normal ya da hata). */
  const finishPy = (done: Done) => {
    const j = job.current
    if (!j?.py) return
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    const { cmd, stdout } = j.py
    j.py = null
    const extra: string[] = []
    applyRun(st, done, locked)
    if (done.error) extra.push(...done.error.split('\n'))
    for (const p of done.skipped) extra.push(t(`Uyarı: ${prettyCwd(p)} çok büyük ya da metin değil; kaydedilmedi.`, `Warning: ${prettyCwd(p)} is too large or not text; not saved.`))
    if (cmd.redirect) {
      const old = cmd.redirect.append ? readFile(st, cmd.redirect.path) ?? '' : ''
      const err = saveFile(st, cmd.redirect.path, old + stdout.map((l) => `${l}\n`).join(''))
      if (err) extra.push(`bash: ${prettyCwd(cmd.redirect.path)}: ${err}`)
    }
    print(extra, 'err')
    j.all.push(...extra)
    j.ok &&= !done.error && done.code === 0
    step()
  }

  /** Ctrl+C / zaman aşımı / worker hatası: programı (ve betiği) durdurur. */
  const abort = (why = '^C') => {
    const j = job.current
    if (!j) return
    worker.current?.terminate()
    worker.current = null
    print([why], 'err')
    j.all.push(why)
    j.ok = false
    j.queue = []
    endJob()
  }

  const getWorker = (): Worker => {
    if (worker.current) return worker.current
    const w = new Worker(pyodideWorkerUrl('os-worker.js'))
    w.onmessage = (ev: MessageEvent) => {
      const m = ev.data as { type: string; id?: number; stage?: string; stream?: 'stdout' | 'stderr'; text?: string } & Done
      const j = job.current
      if (m.type === 'progress') {
        if (m.stage === 'running' && j) {
          setBusy('running')
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => abort(t(`Zaman aşımı: program ${TIMEOUT_MS / 1000} saniyeyi geçti (sonsuz döngü olabilir).`, `Timeout: the program ran for more than ${TIMEOUT_MS / 1000} seconds (infinite loop?).`)), TIMEOUT_MS)
        }
        return
      }
      if (!j?.py || m.id !== j.py.id) return
      if (m.type === 'out') {
        const texts = (m.text ?? '').split('\n')
        j.all.push(...texts)
        if (m.stream === 'stdout' && j.py.cmd.redirect) j.py.stdout.push(...texts)
        else print(texts, m.stream === 'stderr' ? 'err' : 'out')
      } else if (m.type === 'done') finishPy(m)
    }
    w.onerror = (e) => abort(e.message || 'worker error')
    worker.current = w
    return w
  }

  const runPython = (j: Job, cmd: PyCommand) => {
    const id = ++seq.current
    j.py = { id, cmd, stdout: [] }
    j.ran = true
    const warm = !!worker.current
    if (!warm) print([t('Python yükleniyor…', 'Loading Python…')], 'info')
    setBusy(warm ? 'running' : 'loading')
    getWorker().postMessage({ type: 'run', id, ...runFiles(st, inputs), script: cmd.script, args: cmd.args, cwd: cmd.cwd })
  }

  const runCheck = (line: string) => {
    persist() // komut geçmişi denetimden önce kaydedilir (terminal adımı)
    setBusy('checking')
    // bir tur beklenir: onFiles / onTerminal ile güncellenen üst durum onCheck'e yansısın
    checking.current = setTimeout(() => {
      setBusy('idle')
      let result: CheckResult | null = null
      try { result = latest.current.onCheck?.() ?? null } catch (e) { print([String(e)], 'err') }
      const out = result ? checkLines(result, en) : [t('cikti.json yok, önce python3 main.py', 'No cikti.json yet, run python3 main.py first')]
      print(out, result ? 'out' : 'err')
      if (result) record(line, result.items.every((i) => i.ok), out, result)
    }, 0)
  }

  const start = (line: string, queue: string[]) => {
    job.current = { line, cwd: st.cwd, queue, py: null, all: [], ok: true, ran: false }
    step()
  }

  const help = () => print(en
    ? ['ESOF 301 project:', '  python3 main.py      (runs real Python in ~/final; Ctrl+C stops it, 30 s limit)', '  ./run.sh, bash run.sh, tree, mkdir -p', '  final-kontrol        (saves and checks your cikti.json)', '  Ctrl+S in the editor saves your files.']
    : ['ESOF 301 projesi:', '  python3 main.py      (~/final içinde gerçek Python çalıştırır; Ctrl+C durdurur, sınır 30 sn)', '  ./betik.sh, bash betik.sh, tree, mkdir -p', '  final-kontrol        (kaydeder ve cikti.json dosyanı denetler)', '  Düzenleyicide Ctrl+S dosyalarını kaydeder.'])

  const run = (raw: string) => {
    if (job.current || busy !== 'idle') return
    const line = raw.trim()
    print([`${prompt(st)} ${raw}`], 'in')
    if (!line) return
    if (line === 'final-kontrol') { st.history.push(line); runCheck(line); return }
    if (parsePython(st, line)) { st.history.push(line); persist(); start(line, [line]); return }
    const script = parseScript(st, line, lang)
    if (script) {
      st.history.push(line)
      if ('error' in script) { print(script.error, 'err'); persist() } else start(line, script.lines)
      force()
      return
    }
    const existed = !!open && !!getNode(st, open.path)
    const r = shell(line)
    if (line === 'help') help()
    if (existed && open && !getNode(st, open.path)) setOpen(null) // silinen / taşınan dosya düzenleyiciden kapanır
    if (r.edit) {
      const ro = r.edit.startsWith('ro:'), sudo = r.edit.startsWith('sudo:')
      const path = r.edit.replace(/^(ro|sudo):/, '')
      setOpen({ path, sudo })
      if (!ro) print([t(`[ ${prettyCwd(path)} düzenleyicide açıldı · Ctrl+S kaydeder ]`, `[ ${prettyCwd(path)} opened in the editor · Ctrl+S saves ]`)], 'info')
      setTimeout(() => editorBox.current?.querySelector<HTMLElement>('.cm-content')?.focus(), 0)
    }
    persist()
    force()
  }

  // ---------- düzenleyici ----------
  const node = open ? getNode(st, open.path) : undefined
  const isInput = !!open && inDir(open.path, FINAL_DIR) && Object.hasOwn(inputs, open.path.slice(FINAL_DIR.length + 1))
  const readOnly = !!open && (locked || isInput || node?.type === 'dir' || (!open.sudo && node?.type === 'file' && (node.owner !== 'pi' || !(node.mode & 0o200))))
  const content = node?.type === 'file' ? node.content : ''

  const edit = (text: string) => {
    if (!open || readOnly || text === (readFile(st, open.path) ?? '')) return
    saveFile(st, open.path, text, open.sudo)
    if (autosave.current) clearTimeout(autosave.current)
    autosave.current = setTimeout(() => persistRef.current(), 1000)
    force()
  }
  const save = () => {
    if (locked) return
    if (open && !readOnly && !getNode(st, open.path)) saveFile(st, open.path, '', open.sudo)
    const changed = dirty || JSON.stringify(userFiles(st, inputs)) !== saved.current?.files
    persist()
    if (open && !readOnly) {
      print([inDir(open.path, FINAL_DIR)
        ? changed ? t('[ Kaydedildi ]', '[ Saved ]') : t('[ Değişiklik yok ]', '[ No changes ]')
        : t('[ ~/final dışındaki dosyalar projeyle birlikte kaydedilmez ]', '[ Files outside ~/final are not saved with the project ]')], 'info')
    }
    force()
  }

  const onRootKey = (e: ReactKeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save() }
  }
  const onKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    const h = st.history
    if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      if (window.getSelection()?.toString() || e.currentTarget.selectionStart !== e.currentTarget.selectionEnd) return
      e.preventDefault()
      if (job.current) abort()
      else if (input) { print([`${prompt(st)} ${input}^C`], 'in'); setInput(''); setHist(-1) }
      return
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); setLines([]); return }
    if (busy !== 'idle') return
    if (e.key === 'Enter') { run(input); setInput(''); setHist(-1) }
    else if (e.key === 'ArrowUp' && h.length) { e.preventDefault(); const i = hist < 0 ? h.length - 1 : Math.max(0, hist - 1); setHist(i); setInput(h[i]) }
    else if (e.key === 'ArrowDown' && hist >= 0) { e.preventDefault(); const i = hist + 1; if (i >= h.length) { setHist(-1); setInput('') } else { setHist(i); setInput(h[i]) } }
  }

  const running = busy === 'loading' || busy === 'running'

  return (
    <div className="ospi" onKeyDown={onRootKey} data-testid="os-pi-terminal">
      <div className="ospi-files" data-testid="os-tree">
        <p className="ospi-h">~/final</p>
        <ul>
          {listTree(st).map((e) => {
            const path = `${FINAL_DIR}/${e.path}`
            const style = { paddingLeft: 8 + e.depth * 14 }
            const mode = !e.dir && e.mode & 0o111 ? modeString({ type: 'file', content: '', mode: e.mode, owner: 'pi' }).slice(1, 4) : ''
            return (
              <li key={e.path}>
                {e.dir
                  ? <span className="ospi-dir" style={style}>📁 {e.name}/</span>
                  : (
                    <button type="button" style={style} aria-current={open?.path === path} onClick={() => setOpen({ path, sudo: false })}>
                      {e.name}{mode && <small> {mode}</small>}{Object.hasOwn(inputs, e.path) && <span title={t('Girdi (salt okunur)', 'Input (read-only)')}> 🔒</span>}
                    </button>
                  )}
              </li>
            )
          })}
        </ul>
        {!locked && <p className="ospi-hint">{t('Yeni dosya: nano ad.py · Yeni klasör: mkdir ad', 'New file: nano name.py · New folder: mkdir name')}</p>}
      </div>

      <div className="ospi-editor" ref={editorBox}>
        <div className="ospi-bar">
          <b>{open ? prettyCwd(open.path) : t('Dosya seç', 'Pick a file')}</b>
          {readOnly && <small>{t('salt okunur', 'read-only')}</small>}
          {dirty && <small className="ospi-dirty">● {t('kaydedilmedi', 'unsaved')}</small>}
          <button type="button" className="btn btn-primary btn-small" onClick={save} disabled={locked}>{t('Kaydet', 'Save')}</button>
        </div>
        {!open ? <pre className="ospi-ro" />
          : readOnly ? <pre className="ospi-ro" tabIndex={0}>{content}</pre>
            : <PyEditor key={open.path} value={content} onChange={edit} label={prettyCwd(open.path)} testId="os-code" />}
      </div>

      <div className="ospi-term">
        <div className="ospi-bar">
          <b>pi@raspberrypi</b>
          <small aria-live="polite">{busy === 'loading' ? t('Python yükleniyor…', 'Loading Python…') : busy === 'running' ? t('çalışıyor…', 'running…') : ''}</small>
          {running && <button type="button" className="btn btn-outline btn-small" onClick={() => abort()}>{t('Durdur (Ctrl+C)', 'Stop (Ctrl+C)')}</button>}
        </div>
        <div className="ospi-out" ref={scroller} data-testid="os-term-out" onClick={() => { if (!window.getSelection()?.toString()) inputEl.current?.focus() }}>
          {lines.map((l, i) => <div key={i} className={`ospi-${l.kind}`}>{l.text || ' '}</div>)}
          <label className="ospi-in-row">
            <span>{busy === 'idle' ? prompt(st) : ''}</span>
            <input ref={inputEl} value={input} readOnly={busy !== 'idle'} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" aria-label={t('Komut', 'Command')} />
          </label>
        </div>
      </div>
    </div>
  )
}
