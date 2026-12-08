// Tarayıcıda Python: worker dosyası var, Pyodide sabit sürümle jsdelivr'den yüklenir, 'run' mesajını işler; sayfa metinleri tam.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { codeText } from '@/components/ml/py-runner'
import { ML_TEXT } from './text'

const W = join(__dirname, '../../../public/pyodide/worker.js')

describe('tarayıcıda Python (Pyodide)', () => {
  it('worker var, Pyodide 0.26.x kendi sunucumuzdan (CDN yedekli) sabit sürümle, numpy yüklenir, run/out/done mesajları', () => {
    expect(existsSync(W)).toBe(true)
    const s = readFileSync(W, 'utf8')
    expect(s).toContain("importScripts('/pyodide/loader.js')")
    expect(s).toContain("macxPyodide.load(['numpy'])")
    const cfg = JSON.parse(readFileSync(join(__dirname, '../../../pyodide.config.json'), 'utf8'))
    expect(JSON.stringify(cfg)).toMatch(/0\.26\.\d+/)
    for (const k of ["m.type !== 'run'", "type: 'out'", "type: 'done'", 'FS.writeFile', "globals.get('dict')", 'runPythonAsync']) expect(s).toContain(k)
  })
  it('matplotlib yalnız kod içe aktarınca yüklenir; şekiller PNG, yazılan dosyalar sayfaya gönderilir', () => {
    const s = readFileSync(W, 'utf8')
    for (const k of ["macxPyodide.loadPackages(py, ['matplotlib'])", "matplotlib.use('Agg')", '_plt.show = _mx_flush', "type: 'figure'", "type: 'files'", 'registerJsModule', 'FS.readFile']) expect(s).toContain(k)
    // içe aktarma denetimi: worker'daki düzenli ifade satır başındaki (girintili de olabilir) import'u yakalar, yorumu değil
    const m = /const usesMpl = \(code\) => (\/.+\/m)\.test\(code\)/.exec(s)
    expect(m).not.toBeNull()
    const re = new Function(`return ${m![1]}`)() as RegExp
    expect(re.test('import numpy as np\ntry:\n    import matplotlib.pyplot as plt\nexcept ImportError: pass')).toBe(true)
    expect(re.test('from matplotlib import pyplot')).toBe(true)
    expect(re.test('import numpy as np\n# import matplotlib yok\nprint(1)')).toBe(false)
  })
  it('kod metni ders panelindeki gibi: yorumlar dile göre, aynı sütunda', () => {
    const t = codeText([['import numpy as np'], ['x = 1', 'bir', 'one']], 'en')
    expect(t).toBe('import numpy as np\nx = 1' + ' '.repeat(15) + '# one\n')
    expect(codeText([['x = 1', 'bir', 'one']], 'tr')).toContain('# bir')
  })
  it('veri ve çalıştırma metinleri iki dilde dolu', () => {
    for (const k of ['dataTitle', 'dataDownload', 'dataSetsTitle', 'dataSetsLead', 'runTitle', 'run', 'stop', 'upload', 'uploaded', 'loadingPy', 'runTimeout', 'loadingMpl', 'figAlt', 'filesOut'] as const) {
      expect(ML_TEXT.tr[k].length, k).toBeGreaterThan(0); expect(ML_TEXT.en[k].length, k).toBeGreaterThan(0)
    }
    expect(Object.keys(ML_TEXT.en).sort()).toEqual(Object.keys(ML_TEXT.tr).sort())
  })
})
