import type { ExamGoalCtx, ExamProject } from '../types'
import { build, codeHas, ledOnPin, part, partsOf, pin, skeleton, switchOnPin, toGnd, toUno, unoOnly, viaResistor } from './helpers'

const TITLE = 'Button-Controlled Status LED (Practice Only)'

// Follow the same physical LED across all samples of each goal. An unrelated LED
// must not mask a disconnected/reversed D8 LED.
const observedLed = (c: ExamGoalCtx, mark: string) => partsOf(c.circuit, 'led').some((l) =>
  viaResistor(c, pin('uno', 'D8'), pin(l.id, 'A')) && toGnd(c, l.id, 'K') && c.marks[`${mark}:${l.id}`] === true)

/** One shared practice task. Never include this project in the real assignment pool. */
export const MOCK_PROJECT: ExamProject = {
  id: 'mock01',
  title: TITLE,
  story: 'Practise building and programming a status light that is on only while its button is held down.',
  brief: `PRACTICE ONLY — everyone receives this same task. This question will NOT appear in the real exam.

Build a button-controlled status LED.

Circuit:
- Push button between D7 and GND. Use INPUT_PULLUP; a pressed button reads LOW.
- D8 to a 330 ohm resistor, then to the LED anode (A). Connect the LED cathode (K) to GND.
- Set the resistor value to 330 in the property panel.

Behaviour:
- Configure D7 as INPUT_PULLUP and D8 as OUTPUT in setup().
- In loop(), read the button with digitalRead() and control the LED with digitalWrite().
- The LED is off when the button is released, including at power-up.
- The LED turns on while the button is pressed and stays on for as long as it is held.
- Releasing the button turns the LED off. Further presses must work in the same way; do not toggle or latch the LED.
- Respond within 100 ms to a press or release. Serial output is not required.

Build the circuit and write your own code in the blank starter. This practice project is worth 100 points; there are no other question sections.`,
  weeks: [1],
  allowedParts: ['button', 'led', 'resistor'],
  starter: () => ({ circuit: unoOnly(), code: skeleton(TITLE) }),
  goals: [
    { id: 'c-button', kind: 'circuit', points: 15, text: 'Push button connects D7 to GND when pressed.', check: (c) => switchOnPin(c, 'button', 'D7') },
    { id: 'c-led', kind: 'circuit', points: 20, text: 'LED anode connects to D8 through a series resistor; cathode connects to GND.', check: (c) => ledOnPin(c, 'D8') },
    {
      id: 'c-resistor', kind: 'circuit', points: 5, text: 'The LED branch uses a 330 ohm resistor.',
      check: (c) => partsOf(c.circuit, 'resistor').some((r) => Number(r.props.ohms) === 330 &&
        !c.analysis.sameNet(pin(r.id, '1'), pin(r.id, '2')) &&
        partsOf(c.circuit, 'led').some((l) => toGnd(c, l.id, 'K') && (
          (toUno(c, r.id, '1', 'D8') && c.analysis.sameNet(pin(r.id, '2'), pin(l.id, 'A'))) ||
          (toUno(c, r.id, '2', 'D8') && c.analysis.sameNet(pin(r.id, '1'), pin(l.id, 'A')))
        ))),
    },
    // Deliberately narrow syntax evidence, not C++ data-flow analysis. Like other
    // code goals it earns partial credit even when unrelated code fails to compile.
    { id: 'k-pullup', kind: 'code', points: 10, text: 'Source includes a pinMode() call and INPUT_PULLUP, directly or through an alias (syntax evidence; actual D7 mode is checked in behaviour).', check: (c) => codeHas(c, /\bpinMode\s*\(/) && codeHas(c, /\bINPUT_PULLUP\b/) },
    { id: 'k-io', kind: 'code', points: 10, text: 'Reads the button with digitalRead() and drives the LED with digitalWrite().', check: (c) => codeHas(c, /\bdigitalRead\s*\(/) && codeHas(c, /\bdigitalWrite\s*\(/) },
    { id: 'b-idle', kind: 'behavior', points: 8, text: 'LED is off at power-up with the button released.', check: (c) => observedLed(c, 'idle') },
    { id: 'b-press', kind: 'behavior', points: 8, text: 'LED turns on within 100 ms of a press.', check: (c) => observedLed(c, 'press') },
    { id: 'b-hold', kind: 'behavior', points: 8, text: 'LED stays on while the button is held.', check: (c) => observedLed(c, 'hold') },
    { id: 'b-release', kind: 'behavior', points: 8, text: 'LED turns off within 100 ms of release and stays off.', check: (c) => observedLed(c, 'release') },
    { id: 'b-repeat', kind: 'behavior', points: 8, text: 'Further presses and releases work without toggling or latching.', check: (c) => observedLed(c, 'repeat') },
  ],
  scenario: (s) => {
    const leds = s.idsOf('led')
    const mark = (name: string, on: boolean) => {
      for (const id of leds) {
        const led = s.state.parts[id]?.led
        s.mark(`${name}:${id}`, s.state.pins.D7?.mode === 'pullup' &&
          s.state.pins.D8?.mode === 'out' && s.state.pins.D8.high === on &&
          !!led && !led.burnt && led.on === on)
      }
    }
    const hold = (name: string, on: boolean, ms: number) => {
      const steps = [17, 31, 43, 23]
      for (let t = 0, i = 0; t < ms; i++) {
        const step = Math.min(steps[i % steps.length], ms - t)
        s.advance(step); t += step; mark(name, on)
      }
    }
    s.setAll('button', 'pressed', false)
    s.advance(100)
    mark('idle', false)
    // Probe candidates individually, as in the existing multi-button projects.
    // After discovery only the D7-connected button is pressed during graded phases.
    let buttonId: string | undefined
    for (const id of s.idsOf('button')) {
      const before = s.state.pins.D7?.mode === 'pullup' && s.state.pins.D7.high
      s.setProp(id, 'pressed', true); s.advance(10)
      const pulledLow = s.state.pins.D7?.mode === 'pullup' && !s.state.pins.D7.high
      s.setProp(id, 'pressed', false); s.advance(10)
      if (before && pulledLow) { buttonId = id; break }
    }
    if (!buttonId) return
    const button = (pressed: boolean) => { s.setProp(buttonId!, 'pressed', pressed); s.advance(100) }
    s.advance(100)
    button(true)
    mark('press', true)
    hold('hold', true, 1375)
    button(false)
    mark('release', false)
    hold('release', false, 335)
    // Bounded, nonuniform sampling, not an arbitrary-code verifier.
    for (const [pressedMs, releasedMs] of [[175, 235], [1125, 365]]) {
      button(true)
      mark('repeat', true)
      hold('repeat', true, pressedMs)
      button(false)
      mark('repeat', false)
      hold('repeat', false, releasedMs)
    }
  },
  solution: () => ({
    circuit: build([
      part('button1', 'button', 360, 220),
      part('resistor1', 'resistor', 360, 60, { ohms: 330 }),
      part('led1', 'led', 510, 40, { color: 'green' }),
    ], [
      ['button1.A', 'uno.D7'], ['button1.B', 'uno.GND2'],
      ['uno.D8', 'resistor1.1'], ['resistor1.2', 'led1.A'], ['led1.K', 'uno.GND'],
    ]),
    code: `const int BUTTON_PIN = 7;
const int LED_PIN = 8;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;
  digitalWrite(LED_PIN, pressed ? HIGH : LOW);
}
`,
  }),
}
