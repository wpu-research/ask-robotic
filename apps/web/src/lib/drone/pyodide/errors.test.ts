import { describe, expect, it } from 'vitest'
import { closestName, editDistance, friendlyPyError, userErrorLine } from './errors'

const tb = (line: number, last: string) => `Traceback (most recent call last):\n  File "<exec>", line ${line}, in <module>\n${last}`

describe('friendlyPyError', () => {
  it('NameError: en yakın API adını önerir', () => {
    const e = friendlyPyError(tb(3, "NameError: name 'takeof' is not defined"), 'tr')!
    expect(e.line).toBe(3)
    expect(e.message).toBe('Satır 3: `takeof` yok. `takeoff` mu demek istedin?')
  })
  it('NameError: harf değişimi ve büyük harf', () => {
    expect(friendlyPyError(tb(2, "NameError: name 'Land' is not defined"), 'tr')!.message).toContain('`land` mu')
    expect(friendlyPyError(tb(2, "NameError: name 'gtoo' is not defined"), 'tr')!.message).toContain('`goto` mu')
  })
  it('NameError: yakın ad yoksa genel açıklama', () => {
    const e = friendlyPyError(tb(5, "NameError: name 'zzzzzzzz' is not defined"), 'tr')!
    expect(e.message).toContain('tanımlı değil')
    expect(e.message).not.toContain('mu demek')
  })
  it('AttributeError: modül özniteliği', () => {
    const e = friendlyPyError(tb(4, "AttributeError: module 'macx_drone' has no attribute 'takeof'"), 'tr')!
    expect(e.message).toBe('Satır 4: `takeof` yok. `takeoff` mu demek istedin?')
  })
  it('SyntaxError ve IndentationError Türkçe', () => {
    const s = friendlyPyError('Traceback (most recent call last):\n  File "<exec>", line 6\n    takeoff(1.0\n           ^\nSyntaxError: \'(\' was never closed', 'tr')!
    expect(s.line).toBe(6)
    expect(s.message).toContain('kapatılmamış')
    const c = friendlyPyError('  File "<exec>", line 2\n    if x\n        ^\nSyntaxError: expected \':\'', 'tr')!
    expect(c.message).toContain('iki nokta')
    const i = friendlyPyError('  File "<exec>", line 3\n    land()\n    ^\nIndentationError: expected an indented block after \'if\' statement on line 2', 'tr')!
    expect(i.message).toContain('girintili')
    expect(friendlyPyError('  File "<exec>", line 3\nIndentationError: unexpected indent', 'tr')!.message).toContain('girintili')
  })
  it('en içteki kullanıcı çerçevesinin satırı', () => {
    expect(userErrorLine('File "<exec>", line 9, in <module>\nFile "<exec>", line 3, in f\nFile "/home/pyodide/macx_drone.py", line 20\nX')).toBe(3)
  })
  it('DroneError: dile göre yarısı', () => {
    const raw = tb(2, 'DroneError: goto() bu görevde yasak: kendi kodunla çöz / goto() is disabled in this task: solve it with your own code')
    expect(friendlyPyError(raw, 'tr')!.message).toBe('Satır 2: goto() bu görevde yasak: kendi kodunla çöz')
    expect(friendlyPyError(raw, 'en')!.message).toContain('disabled')
  })
  it('hata yoksa null; yardımcılar', () => {
    expect(friendlyPyError(null, 'tr')).toBeNull()
    expect(editDistance('ab', 'ba')).toBe(1)
    expect(closestName('takeoff')).toBeNull()
  })
})
