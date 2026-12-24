import { describe, expect, it } from 'vitest'
import { exec, getNode, initialState } from '@/lib/rpi/terminal'
import { FINAL_DIR, emptyOsData, type OsData } from './contract'
import { TERM_STEPS, termScore } from './term-steps'
import { applyRun, checkLines, collectFiles, execShell, parsePython, parseScript, putFile, readFile, runFiles, setupFinal, tailOf, terminalData, userFiles, type RunChanges } from './term'

const inputs = { 'girdi.json': '{"a":1}', 'BENIOKU.txt': 'oku\n' }
const make = (locked = false) => setupFinal(initialState(), { 'main.py': 'print(1)\n', 'lib/fifo.py': 'x = 1\n' }, inputs, locked)
const none: RunChanges = { changed: {}, deleted: [], newDirs: [], deletedDirs: [] }
const F = FINAL_DIR

describe('os-proje/term', () => {
  it('~/final kurulur, terminal orada başlar, girdi salt okunur', () => {
    const st = make()
    expect(st.cwd).toBe(F)
    expect(Object.keys(collectFiles(st))).toEqual(['BENIOKU.txt', 'girdi.json', 'lib/fifo.py', 'main.py'])
    expect(exec(st, 'echo x > girdi.json').out[0]).toContain('Permission denied')
    expect(exec(st, 'nano girdi.json').edit).toMatch(/^ro:/)
    expect(readFile(st, `${F}/girdi.json`)).toBe('{"a":1}')
    expect(getNode(st, '/home/pi/blink.py')).toBeDefined()
  })
  it('girdi adıyla gelen öğrenci dosyası girdiyi ezmez', () => {
    expect(readFile(setupFinal(initialState(), { 'girdi.json': 'sahte' }, inputs), `${F}/girdi.json`)).toBe('{"a":1}')
  })
  it('userFiles girdileri ve ~/final dışını atlar', () => {
    const st = make()
    exec(st, 'echo merhaba > not.txt')
    exec(st, 'echo dis > ~/dis.txt')
    expect(userFiles(st, inputs)).toEqual({ 'lib/fifo.py': 'x = 1\n', 'main.py': 'print(1)\n', 'not.txt': 'merhaba\n' })
  })
  it('boş klasörler, kipler ve geçmiş kaydedilip geri kurulur', () => {
    const st = make()
    for (const c of ['mkdir -p a/b/c sonuclar', 'touch calistir.sh', 'chmod +x calistir.sh']) execShell(st, c)
    const term = terminalData(st, inputs)
    expect(term).toEqual({ history: ['mkdir -p a/b/c sonuclar', 'touch calistir.sh', 'chmod +x calistir.sh'], dirs: ['a', 'a/b', 'a/b/c', 'lib', 'sonuclar'], modes: { 'calistir.sh': 0o755 } })
    const again = setupFinal(initialState(), userFiles(st, inputs), inputs, false, term)
    expect(terminalData(again, inputs)).toEqual(term)
  })
  it('tree, mv (kip korunur), cp -r, rm -r, mkdir -p', () => {
    const st = make()
    expect(execShell(st, 'mkdir -p lib').out).toEqual([])
    expect(execShell(st, 'tree').out).toEqual(['.', '├── BENIOKU.txt', '├── girdi.json', '├── lib', '│   └── fifo.py', '└── main.py', '', '1 directory, 4 files'])
    execShell(st, 'chmod +x main.py')
    execShell(st, 'mv main.py lib/')
    expect(getNode(st, `${F}/lib/main.py`)?.mode).toBe(0o755)
    expect(execShell(st, 'cp -r lib yedek').out).toEqual([])
    execShell(st, 'mv yedek arsiv')
    execShell(st, 'rm -r lib')
    expect(Object.keys(userFiles(st, inputs))).toEqual(['arsiv/fifo.py', 'arsiv/main.py'])
    expect(execShell(st, 'mv arsiv arsiv/ic').out[0]).toContain('subdirectory')
  })
  it('kilitliyken terminal ~/final içinde yazamaz ve silemez', () => {
    const st = make(true)
    for (const c of ['echo x > main.py', 'rm main.py', 'touch yeni.py', 'mkdir -p d', 'mv main.py x.py', 'rm lib/fifo.py']) expect(execShell(st, c).out[0]).toContain('Permission denied')
    expect(exec(st, 'nano main.py').edit).toMatch(/^ro:/)
  })
  it('parsePython yalnız ~/final betiklerini alır', () => {
    const st = make()
    expect(parsePython(st, 'python3 main.py -v')).toEqual({ script: `${F}/main.py`, args: ['-v'], cwd: F, redirect: null })
    expect(parsePython(st, 'python3 lib/fifo.py >> log.txt')?.redirect).toEqual({ path: `${F}/log.txt`, append: true })
    for (const c of ['python3 yok.py', 'python3 --version', 'python3', 'python3 ~/blink.py', 'ls', './main.py']) expect(parsePython(st, c)).toBeNull()
    exec(st, 'chmod +x main.py')
    expect(parsePython(st, './main.py')).not.toBeNull()
    exec(st, 'cd ~')
    expect(parsePython(st, 'python3 final/main.py')?.cwd).toBe('/home/pi')
  })
  it('parseScript: çalıştırma izni, bash/sh, yorum satırları', () => {
    const st = make()
    execShell(st, 'echo "python3 main.py" > calistir.sh')
    expect(parseScript(st, './calistir.sh')).toMatchObject({ error: [expect.stringContaining('Permission denied'), expect.any(String)] })
    expect(parseScript(st, 'bash calistir.sh')).toEqual({ lines: ['python3 main.py'] })
    execShell(st, 'chmod +x calistir.sh')
    putFile(st, `${F}/calistir.sh`, '#!/bin/bash\nset -e\n\n# not\necho a\n')
    expect(parseScript(st, './calistir.sh')).toEqual({ lines: ['echo a'] })
    expect(parseScript(st, 'bash yok.sh')).toMatchObject({ error: [expect.stringContaining('No such file')] })
    for (const c of ['python3 main.py', './main.py', 'ls']) expect(parseScript(st, c)).toBeNull()
  })
  it('runFiles mutlak yol, salt okunur işareti ve klasörler', () => {
    const r = runFiles(make(), inputs)
    expect(r.files).toContainEqual({ path: `${F}/girdi.json`, text: '{"a":1}', ro: true })
    expect(r.dirs).toEqual([F, `${F}/lib`])
  })
  it('applyRun yazılan/silinen dosya ve klasörleri işler; ev dizini dışına yazmaz', () => {
    const st = make()
    applyRun(st, { changed: { [`${F}/cikti.json`]: '{}', [`${F}/out/a.txt`]: 'a', '/etc/hostname': 'x' }, deleted: [`${F}/lib/fifo.py`], newDirs: [`${F}/bos`], deletedDirs: [`${F}/lib`] })
    expect(Object.keys(userFiles(st, inputs))).toEqual(['cikti.json', 'main.py', 'out/a.txt'])
    expect(terminalData(st, inputs).dirs).toEqual(['bos', 'out'])
    expect(readFile(st, '/etc/hostname')).toBe('raspberrypi\n')
    applyRun(st, none)
  })
  it('putFile dosya/klasör çakışmasında yazmaz', () => {
    const st = make()
    expect(putFile(st, `${F}/lib`, 'x')).toBe(false)
    expect(putFile(st, `${F}/main.py/a`, 'x')).toBe(false)
  })
  it('bütün puanlanan terminal adımları terminalde tamamlanabilir', () => {
    const st = make()
    const run = (c: string) => expect(execShell(st, c).out.join('\n')).not.toMatch(/No such|not found|denied/)
    for (const c of ['pwd', 'ls -l', 'cat BENIOKU.txt', 'mkdir -p src tests sonuclar', 'touch src/algoritmalar.py']) run(c)
    putFile(st, `${F}/main.py`, 'from src.algoritmalar import coz\n')
    run('cp girdi.json sonuclar/girdi_yedek.json')
    putFile(st, `${F}/tests/test_algoritmalar.py`, 'assert True\n')
    expect(parsePython(st, 'python3 tests/test_algoritmalar.py')).not.toBeNull()
    st.history.push('python3 tests/test_algoritmalar.py')
    run('echo "python3 main.py" > calistir.sh')
    run('chmod +x calistir.sh')
    expect(parseScript(st, './calistir.sh')).toEqual({ lines: ['python3 main.py'] })
    st.history.push('./calistir.sh')
    applyRun(st, { ...none, changed: { [`${F}/cikti.json`]: '{}' } })
    run('cat cikti.json')
    run('cp cikti.json sonuclar/')
    st.history.push('final-kontrol')
    const data: OsData = { ...emptyOsData(), files: userFiles(st, inputs), terminal: terminalData(st, inputs) }
    expect(termScore(data).steps.filter((s) => !s.ok)).toEqual([])
    expect(termScore(data).done).toBe(TERM_STEPS.length)
  })
  it('denetim satırları ve 600 karakterlik kuyruk', () => {
    expect(checkLines({ score: 1, total: 2, items: [{ id: 'a', ok: true, tr: 'A', en: 'A' }, { id: 'b', ok: false, tr: 'B', en: 'Bee' }] }, true)).toEqual(['✅ A', '❌ Bee', 'Score: 1/2'])
    expect(tailOf(['a'.repeat(700), 'son'])).toHaveLength(600)
  })
})
