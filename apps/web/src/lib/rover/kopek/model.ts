// Robot köpek (dört bacak, 8× SG90) kiti: montaj adımları, kablolama denetimi ve kablolamaya göre simülasyon profili.
// Saf modül. Servolar PCA9685 kartının 0-7 kanallarına takılır (kanal başına sinyal, V+, GND); kart I2C ile Uno'ya bağlıdır,
// üretilen .ino kodu da servoları bu karttan sürer. ESKİ KAYITLAR: kartın devrede olmadığı dönemde her servonun sinyali bir
// Uno pinine gidiyordu; `pca` parçası bulunmayan devreler o kuralla denetlenir (teslim edilmiş işlerin sonucu değişmesin).
import { analyzeCircuit } from '@ask/sim'
import type { Circuit, PartType, PinRef } from '@/lib/lab/contract'
import { addPart, addWire } from '@/lib/lab/ops'
import type { RobotProfile } from '@/lib/mikro/robot'
import type { KitAssembly, KitPart, KitStep, KitWiring, Text } from '../kit'

const t = (tr: string, en: string): Text => ({ tr, en })
const part = (id: string, qty: number, name: Text, note: Text): KitPart => ({ id, qty, name, note })

// ---------------- montaj ----------------
const SLOTS: Record<string, Text> = {
  govde: t('Gövdenin yeri (orta)', 'Body position (centre)'),
  'kalca-sol-on': t('Gövde köşesi, sol ön', 'Body corner, front left'),
  'kalca-sag-on': t('Gövde köşesi, sağ ön', 'Body corner, front right'),
  'kalca-sol-arka': t('Gövde köşesi, sol arka', 'Body corner, rear left'),
  'kalca-sag-arka': t('Gövde köşesi, sağ arka', 'Body corner, rear right'),
  'bacak-sol-on': t('Köşenin dışı, sol ön', 'Outside the corner, front left'),
  'bacak-sag-on': t('Köşenin dışı, sağ ön', 'Outside the corner, front right'),
  'bacak-sol-arka': t('Köşenin dışı, sol arka', 'Outside the corner, rear left'),
  'bacak-sag-arka': t('Köşenin dışı, sağ arka', 'Outside the corner, rear right'),
  'alt-orta': t('Gövdenin alt yüzü, orta', 'Underside, centre'),
  'alt-arka': t('Gövdenin alt yüzü, arka', 'Underside, rear'),
  'ust-arka': t('Gövde üstü, arka', 'Top, rear'),
  'ust-orta': t('Gövde üstü, tam orta', 'Top, exact centre'),
  'ust-on': t('Gövde üstü, ön', 'Top, front'),
  'bas': t('Gövdenin en önü (baş)', 'Very front (head)'),
  'ust-arka-kose': t('Gövde üstü, arka sağ köşe', 'Top, rear right corner'),
}

