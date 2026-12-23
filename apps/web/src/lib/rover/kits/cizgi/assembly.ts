// Çizgi izleyen robotun montajı: adımlar ve yuvalar. Sıra/yuva denetimi ortak (kit.ts: kitPlaceStep).
import type { KitPart, KitStep, Text } from '../../kit'

const t = (tr: string, en: string): Text => ({ tr, en })
const part = (id: string, qty: number, name: Text, note: Text): KitPart => ({ id, qty, name, note })

export const ORDER = ['sasi', 'motorlar', 'tekerler', 'sarhos-teker', 'sensorler', 'pil', 'arduino', 'surucu', 'led', 'buzzer'] as const
/** Parça tepsisindeki karışık sıra. */
export const TRAY = ['arduino', 'tekerler', 'buzzer', 'sasi', 'surucu', 'sensorler', 'sarhos-teker', 'led', 'motorlar', 'pil'] as const

/** 400×530 tuval: üst yarı gövde üstü, alt yarı gövde altı; ön sağda, robotun solu yukarıda. [merkez x, merkez y, en, boy] */
export const BOXES: Record<string, [number, number, number, number]> = {
  'ust-arka': [90, 135, 80, 110], 'ust-orta': [195, 135, 100, 100], 'ust-on': [295, 135, 80, 90],
  'kose-on': [352, 46, 56, 44], 'kose-arka': [48, 46, 56, 44],
  'govde': [200, 400, 90, 60],
  'ic-sol-arka': [110, 342, 70, 46], 'ic-sag-arka': [110, 458, 70, 46],
  'dis-sol-arka': [110, 292, 70, 36], 'dis-sag-arka': [110, 508, 70, 36],
  'alt-on-orta': [285, 400, 56, 56], 'burun-sol': [360, 370, 50, 46], 'burun-sag': [360, 430, 50, 46],
}

// Yuva adları konuma göre: neyin nereye gideceğini öğrenci düşünür.
export const SLOTS: Record<string, Text> = {
  'govde': t('Gövdenin yeri', 'Body position'),
  'ic-sol-arka': t('Şasi altı, arka sol kenar', 'Under the chassis, rear left edge'),
  'ic-sag-arka': t('Şasi altı, arka sağ kenar', 'Under the chassis, rear right edge'),
  'dis-sol-arka': t('Şasi dışı, arka sol', 'Outside the chassis, rear left'),
  'dis-sag-arka': t('Şasi dışı, arka sağ', 'Outside the chassis, rear right'),
  'alt-on-orta': t('Şasi altı, ön orta', 'Under the chassis, front middle'),
  'burun-sol': t('Şasi altı, en ön sol', 'Under the chassis, very front left'),
  'burun-sag': t('Şasi altı, en ön sağ', 'Under the chassis, very front right'),
  'ust-arka': t('Şasi üstü, arka orta', 'Top of the chassis, rear middle'),
  'ust-orta': t('Şasi üstü, tam orta', 'Top of the chassis, centre'),
  'ust-on': t('Şasi üstü, orta ön', 'Top of the chassis, middle front'),
  'kose-on': t('Şasi üstü, ön köşe', 'Top of the chassis, front corner'),
  'kose-arka': t('Şasi üstü, arka köşe', 'Top of the chassis, rear corner'),
}

