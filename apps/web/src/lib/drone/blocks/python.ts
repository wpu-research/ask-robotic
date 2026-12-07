// Blok programı (Blockly JSON) → macx_drone Python kodu. Saf TypeScript: Blockly ve Pyodide olmadan çalışır, testlenebilir.
// Üretilen kod, kod laboratuvarındaki Python ile aynı API'yi kullanır (import macx_drone as drone) ve aynı hattan çalışır.
// Seviye 1 API'si yeterlidir (takeoff, goto, land, position, wait); yön/göreli hareket küçük bir yardımcı fonksiyonla yapılır.
import type { BlockJson, Lang, ProgramState } from './types'

const PY_KEYWORDS = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'])
const RESERVED = new Set(['drone', 'math', 'print', 'range', 'yon', 'heading', 'git', 'move', 'ileri', 'sag', 'yukari', 'forward', 'right', 'up', 'i'])

/** Blockly değişken adını geçerli, çakışmasız bir Python adına çevirir. */
export function pyName(raw: string, taken: Set<string>): string {
  const tr: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' }
  let n = raw.replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => tr[c]).replace(/[^A-Za-z0-9_]/g, '_')
  if (!n || /^[0-9]/.test(n)) n = `d_${n}`
  if (PY_KEYWORDS.has(n) || RESERVED.has(n)) n = `${n}_`
  let k = n, j = 2
  while (taken.has(k)) k = `${n}${j++}`
  taken.add(k)
  return k
}

const NUM = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const numLit = (v: unknown) => {
  const n = NUM(v)
  return Object.is(n, -0) ? '0' : String(n)
}

