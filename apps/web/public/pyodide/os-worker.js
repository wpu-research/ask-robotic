// ESOF 301 Pi terminali: ~/final altındaki Python programını gerçekten çalıştırır (Pyodide çekirdek). Sınıf (classic) Web Worker.
// Sayfa zaman aşımında / Ctrl+C'de worker'ı sonlandırır. Her çalıştırmada /home/pi silinip klasör yapısıyla yeniden yazılır,
// yerel modüller (ör. src/algoritmalar.py) sys.modules'tan atılır. İş parçacığı ve alt süreç (threading, multiprocessing) yoktur.
//
// sayfa → worker: { type: 'run', id, files: [{ path, text, ro }], dirs: [yol], script, args, cwd }
// worker → sayfa: { type: 'progress', stage: 'loading' | 'running' }  { type: 'out', id, stream, text }
//                 { type: 'done', id, code, changed: { yol: metin }, deleted, newDirs, deletedDirs, skipped: [yol], error? }
/* global importScripts */
importScripts('/pyodide/loader.js') // Pyodide tabanı + CDN yedeği (loader.js)

const HOME = '/home/pi'
const MAX_FILE = 200 * 1024
const MAX_LINES = 2000

// sys.path: betiğin klasörü ve ~/final (tests/ içinden `from src... import` işlesin)
const RUNNER = `
def _os_run(script, argv, cwd):
    import sys, os, runpy, traceback, importlib
    old_path, old_argv = list(sys.path), sys.argv
    sys.dont_write_bytecode = True
    sys.stdout.reconfigure(line_buffering=True)
    os.chdir(cwd)
    sys.argv = [script] + list(argv)
    sys.path[:0] = [os.path.dirname(script), '/home/pi/final']
    importlib.invalidate_caches()
    try:
        runpy.run_path(script, run_name='__main__')
        return 0
    except SystemExit as e:
        if e.code is None:
            return 0
        if isinstance(e.code, int):
            return e.code
        print(e.code, file=sys.stderr)
        return 1
    except BaseException as e:
        tb = e.__traceback__
        while tb and not tb.tb_frame.f_code.co_filename.startswith('/home/pi'):
            tb = tb.tb_next
        sys.stdout.flush()
        traceback.print_exception(type(e), e, tb)
        return 1
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
        for name, mod in list(sys.modules.items()):
            f = getattr(mod, '__file__', None) or ''
            paths = list(getattr(mod, '__path__', []))
            if f.startswith('/home/pi') or any(str(p).startswith('/home/pi') for p in paths):
                del sys.modules[name]
        sys.path[:] = old_path
        sys.argv = old_argv
        os.chdir('/')
`

let ready = null
let current = null
let count = 0
let pending = []
let lastFlush = 0

function flush() {
  lastFlush = performance.now()
  // ardışık aynı akış satırları tek iletide
  let i = 0
  while (i < pending.length) {
    const stream = pending[i].stream
    const text = []
    while (i < pending.length && pending[i].stream === stream) text.push(pending[i++].text)
    self.postMessage({ type: 'out', id: current, stream, text: text.join('\n') })
  }
  pending = []
}
function push(stream, text) {
  count += 1
  if (count > MAX_LINES) return
  pending.push({ stream, text: count === MAX_LINES ? '… (çıktı kesildi / output truncated)' : text })
  // Python döngüsü worker'ı meşgul tutarken zamanlayıcı çalışmaz: süre dolduysa hemen gönder
  if (performance.now() - lastFlush > 100) flush()
}