const STEPS: Record<string, KitStep> = {
  govde: {
    title: t('Gövde plakası', 'Body plate'),
    desc: t('Alt ve üst gövde plakalarını ara parçalarla birleştir: köpeğin sırtı budur.', 'Join the lower and upper body plates with standoffs: this is the dog’s back.'),
    parts: [part('govde-plaka', 2, t('Gövde plakası (alt + üst)', 'Body plate (lower + upper)'), t('Koruyucu kâğıdını sök', 'Peel off the film')), part('ara-parca', 4, t('M3 ara parça', 'M3 standoff'), t('Vidalarıyla', 'With screws'))],
    slots: ['govde'],
    why: t('Her şey gövdeye bağlanır; gövde ortadaki yerine konur.', 'Everything attaches to the body; it goes in the centre position.'),
  },
  kalca: {
    title: t('Kalça servoları', 'Hip servos'),
    desc: t('4 SG90 servoyu gövdenin dört köşesine, milleri yana bakacak şekilde vidala. Takmadan önce her servoyu 90°’ye (orta) al.', 'Screw 4 SG90 servos to the four body corners, shafts facing sideways. Centre each servo (90°) before mounting.'),
    parts: [part('sg90-kalca', 4, t('SG90 servo (kalça)', 'SG90 servo (hip)'), t('Önce 90°’ye al', 'Centre to 90° first'))],
    slots: ['kalca-sol-on', 'kalca-sag-on', 'kalca-sol-arka', 'kalca-sag-arka'],
    why: t('Kalça bacağı öne-arkaya sallar; gövdenin köşesine takılır.', 'The hip swings the leg forward and back; it mounts on a body corner.'),
  },
  bacak: {
    title: t('Üst bacak ve diz servoları', 'Upper legs and knee servos'),
    desc: t('Her kalça miline üst bacağı tak; ucuna diz servosunu ve alt bacağı (ayak) vidala.', 'Fit an upper leg to each hip shaft; screw the knee servo and lower leg (foot) to its end.'),
    parts: [
      part('ust-bacak', 4, t('Üst bacak (uyluk)', 'Upper leg (thigh)'), t('Servo kornasıyla', 'With servo horn')),
      part('sg90-diz', 4, t('SG90 servo (diz)', 'SG90 servo (knee)'), t('Önce 90°’ye al', 'Centre to 90° first')),
      part('alt-bacak', 4, t('Alt bacak + kauçuk ayak', 'Lower leg + rubber foot'), t('Ayak kaymasın', 'Stops slipping')),
    ],
    slots: ['bacak-sol-on', 'bacak-sag-on', 'bacak-sol-arka', 'bacak-sag-arka'],
    why: t('Bacak kalça servosunun miline, gövdenin dışına takılır; yoksa gövdeye sürter.', 'The leg fits on the hip shaft outside the body, otherwise it rubs the body.'),
  },
  pil: {
    title: t('Pil (2S) ve anahtar', 'Battery (2S) and switch'),
    desc: t('2S (7,4 V) pili gövdenin altına, ortaya yerleştir. Ağırlık merkezi bacakların ortasında kalmalı.', 'Put the 2S (7.4 V) battery under the body, in the middle. The centre of mass must stay between the legs.'),
    parts: [part('pil-2s', 1, t('2S Li-ion pil paketi', '2S Li-ion pack'), t('En son takılır', 'Insert last')), part('anahtar', 1, t('Açma-kapama anahtarı', 'Power switch'), t('Artı kabloya seri', 'In series with positive'))],
    slots: ['alt-orta'],
    why: t('Pil en ağır parça: ortada ve alçakta olmazsa köpek bir yana yatar ve devrilir.', 'The battery is heaviest: if it is not low and central the dog leans and falls.'),
  },
  regulator: {
    title: t('5 V regülatör (buck)', '5 V regulator (buck)'),
    desc: t('Buck modülünü gövdenin altına, arkaya tak. Servolar akımı buradan çeker, Arduino’dan değil.', 'Mount the buck module under the body at the rear. The servos draw current from it, not from the Arduino.'),
    parts: [part('buck', 1, t('Buck 5 V regülatör (≥3 A)', 'Buck 5 V regulator (≥3 A)'), t('Çıkışı 5 V’a ayarla', 'Set output to 5 V'))],
    slots: ['alt-arka'],
    why: t('Regülatör pile yakın, gövdenin altında arkada durur; üstteki yer kartlara ayrıldı.', 'The regulator sits near the battery, under the rear; the top is for the boards.'),
  },
  arduino: {
    title: t('Arduino Uno', 'Arduino Uno'),
    desc: t('Arduino’yu gövdenin üstüne, arkaya vidala (USB dışa baksın).', 'Screw the Arduino on top at the rear (USB facing out).'),
    parts: [part('uno', 1, t('Arduino Uno', 'Arduino Uno'), t('USB kablosuyla', 'With USB cable'))],
    slots: ['ust-arka'],
    why: t('USB girişine erişmek için Arduino üstte, arkada durur.', 'The Arduino sits on top at the rear so the USB stays reachable.'),
  },
  pca: {
    title: t('PCA9685 servo sürücü', 'PCA9685 servo driver'),
    desc: t('16 kanallı PCA9685 kartını gövde üstünün önüne tak. 8 servo 0-7 kanallarına, sırayla: sol ön kalça, sol ön diz, sağ ön kalça, ...', 'Mount the 16-channel PCA9685 on top at the front. The 8 servos go to channels 0-7 in order: front-left hip, front-left knee, front-right hip, ...'),
    parts: [part('pca9685', 1, t('PCA9685 16 kanal servo sürücü (I2C)', 'PCA9685 16-channel servo driver (I2C)'), t('V+ ucuna regülatör 5 V', 'Regulator 5 V to V+'))],
    slots: ['ust-on'],
    why: t('Sürücü servo kablolarına yakın olmalı: gövde üstünün önü.', 'The driver must be close to the servo cables: top front.'),
  },
  imu: {
    title: t('MPU6050 jiroskop', 'MPU6050 gyro'),
    desc: t('MPU6050’yi gövde üstünün tam ortasına, düz ve yazılı yüzü yukarı yapıştır.', 'Stick the MPU6050 flat in the exact centre of the top, text facing up.'),
    parts: [part('mpu6050', 1, t('MPU6050 ivmeölçer + jiroskop', 'MPU6050 accelerometer + gyro'), t('Çift taraflı bantla', 'With double-sided tape'))],
    slots: ['ust-orta'],
    why: t('Eğimi doğru ölçmek için IMU gövdenin ortasında ve düz durmalı.', 'To measure tilt correctly the IMU must be centred and flat.'),
  },
  mesafe: {
    title: t('Mesafe sensörü (baş)', 'Distance sensor (head)'),
    desc: t('HC-SR04’ü köpeğin başına, gözleri ileri bakacak şekilde tak.', 'Mount the HC-SR04 as the dog’s head, eyes facing forward.'),
    parts: [part('hc-sr04', 1, t('HC-SR04 mesafe sensörü', 'HC-SR04 distance sensor'), t('Gözler ileri', 'Eyes forward'))],
    slots: ['bas'],
    why: t('Engeli görmek için sensör en önde, ileri bakmalı.', 'To see obstacles the sensor must be at the very front, facing forward.'),
  },
  buzzer: {
    title: t('Buzzer', 'Buzzer'),
    desc: t('Buzzer’ı gövde üstünün arka sağ köşesine yapıştır.', 'Stick the buzzer to the top rear right corner.'),
    parts: [part('buzzer', 1, t('Buzzer', 'Buzzer'), t('Uzun bacak +', 'Long leg is +'))],
    slots: ['ust-arka-kose'],
    why: t('Buzzer arka köşede durur; öndeki yerler sensör ve sürücüye ayrıldı.', 'The buzzer goes in the rear corner; the front is for the sensor and driver.'),
  },
}

