// Rover montajının saf mantığı: adımlar, yuvalar, sıra/yuva denetimi ve "Gerekenler" listesi.
import { ASSEMBLY_STEPS, type AssemblyState, type AssemblyStepId } from './contract'

export interface Text { tr: string; en: string }
export interface Part { id: string; name: Text; qty: number; note: Text }
export interface Step {
  title: Text
  desc: Text
  parts: Part[]
  /** Parçaların oturduğu yuvalar; birden çoksa her birine bir parça konur. */
  slots: SlotId[]
  /** Yanlış yuvaya konunca gösterilen neden. */
  why: Text
}

const t = (tr: string, en: string): Text => ({ tr, en })
const part = (id: string, qty: number, name: Text, note: Text): Part => ({ id, qty, name, note })

// Yuva adları işleve değil konuma göre: öğrenci neyin nereye gideceğini kendisi düşünsün.
export const SLOTS = {
  'alt-plaka': t('Alt katın yeri', 'Lower deck position'),
  'motor-sol-on': t('Alt kat, sol ön iç', 'Lower deck, front left inside'),
  'motor-sag-on': t('Alt kat, sağ ön iç', 'Lower deck, front right inside'),
  'motor-sol-arka': t('Alt kat, sol arka iç', 'Lower deck, rear left inside'),
  'motor-sag-arka': t('Alt kat, sağ arka iç', 'Lower deck, rear right inside'),
  'teker-sol-on': t('Alt kat dışı, sol ön', 'Outside lower deck, front left'),
  'teker-sag-on': t('Alt kat dışı, sağ ön', 'Outside lower deck, front right'),
  'teker-sol-arka': t('Alt kat dışı, sol arka', 'Outside lower deck, rear left'),
  'teker-sag-arka': t('Alt kat dışı, sağ arka', 'Outside lower deck, rear right'),
  'pil-yuvasi': t('Alt kat, orta arka', 'Lower deck, middle rear'),
  'ara-sol-on': t('Alt kat, sol ön köşe deliği', 'Lower deck, front left corner hole'),
  'ara-sag-on': t('Alt kat, sağ ön köşe deliği', 'Lower deck, front right corner hole'),
  'ara-sol-arka': t('Alt kat, sol arka köşe deliği', 'Lower deck, rear left corner hole'),
  'ara-sag-arka': t('Alt kat, sağ arka köşe deliği', 'Lower deck, rear right corner hole'),
  'cizgi-sol': t('Alt katın alt yüzü, ön sol', 'Underside, front left'),
  'cizgi-sag': t('Alt katın alt yüzü, ön sağ', 'Underside, front right'),
  'renk-orta': t('Alt katın alt yüzü, orta', 'Underside, middle'),
  'tampon-on': t('Alt kat, en ön kenar', 'Lower deck, front edge'),
  'ust-plaka': t('Üst katın yeri', 'Upper deck position'),
  'arduino-yuva': t('Üst kat, arka', 'Upper deck, rear'),
  'imu-orta': t('Üst kat, tam orta', 'Upper deck, centre'),
  'surucu-yuva': t('Üst kat, orta ön', 'Upper deck, middle front'),
  'servo-on': t('Üst kat, ön orta', 'Upper deck, front centre'),
  'ldr-sol': t('Üst kat, ön sol köşe', 'Upper deck, front left corner'),
  'ldr-sag': t('Üst kat, ön sağ köşe', 'Upper deck, front right corner'),
  'buzzer-arka': t('Üst kat, arka sağ köşe', 'Upper deck, rear right corner'),
} satisfies Record<string, Text>
export type SlotId = keyof typeof SLOTS