// Ham bayt akışı: satır sonu olmayan çıktı (print(..., end="")) da kaybolmaz, sonraki çalıştırmaya sızmaz
const streams = { stdout: { dec: new TextDecoder(), rest: '' }, stderr: { dec: new TextDecoder(), rest: '' } }
function endLine(stream) {
  const s = streams[stream]
  if (s.rest) { const text = s.rest; s.rest = ''; push(stream, text) }
}
function writer(stream) {
  return {
    isatty: true,
    write(buf) {
      endLine(stream === 'stdout' ? 'stderr' : 'stdout') // akışlar arası sıra korunsun
      const s = streams[stream]
      const parts = (s.rest + s.dec.decode(buf, { stream: true })).split('\n')
      s.rest = parts.pop()
      for (const line of parts) push(stream, line)
      if (s.rest.length > 4000) endLine(stream)
      return buf.length
    },
  }
}

function load() {
  ready ??= (async () => {
    self.postMessage({ type: 'progress', stage: 'loading' })
    const py = await self.macxPyodide.load()
    py.setStdout(writer('stdout'))
    py.setStderr(writer('stderr'))
    py.runPython(RUNNER)
    return py
  })()
  ready.catch(() => { ready = null })
  return ready
}

function walk(py, dir, files = [], dirs = []) {
  for (const name of py.FS.readdir(dir)) {
    if (name === '.' || name === '..' || name === '__pycache__') continue
    const path = `${dir}/${name}`
    const mode = py.FS.lstat(path).mode
    if (py.FS.isDir(mode)) { dirs.push(path); walk(py, path, files, dirs) } else if (py.FS.isFile(mode)) files.push(path)
  }
  return { files, dirs }
}
function wipe(py, dir) {
  for (const name of py.FS.readdir(dir)) {
    if (name === '.' || name === '..') continue
    const path = `${dir}/${name}`
    if (py.FS.isDir(py.FS.lstat(path).mode)) { py.FS.chmod(path, 0o755); wipe(py, path); py.FS.rmdir(path) } else py.FS.unlink(path)
  }
}

self.onmessage = async (ev) => {
  const m = ev.data
  if (!m || m.type !== 'run') return
  current = m.id
  count = 0
  pending = []
  streams.stdout.rest = ''
  streams.stderr.rest = ''
  const done = (r) => self.postMessage({ type: 'done', id: m.id, code: 1, changed: {}, deleted: [], newDirs: [], deletedDirs: [], skipped: [], ...r })
  let py
  try {
    py = await load()
  } catch (e) {
    done({ error: 'Pyodide yüklenemedi / could not load Pyodide: ' + String((e && e.message) || e) })
    return
  }
  try {
    py.FS.mkdirTree(HOME)
    wipe(py, HOME)
    py.FS.mkdirTree(m.cwd)
    for (const d of m.dirs) py.FS.mkdirTree(d)
    for (const f of m.files) {
      py.FS.mkdirTree(f.path.slice(0, f.path.lastIndexOf('/')))
      py.FS.writeFile(f.path, f.text)
      if (f.ro) py.FS.chmod(f.path, 0o444)
    }
    const beforeDirs = new Set(walk(py, HOME).dirs)
    self.postMessage({ type: 'progress', stage: 'running' })
    const run = py.globals.get('_os_run')
    const args = py.toPy(m.args)
    let code
    try { code = run(m.script, args, m.cwd) } finally { args.destroy(); run.destroy(); endLine('stdout'); endLine('stderr'); flush() }
    const before = new Map(m.files.map((f) => [f.path, f.text]))
    const changed = {}
    const skipped = []
    const now = walk(py, HOME)
    for (const path of now.files) {
      if (py.FS.stat(path).size > MAX_FILE) { skipped.push(path); continue }
      let text
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(py.FS.readFile(path)) } catch { skipped.push(path); continue }
      if (before.get(path) !== text) changed[path] = text
    }
    const files = new Set(now.files), dirs = new Set(now.dirs)
    done({
      code, changed, skipped,
      deleted: [...before.keys()].filter((p) => !files.has(p)),
      newDirs: now.dirs.filter((d) => !beforeDirs.has(d)),
      deletedDirs: [...beforeDirs].filter((d) => !dirs.has(d)),
    })
  } catch (e) {
    flush()
    done({ error: String((e && e.message) || e).split('\n').slice(-8).join('\n') })
  }
}