const OPS: Record<string, [string, number]> = { ADD: ['+', 6], MINUS: ['-', 6], MULTIPLY: ['*', 7], DIVIDE: ['/', 7], POWER: ['**', 9] }
const CMP: Record<string, string> = { EQ: '==', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' }


export interface Generated { code: string; usesMove: boolean; warnings: string[] }

export function generatePython(state: ProgramState | null | undefined, lang: Lang = 'tr'): Generated {
  const en = lang === 'en'
  const warnings: string[] = []
  const names = new Map<string, string>()
  const taken = new Set<string>()
  for (const v of state?.variables ?? []) names.set(v.id, pyName(v.name, taken))
  const varName = (f: unknown) => {
    const id = typeof f === 'object' && f !== null ? (f as { id?: string }).id : typeof f === 'string' ? f : undefined
    if (id && names.has(id)) return names.get(id)!
    return pyName(id ?? 'degisken', taken)
  }
  let usesMove = false, usesTurn = false

  const val = (b: BlockJson | undefined, name: string): string => {
    const inp = b?.inputs?.[name]
    const c = inp?.block ?? inp?.shadow
    return c ? expr(c).code : ''
  }
  const num = (b: BlockJson, name: string) => val(b, name) || '0'
  const bool = (b: BlockJson, name: string) => val(b, name) || 'False'
  const paren = (e: { code: string; prec: number }, min: number) => (e.prec < min ? `(${e.code})` : e.code)

  function expr(b: BlockJson): { code: string; prec: number } {
    switch (b.type) {
      case 'math_number': return { code: numLit(b.fields?.NUM), prec: 10 }
      case 'text': return { code: JSON.stringify(String(b.fields?.TEXT ?? '')), prec: 10 }
      case 'variables_get': return { code: varName(b.fields?.VAR), prec: 10 }
      case 'drone_altitude': return { code: 'drone.position()[2]', prec: 10 }
      case 'drone_position': return { code: `drone.position()[${b.fields?.AXIS === 'Y' ? 1 : 0}]`, prec: 10 }
      case 'math_arithmetic': {
        const [op, prec] = OPS[String(b.fields?.OP)] ?? OPS.ADD
        const a = expr(b.inputs?.A?.block ?? b.inputs?.A?.shadow ?? { type: 'math_number', fields: { NUM: 0 } })
        const c = expr(b.inputs?.B?.block ?? b.inputs?.B?.shadow ?? { type: 'math_number', fields: { NUM: 0 } })
        return { code: `${paren(a, prec)} ${op} ${paren(c, prec + 1)}`, prec }
      }
      case 'logic_compare': {
        const a = expr(b.inputs?.A?.block ?? b.inputs?.A?.shadow ?? { type: 'math_number', fields: { NUM: 0 } })
        const c = expr(b.inputs?.B?.block ?? b.inputs?.B?.shadow ?? { type: 'math_number', fields: { NUM: 0 } })
        return { code: `${paren(a, 5)} ${CMP[String(b.fields?.OP)] ?? '=='} ${paren(c, 5)}`, prec: 4 }
      }
      case 'logic_operation': {
        const op = b.fields?.OP === 'OR' ? 'or' : 'and'
        const a = val(b, 'A') || 'False', c = val(b, 'B') || 'False'
        return { code: `${a} ${op} ${c}`, prec: op === 'or' ? 1 : 2 }
      }
      case 'logic_negate': return { code: `not ${val(b, 'BOOL') || 'False'}`, prec: 3 }
      case 'logic_boolean': return { code: b.fields?.BOOL === 'FALSE' ? 'False' : 'True', prec: 10 }
      default: warnings.push(`? ${b.type}`); return { code: '0', prec: 10 }
    }
  }

  const ind = (n: number) => '    '.repeat(n)
  function stack(first: BlockJson | undefined, depth: number, out: string[]) {
    const start = out.length
    for (let b: BlockJson | undefined = first; b; b = b.next?.block) stmt(b, depth, out)
    if (out.length === start) out.push(`${ind(depth)}pass`)
  }
  const move = (b: BlockJson, f: string, out: string[], depth: number) => { usesMove = true; out.push(`${ind(depth)}${en ? 'move' : 'git'}(${f})`) }

  function stmt(b: BlockJson, d: number, out: string[]) {
    const p = ind(d)
    switch (b.type) {
      case 'drone_takeoff': out.push(`${p}drone.takeoff(${num(b, 'M')})`); break
      case 'drone_land': out.push(`${p}drone.land()`); break
      case 'drone_forward': move(b, `${num(b, 'M')}, 0, 0`, out, d); break
      case 'drone_back': move(b, `${neg(b, 'M')}, 0, 0`, out, d); break
      case 'drone_right': move(b, `0, ${num(b, 'M')}, 0`, out, d); break
      case 'drone_left': move(b, `0, ${neg(b, 'M')}, 0`, out, d); break
      case 'drone_up': move(b, `0, 0, ${num(b, 'M')}`, out, d); break
      case 'drone_down': move(b, `0, 0, ${neg(b, 'M')}`, out, d); break
      case 'drone_turn': {
        usesTurn = true
        const v = num(b, 'DEG')
        const y = en ? 'heading' : 'yon'
        out.push(`${p}${y} = ${y} ${b.fields?.DIR === 'LEFT' ? '-' : '+'} ${paren({ code: v, prec: exprPrec(b, 'DEG') }, 7)}`)
        out.push(`${p}drone.turn_to(${y})`) // gövde gerçekten döner (yaw); git() bakış yönüne göre gider
        break
      }
      case 'drone_wait': out.push(`${p}drone.wait(${num(b, 'S')})`); break
      case 'text_print': out.push(`${p}print(${val(b, 'TEXT') || '""'})`); break
      case 'variables_set': out.push(`${p}${varName(b.fields?.VAR)} = ${num(b, 'VALUE')}`); break
      case 'math_change': out.push(`${p}${varName(b.fields?.VAR)} += ${num(b, 'DELTA')}`); break
      case 'controls_repeat_ext': {
        out.push(`${p}for i in range(int(${num(b, 'TIMES')})):`)
        stack(b.inputs?.DO?.block, d + 1, out)
        break
      }
      case 'controls_whileUntil': {
        const c = bool(b, 'BOOL')
        out.push(`${p}while ${b.fields?.MODE === 'UNTIL' ? `not (${c})` : c}:`)
        stack(b.inputs?.DO?.block, d + 1, out)
        break
      }
      case 'controls_if': {
        const n = b.extraState?.elseIfCount ?? 0
        for (let k = 0; k <= n; k++) {
          out.push(`${p}${k === 0 ? 'if' : 'elif'} ${bool(b, `IF${k}`)}:`)
          stack(b.inputs?.[`DO${k}`]?.block, d + 1, out)
        }
        if (b.extraState?.hasElse) { out.push(`${p}else:`); stack(b.inputs?.ELSE?.block, d + 1, out) }
        break
      }
      default: warnings.push(`? ${b.type}`); out.push(`${p}# ? ${b.type}`)
    }
  }
  const neg = (b: BlockJson, name: string) => {
    const inp = b.inputs?.[name]
    const c = inp?.block ?? inp?.shadow
    if (!c) return '0'
    if (c.type === 'math_number') return numLit(-NUM(c.fields?.NUM))
    const e = expr(c)
    return `-${paren(e, 8)}`
  }
  const exprPrec = (b: BlockJson, name: string) => {
    const inp = b.inputs?.[name]
    const c = inp?.block ?? inp?.shadow
    return c ? expr(c).prec : 10
  }

  // Üst düzey yığınlar: yukarıdan aşağıya (sonra soldan sağa). Yalnız deyim blokları ile başlayanlar program sayılır.
  const tops = [...(state?.blocks?.blocks ?? [])].sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0))
  const body: string[] = []
  for (const t of tops) for (let b: BlockJson | undefined = t; b; b = b.next?.block) {
    if (['math_number', 'text', 'variables_get', 'drone_altitude', 'drone_position', 'math_arithmetic', 'logic_compare', 'logic_operation', 'logic_negate', 'logic_boolean'].includes(b.type)) break
    stmt(b, 0, body)
  }

  const head: string[] = ['import macx_drone as drone']
  const turnVar = en ? 'heading' : 'yon'
  if (usesMove) {
    head.push('import math', '')
    head.push(en ? `${turnVar} = 0  # heading in degrees: 0 = north, 90 = east` : `${turnVar} = 0  # bakış yönü (derece): 0 = kuzey, 90 = doğu`, '')
    head.push(
      en ? 'def move(forward, right, up):' : 'def git(ileri, sag, yukari):',
      en ? '    """Moves the drone relative to its heading (metres)."""' : '    """Drone\'u bakış yönüne göre kaydırır (metre)."""',
      '    x, y, z = drone.position()',
      `    r = math.radians(${turnVar})`,
      en ? '    drone.goto(x + forward * math.sin(r) + right * math.cos(r),' : '    drone.goto(x + ileri * math.sin(r) + sag * math.cos(r),',
      en ? '               y + forward * math.cos(r) - right * math.sin(r),' : '               y + ileri * math.cos(r) - sag * math.sin(r),',
      en ? '               max(0.0, z + up))' : '               max(0.0, z + yukari))',
    )
  } else if (usesTurn) {
    head.push('', en ? `${turnVar} = 0  # heading in degrees: 0 = north, 90 = east` : `${turnVar} = 0  # bakış yönü (derece): 0 = kuzey, 90 = doğu`)
  }
  if (!body.length) body.push(en ? '# Drag blocks to the workspace.' : '# Blokları çalışma alanına sürükle.')
  return { code: [...head, '', ...body].join('\n') + '\n', usesMove, warnings }
}