export const STEPS: Record<string, KitStep> = {
  sasi: {
    title: t('Şasi', 'Chassis'),
    desc: t('Akrilik şasiyi masaya koy. Her şey bunun üstüne ve altına kurulacak.', 'Put the acrylic chassis on the table. Everything mounts on and under it.'),
    parts: [part('sasi', 1, t('2WD akrilik şasi', '2WD acrylic chassis'), t('Koruyucu kâğıdını sök', 'Peel off the protective film'))],
    slots: ['govde'],
    why: t('Şasi robotun temelidir; gövde yerine koy.', 'The chassis is the base; put it in the body position.'),
  },
  motorlar: {
    title: t('Motorlar', 'Motors'),
    desc: t('2 TT dişli motoru şasinin arkasına, milleri dışa bakacak şekilde tak.', 'Mount the 2 TT gear motors at the rear, shafts pointing out.'),
    parts: [part('tt-motor', 2, t('TT dişli motor', 'TT gear motor'), t('Kabloları içe dönük', 'Wires facing inward'))],
    slots: ['ic-sol-arka', 'ic-sag-arka'],
    why: t('Tahrik motorları arkada, iki yanda durur; öne sensörler gelecek.', 'Drive motors sit at the rear on both sides; the front is for sensors.'),
  },
  tekerler: {
    title: t('Tekerler', 'Wheels'),
    desc: t('2 tekeri motor millerine şasinin dışından geçir.', 'Push the 2 wheels onto the motor shafts from outside.'),
    parts: [part('teker', 2, t('Teker', 'Wheel'), t('Mile sonuna kadar bastır', 'Press fully onto the shaft'))],
    slots: ['dis-sol-arka', 'dis-sag-arka'],
    why: t('Teker motor miline takılır ve serbest dönmesi için şasinin dışında durur.', 'A wheel fits the motor shaft and sits outside the chassis to spin freely.'),
  },
  'sarhos-teker': {
    title: t('Sarhoş teker', 'Caster wheel'),
    desc: t('Sarhoş tekeri şasinin ön alt ortasına vidala.', 'Screw the caster under the front middle of the chassis.'),
    parts: [part('sarhos', 1, t('Sarhoş teker', 'Caster wheel'), t('Her yöne döner', 'Turns in any direction'))],
    slots: ['alt-on-orta'],
    why: t('İki tahrik tekeri arkada; üçüncü dayanak önde ve ortada olmalı ki robot dengede dursun.', 'With two drive wheels at the rear, the third support goes front and centre.'),
  },
  sensorler: {
    title: t('Çizgi sensörleri', 'Line sensors'),
    desc: t('2 IR çizgi sensörünü en öne, alt yüze, yere bakacak şekilde yan yana tak.', 'Mount the 2 IR line sensors side by side at the very front, facing the floor.'),
    parts: [part('ir-cizgi', 2, t('IR çizgi sensörü', 'IR line sensor'), t('Yere 5–10 mm mesafe', '5–10 mm above the floor'))],
    slots: ['burun-sol', 'burun-sag'],
    why: t('Sensörler tekerlerden ne kadar öndeyse çizgiyi o kadar erken görür; sol ve sağda dururlar.', 'The further ahead of the wheels, the earlier the line is seen; one left, one right.'),
  },
  pil: {
    title: t('Pil yuvası', 'Battery holder'),
    desc: t('2’li 18650 yuvasını ve anahtarı şasinin üstünde arkaya, motorların üzerine koy.', 'Put the 2-cell 18650 holder and switch on top at the rear, over the motors.'),
    parts: [
      part('pil-yuva', 1, t('2’li 18650 pil yuvası', '2-cell 18650 holder'), t('Kırmızı kablo artı uçtur', 'Red wire is positive')),
      part('pil', 2, t('18650 pil', '18650 cell'), t('Yönüne dikkat; en son takılır', 'Mind polarity; insert last')),
      part('anahtar', 1, t('Açma-kapama anahtarı', 'Power switch'), t('Artı kabloya seri bağlanır', 'Wired in series with positive')),
    ],
    slots: ['ust-arka'],
    why: t('Ağır piller tahrik tekerlerinin üstünde durursa tekerler patinaj yapmaz.', 'Heavy cells over the drive wheels stop them from slipping.'),
  },
  arduino: {
    title: t('Arduino Uno', 'Arduino Uno'),
    desc: t('Arduino’yu şasinin üstünde ortaya vidala.', 'Screw the Arduino to the centre of the chassis.'),
    parts: [part('uno', 1, t('Arduino Uno', 'Arduino Uno'), t('USB kablosu ile', 'With USB cable'))],
    slots: ['ust-orta'],
    why: t('Arduino ortada olursa sensör, sürücü ve pil kabloları kısa kalır.', 'In the centre the sensor, driver and battery wires stay short.'),
  },
  surucu: {
    title: t('Motor sürücü', 'Motor driver'),
    desc: t('L298N sürücüyü Arduino’nun önüne tak.', 'Mount the L298N driver ahead of the Arduino.'),
    parts: [part('l298n', 1, t('L298N motor sürücü', 'L298N motor driver'), t('Soğutucu yukarı baksın', 'Heatsink facing up'))],
    slots: ['ust-on'],
    why: t('Arkada piller, ortada Arduino var; sürücünün yeri orta ön bölümdür.', 'The battery is at the rear and Arduino in the centre; the driver goes middle front.'),
  },
  led: {
    title: t('LED', 'LED'),
    desc: t('Durum LED’ini ön köşeye tak.', 'Fit the status LED on the front corner.'),
    parts: [part('led', 1, t('LED ve 220 Ω direnç', 'LED with 220 Ω resistor'), t('Uzun bacak artı', 'Long leg is positive'))],
    slots: ['kose-on'],
    why: t('LED robot giderken kolay görülmeli: ön köşeye konur.', 'The LED should be easy to see while driving: front corner.'),
  },
  buzzer: {
    title: t('Buzzer', 'Buzzer'),
    desc: t('Buzzerı arka köşeye tak.', 'Fit the buzzer on the rear corner.'),
    parts: [part('buzzer', 1, t('Buzzer', 'Buzzer'), t('Artı bacağı uzun olan', 'Long leg is positive'))],
    slots: ['kose-arka'],
    why: t('Buzzer sensör ve kartların yerini kapatmamalı; arka köşeye konur.', 'The buzzer must not take sensor or board space; rear corner.'),
  },
}
