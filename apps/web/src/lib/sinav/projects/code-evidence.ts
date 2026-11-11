import { cppLanguage } from '@codemirror/lang-cpp'

type Node = ReturnType<typeof cppLanguage.parser.parse>['topNode']
type Binding = { node: Node; name: string; value: Node | null; constant: boolean; volatile: boolean; integer: boolean; global: boolean }
type Call = { name: string; args: Node[] }
export type CodeEvidence = { analogA0: boolean; serial9600: boolean; volatileCounter: boolean; pulseTimeout: boolean }
const empty = (): CodeEvidence => ({ analogA0: false, serial9600: false, volatileCounter: false, pulseTimeout: false })
const children = (n: Node): Node[] => { const out: Node[] = []; for (let c = n.firstChild; c; c = c.nextSibling) out.push(c); return out }
const walk = (n: Node, visit: (n: Node) => void) => { visit(n); for (const c of children(n)) walk(c, visit) }
const unwrap = (n: Node): Node => {
  if (n.name === 'ParenthesizedExpression' || n.name === 'ConditionClause') {
    const c = children(n).filter((x) => x.name !== '(' && x.name !== ')')
    if (c.length === 1) return unwrap(c[0])
  }
  return n
}

/** Not a C++ interpreter. Four bounded checks, with no regex fallback on ambiguous syntax.
 * Roots: setup/loop, direct uniquely named helpers and attachInterrupt callbacks.
 * Unknown preprocessing arms, overloads, shadowed bindings and unsupported control flow
 * provide no evidence. Existing literal-sensitive predicates elsewhere are untouched.
 */
