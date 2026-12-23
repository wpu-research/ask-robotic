// Kıskaçlı robot montajı: 2 tekerli şasi, önde SG90 kıskaç. Adımlar, yuvalar ve çizim kutuları (saf veri).
import type { KitAssembly, KitPart, KitStep, Text } from '../../kit'

const t = (tr: string, en: string): Text => ({ tr, en })
const part = (id: string, qty: number, name: Text, note: Text): KitPart => ({ id, qty, name, note })

// Yuva adları işleve değil konuma göre.
const SLOTS: Record<string, Text> = {
  'sasi-yeri': t('Şasinin yeri', 'Chassis position'),
  'motor-sol': t('Alt yüz, sol arka iç', 'Underside, rear left inside'),
  'motor-sag': t('Alt yüz, sağ arka iç', 'Underside, rear right inside'),
  'teker-sol': t('Şasi dışı, sol arka', 'Outside chassis, rear left'),
  'teker-sag': t('Şasi dışı, sağ arka', 'Outside chassis, rear right'),
  'on-destek': t('Alt yüz, ön orta', 'Underside, front centre'),
  'alt-orta': t('Alt yüz, orta', 'Underside, middle'),
  'ust-arka': t('Üst yüz, arka', 'Top side, rear'),
  'ust-orta': t('Üst yüz, orta', 'Top side, middle'),
  'ust-on': t('Üst yüz, ön kenar', 'Top side, front edge'),
  burun: t('Şasinin önünde, zemine yakın', 'In front of the chassis, near the floor'),
  'parmak-arasi': t('İki parmağın dibi', 'Between the two fingers'),
  'burun-alti': t('Alt yüz, en ön kenar', 'Underside, front edge'),
}

