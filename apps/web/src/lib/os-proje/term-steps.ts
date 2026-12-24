// ESOF 301 final: terminal adımları. Öğrenci projeyi Pi terminalinde kurar; her adım komut geçmişinden ve ~/final
// dosya sisteminden denetlenir (otomatik "Terminal" rubrik puanı). Saf modül.
import type { OsData, Text } from './contract'

export interface TermStep { id: string; title: Text; hint: Text; done(d: OsData): boolean }

const t = (tr: string, en: string): Text => ({ tr, en })
const cmds = (d: OsData) => d.terminal?.history ?? []
const ran = (d: OsData, re: RegExp) => cmds(d).some((c) => re.test(c.trim()))
const has = (d: OsData, path: string) => path in d.files
const isDir = (d: OsData, dir: string) => (d.terminal?.dirs ?? []).includes(dir) || Object.keys(d.files).some((f) => f.startsWith(`${dir}/`))
const pyIn = (d: OsData, dir: string) => Object.keys(d.files).filter((f) => f.startsWith(`${dir}/`) && f.endsWith('.py'))

export const TERM_STEPS: TermStep[] = [
  { id: 'kesfet', title: t('Klasörü keşfet', 'Explore the folder'), hint: t('`pwd`, `ls -l` ve `cat BENIOKU.txt` ile neyin nerede olduğuna bak.', 'Use `pwd`, `ls -l` and `cat BENIOKU.txt`.'),
    done: (d) => ran(d, /^ls(\s|$)/) && ran(d, /^cat\s+.*BENIOKU\.txt/) },
  { id: 'klasor', title: t('Proje yapısını kur', 'Create the project layout'), hint: t('`mkdir -p src tests sonuclar` ile üç klasör oluştur.', 'Create three folders: `mkdir -p src tests sonuclar`.'),
    done: (d) => ran(d, /^mkdir\b/) && ['src', 'tests', 'sonuclar'].every((x) => isDir(d, x)) },
  { id: 'modul', title: t('Algoritmaları modüle ayır', 'Split algorithms into a module'), hint: t('`touch src/algoritmalar.py` ya da `nano src/algoritmalar.py`; main.py içinden `from src.algoritmalar import ...` ile kullan.', 'Create `src/algoritmalar.py` and import it from main.py.'),
    done: (d) => pyIn(d, 'src').length > 0 && /from\s+src(\.|\s)|import\s+src/.test(d.files['main.py'] ?? '') },
  { id: 'yedek', title: t('Girdiyi yedekle', 'Back up the input'), hint: t('`cp girdi.json sonuclar/girdi_yedek.json`', '`cp girdi.json sonuclar/girdi_yedek.json`'),
    done: (d) => ran(d, /^cp\s+girdi\.json\s+/) && Object.keys(d.files).some((f) => f.startsWith('sonuclar/') && f.endsWith('.json')) },
  { id: 'test', title: t('Bir test yaz ve çalıştır', 'Write and run a test'), hint: t('`tests/test_algoritmalar.py` yaz (küçük bir örnekte doğru sonucu `assert` ile denetle), `python3 tests/test_algoritmalar.py` ile çalıştır.', 'Write `tests/test_algoritmalar.py` with asserts and run it.'),
    done: (d) => pyIn(d, 'tests').length > 0 && /assert\s/.test(pyIn(d, 'tests').map((f) => d.files[f]).join('\n')) && ran(d, /^python3\s+tests\//) },
  { id: 'betik', title: t('Çalıştırma betiği', 'Run script'), hint: t('`nano calistir.sh` içine `python3 main.py` yaz, `chmod +x calistir.sh` yap ve `./calistir.sh` ile çalıştır.', 'Write `calistir.sh`, `chmod +x` it, run `./calistir.sh`.'),
    done: (d) => /python3\s+main\.py/.test(d.files['calistir.sh'] ?? '') && ((d.terminal?.modes?.['calistir.sh'] ?? 0) & 0o100) !== 0 && ran(d, /^(\.\/|bash\s+|sh\s+)calistir\.sh/) },
  { id: 'cikti', title: t('Çıktını incele', 'Inspect your output'), hint: t('`cat cikti.json` ile sonucuna bak ve `cp cikti.json sonuclar/` ile sakla.', '`cat cikti.json` and copy it to `sonuclar/`.'),
    done: (d) => has(d, 'cikti.json') && ran(d, /^cat\s+cikti\.json/) && Object.keys(d.files).some((f) => f.startsWith('sonuclar/cikti')) },
  { id: 'kontrol', title: t('Otomatik denetim', 'Auto check'), hint: t('`final-kontrol` komutunu çalıştır.', 'Run `final-kontrol`.'),
    done: (d) => ran(d, /^final-kontrol\b/) },
]

/** Terminal puanı (0-100): tamamlanan adım oranı. */
export function termScore(d: OsData): { done: number; total: number; score: number; steps: Array<{ id: string; ok: boolean; title: Text }> } {
  const steps = TERM_STEPS.map((s) => ({ id: s.id, ok: safe(() => s.done(d)), title: s.title }))
  const done = steps.filter((s) => s.ok).length
  return { done, total: steps.length, score: Math.round((100 * done) / steps.length), steps }
}
const safe = (f: () => boolean) => { try { return f() } catch { return false } }