const ORDER = ['govde', 'kalca', 'bacak', 'pil', 'regulator', 'arduino', 'pca', 'imu', 'mesafe', 'buzzer'] as const

// 400×530 tuval: üst yarı gövde üstü, alt yarı gövde altı; ön sağda.
const BOXES: Record<string, [number, number, number, number]> = {
  govde: [200, 135, 220, 110],
  'kalca-sol-on': [300, 70, 50, 34], 'kalca-sag-on': [300, 200, 50, 34], 'kalca-sol-arka': [100, 70, 50, 34], 'kalca-sag-arka': [100, 200, 50, 34],
  'bacak-sol-on': [330, 30, 60, 30], 'bacak-sag-on': [330, 240, 60, 30], 'bacak-sol-arka': [70, 30, 60, 30], 'bacak-sag-arka': [70, 240, 60, 30],
  'ust-arka': [140, 135, 60, 50], 'ust-orta': [205, 135, 40, 34], 'ust-on': [265, 135, 50, 50], bas: [360, 135, 50, 50], 'ust-arka-kose': [120, 175, 30, 24],
  'alt-orta': [200, 400, 120, 70], 'alt-arka': [100, 400, 60, 50],
}

export const KOPEK_ASSEMBLY: KitAssembly = {
  order: ORDER, steps: STEPS, slots: SLOTS, boxes: BOXES,
  tray: ['imu', 'bacak', 'buzzer', 'pil', 'govde', 'mesafe', 'pca', 'kalca', 'arduino', 'regulator'],
}

