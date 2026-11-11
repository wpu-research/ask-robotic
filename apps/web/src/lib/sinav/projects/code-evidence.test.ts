import { describe, expect, it } from 'vitest'
import { EXAM_PROJECTS } from '../projects'
import { codeEvidence, type CodeEvidence } from './code-evidence'

const sketch = (body: string, globals = '') => `${globals}\nvoid setup() {}\nvoid loop() { ${body} }`
const cases = [
  ['analogA0', 'analogRead(A0);'],
  ['serial9600', 'Serial.begin(9600); Serial.println("hello");'],
  ['pulseTimeout', 'pulseIn(ECHO, HIGH, 30000);'],
] as const
const interrupt = (declaration = 'long volatile ticks = 0;', handler = 'ticks++;', main = 'Serial.println(ticks);') =>
  `${declaration}\nvoid edge() { ${handler} }\nvoid setup() { attachInterrupt(digitalPinToInterrupt(2), edge, FALLING); }\nvoid loop() { ${main} }`

describe('bounded structural code evidence', () => {
  it.each([
    ['p02', 'analogA0'], ['p07', 'serial9600'], ['p13', 'volatileCounter'], ['p19', 'pulseTimeout'],
  ] as const)('%s reference has targeted evidence', (id, key) => {
    expect(codeEvidence(EXAM_PROJECTS.find((p) => p.id === id)!.solution().code)[key]).toBe(true)
  })

  it('accepts the four approved equivalents', () => {
    expect(codeEvidence(sketch('analogRead((SENSOR_PIN));', 'constexpr int SENSOR_PIN = A0;')).analogA0).toBe(true)
    expect(codeEvidence(sketch('Serial . begin((9600)); Serial . println("hello");')).serial9600).toBe(true)
    expect(codeEvidence(interrupt()).volatileCounter).toBe(true)
    expect(codeEvidence(sketch('pulseIn((ECHO), HIGH, 30000);', 'const int ECHO = 12;')).pulseTimeout).toBe(true)
  })

  it('resolves direct const alias chains and direct called helpers', () => {
    expect(codeEvidence(sketch('readSensor();', 'const int A = 14; const int SENSOR_PIN = (A); void readSensor() { analogRead(SENSOR_PIN); }')).analogA0).toBe(true)
    expect(codeEvidence(sketch('const int SENSOR_PIN = A0; analogRead(SENSOR_PIN);')).analogA0).toBe(true)
  })

  it('ignores embedded comment trivia without accepting disabled expressions', () => {
    expect(codeEvidence(sketch('Serial /* port */ . begin(9600); Serial.println("hello");')).serial9600).toBe(true)
    expect(codeEvidence(sketch('analogRead(/* pin */ (A0));')).analogA0).toBe(true)
    for (const body of [
      'if(false /* disabled */) analogRead(A0);',
      'while(0 /* disabled */) analogRead(A0);',
      '(false /* disabled */) && analogRead(A0);',
      'int x = (true /* enabled */) ? 1 : analogRead(A0);',
    ]) expect(codeEvidence(sketch(body)).analogA0, body).toBe(false)
  })

  it('coalesces identical forward declarations but still rejects overload ambiguity', () => {
    const reference = EXAM_PROJECTS.find((p) => p.id === 'p19')!.solution().code
    expect(codeEvidence('long readCm();\n' + reference).pulseTimeout).toBe(true)
    expect(codeEvidence('long readCm();\nlong readCm();\n' + reference).pulseTimeout).toBe(true)
    expect(codeEvidence('long readCm(int pin);\n' + reference).pulseTimeout).toBe(false)
  })

  it.each([
    ['014', false], ['016', true], ['0xC', false], ['0xE', true], ['0b1100', false], ['0b1110', true], ['018', false],
  ] as const)('interprets C++ integer literal %s consistently in calls and aliases', (literal, expected) => {
    expect(codeEvidence(sketch(`analogRead(${literal});`)).analogA0).toBe(expected)
    expect(codeEvidence(sketch('analogRead(PIN);', `const int PIN = ${literal};`)).analogA0).toBe(expected)
  })

  for (const [key, body] of cases) {
    describe(key, () => {
      const negative: [string, string][] = [
        ['comment', sketch(`// ${body}\n`)],
        ['block comment', sketch(`/* ${body} */`)],
        ['literal', sketch(`const char *decoy = ${JSON.stringify(body)};`)],
        ['uncalled helper', sketch('', `void unused() { ${body} }`)],
        ['if false', sketch(`if(false) { ${body} }`)],
        ['if zero parentheses', sketch(`if ((0)) { ${body} }`)],
        ['false numeric comparison', sketch(`if (1 == 0) { ${body} }`)],
        ['dead else', sketch(`if (true) {} else { ${body} }`)],
        ['while false', sketch(`while(false) { ${body} }`)],
        ['for false', sketch(`for(;false;) { ${body} }`)],
        ['after return', sketch(`return; ${body}`)],
        ['after unconditional if return', sketch(`if(true) return; ${body}`)],
        ['after both branches return', sketch(`if(digitalRead(2)) return; else return; ${body}`)],
        ['after infinite loop', sketch(`while(true) {} ${body}`)],
        ['disabled region', `#if 0\n${sketch(body)}\n#endif\n${sketch('')}`],
        ['nested disabled region', sketch(`#if 0\n#if 1\n${body}\n#endif\n#endif\n`)],
        ['unknown preprocessing', sketch(`#ifdef SOME_FLAG\n${body}\n#else\n${body}\n#endif\n`)],
        ['uncalled lambda', sketch(`auto unused = []() { ${body} };`)],
      ]
      it.each(negative)('rejects %s', (_label, source) => expect(codeEvidence(source)[key]).toBe(false))
      it('accepts the enabled preprocessing branch', () => {
        expect(codeEvidence(sketch(`#if 0\nreturn;\n#else\n${body}\n#endif\n`))[key]).toBe(true)
      })
    })
  }

  it.each([
    'false && analogRead(A0);', 'true || analogRead(A0);',
    'int x = true ? 1 : analogRead(A0);', 'int x = false ? analogRead(A0) : 1;',
    'sizeof(analogRead(A0));',
  ])('rejects non-evaluated expressions: %s', (body) => expect(codeEvidence(sketch(body)).analogA0).toBe(false))

  it.each([
    ['wrong pin', sketch('analogRead(A1);')],
    ['mutable alias', sketch('analogRead(SENSOR_PIN);', 'int SENSOR_PIN = A0;')],
    ['duplicate alias', sketch('const int SENSOR_PIN = 15; analogRead(SENSOR_PIN);', 'const int SENSOR_PIN = A0;')],
    ['nested shadow', sketch('{ int SENSOR_PIN = 15; analogRead(SENSOR_PIN); }', 'const int SENSOR_PIN = A0;')],
    ['parameter shadow', sketch('sample(15);', 'const int SENSOR_PIN = A0; void sample(int SENSOR_PIN) { analogRead(SENSOR_PIN); }')],
    ['reference alias', sketch('analogRead(SENSOR_PIN);', 'const int &SENSOR_PIN = A0;')],
    ['ambiguous alias', sketch('analogRead(SENSOR_PIN);', 'const int SENSOR_PIN = digitalRead(2) ? A0 : A1;')],
    ['out of scope alias', sketch('{const int SENSOR_PIN = A0;} analogRead(SENSOR_PIN);')],
    ['shadowed pin', sketch('analogRead(A0);', 'const int A0 = 15;')],
    ['macro replacement', '#define analogRead(x) 0\n' + sketch('analogRead(A0);')],
    ['conditional macro replacement', '#ifdef ARDUINO\n#define analogRead(x) 0\n#endif\n' + sketch('analogRead(A0);')],
    ['user-defined replacement', sketch('analogRead(A0);', 'int analogRead(int pin) {return 0;}')],
    ['pointer alias', sketch('auto fn = analogRead; fn(A0);')],
    ['member decoy', sketch('fake.analogRead(A0);')],
  ])('does not grant analog evidence for %s', (_label, source) => expect(codeEvidence(source).analogA0).toBe(false))

  it.each([
    sketch('Serial.begin(115200); Serial.println("x");'),
    sketch('Serial.begin(9600);'),
    sketch('Serial.println("Serial.begin(9600)");'),
    sketch('Serial.begin(9600); Serial.println("x");', 'FakeSerial Serial;'),
    '#define Serial fake\n' + sketch('Serial.begin(9600); Serial.println("x");'),
  ])('requires real Serial calls, baud and output', (source) => expect(codeEvidence(source).serial9600).toBe(false))

  it.each([
    sketch('pulseIn(ECHO, HIGH);'),
    sketch('pulseIn(ECHO, LOW, 30000);'),
    sketch('pulseIn(ECHO, HIGH, 30000);', 'const int HIGH = 0;'),
    '#define pulseIn(a,b,c) 0\n' + sketch('pulseIn(ECHO, HIGH, 30000);'),
  ])('requires an unambiguous pulseIn call with HIGH and third argument', (source) => expect(codeEvidence(source).pulseTimeout).toBe(false))

  it.each([
    interrupt('long ticks = 0; volatile long unrelated = 0;'),
    interrupt('long ticks = 0; // volatile long ticks\n'),
    interrupt('long ticks = 0; const char *decoy = "volatile long ticks";'),
    interrupt('long ticks = 0;\n#if 0\nvolatile long unused;\n#endif'),
    interrupt(undefined, 'if(false) ticks++;'),
    interrupt(undefined, 'return; ticks++;'),
    interrupt(undefined, 'ticks++;', ''),
    interrupt().replace('attachInterrupt(digitalPinToInterrupt(2), edge, FALLING);', ''),
    interrupt().replace('ticks++;', 'long ticks = 0; ticks++;'),
    interrupt('volatile long ticks = 0;', 'ticks = micros();'),
  ])('requires an actual shared volatile counter, not an unrelated declaration', (source) => {
    expect(codeEvidence(source).volatileCounter).toBe(false)
  })

  it('accepts both qualifier orders and increment/decrement', () => {
    for (const decl of ['volatile long ticks = 0;', 'long volatile ticks = 0;', 'unsigned long volatile ticks = 0;']) {
      expect(codeEvidence(interrupt(decl, 'ticks--;')).volatileCounter).toBe(true)
    }
  })

  it('fails closed on parser errors', () => {
    expect(codeEvidence('void loop( { analogRead(A0);')).toEqual({
      analogA0: false, serial9600: false, volatileCounter: false, pulseTimeout: false,
    } satisfies CodeEvidence)
  })
})