export function codeEvidence(source: string): CodeEvidence {
  const original = cppLanguage.parser.parse(source)
  const directives: Node[] = []
  const comments: Node[] = []
  walk(original.topNode, (n) => {
    if (n.name === 'PreprocDirective') directives.push(n)
    if (/^(?:Comment|LineComment|BlockComment)$/.test(n.name)) comments.push(n)
  })
  directives.sort((a, b) => a.from - b.from)
  const chars = source.split('')
  const mask = (from: number, to: number) => { for (let i = from; i < to; i++) if (chars[i] !== '\n') chars[i] = ' ' }
  // Remove parser-identified trivia without altering literals or joining adjacent tokens.
  for (const comment of comments) mask(comment.from, comment.to)
  const macros = new Set<string>()
  const frames: { parent: boolean; known: boolean; taken: boolean }[] = []
  let active = true, previous = 0
  for (const d of directives) {
    if (!active) mask(previous, d.from)
    const tokens = children(d)
    const directive = tokens[0]?.name
    const arg = chars.slice(tokens[0]?.to ?? d.from, d.to).join('').trim()
    if (directive === '#if' || directive === '#ifdef' || directive === '#ifndef') {
      const known = directive === '#if' && /^(?:0|1|false|true)$/.test(arg)
      const truth = arg === '1' || arg === 'true'
      frames.push({ parent: active, known, taken: known && truth })
      active = active && known && truth
    } else if (directive === '#else' || directive === '#elif') {
      const f = frames.at(-1)
      if (!f) return empty()
      const known = directive === '#else' || /^(?:0|1|false|true)$/.test(arg)
      const truth = directive === '#else' || arg === '1' || arg === 'true'
      active = f.parent && f.known && known && !f.taken && truth
      f.known &&= known
      f.taken ||= truth
    } else if (directive === '#endif') {
      const f = frames.pop()
      if (!f) return empty()
      active = f.parent
    } else if (directive === '#define' || directive === '#undef') {
      // Macros are deliberately not expanded. Conservatively reserve these names even in
      // conditional arms: an environment-defined condition might replace a builtin outside it.
      const name = arg.match(/^[A-Za-z_]\w*/)?.[0]
      if (name) macros.add(name)
    }
    mask(d.from, d.to)
    previous = d.to
  }
  if (!active) mask(previous, source.length)
  if (frames.length) return empty()
  source = chars.join('')
  const tree = cppLanguage.parser.parse(source)
  let invalid = false
  walk(tree.topNode, (n) => { if (n.type.isError) invalid = true })
  if (invalid) return empty()
  const text = (n: Node) => source.slice(n.from, n.to)
  const names = new Map<string, number>()
  const addName = (name: string) => names.set(name, (names.get(name) ?? 0) + 1)
  for (const name of macros) addName(name)
  const functions = new Map<string, Node>()
  const signatures = new Map<string, string>()
  const prototypes: { name: string; signature: string }[] = []
  const signature = (n: Node, d: Node) => source.slice(n.from, d.to).replace(/\s+/g, '')
  const bindings = new Map<string, Binding>()
  const identifier = (n: Node): Node | null => {
    if (n.name === 'Identifier') return n
    for (const c of children(n)) { const id = identifier(c); if (id) return id }
    return null
  }
  walk(tree.topNode, (n) => {
    if (n.name === 'FunctionDefinition') {
      const d = n.getChild('FunctionDeclarator'), body = n.getChild('CompoundStatement')
      const id = d?.getChild('Identifier')
      if (id && body && d) {
        addName(text(id)); functions.set(text(id), body)
        signatures.set(text(id), signature(n, d))
      }
    }
    if (n.name === 'ParameterDeclaration') {
      // The first child is a type. Any declared parameter can shadow a global.
      const id = children(n).slice(1).map(identifier).find(Boolean)
      if (id) addName(text(id))
    }
    if (n.name !== 'Declaration') return
    const cs = children(n)
    const integer = cs.some((c) => c.name === 'SizedTypeSpecifier' ||
      (c.name === 'PrimitiveType' && /^(?:int|short|long|char)$/.test(text(c))) ||
      (c.name === 'TypeIdentifier' && /^(?:byte|u?int(?:8|16|32|64)_t)$/.test(text(c))))
    for (const d of cs.filter((c) => /^(?:InitDeclarator|Identifier|PointerDeclarator|ArrayDeclarator|FunctionDeclarator|ReferenceDeclarator)$/.test(c.name))) {
      const id = identifier(d)
      if (!id) continue
      const name = text(id)
      if (d.name === 'FunctionDeclarator') {
        prototypes.push({ name, signature: signature(n, d) })
        continue
      }
      addName(name)
      const direct = d.name === 'Identifier' || (d.name === 'InitDeclarator' && d.firstChild?.name === 'Identifier')
      if (!direct) continue
      bindings.set(name, {
        node: n, name, value: d.name === 'InitDeclarator' ? children(d)[1] ?? null : null,
        constant: cs.some((c) => c.name === 'const' || c.name === 'constexpr'),
        volatile: cs.some((c) => c.name === 'volatile'), integer, global: n.parent?.name === 'Program',
      })
    }
  })
  // Matching forward declarations are not overloads or shadowing bindings.
  for (const declaration of prototypes) {
    if (signatures.get(declaration.name) !== declaration.signature) addName(declaration.name)
  }
  const unique = (name: string) => names.get(name) === 1 && !macros.has(name)
  const builtin = (name: string) => !names.has(name)
  const inScope = (b: Binding, use: Node) => {
    if (b.node.from >= use.from) return false
    if (b.global) return true
    const scope = b.node.parent
    return scope?.name === 'CompoundStatement' && scope.from < use.from && use.to < scope.to
  }
  const constant = (node: Node, seen = new Set<string>()): number | null => {
    const n = unwrap(node)
    if (n.name === 'Number') {
      const literal = /^(0[xX][\da-fA-F]+|0[bB][01]+|\d+)(?:[uUlL]*)$/.exec(text(n))?.[1]
      if (!literal) return null
      // C++ leading-zero integers are octal, unlike JavaScript's Number("014").
      const value = /^0\d/.test(literal)
        ? (/^0[0-7]+$/.test(literal) ? parseInt(literal, 8) : NaN)
        : Number(literal)
      return Number.isSafeInteger(value) ? value : null
    }
    if (n.name !== 'Identifier') return null
    const name = text(n)
    if (name === 'A0' && builtin(name)) return 14
    const b = bindings.get(name)
    if (!b?.constant || !b.integer || !b.value || !unique(name) || !inScope(b, n) || seen.has(name)) return null
    return constant(b.value, new Set([...seen, name]))
  }
  const truth = (node: Node): boolean | null => {
    const n = unwrap(node), cs = children(n)
    if (n.name === 'True') return true
    if (n.name === 'False') return false
    const number = constant(n)
    if (number !== null) return number !== 0
    if (n.name === 'UnaryExpression' && text(cs[0]) === '!') {
      const v = truth(cs[1]); return v === null ? null : !v
    }
    if (n.name === 'BinaryExpression' && cs.length === 3) {
      const op = text(cs[1]), l = constant(cs[0]), r = constant(cs[2])
      if (l !== null && r !== null) {
        if (op === '==') return l === r
        if (op === '!=') return l !== r
        if (op === '<') return l < r
        if (op === '>') return l > r
      }
      const left = truth(cs[0])
      if (op === '&&' && left === false) return false
      if (op === '||' && left === true) return true
    }
    return null
  }

  const calls: Call[] = []
  const mainUses = new Set<string>(), interruptCounters = new Set<string>()
  const visited = new Set<string>()
  type Role = 'main' | 'interrupt'
  const visitFunction = (name: string, role: Role) => {
    const key = `${role}/${name}`, body = functions.get(name)
    if (!body || !unique(name) || visited.has(key)) return
    visited.add(key)
    statement(body, role)
  }
  const expression = (n: Node, role: Role): void => {
    const cs = children(n)
    if (/^(?:String|Char|RawString|LambdaExpression|SizeofExpression|AlignofExpression|Comment|LineComment|BlockComment)$/.test(n.name)) return
    if (n.name === 'Identifier' && role === 'main') mainUses.add(text(n))
    if (n.name === 'BinaryExpression' && cs.length === 3) {
      expression(cs[0], role)
      const op = text(cs[1]), value = truth(cs[0])
      if ((op === '&&' && value === false) || (op === '||' && value === true)) return
      expression(cs[2], role); return
    }
    if (n.name === 'ConditionalExpression' && cs.length === 3) {
      expression(cs[0], role)
      const value = truth(cs[0])
      if (value !== false) expression(cs[1], role)
      if (value !== true) expression(cs[2], role)
      return
    }
    if (role === 'interrupt' && (n.name === 'UpdateExpression' || n.name === 'AssignmentExpression')) {
      const id = cs.find((c) => c.name === 'Identifier')
      const update = cs.find((c) => c.name === 'UpdateOp')
      if (id && update && /^(?:\+\+|--|\+=|-=)$/.test(text(update))) interruptCounters.add(text(id))
    }
    if (n.name === 'CallExpression') {
      const callee = unwrap(cs[0])
      const args = children(n.getChild('ArgumentList')!).filter((c) => !['(', ')', ',', 'LineComment', 'BlockComment'].includes(c.name))
      if (callee.name === 'Identifier') {
        const name = text(callee)
        if (builtin(name)) {
          calls.push({ name, args })
          if (name === 'attachInterrupt' && args.length === 3) {
            const callback = unwrap(args[1])
            if (callback.name === 'Identifier') visitFunction(text(callback), 'interrupt')
          }
        } else visitFunction(name, role)
      } else if (callee.name === 'FieldExpression') {
        const fields = children(callee)
        if (fields.length === 2 && fields[0].name === 'Identifier' && text(fields[0]) === 'Serial' && builtin('Serial') &&
          source.slice(fields[0].to, fields[1].from).trim() === '.') {
          calls.push({ name: `Serial.${text(fields[1])}`, args })
        }
      }
      for (const arg of args) expression(arg, role)
      return
    }
    for (const c of cs) expression(c, role)
  }
  // true means control cannot reach the next statement in this bounded model.
  const statement = (n: Node, role: Role): boolean => {
    const cs = children(n)
    if (n.name === 'CompoundStatement') {
      for (const c of cs) if (statement(c, role)) return true
    } else if (n.name === 'IfStatement') {
      const condition = n.getChild('ConditionClause')
      if (!condition) return true
      expression(condition, role)
      const branches = cs.filter((c) => c.from >= condition.to && c.name !== 'else' && c.name !== 'LineComment' && c.name !== 'BlockComment')
      const v = truth(condition)
      const a = v !== false && !!branches[0] && statement(branches[0], role)
      const b = v !== true && !!branches[1] && statement(branches[1], role)
      return v === true ? a : v === false ? b : a && b
    } else if (n.name === 'WhileStatement') {
      const condition = n.getChild('ConditionClause')
      if (!condition) return true
      expression(condition, role)
      const v = truth(condition)
      if (v !== false && n.lastChild) statement(n.lastChild, role)
      return v === true
    } else if (n.name === 'ReturnStatement' || n.name === 'ThrowStatement') {
      for (const c of cs) expression(c, role)
      return true
    } else if (n.name === 'Declaration' || n.name === 'ExpressionStatement') {
      expression(n, role)
    } else if (/^(?:ForStatement|ForRangeStatement|DoStatement|SwitchStatement|GotoStatement|BreakStatement|ContinueStatement|TryStatement)$/.test(n.name)) {
      // Do not infer reachability through unsupported control flow.
      return true
    }
    return false
  }
  visitFunction('setup', 'main')
  visitFunction('loop', 'main')
  const result = empty()
  result.analogA0 = calls.some((c) => c.name === 'analogRead' && c.args.length === 1 && constant(c.args[0]) === 14)
  result.serial9600 = calls.some((c) => c.name === 'Serial.begin' && c.args.length === 1 && constant(c.args[0]) === 9600) &&
    calls.some((c) => (c.name === 'Serial.print' || c.name === 'Serial.println') && c.args.length >= 1)
  result.pulseTimeout = calls.some((c) => c.name === 'pulseIn' && c.args.length === 3 &&
    unwrap(c.args[1]).name === 'Identifier' && text(unwrap(c.args[1])) === 'HIGH' && builtin('HIGH'))
  result.volatileCounter = [...bindings.values()].some((b) => b.global && b.volatile && b.integer && !b.constant && unique(b.name) &&
    mainUses.has(b.name) && interruptCounters.has(b.name))
  return result
}