export const STEPS: Record<AssemblyStepId, Step> = {
  'alt-kat': {
    title: t('Alt kat', 'Lower deck'),
    desc: t('Alt akrilik plakayı masaya koy. Her şey bunun üstüne kurulacak.', 'Put the lower acrylic plate on the table. Everything is built on it.'),
    parts: [part('alt-plaka', 1, t('Alt akrilik kat', 'Lower acrylic deck'), t('Koruyucu kâğıdını sök', 'Peel off the protective film'))],
    slots: ['alt-plaka'],
    why: t('Alt kat en alttaki temeldir; aşağıdaki alt kat yerine koy.', 'The lower deck is the foundation; place it in the lower position.'),
  },
  motorlar: {
    title: t('Motorlar', 'Motors'),
    desc: t('4 TT motoru braketleriyle alt katın dört köşesine yakın tak. Miller dışa baksın.', 'Mount the 4 TT motors with brackets near the four corners, shafts pointing out.'),
    parts: [
      part('tt-motor', 4, t('TT dişli motor', 'TT gear motor'), t('Kabloları içe dönük', 'Wires facing inward')),
      part('motor-braket', 4, t('Motor braketi', 'Motor bracket'), t('Motoru plakaya sabitler', 'Holds the motor to the plate')),
    ],
    slots: ['motor-sol-on', 'motor-sag-on', 'motor-sol-arka', 'motor-sag-arka'],
    why: t('Motorun mili tekere ulaşmalı; motor alt katın yan kenarlarının iç tarafına takılır.', 'The shaft must reach the wheel; motors go just inside the side edges of the lower deck.'),
  },
  tekerler: {
    title: t('Tekerler', 'Wheels'),
    desc: t('4 tekeri motor millerine, plakanın dışından geçir.', 'Push the 4 wheels onto the motor shafts from outside the plate.'),
    parts: [part('teker', 4, t('65 mm teker', '65 mm wheel'), t('Mile sonuna kadar bastır', 'Press fully onto the shaft'))],
    slots: ['teker-sol-on', 'teker-sag-on', 'teker-sol-arka', 'teker-sag-arka'],
    why: t('Teker motor miline takılır ve serbest dönebilmesi için plakanın dışında durur.', 'A wheel fits on a motor shaft and sits outside the plate so it can spin freely.'),
  },
  pil: {
    title: t('Pil yuvası ve anahtar', 'Battery holder and switch'),
    desc: t('2’li 18650 yuvasını ve anahtarı alt katın arka-orta bölümüne yerleştir.', 'Place the 2-cell 18650 holder and switch in the middle rear of the lower deck.'),
    parts: [
      part('pil-yuva', 1, t('2’li 18650 pil yuvası', '2-cell 18650 holder'), t('Kırmızı kablo artı uçtur', 'Red wire is positive')),
      part('pil', 2, t('18650 pil', '18650 cell'), t('Yönüne dikkat; en son takılır', 'Mind polarity; insert last')),
      part('anahtar', 1, t('Açma-kapama anahtarı', 'Power switch'), t('Artı kabloya seri bağlanır', 'Wired in series with positive')),
    ],
    slots: ['pil-yuvasi'],
    why: t('Piller en ağır parçadır; rover devrilmesin diye alçakta ve arka-ortada durmalı.', 'Cells are the heaviest part; keep them low and middle rear so the rover stays stable.'),
  },
  'ara-parca': {
    title: t('Ara parçalar', 'Standoffs'),
    desc: t('4 M3 ara parçayı alt katın köşe deliklerine vidala.', 'Screw the 4 M3 standoffs into the corner holes of the lower deck.'),
    parts: [part('ara-parca', 4, t('M3 ara parça', 'M3 standoff'), t('Vidalarıyla birlikte', 'With their screws'))],
    slots: ['ara-sol-on', 'ara-sag-on', 'ara-sol-arka', 'ara-sag-arka'],
    why: t('Ara parçalar üst katı dört köşeden taşır; köşe deliklerine takılır.', 'Standoffs carry the upper deck at four corners; they go into the corner holes.'),
  },
  'ust-kat': {
    title: t('Üst kat', 'Upper deck'),
    desc: t('Üst akrilik plakayı ara parçaların üstüne oturtup vidala.', 'Seat the upper acrylic plate on the standoffs and screw it down.'),
    parts: [part('ust-plaka', 1, t('Üst akrilik kat', 'Upper acrylic deck'), t('Kabloları deliklerden yukarı al', 'Feed wires up through the holes'))],
    slots: ['ust-plaka'],
    why: t('Üst kat alt katın üzerine, ara parçaların tepesine gelir.', 'The upper deck goes above the lower deck, on top of the standoffs.'),
  },
  arduino: {
    title: t('Arduino Uno', 'Arduino Uno'),
    desc: t('Arduino’yu üst katın arkasına, USB girişi dışa bakacak şekilde vidala.', 'Screw the Arduino to the rear of the upper deck, USB port facing out.'),
    parts: [part('uno', 1, t('Arduino Uno', 'Arduino Uno'), t('USB kablosu ile', 'With USB cable'))],
    slots: ['arduino-yuva'],
    why: t('USB girişine kolay erişmek için Arduino üst katın arkasına konur.', 'The Arduino sits at the rear of the upper deck so the USB port stays reachable.'),
  },
  surucu: {
    title: t('Motor sürücü', 'Motor driver'),
    desc: t('L298N sürücüyü Arduino’nun önüne, üst katın orta-ön bölümüne tak.', 'Mount the L298N driver ahead of the Arduino, middle front of the upper deck.'),
    parts: [part('l298n', 1, t('L298N motor sürücü', 'L298N motor driver'), t('Soğutucu yukarı baksın', 'Heatsink facing up'))],
    slots: ['surucu-yuva'],
    why: t('Sürücü hem motor kablolarına hem Arduino’ya yakın olmalı: üst katın orta-ön bölümü.', 'The driver must be close to both motor wires and Arduino: middle front of the upper deck.'),
  },
  'servo-mesafe': {
    title: t('Servo ve mesafe sensörü', 'Servo and distance sensor'),
    desc: t('SG90 servoyu öne sabitle, üstüne HC-SR04 sensörünü tak.', 'Fix the SG90 servo at the front and mount the HC-SR04 on it.'),
    parts: [
      part('sg90', 1, t('SG90 servo', 'SG90 servo'), t('Takmadan önce ortaya (90°) al', 'Centre it (90°) before mounting')),
      part('hc-sr04', 1, t('HC-SR04 mesafe sensörü', 'HC-SR04 distance sensor'), t('Gözleri ileri baksın', 'Eyes facing forward')),
    ],
    slots: ['servo-on'],
    why: t('Mesafe sensörü gidilen yönü görmeli; en önde ve ortada durur.', 'The distance sensor must see where you are going: front and centre.'),
  },
  cizgi: {
    title: t('Çizgi sensörleri', 'Line sensors'),
    desc: t('2 IR çizgi sensörünü alt katın alt yüzüne, ön sol ve ön sağa tak.', 'Mount the 2 IR line sensors under the lower deck, front left and right.'),
    parts: [part('ir-cizgi', 2, t('IR çizgi sensörü', 'IR line sensor'), t('Yere 5–10 mm mesafe', '5–10 mm above the floor'))],
    slots: ['cizgi-sol', 'cizgi-sag'],
    why: t('Çizgi sensörü yere bakar ve çizgiyi erken görmek için önde, iki yanda durur.', 'A line sensor faces the floor and sits front left/right to see the line early.'),
  },
  renk: {
    title: t('Renk sensörü', 'Colour sensor'),
    desc: t('TCS34725 renk sensörünü alt katın alt yüzünde ortaya tak.', 'Mount the TCS34725 colour sensor under the middle of the lower deck.'),
    parts: [part('tcs34725', 1, t('TCS34725 renk sensörü', 'TCS34725 colour sensor'), t('I2C ile bağlanır', 'Connects over I2C'))],
    slots: ['renk-orta'],
    why: t('Renk sensörü zemindeki renk bölgesini okur: alt yüzde, ortada olmalı.', 'The colour sensor reads floor zones: underside, in the middle.'),
  },
  tampon: {
    title: t('Tampon anahtarı', 'Bumper switch'),
    desc: t('Tampon anahtarını en ön kenara tak.', 'Fit the bumper switch on the very front edge.'),
    parts: [part('tampon', 1, t('Tampon anahtarı', 'Bumper switch'), t('Kolu dışa taşmalı', 'Lever sticks out'))],
    slots: ['tampon-on'],
    why: t('Tampon çarpınca basılmalı; roverın en ön ucunda olmalı.', 'The bumper must be pressed on impact, so it goes at the very front.'),
  },
  ldr: {
    title: t('Işık sensörleri', 'Light sensors'),
    desc: t('2 LDR’yi üst katın ön sol ve ön sağ köşesine tak.', 'Put the 2 LDRs on the front left and right corners of the upper deck.'),
    parts: [part('ldr', 2, t('LDR ışık sensörü', 'LDR light sensor'), t('10 kΩ dirençle', 'With a 10 kΩ resistor'))],
    slots: ['ldr-sol', 'ldr-sag'],
    why: t('Işığın yönünü bulmak için iki LDR önde, birbirinden uzak iki köşede olmalı.', 'To find the light direction the two LDRs sit far apart on the front corners.'),
  },
  imu: {
    title: t('Denge sensörü', 'Motion sensor'),
    desc: t('MPU6050’yi üst katın tam ortasına düz olarak yapıştır.', 'Fix the MPU6050 flat in the centre of the upper deck.'),
    parts: [part('mpu6050', 1, t('MPU6050 ivme/jiroskop', 'MPU6050 accel/gyro'), t('I2C ile bağlanır', 'Connects over I2C'))],
    slots: ['imu-orta'],
    why: t('Dönüşü doğru ölçmesi için MPU6050 roverın dönme merkezine yakın, ortada durur.', 'To measure turning well the MPU6050 sits in the centre, near the rotation point.'),
  },
  buzzer: {
    title: t('Buzzer', 'Buzzer'),
    desc: t('Buzzerı üst katın arka sağ köşesine tak.', 'Fit the buzzer on the rear right corner of the upper deck.'),
    parts: [part('buzzer', 1, t('Buzzer', 'Buzzer'), t('Artı bacağı uzun olan', 'Long leg is positive'))],
    slots: ['buzzer-arka'],
    why: t('Buzzer sensörlerin ve kartların yerini kapatmamalı; arka köşeye konur.', 'The buzzer must not take sensor or board space; it goes in the rear corner.'),
  },
}

