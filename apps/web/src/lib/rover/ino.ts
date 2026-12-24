// Rover blok programını gerçek Arduino Uno'ya yüklenebilir .ino (C++) koduna çevirir. Saf TypeScript.
// Davranış benzetimdeki gibidir (robot-ops.ts); gerçek dünyada süre/eşik değerleri kalibrasyon ister.
// Yalnız kullanılan bloklara ait kütüphane, pin ayarı ve yardımcı fonksiyon yazılır. Bağlı olmayan pin için
// sabit yazılmaz; o işi yapan fonksiyon boş (güvenli) üretilir ve uyarı eklenir, yani kod yine derlenir.
import { BLOCK_BY_TYPE } from '../mikro/blocks'
import { ident } from '../mikro/codegen'
import { NOTE_FREQ } from '../mikro/music'
import { fieldVarName, topBlocks, variableNames, walkWorkspace } from '../mikro/program'
import type { MikroProject, PBlock } from '../mikro/types'
import { PIN_ROLES, type PinRole, type RoverPins } from './contract'

export const DEFAULT_PINS: RoverPins = {
  ENA: 'D5', ENB: 'D6', IN1: 'D7', IN2: 'D8', IN3: 'D4', IN4: 'D2', TRIG: 'D12', ECHO: 'D11', SERVO: 'D9',
  LINE_L: 'A0', LINE_R: 'A1', LDR_L: 'A2', LDR_R: 'A3', SDA: 'A4', SCL: 'A5', BUMPER: 'D3', BUZZER: 'D10', LED: 'D13',
}

// ifade: c = kod, p = öncelik (küçük = sıkı bağlanır), s = metin değeri, renk = "zemin rengi" bloğu
interface Expr { c: string; p: number; s?: boolean; renk?: boolean }
const ATOM = 0, UNARY = 2, MUL = 3, ADD = 4, REL = 5, EQ = 6, AND = 7, OR = 8, TERN = 9
const wrap = (e: Expr, max: number) => (e.p > max ? `(${e.c})` : e.c)
/** Sağ operand: eşit önceliklide de parantez (a - (b - c)). */
const wrapStrict = (e: Expr, max: number) => (e.p >= max && e.p !== ATOM ? `(${e.c})` : e.c)
const atom = (c: string): Expr => ({ c, p: ATOM })

// C++/Arduino ayrılmış adları ve bu dosyanın kendi adları: kullanıcı adı bunlarla çakışırsa sonuna _ eklenir.
const RESERVED = new Set(`alignas alignof and and_eq asm auto bitand bitor bool break case catch char char16_t char32_t class compl const constexpr const_cast continue decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while xor xor_eq
setup loop main Serial Wire Servo String byte word boolean HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN PI HALF_PI TWO_PI DEG_TO_RAD RAD_TO_DEG NULL EOF F PROGMEM
pinMode digitalWrite digitalRead analogRead analogWrite analogReference delay delayMicroseconds millis micros pulseIn tone noTone shiftIn shiftOut attachInterrupt detachInterrupt interrupts noInterrupts random randomSeed map min max abs constrain round radians degrees sq yield bit lowByte highByte bitRead bitWrite bitSet bitClear
sin cos tan asin acos atan atan2 sqrt pow exp log log10 fabs fmod ceil floor exit div time signbit isnan isinf isfinite y0 y1 yn j0 j1 jn gamma trunc cbrt hypot square
A0 A1 A2 A3 A4 A5 A6 A7 SDA SCL SS MOSI MISO SCK
ENA ENB IN1 IN2 IN3 IN4 TRIG ECHO SERVO LINE_L LINE_R BUMPER LDR_L LDR_R BUZZER LED
motorlar motorSur dur git don bekle mesafeCm servoBak cizgide tampon isik bip zeminRengi zeminRengiAdi yansima rastgele asalMi
surusHizi yonAcisi donusHizi DURMA_PAYI_SN sonOlcum gyroSapma gyroHazir renkHazir servoMotor servoAci yonGuncelle gyroBaslat renkBaslat i2cYaz i2cOku SOL SAG TAM_HIZ_CM_SN TEKER_ARASI_CM RENK_SIYAH RENK_BEYAZ RENK_KIRMIZI RENK_YESIL RENK_MAVI RENK_SARI`.split(/\s+/))

const RENK: Record<string, string> = { siyah: 'RENK_SIYAH', beyaz: 'RENK_BEYAZ', kirmizi: 'RENK_KIRMIZI', yesil: 'RENK_YESIL', mavi: 'RENK_MAVI', sari: 'RENK_SARI' }
const RENK_ADI: Record<string, string> = { siyah: 'RENK_SIYAH', beyaz: 'RENK_BEYAZ', 'kırmızı': 'RENK_KIRMIZI', 'yeşil': 'RENK_YESIL', mavi: 'RENK_MAVI', 'sarı': 'RENK_SARI' }
const PWM_PINS = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11'])

/** 'D5' → '5', 'A0' → 'A0'; geçersiz ad → null. */
function pinValue(v: string | null): string | null {
  if (!v) return null
  const d = /^D([0-9]|1[0-3])$/.exec(v)
  if (d) return d[1]
  return /^A[0-5]$/.test(v) ? v : null
}

const cstr = (s: string) => JSON.stringify(s)
const oneLine = (s: string) => s.replace(/[\r\n\\]+/g, ' ').trim()

class Gen {
  readonly warnings: string[] = []
  /** Kullanılan yardımcılar. */
  readonly need = new Set<string>()
  readonly usedPins = new Set<PinRole>()
  private readonly names: Map<string, string>
  private readonly cnames = new Map<string, string>()
  private readonly taken = new Set<string>()
  readonly vars = new Set<string>()
  private readonly fns = new Map<string, string>()
  private loopDepth = 0
  inFn: 'void' | 'float' | null = null