// ---------------- kablolama ----------------
/** Servo sırası = PCA9685 kanalı: bacak i (0 sol ön, 1 sağ ön, 2 sol arka, 3 sağ arka) için kalça 2i, diz 2i+1. */
export const SERVO_IDS = ['servoSolOnKalca', 'servoSolOnDiz', 'servoSagOnKalca', 'servoSagOnDiz', 'servoSolArkaKalca', 'servoSolArkaDiz', 'servoSagArkaKalca', 'servoSagArkaDiz'] as const
const SERVO_TR = ['sol ön kalça', 'sol ön diz', 'sağ ön kalça', 'sağ ön diz', 'sol arka kalça', 'sol arka diz', 'sağ arka kalça', 'sağ arka diz']
const SERVO_EN = ['front-left hip', 'front-left knee', 'front-right hip', 'front-right knee', 'rear-left hip', 'rear-left knee', 'rear-right hip', 'rear-right knee']
export const KOPEK_PIN_ROLES = ['CH0', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'CH7', 'TRIG', 'ECHO', 'BUZZER', 'SDA', 'SCL'] as const
export type KopekRole = (typeof KOPEK_PIN_ROLES)[number]
export const KOPEK_DEFAULT_PINS: Record<string, string | null> = {
  CH0: 'PCA 0', CH1: 'PCA 1', CH2: 'PCA 2', CH3: 'PCA 3', CH4: 'PCA 4', CH5: 'PCA 5', CH6: 'PCA 6', CH7: 'PCA 7', TRIG: 'D12', ECHO: 'D11', BUZZER: 'D10', SDA: 'A4', SCL: 'A5',
}

const LAYOUT: Array<[string, PartType, number, number]> = [
  ['uno', 'uno', 470, 420], ['pil', 'battery', 30, 470], ['reg', 'buck', 200, 470], ['pca', 'pca9685', 620, 210],
  ...SERVO_IDS.map((id, i): [string, PartType, number, number] => [id, 'servo', 20 + (i % 4) * 130, i < 4 ? 30 : 140]),
  ['imu', 'mpu6050', 640, 600], ['mesafe', 'hcsr04', 820, 40], ['buzzer', 'buzzer', 340, 640],
]

export function starterKopekCircuit(): Circuit {
  let c: Circuit = { parts: [], wires: [] }
  for (const [id, type, x, y] of LAYOUT) {
    const r = addPart(c, type, x, y)
    c = { ...r.circuit, parts: r.circuit.parts.map((p) => (p.id === r.part.id ? { ...p, id } : p)) }
  }
  return c
}

export const KOPEK_REFERENCE_WIRES: Array<[string, string]> = [
  ['pil.+', 'reg.VIN'], ['pil.-', 'reg.GND'], ['reg.GND', 'uno.GND'], ['pil.+', 'uno.VIN'],
  ...SERVO_IDS.flatMap((id, i): Array<[string, string]> => [[`${id}.VCC`, `pca.V${i}`], [`${id}.GND`, `pca.G${i}`], [`${id}.SIG`, `pca.S${i}`]]),
  ['reg.VOUT', 'pca.V+'], ['reg.GND', 'pca.GND2'],
  ['pca.VCC', 'uno.5V'], ['pca.GND', 'uno.GND'], ['pca.SDA', 'uno.A4'], ['pca.SCL', 'uno.A5'],
  ['imu.VCC', 'uno.5V'], ['imu.GND', 'uno.GND2'], ['imu.SDA', 'uno.A4'], ['imu.SCL', 'uno.A5'],
  ['mesafe.VCC', 'uno.5V'], ['mesafe.GND', 'uno.GND2'], ['mesafe.TRIG', 'uno.D12'], ['mesafe.ECHO', 'uno.D11'],
  ['buzzer.+', 'uno.D10'], ['buzzer.-', 'uno.GND3'],
]
const ref = (s: string): PinRef => { const i = s.lastIndexOf('.'); return { part: s.slice(0, i), pin: s.slice(i + 1) } }

export function referenceKopekCircuit(): Circuit {
  let c = starterKopekCircuit()
  for (const [a, b] of KOPEK_REFERENCE_WIRES) { const r = addWire(c, ref(a), ref(b)); if (r) c = r.circuit }
  return c
}

const UNO_IO = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5']

export interface KopekWiring extends KitWiring {
  /** 8 servonun durumu (1 çalışır, 0 bağlı değil). */
  servo: number[]
}