export const nextStep = (state: AssemblyState): AssemblyStepId | null => ASSEMBLY_STEPS.find((id) => !state.done.includes(id)) ?? null

export const isComplete = (state: AssemblyState): boolean => nextStep(state) === null

export interface PlaceResult { state: AssemblyState; ok: boolean; why?: Text }

/** Adımın parçasını yuvaya koyar. Sıra dışı deneme reddedilir; sıradaki adımda yanlış yuva hata sayılır. */
export function placeStep(state: AssemblyState, stepId: AssemblyStepId, slotId: string): PlaceResult {
  if (state.done.includes(stepId)) return { state, ok: false, why: t('Bu parça zaten takılı.', 'This part is already mounted.') }
  const next = nextStep(state)
  if (next && next !== stepId) {
    const n = STEPS[next].title
    return { state, ok: false, why: t(`Sırası gelmedi: önce “${n.tr}” adımını tamamla.`, `Not yet: finish “${n.en}” first.`) }
  }
  const step = STEPS[stepId]
  if (!(step.slots as string[]).includes(slotId)) return { state: { ...state, mistakes: state.mistakes + 1 }, ok: false, why: step.why }
  return { state: { ...state, done: [...state.done, stepId] }, ok: true }
}

/** "Gerekenler" listesi, kurulum sırasıyla. */
export const bom = (): Part[] => ASSEMBLY_STEPS.flatMap((id) => STEPS[id].parts)