  constructor(readonly project: MikroProject, readonly pins: RoverPins) {
    this.names = variableNames(project.workspace)
  }

  warn(msg: string) { if (!this.warnings.includes(msg)) this.warnings.push(msg) }

  private unique(name: string): string {
    let base = ident(name, 'js')
    if (RESERVED.has(base) || /^_[A-Z_]|^_t\d+$/.test(base)) base += '_'
    let s = base
    for (let i = 2; this.taken.has(s); i++) s = `${base}_${i}`
    this.taken.add(s)
    return s
  }
  cname(name: string): string {
    let c = this.cnames.get(name)
    if (!c) { c = this.unique(name); this.cnames.set(name, c) }
    return c
  }
  fname(name: string): string {
    let c = this.fns.get(name)
    if (!c) { c = this.unique(name); this.fns.set(name, c) }
    return c
  }
  private varName(b: PBlock): string {
    const c = this.cname(fieldVarName(b, this.names, 'VAR'))
    this.vars.add(c)
    return c
  }

  /** Pin bağlı mı? Değilse uyarır. */
  has(role: PinRole, what: string): boolean {
    if (pinValue(this.pins[role])) { this.usedPins.add(role); return true }
    this.warn(`${role} pini bağlı değil: ${what} çalışmaz.`)
    return false
  }
  missing(role: PinRole): string { return `  // UYARI: ${role} pini bağlı değil.` }

  // ---------- ifadeler ----------
  private raw(b: PBlock, name: string): Expr {
    const inp = b.inputs?.[name]
    const blk = inp?.block && !inp.block.disabled ? inp.block : inp?.shadow
    return blk ? this.expr(blk) : atom('0')
  }
  /** Sayı bağlamında girdi: metin gelirse 0 yazar ve uyarır. */
  num(b: PBlock, name: string): Expr {
    const e = this.raw(b, name)
    if (e.renk) return atom('zeminRengi()')
    if (e.s) { this.warn('Metin değeri sayı yerinde kullanılamaz; 0 yazıldı.'); return atom('0') }
    return e
  }
  private text(b: PBlock, name: string): Expr {
    const e = this.raw(b, name)
    return e.renk ? { c: 'zeminRengiAdi()', p: ATOM, s: true } : e
  }
  private literal(n: unknown): Expr {
    const x = Number(n)
    const s = Number.isFinite(x) ? String(x) : '0'
    return { c: s, p: x < 0 ? UNARY : ATOM }
  }
  private bin(b: PBlock, op: string, p: number): Expr {
    return { c: `${wrap(this.num(b, 'A'), p)} ${op} ${wrapStrict(this.num(b, 'B'), p)}`, p }
  }