export function analyzeKopekWiring(circuit: Circuit | null): KopekWiring {
  const c = circuit ?? starterKopekCircuit()
  const A = analyzeCircuit(c)
  const has = (id: string) => c.parts.some((p) => p.id === id)
  const uno = c.parts.find((p) => p.type === 'uno')?.id ?? 'uno'
  const same = (a: string, b: string) => has(ref(a).part) && has(ref(b).part) && A.sameNet(ref(a), ref(b))
  const toUno = (r: string): string | null => {
    const p = ref(r)
    if (!has(p.part)) return null
    const hits = UNO_IO.filter((pin) => A.sameNet(p, { part: uno, pin }))
    return hits.length === 1 ? hits[0] : null
  }
  const v5 = (r: string) => same(r, `${uno}.5V`)
  const gnd = (r: string) => same(r, `${uno}.GND`)
  const checks: KitWiring['checks'] = []
  const chk = (id: string, ok: boolean, tr: string, en: string) => { checks.push({ id, ok, tr, en }); return ok }

  // ---- güç ----
  const power = chk('guc', same('pil.+', 'reg.VIN') && same('pil.-', 'reg.GND'), 'Pil (2S) regülatörün VIN ve GND girişine bağlı', 'Battery (2S) connected to the regulator VIN and GND')
  const common = chk('ortak-toprak', same('reg.GND', `${uno}.GND`), 'Regülatör ile Arduino’nun toprakları (GND) ortak', 'Regulator and Arduino share ground (GND)')
  const logic = chk('arduino-guc', same('pil.+', `${uno}.VIN`), 'Arduino pilden VIN ucuyla besleniyor', 'Arduino powered from the battery via VIN')
  const powered = power && common && logic

  // ---- pinler ----
  const pins: Record<string, string | null> = Object.fromEntries(KOPEK_PIN_ROLES.map((r) => [r, null]))
  const pca = c.parts.find((p) => p.type === 'pca9685')?.id ?? null
  /** Servonun sinyalinin bağlı olduğu tek kanal; kartsız eski kayıtta Uno pini. */
  const channel = (id: string): string | null => {
    if (!pca) return toUno(`${id}.SIG`)
    const hits = SERVO_IDS.map((_, n) => n).filter((n) => same(`${id}.SIG`, `${pca}.S${n}`))
    return hits.length === 1 ? `PCA ${hits[0]}` : null
  }
  SERVO_IDS.forEach((id, i) => { pins[`CH${i}`] = channel(id) })
  pins.TRIG = toUno('mesafe.TRIG'); pins.ECHO = toUno('mesafe.ECHO'); pins.BUZZER = toUno('buzzer.+')
  pins.SDA = toUno('imu.SDA'); pins.SCL = toUno('imu.SCL')
  const used = new Map<string, string[]>()
  for (const r of KOPEK_PIN_ROLES) { const p = pins[r]; if (p) used.set(p, [...(used.get(p) ?? []), r]) }
  const clash = [...used.entries()].filter(([, rs]) => rs.length > 1)
  chk('cakisma', clash.length === 0, clash.length ? `Aynı pine iki bağlantı: ${clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')}` : 'Her pin tek bir işte kullanılıyor',
    clash.length ? `Two connections on one pin: ${clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')}` : 'Every pin has a single job')
  for (const [, rs] of clash) for (const r of rs) pins[r] = null

  // ---- servo sürücü ----
  const pcaI2c = !pca || (same(`${pca}.SDA`, `${uno}.A4`) && same(`${pca}.SCL`, `${uno}.A5`))
  let pcaOk = true
  if (pca) {
    const vPlus5 = v5(`${pca}.V+`)
    const vPlus = chk('pca-guc', !vPlus5 && same(`${pca}.V+`, 'reg.VOUT') && same(`${pca}.GND2`, 'reg.GND'),
      vPlus5 ? 'PCA9685 V+ ucu Arduino 5V’a bağlı: servoların akımını Arduino veremez. V+ ucunu regülatör çıkışına (VOUT) bağla.' : 'PCA9685 servo beslemesi: V+ regülatör çıkışında (VOUT), GND ortak',
      vPlus5 ? 'PCA9685 V+ is on the Arduino 5V, which cannot supply the servos. Connect V+ to the regulator output (VOUT).' : 'PCA9685 servo supply: V+ on the regulator output (VOUT), common GND')
    const logicOk = chk('pca-mantik', (v5(`${pca}.VCC`) || same(`${pca}.VCC`, `${uno}.3V3`)) && gnd(`${pca}.GND`) && pcaI2c,
      'PCA9685 mantık ve I2C: VCC → 5V, GND, SDA → A4, SCL → A5', 'PCA9685 logic and I2C: VCC → 5V, GND, SDA → A4, SCL → A5')
    pcaOk = vPlus && logicOk
  }

  // ---- servolar ----
  const onUno5 = SERVO_IDS.some((id) => v5(`${id}.VCC`))
  const servo = SERVO_IDS.map((id, i) => (powered && pcaOk && same(`${id}.VCC`, 'reg.VOUT') && same(`${id}.GND`, 'reg.GND') && (pca ? pins[`CH${i}`] === `PCA ${i}` : !!pins[`CH${i}`]) ? 1 : 0))
  chk('servo-guc', !onUno5 && SERVO_IDS.every((id) => same(`${id}.VCC`, 'reg.VOUT')),
    onUno5 ? 'Servolar Arduino 5V’a bağlı: 8 servo ~2 A çeker, Arduino bunu veremez. Servo VCC’lerini PCA9685 V+ sırasına bağla.' : 'Bütün servoların VCC’si regülatörden besleniyor (PCA9685 V+ sırası)',
    onUno5 ? 'Servos on the Arduino 5V: 8 servos draw ~2 A, the Arduino cannot supply that. Connect servo VCC to the PCA9685 V+ row.' : 'All servo VCC pins are fed by the regulator (PCA9685 V+ row)')
  SERVO_IDS.forEach((id, i) => chk(`servo-${i}`, servo[i] === 1,
    `Servo ${i} (${SERVO_TR[i]}): üç ucu da PCA9685 kanal ${i}’de (sinyal, V+, GND)`,
    `Servo ${i} (${SERVO_EN[i]}): all three wires on PCA9685 channel ${i} (signal, V+, GND)`))

  // ---- sensörler ----
  const sensors: string[] = []
  const legsOk = servo.every((s) => s === 1)
  if (servo.some((s) => s === 1)) sensors.push('legs')
  const i2c = (v5('imu.VCC') || same('imu.VCC', `${uno}.3V3`)) && gnd('imu.GND') && pins.SDA === 'A4' && pins.SCL === 'A5'
  if (chk('i2c', i2c, 'MPU6050: VCC, GND, SDA → A4, SCL → A5', 'MPU6050: VCC, GND, SDA → A4, SCL → A5')) sensors.push('gyro')
  if (chk('mesafe', v5('mesafe.VCC') && gnd('mesafe.GND') && !!pins.TRIG && !!pins.ECHO, 'Mesafe sensörü: VCC 5V, GND, TRIG ve ECHO dijital pinlerde', 'Distance sensor: VCC 5V, GND, TRIG and ECHO on digital pins')) sensors.push('distance')
  if (chk('buzzer', !!pins.BUZZER && gnd('buzzer.-'), 'Buzzer: + bir pine, - GND’ye', 'Buzzer: + to a pin, - to GND')) sensors.push('buzzer')

  // Kartsız eski kayıtta I2C hattını MPU6050 temsil ediyordu: o hat yoksa servolar çalışmaz. Kartlı devrede `pcaOk` yeter.
  const servoFinal = pca || i2c ? servo : servo.map(() => 0)
  return { pins, sensors: servoFinal.some((s) => s) ? sensors : sensors.filter((s) => s !== 'legs'), driveOk: powered && legsOk && (!!pca || i2c), checks, servo: servoFinal }
}