const STEPS: Record<string, KitStep> = {
  sasi: {
    title: t('Şasi', 'Chassis'),
    desc: t('2WD akrilik şasiyi masaya koy. Her şey bunun üstüne ve altına takılacak.', 'Put the 2WD acrylic chassis on the table. Everything mounts on or under it.'),
    parts: [part('sasi', 1, t('2WD akrilik şasi', '2WD acrylic chassis'), t('Koruyucu kâğıdını sök', 'Peel off the protective film'))],
    slots: ['sasi-yeri'],
    why: t('Şasi temeldir; kendi yerine koy.', 'The chassis is the foundation; put it in its own place.'),
  },
  motorlar: {
    title: t('Motorlar', 'Motors'),
    desc: t('2 TT motoru şasinin altında arkaya sabitle. Miller dışa baksın.', 'Fix the 2 TT motors under the rear of the chassis, shafts pointing out.'),
    parts: [part('tt-motor', 2, t('TT dişli motor', 'TT gear motor'), t('Kabloları içe dönük', 'Wires facing inward'))],
    slots: ['motor-sol', 'motor-sag'],
    why: t('Motorun mili tekere ulaşmalı; motorlar arkada, yan kenarların iç tarafındadır.', 'The shaft must reach the wheel; motors sit at the rear, just inside the side edges.'),
  },
  tekerler: {
    title: t('Tekerler', 'Wheels'),
    desc: t('2 tekeri motor millerine dışarıdan geçir.', 'Push the 2 wheels onto the motor shafts from outside.'),
    parts: [part('teker', 2, t('56 mm teker', '56 mm wheel'), t('Mile sonuna kadar bastır', 'Press fully onto the shaft'))],
    slots: ['teker-sol', 'teker-sag'],
    why: t('Teker motor miline takılır ve serbest dönmek için şasinin dışında durur.', 'A wheel fits on a motor shaft and sits outside the chassis so it can spin.'),
  },
  'sarhos-teker': {
    title: t('Sarhoş teker', 'Caster wheel'),
    desc: t('Üçüncü destek noktasını öne tak: robot iki teker ve sarhoş teker üstünde durur.', 'Add the third support at the front: the robot stands on two wheels and the caster.'),
    parts: [part('sarhos-teker', 1, t('Sarhoş teker', 'Caster wheel'), t('Serbest döndüğünü dene', 'Check that it turns freely'))],
    slots: ['on-destek'],
    why: t('Tahrik tekerleri arkada: dengeyi sağlayan destek önde olmalı.', 'The drive wheels are at the rear: the support goes at the front.'),
  },
  pil: {
    title: t('Pil yuvası', 'Battery holder'),
    desc: t('2’li 18650 yuvasını alt yüzün ortasına yerleştir. Ağırlık alçakta kalsın.', 'Place the 2-cell 18650 holder in the middle of the underside to keep the weight low.'),
    parts: [
      part('pil-yuva', 1, t('2’li 18650 pil yuvası', '2-cell 18650 holder'), t('Anahtarına dışarıdan erişilsin', 'Keep the switch reachable')),
      part('pil', 2, t('18650 pil', '18650 cell'), t('Yönüne dikkat; en son takılır', 'Mind polarity; insert last')),
    ],
    slots: ['alt-orta'],
    why: t('Pil en ağır parçadır; ortada ve altta olursa robot küp taşırken devrilmez.', 'The battery is the heaviest part; low and central keeps the robot stable with a cube.'),
  },
  arduino: {
    title: t('Arduino Uno', 'Arduino Uno'),
    desc: t('Arduino Uno’yu yükselticilerle üst yüzün arkasına vidala. USB girişi dışarı baksın.', 'Screw the Arduino Uno on standoffs at the rear of the top side, USB facing out.'),
    parts: [part('uno', 1, t('Arduino Uno', 'Arduino Uno'), t('USB kablosu rahat takılmalı', 'USB must be reachable'))],
    slots: ['ust-arka'],
    why: t('Kod yüklerken USB’ye ulaşman gerekir: Uno arkada durur.', 'You need the USB port to upload code: the Uno goes at the rear.'),
  },
  surucu: {
    title: t('L298N sürücü', 'L298N driver'),
    desc: t('L298N sürücüyü üst yüzün ortasına tak; motor kabloları alttan rahatça gelsin.', 'Mount the L298N in the middle of the top side so motor wires reach it from below.'),
    parts: [part('l298n', 1, t('L298N motor sürücü', 'L298N motor driver'), t('Soğutucunun çevresi açık kalsın', 'Leave room around the heatsink'))],
    slots: ['ust-orta'],
    why: t('Sürücü, motorlarla Arduino’nun arasında, ortada durur.', 'The driver sits between the motors and the Arduino, in the middle.'),
  },
  mesafe: {
    title: t('Mesafe sensörü', 'Distance sensor'),
    desc: t('HC-SR04’ü braketiyle ön kenara, ileri bakacak şekilde tak.', 'Mount the HC-SR04 on its bracket at the front edge, facing forward.'),
    parts: [part('hcsr04', 1, t('HC-SR04 ultrasonik sensör', 'HC-SR04 ultrasonic sensor'), t('Gözlerin önü kapanmasın', 'Do not block the eyes'))],
    slots: ['ust-on'],
    why: t('Sensör önündeki küpü görmeli: ön kenarda ve ileri bakar.', 'The sensor must see the cube ahead: front edge, facing forward.'),
  },
  kiskac: {
    title: t('Servo kıskaç', 'Servo gripper'),
    desc: t('SG90 servoyu ve iki parmaklı kıskacı şasinin önüne, küp yüksekliğine tak.', 'Mount the SG90 servo and the two-finger gripper at the front, at cube height.'),
    parts: [
      part('sg90', 1, t('SG90 mikro servo', 'SG90 micro servo'), t('Takmadan önce orta açıya al', 'Centre it before mounting')),
      part('kiskac-parmak', 1, t('İki parmaklı kıskaç', 'Two-finger gripper'), t('Parmaklar sıkışmadan açılmalı', 'Fingers must open freely')),
    ],
    slots: ['burun'],
    why: t('Kıskaç küpü yerden tutar: önde ve alçakta olmalı.', 'The gripper picks cubes off the floor: front and low.'),
  },
  renk: {
    title: t('Renk sensörü', 'Colour sensor'),
    desc: t('IR renk (yansıma) sensörünü parmakların dibine, tutulan küpe bakacak şekilde tak.', 'Fit the IR colour (reflectance) sensor between the fingers, facing the held cube.'),
    parts: [part('ir-renk', 1, t('IR renk sensörü (analog çıkış)', 'IR colour sensor (analog out)'), t('Küpe 3-8 mm mesafede', '3-8 mm from the cube'))],
    slots: ['parmak-arasi'],
    why: t('Sensör tuttuğun küpün rengini okuyacak: kıskacın içine bakmalı.', 'The sensor reads the held cube: it must look into the gripper.'),
  },
  tampon: {
    title: t('Tampon', 'Bumper'),
    desc: t('Tampon anahtarını alt yüzün en önüne tak; duvara değince basılsın.', 'Mount the bumper switch at the very front of the underside so it clicks against walls.'),
    parts: [part('tampon-anahtar', 1, t('Tampon anahtarı', 'Bumper switch'), t('Kolu öne baksın', 'Lever facing forward'))],
    slots: ['burun-alti'],
    why: t('Çarpmayı önce en ön nokta hisseder.', 'The front-most point feels a bump first.'),
  },
}

/** 400×530 tuval: üst yarı gövde üstü, alt yarı gövde altı, ön sağda. */
const BOXES: NonNullable<KitAssembly['boxes']> = {
  'ust-arka': [80, 130, 90, 90],
  'ust-orta': [180, 130, 80, 80],
  'ust-on': [255, 130, 44, 90],
  burun: [345, 130, 80, 100],
  'parmak-arasi': [345, 215, 70, 40],
  'sasi-yeri': [180, 400, 260, 160],
  'motor-sol': [110, 360, 70, 36],
  'motor-sag': [110, 440, 70, 36],
  'teker-sol': [110, 300, 70, 30],
  'teker-sag': [110, 500, 70, 30],
  'alt-orta': [195, 400, 80, 60],
  'on-destek': [265, 400, 40, 40],
  'burun-alti': [325, 400, 32, 90],
}

export const KISKAC_ASSEMBLY: KitAssembly = {
  order: ['sasi', 'motorlar', 'tekerler', 'sarhos-teker', 'pil', 'arduino', 'surucu', 'mesafe', 'kiskac', 'renk', 'tampon'],
  steps: STEPS,
  slots: SLOTS,
  boxes: BOXES,
  tray: ['mesafe', 'tekerler', 'kiskac', 'sasi', 'tampon', 'surucu', 'pil', 'renk', 'motorlar', 'arduino', 'sarhos-teker'],
}