  private compare(b: PBlock): Expr {
    const ops: Record<string, string> = { EQ: '==', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' }
    const key = String(b.fields?.OP ?? 'EQ')
    const op = ops[key] ?? '=='
    const p = key === 'EQ' || key === 'NEQ' ? EQ : REL
    const x = this.raw(b, 'A'), y = this.raw(b, 'B')
    if (x.renk || y.renk || x.s || y.s) {
      const other = x.renk ? y : x
      if ((x.renk || y.renk) && other.s && p === EQ) {
        const code = RENK_ADI[other.c.replace(/^"|"$/g, '')]
        if (code) return { c: `zeminRengi() ${op} ${code}`, p }
      }
      if (x.renk && y.renk) return { c: `zeminRengi() ${op} zeminRengi()`, p }
      if (x.s && y.s && !x.renk && !y.renk) return { c: `strcmp(${x.c}, ${y.c}) ${op} 0`, p }
      this.warn('Metin karşılaştırması desteklenmiyor; "yanlış" yazıldı.')
      return atom('false')
    }
    return { c: `${wrap(x, p)} ${op} ${wrapStrict(y, p)}`, p }
  }

  expr(b: PBlock): Expr {
    switch (b.type) {
      case 'math_number': return this.literal(b.fields?.NUM)
      case 'text': return { c: cstr(String(b.fields?.TEXT ?? '')), p: ATOM, s: true }
      case 'logic_boolean': return atom(b.fields?.BOOL === 'TRUE' ? 'true' : 'false')
      case 'logic_compare': return this.compare(b)
      case 'logic_operation': {
        const or = b.fields?.OP === 'OR'
        return this.bin(b, or ? '||' : '&&', or ? OR : AND)
      }
      case 'logic_negate': return { c: `!${wrap(this.num(b, 'BOOL'), UNARY - 1)}`, p: UNARY }
      case 'logic_ternary': return { c: `${wrap(this.num(b, 'IF'), OR)} ? ${wrap(this.num(b, 'THEN'), OR)} : ${wrap(this.num(b, 'ELSE'), OR)}`, p: TERN }
      case 'math_arithmetic': {
        const op = String(b.fields?.OP ?? 'ADD')
        if (op === 'POWER') return atom(`pow(${this.num(b, 'A').c}, ${this.num(b, 'B').c})`)
        // bölme her zaman ondalıklı (C++'ta 1/2 = 0 olmasın)
        if (op === 'DIVIDE') return { c: `(float)${wrap(this.num(b, 'A'), ATOM)} / ${wrapStrict(this.num(b, 'B'), MUL)}`, p: MUL }
        const map: Record<string, [string, number]> = { ADD: ['+', ADD], MINUS: ['-', ADD], MULTIPLY: ['*', MUL] }
        const [s, p] = map[op] ?? map.ADD
        return this.bin(b, s, p)
      }
      case 'math_modulo': return atom(`fmod(${this.num(b, 'DIVIDEND').c}, ${this.num(b, 'DIVISOR').c})`)
      case 'math_single': {
        const x = this.num(b, 'NUM')
        const op = String(b.fields?.OP ?? 'ABS')
        if (op === 'NEG') return { c: `-${wrap(x, ATOM)}`, p: UNARY }
        if (op === 'POW10') return atom(`pow(10, ${x.c})`)
        const fn: Record<string, string> = { ROOT: 'sqrt', ABS: 'fabs', LN: 'log', LOG10: 'log10', EXP: 'exp' }
        return atom(`${fn[op] ?? 'fabs'}(${x.c})`)
      }
      case 'math_round': {
        const op = String(b.fields?.OP ?? 'ROUND')
        return atom(`${op === 'ROUNDUP' ? 'ceil' : op === 'ROUNDDOWN' ? 'floor' : 'round'}(${this.num(b, 'NUM').c})`)
      }
      case 'math_constrain': return atom(`constrain(${this.num(b, 'VALUE').c}, ${this.num(b, 'LOW').c}, ${this.num(b, 'HIGH').c})`)
      case 'math_random_int':
        this.need.add('rastgele')
        return atom(`rastgele(${this.num(b, 'FROM').c}, ${this.num(b, 'TO').c})`)
      case 'math_number_property': {
        const x = this.num(b, 'NUMBER_TO_CHECK')
        switch (String(b.fields?.PROPERTY ?? 'EVEN')) {
          case 'EVEN': return { c: `fmod(${x.c}, 2) == 0`, p: EQ }
          case 'ODD': return { c: `fabs(fmod(${x.c}, 2)) == 1`, p: EQ }
          case 'WHOLE': return { c: `fmod(${x.c}, 1) == 0`, p: EQ }
          case 'POSITIVE': return { c: `${wrap(x, REL)} > 0`, p: REL }
          case 'NEGATIVE': return { c: `${wrap(x, REL)} < 0`, p: REL }
          case 'PRIME': this.need.add('asalMi'); return atom(`asalMi(${x.c})`)
          default: return { c: `fmod(${x.c}, ${this.num(b, 'DIVISOR').c}) == 0`, p: EQ }
        }
      }
      case 'variables_get': return atom(this.varName(b))
      case 'procedures_callreturn': return atom(this.callCode(b))
      case 'rb_distance': this.need.add('mesafeCm'); return atom('mesafeCm()')
      case 'rb_line': this.need.add('cizgide'); return atom(`cizgide(${b.fields?.SIDE === 'right' ? 'SAG' : 'SOL'})`)
      case 'rb_pressed': this.need.add('tampon'); return atom('tampon()')
      case 'rb_ldr': this.need.add('isik'); return atom(`isik(${b.fields?.SIDE === 'right' ? 'SAG' : 'SOL'})`)
      case 'rb_color_is': this.need.add('zeminRengi'); return { c: `zeminRengi() == ${RENK[String(b.fields?.C ?? '')] ?? 'RENK_KIRMIZI'}`, p: EQ }
      case 'rb_color': this.need.add('zeminRengi'); this.need.add('zeminRengiAdi'); return { c: 'zeminRengiAdi()', p: ATOM, s: true, renk: true }
      case 'rb_reflect': this.need.add('yansima'); return atom('yansima()')
      case 'rb_heading': this.need.add('gyro'); return atom('round(yonGuncelle())')
      default:
        this.need.add(`yok:${b.type}`)
        this.warn(`Desteklenmeyen blok: ${b.type} (0 yazıldı).`)
        return atom(`0 /* desteklenmeyen blok: ${b.type.replace(/[^\w]/g, '')} */`)
    }
  }

  private callCode(b: PBlock): string {
    const name = String((b.extraState as { name?: string } | undefined)?.name ?? b.fields?.NAME ?? '')
    const args: string[] = []
    for (let i = 0; b.inputs?.[`ARG${i}`]; i++) args.push(this.num(b, `ARG${i}`).c)
    return `${this.fname(name)}(${args.join(', ')})`
  }

  // ---------- deyimler ----------
  chain(first: PBlock | undefined, d: number): string[] {
    const out: string[] = []
    for (let b = first; b; b = b.next?.block) if (!b.disabled) out.push(...this.stmt(b, d))
    return out
  }

  private stmt(b: PBlock, d: number): string[] {
    const I = '  '.repeat(d)
    const one = (s: string) => [`${I}${s}`]
    const block = (head: string, body: PBlock | undefined) => [`${I}${head} {`, ...this.chain(body, d + 1), `${I}}`]
    switch (b.type) {
      case 'controls_if': {
        const out: string[] = []
        for (let i = 0; b.inputs?.[`IF${i}`] || b.inputs?.[`DO${i}`]; i++) {
          const c = this.num(b, `IF${i}`).c
          out.push(i === 0 ? `${I}if (${c}) {` : `${I}} else if (${c}) {`, ...this.chain(b.inputs?.[`DO${i}`]?.block, d + 1))
        }
        if (!out.length) out.push(`${I}if (false) {`)
        if (b.inputs?.ELSE) out.push(`${I}} else {`, ...this.chain(b.inputs.ELSE.block, d + 1))
        out.push(`${I}}`)
        return out
      }
      case 'controls_repeat_ext': {
        const n = this.num(b, 'TIMES')
        const i = `_t${++this.loopDepth}`
        const out = block(`for (long ${i} = 0; ${i} < ${wrapStrict(n, REL)}; ${i}++)`, b.inputs?.DO?.block)
        this.loopDepth--
        return out
      }
      case 'controls_whileUntil': {
        const c = this.num(b, 'BOOL')
        const cond = b.fields?.MODE === 'UNTIL' ? `!${wrap(c, UNARY - 1)}` : c.c
        return block(`while (${cond})`, b.inputs?.DO?.block)
      }
      case 'controls_for': {
        const v = this.varName(b)
        const from = this.num(b, 'FROM'), to = this.num(b, 'TO'), by = this.num(b, 'BY')
        const desc = Number(from.c) > Number(to.c)
        return block(`for (${v} = ${from.c}; ${v} ${desc ? '>=' : '<='} ${wrapStrict(to, REL)}; ${v} ${desc ? '-=' : '+='} ${by.c})`, b.inputs?.DO?.block)
      }
      case 'controls_flow_statements': return one(b.fields?.FLOW === 'CONTINUE' ? 'continue;' : 'break;')
      case 'variables_set': return one(`${this.varName(b)} = ${this.num(b, 'VALUE').c};`)
      case 'math_change': return one(`${this.varName(b)} += ${this.num(b, 'DELTA').c};`)
      case 'procedures_callnoreturn': return one(`${this.callCode(b)};`)
      case 'procedures_ifreturn': {
        const c = this.num(b, 'CONDITION').c
        const ret = this.inFn === 'float' ? ` ${this.num(b, 'VALUE').c}` : ''
        return one(`if (${c}) return${ret};`)
      }
      case 'rb_move': {
        this.need.add('git')
        const x = this.num(b, 'CM').c
        const lit = /^-?\d+(\.\d+)?$/.test(x) ? String(Math.abs(Number(x))) : null
        const back = b.fields?.DIR === 'back'
        return one(`git(${back ? '-' : ''}${lit ?? `fabs(${x})`});`)
      }
      case 'rb_turn': {
        this.need.add('don')
        const x = this.num(b, 'DEG').c
        const lit = /^-?\d+(\.\d+)?$/.test(x) ? String(Math.abs(Number(x))) : null
        const right = b.fields?.DIR === 'right'
        return one(`don(${right ? '-' : ''}${lit ?? `fabs(${x})`});`)
      }
      case 'rb_motors': this.need.add('motorlar'); return one(`motorlar(${this.num(b, 'L').c}, ${this.num(b, 'R').c});`)
      case 'rb_stop': this.need.add('dur'); return one('dur();')
      case 'rb_speed': this.need.add('hiz'); return one(`surusHizi = constrain(round(${this.num(b, 'P').c}), 10, 100);`)
      case 'rb_reset': this.need.add('gyro'); return one('yonGuncelle(); yonAcisi = 0;  // dönüş açısını sıfırla (motorlarda enkoder yok)')
      case 'rb_servo': this.need.add('servoBak'); return one(`servoBak(${this.num(b, 'DEG').c});`)
      case 'rb_beep': this.need.add('bip'); return one(`bip(${this.num(b, 'MS').c});`)
      case 'rb_lights': {
        const color = String(b.fields?.COLOR ?? 'yesil')
        if (!this.has('LED', 'ışık bloğu')) return [`${I}// UYARI: LED pini bağlı değil (ışıkları ${color.replace(/[^\w]/g, '')} yap).`]
        return one(`digitalWrite(LED, ${color === 'kapali' ? 'LOW' : 'HIGH'});  // tek LED: renk seçilemez`)
      }
      case 'mk_pause': this.need.add('bekleme'); return one(`bekle(${this.num(b, 'MS').c});`)
      case 'mk_show_number': this.need.add('serial'); return one(`Serial.println(${this.text(b, 'VALUE').c});`)
      case 'mk_show_text': case 'mk_serial': this.need.add('serial'); return one(`Serial.println(${this.text(b, 'TEXT').c});`)
      case 'mk_play_note': {
        this.need.add('bekleme')
        const ms = Math.round(500 * (Number(b.fields?.BEATS) || 1)) // 120 vuruş/dk
        if (!this.has('BUZZER', 'nota bloğu')) return [this.missing('BUZZER').replace(/^ {2}/, I), `${I}bekle(${ms});`]
        return one(`tone(BUZZER, ${NOTE_FREQ[String(b.fields?.NOTE)] ?? 262}, ${ms}); bekle(${ms});`)
      }
      default: {
        if (b.type.startsWith('procedures_def') || BLOCK_BY_TYPE[b.type]?.kind === 'hat') return []
        const t = b.type.replace(/[^\w]/g, '')
        this.warn(`Desteklenmeyen blok: ${b.type} (atlandı).`)
        return one(`// desteklenmeyen blok: ${t}`)
      }
    }
  }
}

/** Kullanılan yardımcıların bağımlılıklarını ekler. */
function expand(need: Set<string>) {
  if (need.has('don')) { need.add('motorlar'); need.add('dur'); need.add('gyro'); need.add('hiz') }
  if (need.has('git')) { need.add('motorlar'); need.add('dur'); need.add('hiz'); need.add('bekleme') }
  if (need.has('dur')) need.add('motorlar')
  if (need.has('mesafeCm') || need.has('servoBak') || need.has('bip')) need.add('bekleme')
  if (need.has('yansima') || need.has('zeminRengi')) { need.add('renk'); need.add('bekleme') }
  if (need.has('gyro')) need.add('bekleme')
}

/** Yardımcı fonksiyonlar, pin ayarları ve genel değişkenler. */
function support(g: Gen) {
  const n = g.need
  expand(n)
  const decl: string[] = []
  const fns: string[] = []
  const init: string[] = []
  const fn = (...lines: string[]) => fns.push(...lines, '')

  const gyro = n.has('gyro') && g.has('SDA', 'jiroskop (MPU6050)') && g.has('SCL', 'jiroskop (MPU6050)')
  const renk = n.has('renk') && g.has('SDA', 'renk sensörü (TCS34725)') && g.has('SCL', 'renk sensörü (TCS34725)')
  if ((gyro || renk) && (g.pins.SDA !== 'A4' || g.pins.SCL !== 'A5')) g.warn('Uno\'da I2C yalnız A4 (SDA) ve A5 (SCL) pinlerinde çalışır; kabloları oraya tak.')

  if (n.has('cizgide') || n.has('isik')) decl.push('const bool SOL = true, SAG = false;')
  if (n.has('hiz')) decl.push('int surusHizi = 50;  // "git" ve "dön" hızı (%10-100)')

  // beklerken jiroskop açısı kaçmasın
  if (n.has('bekleme')) fn(...(gyro
    ? ['// delay() yerine: beklerken dönüş açısını takip etmeyi sürdürür', 'void bekle(float ms) {', '  unsigned long bas = millis();', '  while (millis() - bas < ms) yonGuncelle();', '}']
    : ['void bekle(float ms) {', '  if (ms > 0) delay(ms);', '}']))

  if (gyro || renk) fn(
    'void i2cYaz(byte adres, byte reg, byte deger) {',
    '  Wire.beginTransmission(adres);', '  Wire.write(reg);', '  Wire.write(deger);', '  Wire.endTransmission();', '}',
    '', 'bool i2cOku(byte adres, byte reg, byte *veri, byte adet) {',
    '  Wire.beginTransmission(adres);', '  Wire.write(reg);',
    '  if (Wire.endTransmission(false) != 0) return false;',
    '  if (Wire.requestFrom(adres, adet) != adet) return false;',
    '  for (byte i = 0; i < adet; i++) veri[i] = Wire.read();',
    '  return true;', '}')

  if (n.has('gyro')) {
    decl.push('float yonAcisi = 0;  // derece; sola +, sağa -')
    if (gyro) {
      decl.push('float gyroSapma = 0;', 'float donusHizi = 0;  // derece/sn (son ölçüm)', 'unsigned long sonOlcum = 0;')
      fn('// MPU6050 Z ekseni dönüş hızını toplayarak açıyı bulur (sensör yatay, yazılı yüzü yukarı).',
        'float yonGuncelle() {', '  byte v[2];', '  unsigned long simdi = micros();',
        '  if (i2cOku(0x68, 0x47, v, 2)) {', '    int16_t ham = (v[0] << 8) | v[1];',
        '    float hiz = (ham - gyroSapma) / 65.5;  // ±500 °/sn aralığı',
        '    donusHizi = hiz;', '    yonAcisi += hiz * (simdi - sonOlcum) / 1000000.0;', '  }',
        '  sonOlcum = simdi;', '  return yonAcisi;', '}',
        '', '// Açılışta rover kıpırdamadan durmalı: sıfır sapması ölçülür.',
        'void gyroBaslat() {', '  i2cYaz(0x68, 0x6B, 0x00);  // uyandır', '  i2cYaz(0x68, 0x1B, 0x08);  // ±500 °/sn', '  delay(100);',
        '  long toplam = 0;', '  for (int i = 0; i < 500; i++) {', '    byte v[2] = {0, 0};', '    i2cOku(0x68, 0x47, v, 2);',
        '    toplam += (int16_t)((v[0] << 8) | v[1]);', '    delay(3);', '  }', '  gyroSapma = toplam / 500.0;', '  sonOlcum = micros();', '}')
    } else {
      fn('// UYARI: jiroskop bağlı değil; dönüş açısı hep 0 kalır.', 'float yonGuncelle() {', '  return yonAcisi;', '}')
    }
  }

  if (n.has('motorlar')) {
    const side = (ad: string, en: PinRole, a: PinRole, c: PinRole) => {
      const okA = g.has(a, `${ad} motor`), okC = g.has(c, `${ad} motor`), okEn = g.has(en, `${ad} motor hız ayarı`)
      if (okEn && !PWM_PINS.has(g.pins[en]!)) g.warn(`${en} pini PWM (~) pini değil: hız ayarlanamaz.`)
      const v = ad === 'sol' ? 'sol' : 'sag'
      const out: string[] = []
      if (okA) { out.push(`  digitalWrite(${a}, ${v} > 0 ? HIGH : LOW);`); init.push(`  pinMode(${a}, OUTPUT);`) } else out.push(g.missing(a))
      if (okC) { out.push(`  digitalWrite(${c}, ${v} < 0 ? HIGH : LOW);`); init.push(`  pinMode(${c}, OUTPUT);`) } else out.push(g.missing(c))
      if (okEn) { out.push(`  analogWrite(${en}, abs((int)${v}) * 255L / 100);`); init.push(`  pinMode(${en}, OUTPUT);`) } else out.push(g.missing(en))
      return out
    }
    const left = side('sol', 'ENA', 'IN1', 'IN2'), right = side('sağ', 'ENB', 'IN3', 'IN4')
    fn('// Güç -100..100 (eksi: geri). L298N: IN pinleri yön, EN pinleri hız.',
      '// Bir taraf ters dönüyorsa o motorun iki kablosunu yer değiştir.',
      'void motorlar(float sol, float sag) {', '  sol = constrain(sol, -100, 100);', '  sag = constrain(sag, -100, 100);', ...left, ...right, '}')
  }
  if (n.has('dur')) fn('void dur() {', '  motorlar(0, 0);', '}')

  if (n.has('git')) fn(
    '// Enkoder yok: yol, süreden TAHMİN edilir (65 mm teker, tam hızda ~600 °/sn ≈ 34 cm/sn).',
    '// Kendi roverında 1 m sürdürüp ölç ve bu sayıyı düzelt.',
    'const float TAM_HIZ_CM_SN = 34.0;',
    'void git(float cm) {', '  if (cm == 0) return;', '  float guc = cm > 0 ? surusHizi : -surusHizi;', '  motorlar(guc, guc);',
    '  bekle(fabs(cm) / (TAM_HIZ_CM_SN * surusHizi / 100.0) * 1000);', '  dur();', '}')

  if (n.has('don')) {
    if (gyro) fn('// Motorlar bırakılınca rover bir süre daha döner (savrulma). Kendi roverında fazla dönüyorsa büyüt, eksik dönüyorsa küçült.',
      'const float DURMA_PAYI_SN = 0.09;',
      '// Jiroskopla yerinde dönüş: + sola, - sağa. Hedefe yaklaşınca yavaşlar.',
      'void don(float derece) {', '  float hedef = yonGuncelle() + derece;', '  unsigned long bas = millis();',
      '  unsigned long sure = 2000 + fabs(derece) * 20;  // sensör arızasında sonsuza kadar dönmesin',
      '  while (millis() - bas < sure) {', '    float kalan = hedef - yonGuncelle();', '    if (fabs(kalan) <= 1 + fabs(donusHizi) * DURMA_PAYI_SN) break;  // erken bırak: kalan açıyı savrulma tamamlar',
      '    int guc = fabs(kalan) < 25 ? 35 : max(35, surusHizi);  // 35: motorun dönebildiği en düşük güç',
      '    if (kalan > 0) motorlar(-guc, guc);', '    else motorlar(guc, -guc);', '  }', '  dur();', '  bekle(250);', '}')
    else {
      g.warn('Jiroskop bağlı değil: dönüşler süre tahminiyle yapılır, açı tutmaz.')
      fn('// UYARI: jiroskop bağlı değil; açı süreden tahmin edilir (teker arası 13 cm, tam hızda ~34 cm/sn).',
        'void don(float derece) {', '  float yol = fabs(derece) * 3.14159 / 180.0 * 6.5;',
        '  if (derece > 0) motorlar(-surusHizi, surusHizi);', '  else motorlar(surusHizi, -surusHizi);',
        '  bekle(yol / (34.0 * surusHizi / 100.0) * 1000);', '  dur();', '}')
    }
  }

  if (n.has('mesafeCm')) {
    const trig = g.has('TRIG', 'mesafe sensörü (HC-SR04)'), echo = g.has('ECHO', 'mesafe sensörü (HC-SR04)')
    if (trig && echo) {
      init.push('  pinMode(TRIG, OUTPUT);', '  pinMode(ECHO, INPUT);')
      fn('// HC-SR04: yankı süresinden cm. Yankı gelmezse (zaman aşımı) 250.',
        'float mesafeCm() {', '  bekle(10);  // önceki yankı sönsün', '  digitalWrite(TRIG, LOW);', '  delayMicroseconds(2);', '  digitalWrite(TRIG, HIGH);', '  delayMicroseconds(10);', '  digitalWrite(TRIG, LOW);',
        '  unsigned long us = pulseIn(ECHO, HIGH, 25000UL);', '  if (us == 0) return 250;', '  return min(250.0, us / 58.0);', '}')
    } else fn('// UYARI: TRIG/ECHO bağlı değil; hep 250 cm (boş) döner.', 'float mesafeCm() {', '  return 250;', '}')
  }

  if (n.has('servoBak')) {
    if (g.has('SERVO', 'servo')) {
      if (g.pins.ENA === 'D9' || g.pins.ENA === 'D10' || g.pins.ENB === 'D9' || g.pins.ENB === 'D10') g.warn('Servo kütüphanesi D9 ve D10 pinlerinde hız ayarını (PWM) kapatır: ENA/ENB için D5 ve D6 kullan.')
      decl.push('Servo servoMotor;', 'int servoAci = 0;')
      init.push('  servoMotor.attach(SERVO);', '  servoMotor.write(90);  // 0 = ileri', '  delay(300);')
      fn('// 0 ileri, +90 sol, -90 sağ (servoda 90 + derece).',
        'void servoBak(float derece) {', '  int hedef = constrain(round(derece), -90, 90);', '  servoMotor.write(90 + hedef);',
        '  bekle(abs(hedef - servoAci) * 3 + 30);  // servonun dönmesini bekle', '  servoAci = hedef;', '}')
    } else fn('// UYARI: SERVO pini bağlı değil.', 'void servoBak(float derece) {', '  (void)derece;', '}')
  }

  if (n.has('cizgide')) {
    const l = g.has('LINE_L', 'sol çizgi sensörü'), r = g.has('LINE_R', 'sağ çizgi sensörü')
    if (l) init.push('  pinMode(LINE_L, INPUT);')
    if (r) init.push('  pinMode(LINE_R, INPUT);')
    fn('// IR çizgi modülü: siyah çizgide HIGH verdiği varsayıldı. Tersiyse HIGH yerine LOW yaz.',
      'bool cizgide(bool sol) {',
      l ? '  if (sol) return digitalRead(LINE_L) == HIGH;' : '  if (sol) return false;  // UYARI: LINE_L pini bağlı değil.',
      r ? '  return digitalRead(LINE_R) == HIGH;' : '  return false;  // UYARI: LINE_R pini bağlı değil.', '}')
  }

  if (n.has('tampon')) {
    if (g.has('BUMPER', 'tampon')) {
      init.push('  pinMode(BUMPER, INPUT_PULLUP);')
      fn('// Tampon anahtarı pin ile GND arasında: basılıyken LOW.', 'bool tampon() {', '  return digitalRead(BUMPER) == LOW;', '}')
    } else fn('// UYARI: BUMPER pini bağlı değil.', 'bool tampon() {', '  return false;', '}')
  }

  if (n.has('isik')) {
    const side = (role: PinRole, ad: string): string | null => {
      if (!g.has(role, `${ad} ışık algılayıcı (LDR)`)) return null
      if (!g.pins[role]!.startsWith('A')) { g.warn(`${role} analog bir pine (A0-A5) bağlanmalı.`); return null }
      return `round(analogRead(${role}) * 100.0 / 1023)`
    }
    const l = side('LDR_L', 'sol'), r = side('LDR_R', 'sağ')
    fn('// Işık %0-100. Aydınlıkta değer yükselmeli (LDR 5V tarafında, 10k direnç GND tarafında).',
      'float isik(bool sol) {', l ? `  if (sol) return ${l};` : '  if (sol) return 0;  // UYARI: LDR_L kullanılamıyor.',
      r ? `  return ${r};` : '  return 0;  // UYARI: LDR_R kullanılamıyor.', '}')
  }

  if (n.has('bip')) {
    const ok = g.has('BUZZER', 'buzzer')
    fn('void bip(float ms) {', ...(ok ? ['  tone(BUZZER, 1000);', '  bekle(constrain(ms, 20, 2000));', '  noTone(BUZZER);'] : ['  // UYARI: BUZZER pini bağlı değil.', '  bekle(constrain(ms, 20, 2000));']), '}')
  }

  if (n.has('renk')) {
    decl.push('const int RENK_SIYAH = 0, RENK_BEYAZ = 1, RENK_KIRMIZI = 2, RENK_YESIL = 3, RENK_MAVI = 4, RENK_SARI = 5;')
    if (renk) fn('// TCS34725 renk sensörü (I2C 0x29).',
      'void renkBaslat() {', '  i2cYaz(0x29, 0x80 | 0x00, 0x01);  // güç', '  delay(3);', '  i2cYaz(0x29, 0x80 | 0x00, 0x03);  // ölçüm açık',
      '  i2cYaz(0x29, 0x80 | 0x01, 0xEB);  // ~50 ms ölçüm süresi', '  i2cYaz(0x29, 0x80 | 0x0F, 0x01);  // 4x kazanç', '  delay(60);', '}')
    if (n.has('zeminRengi')) {
      if (renk) fn('// Eşikler ortam ışığına göre ayarlanmalı: c, r, g, b değerlerini seri ekrana yazdırıp bak.',
        'int zeminRengi() {', '  byte v[8];', '  bekle(5);', '  if (!i2cOku(0x29, 0xA0 | 0x14, v, 8)) return RENK_BEYAZ;',
        '  unsigned int c = v[0] | (v[1] << 8), r = v[2] | (v[3] << 8);', '  unsigned int g = v[4] | (v[5] << 8), b = v[6] | (v[7] << 8);',
        '  if (c < 300) return RENK_SIYAH;', '  if (r > g * 1.5 && r > b * 1.5) return RENK_KIRMIZI;',
        '  if (r > b * 1.6 && g > b * 1.4) return RENK_SARI;', '  if (g > r * 1.15 && g > b * 1.05) return RENK_YESIL;',
        '  if (b > r * 1.25 && b >= g) return RENK_MAVI;', '  return RENK_BEYAZ;', '}')
      else fn('// UYARI: renk sensörü bağlı değil; hep beyaz döner.', 'int zeminRengi() {', '  return RENK_BEYAZ;', '}')
    }
    if (n.has('zeminRengiAdi')) fn('const char *zeminRengiAdi() {', '  const char *ad[] = {"siyah", "beyaz", "kırmızı", "yeşil", "mavi", "sarı"};', '  return ad[zeminRengi()];', '}')
    if (n.has('yansima')) {
      if (renk) fn('// Yansıyan ışık %0-100 (beyaz kâğıtta ~100 olacak şekilde 2000\'i ayarla).',
        'float yansima() {', '  byte v[2];', '  bekle(5);', '  if (!i2cOku(0x29, 0xA0 | 0x14, v, 2)) return 0;', '  return min(100.0, (v[0] | (v[1] << 8)) * 100.0 / 2000);', '}')
      else fn('// UYARI: renk sensörü bağlı değil.', 'float yansima() {', '  return 0;', '}')
    }
  }

  if (n.has('rastgele')) fn('float rastgele(float a, float b) {', '  return random(round(min(a, b)), round(max(a, b)) + 1);', '}')
  if (n.has('asalMi')) fn('bool asalMi(float x) {', '  if (x < 2 || x != (long)x) return false;', '  for (long i = 2; i <= (long)x / i; i++) if ((long)x % i == 0) return false;', '  return true;', '}')

  // setup sırası: seri port, I2C, pinler, sensörler (jiroskop ölçümü en son, rover dururken)
  const head: string[] = []
  if (n.has('serial')) head.push('  Serial.begin(9600);')
  if (gyro || renk) head.push('  Wire.begin();', '  Wire.setWireTimeout(3000, true);')
  if (g.usedPins.has('LED')) init.push('  pinMode(LED, OUTPUT);')
  if (g.usedPins.has('BUZZER')) init.push('  pinMode(BUZZER, OUTPUT);')
  const tail: string[] = []
  if (n.has('rastgele')) tail.push('  randomSeed(micros());')
  if (renk) tail.push('  renkBaslat();')
  if (gyro) tail.push('  delay(1000);  // elini çek, rover kıpırdamasın', '  gyroBaslat();')

  const includes: string[] = []
  if (decl.includes('Servo servoMotor;')) includes.push('#include <Servo.h>')
  if (gyro || renk) includes.push('#include <Wire.h>')
  return { includes, decl, fns, setup: [...head, ...init, ...tail] }
}

/** `skeleton`: yalnız pinler ve yardımcı fonksiyonlar yazılır; programın kendisi (değişkenler, setup/loop gövdesi) yerine bu yorum satırları konur. */
export function roverIno(project: MikroProject, pins: RoverPins, o: { title?: string; skeleton?: { intro: string; setup: string[]; loop: string[] } } = {}): { code: string; warnings: string[] } {
  const g = new Gen(project, pins)
  const ws = project.workspace
  const tops = [...topBlocks(ws)].filter((b) => !b.disabled).sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0))
  for (const v of ws.variables ?? []) g.vars.add(g.cname(v.name))
  const defs = tops.filter((b) => b.type === 'procedures_defnoreturn' || b.type === 'procedures_defreturn')
  // işlev adları önce ayrılır: çağrılar tanımla aynı adı alır
  for (const p of defs) g.fname(String(p.fields?.NAME ?? 'fonksiyon'))

  const protos: string[] = []
  const userFns: string[] = []
  for (const p of defs) {
    const name = g.fname(String(p.fields?.NAME ?? 'fonksiyon'))
    const params = ((p.extraState as { params?: { name: string }[] } | undefined)?.params ?? []).map((x) => `float ${g.cname(x.name)}`)
    let hasValueReturn = p.type === 'procedures_defreturn'
    walkWorkspace({ blocks: { blocks: [p] } }, (b) => { if (b.type === 'procedures_ifreturn' && b.inputs?.VALUE) hasValueReturn = true })
    g.inFn = hasValueReturn ? 'float' : 'void'
    const head = `${g.inFn} ${name}(${params.join(', ')})`
    const body = g.chain(p.inputs?.STACK?.block, 1)
    if (g.inFn === 'float') body.push(`  return ${p.inputs?.RETURN ? g.num(p, 'RETURN').c : '0'};`)
    protos.push(`${head};`)
    userFns.push(`${head} {`, ...body, '}', '')
    g.inFn = null
  }

  const start: string[] = []
  const loop: string[] = []
  let foreverCount = 0
  for (const t of tops) {
    if (defs.includes(t)) continue
    if (t.type === 'mk_on_start') start.push(...g.chain(t.inputs?.DO?.block, 1))
    else if (t.type === 'mk_forever') { foreverCount++; loop.push(...g.chain(t.inputs?.DO?.block, 1)) }
    else if (BLOCK_BY_TYPE[t.type]?.kind === 'hat') {
      g.warn(`Desteklenmeyen blok: ${t.type} (içindekiler koda alınmadı).`)
      loop.push(`  // desteklenmeyen blok: ${t.type.replace(/[^\w]/g, '')}`)
    } else g.warn('Başlığa bağlı olmayan bloklar koda alınmadı.')
  }
  if (foreverCount > 1) g.warn('Birden çok "sonsuza kadar" bloğu var: Arduino\'da aynı anda değil, sırayla çalışır.')

  const s = support(g)
  // derleyicinin uyarılarına yol açmayan, yalnız kullanılan pin sabitleri
  const consts = PIN_ROLES.filter((r) => g.usedPins.has(r) && r !== 'SDA' && r !== 'SCL').map((r) => `const int ${r} = ${pinValue(pins[r])};`)
  const taken = new Map<string, PinRole>()
  for (const r of PIN_ROLES) {
    const v = pins[r]
    if (!v || !g.usedPins.has(r)) continue
    if (taken.has(v)) g.warn(`${taken.get(v)} ve ${r} aynı pine (${v}) bağlı.`)
    else taken.set(v, r)
    if (v === 'D0' || v === 'D1') g.warn(`${r}: D0/D1 pinleri kod yüklemeyi bozar, başka pin kullan.`)
  }

  const out: string[] = [
    `// ${oneLine(o.title ?? project.name ?? 'Rover')}`,
    o.skeleton ? `// ${oneLine(o.skeleton.intro)}` : '// Blok programından üretildi — Arduino Uno. Yüklemeden önce roverı havaya kaldır ve tekerleri dene.',
  ]
  if (g.usedPins.has('SDA')) out.push('// I2C sensörleri: SDA = A4, SCL = A5.')
  for (const w of g.warnings) out.push(`// UYARI: ${oneLine(w)}`)
  out.push('')
  if (s.includes.length) out.push(...s.includes, '')
  if (consts.length) out.push('// Pinler (devrendeki bağlantılar)', ...consts, '')
  if (s.decl.length) out.push(...s.decl, '')
  if (o.skeleton) {
    if (s.fns.length) out.push(...s.fns)
    out.push('void setup() {', ...s.setup, ...o.skeleton.setup.map((l) => `  // ${oneLine(l)}`), '}', '', 'void loop() {', ...o.skeleton.loop.map((l) => `  // ${oneLine(l)}`), '}')
    return { code: out.join('\n') + '\n', warnings: g.warnings }
  }
  if (g.vars.size) out.push('// Değişkenler', ...[...g.vars].map((v) => `float ${v} = 0;`), '')
  if (s.fns.length) out.push(...s.fns)
  if (protos.length) out.push(...protos, '', ...userFns)
  out.push('void setup() {', ...s.setup, ...start, '}', '', 'void loop() {', ...loop, '}')
  return { code: out.join('\n') + '\n', warnings: g.warnings }
}