/** Temel robot köpek profili (sağlam kablolama). */
export const KOPEK_PROFILE: RobotProfile = {
  id: 'ozel',
  title: 'Robot Köpek',
  summary: 'Dört bacaklı, 8 SG90 servolu robot köpek: PCA9685 servo sürücü, başta HC-SR04 mesafe sensörü, MPU6050 jiroskop ve buzzer. Yürüyüş türü hız ile denge arasında seçimdir.',
  wheelBase: 0.1, wheelDiameter: 0.05, radius: 0.1, maxDegPerS: 600,
  turnSlip: 0.9,
  sensors: ['legs', 'distance', 'gyro', 'buzzer'],
  lights: 'status',
  mounts: { distance: { x: 0.12, y: 0 } },
  legs: { servo: [1, 1, 1, 1, 1, 1, 1, 1], vmax: 0.2 },
}

export function kopekProfile(w: KitWiring): RobotProfile {
  const servo = Array.isArray(w.servo) ? (w.servo as number[]) : [0, 0, 0, 0, 0, 0, 0, 0]
  return {
    ...KOPEK_PROFILE,
    title: 'Senin robot köpeğin',
    sensors: KOPEK_PROFILE.sensors.filter((s) => w.sensors.includes(s)),
    legs: { ...KOPEK_PROFILE.legs!, servo },
  }
}
