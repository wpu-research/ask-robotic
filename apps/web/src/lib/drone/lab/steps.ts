// Aşama adımları: otomatik işaretlenen görev listesi (3-6 adım), her adımda 3 kademe ipucu. Saf mantık: durum → adımlar.
import { checkCompatibility, wiringFor, type DroneBuild } from '@/lib/drone/garaj'
import { EXPECTED_SPIN, electronicsPlaced, fullSelection, mechanicalDone, propIssues, type Assembly } from './assembly'
import { SAFE_FAILSAFES, buildOf, type LabState } from './state'
import { STAGE_IDS, bi, nextStage, type Bi, type StageId } from './stages'

export interface LabStep {
  id: string
  title: Bi
  /** Üç kademe: 1 yön, 2 nasıl, 3 neredeyse cevap. */ hints: [Bi, Bi, Bi]
  done: boolean
  /** Aşamanın tamamlanması için gerekli mi (değilse "ek görev"). */ optional?: boolean
}

const h = (a: Bi, b: Bi, c: Bi): [Bi, Bi, Bi] => [a, b, c]

function mechanik(a: Assembly): LabStep[] {
  return [
    { id: 'amac', done: !!a.intent, title: bi('Amacını seç: gövde gelir', 'Pick a purpose: the frame arrives'), hints: h(
      bi('Sağdaki üç karttan birini seç.', 'Pick one of the three cards on the right.'),
      bi('Freestyle 5" çevik, uzun menzil 7" verimli, sinematik 3" küçük ve yumuşak.', 'Freestyle 5" is agile, long range 7" efficient, cinematic 3" small and smooth.'),
      bi('İlk kez yapıyorsan "Freestyle 5"" kartına tıkla.', 'First time? Click the "Freestyle 5"" card.')) },
    { id: 'motor', done: a.motors.every(Boolean), title: bi('4 motoru kolların ucuna tak', 'Fit 4 motors on the arm tips'), hints: h(
      bi('Tepsiden Motor\'a tıkla, sonra 3B\'de parlayan kol ucuna tıkla (ya da sürükle).', 'Click Motor in the tray, then a glowing arm tip in 3D (or drag it).'),
      bi('Her kolun ucunda bir motor yuvası var; dördünü de doldur. "Hepsini tak" kısayoldur.', 'Each arm tip has a motor slot; fill all four. "Fit all" is a shortcut.'),
      bi('Motor\'a tıkla, sonra turuncu dört halkaya sırayla tıkla.', 'Click Motor, then the four orange rings one by one.')) },
    { id: 'pervane', done: a.props.every((p, i) => p === EXPECTED_SPIN[i]), title: bi('Pervaneleri tak: yön doğru olsun (CW/CCW)', 'Fit the propellers: right direction (CW/CCW)'), hints: h(
      bi('Her motorun dönüş yönü farklı. Sağ ön ve sol arka CCW, sol ön ve sağ arka CW döner.', 'Each motor spins differently. Front-right and rear-left spin CCW, front-left and rear-right CW.'),
      bi('Çapraz motorlar aynı yöne döner: torkları birbirini götürür. Panelde yönü yazan uyarıyı oku.', 'Diagonal motors spin the same way so their torques cancel. Read the direction warning in the panel.'),
      bi('Pervane takarken seçtiğin CW/CCW türü, motorun üstündeki yön okuna uymalı. Uyarı çıkarsa pervaneyi çıkarıp diğer türü tak.', 'The CW/CCW type must match the arrow above the motor. If a warning shows, remove the prop and fit the other type.')) },
    { id: 'askı', done: a.strap, title: bi('Batarya askısını tak', 'Fit the battery strap'), hints: h(
      bi('Tepsideki Askı parçasını seç.', 'Choose the strap in the tray.'),
      bi('Askı bataryayı gövdeye bağlar; uçuşta bataryanın fırlamasını önler.', 'The strap ties the battery to the frame so it cannot fly off.'),
      bi('Askıya tıkla; kendiliğinden gövdenin üstüne oturur.', 'Click the strap; it seats itself on top of the frame.')) },
  ]
}

function elektronik(a: Assembly, build: DroneBuild): LabStep[] {
  const noErr = a.intent ? !checkCompatibility(fullSelection(a)).some((i) => i.severity === 'error') : false
  const wires = wiringFor(fullSelection(a))
  const uartBad = wires.wires.some((w) => w.error)
  return [
    { id: 'stack', done: a.esc && a.fc, title: bi('ESC ve FC\'yi (stack) tak', 'Fit the ESC and FC (stack)'), hints: h(
      bi('Önce ESC, sonra üstüne FC gelir.', 'ESC first, the FC goes on top.'),
      bi('ESC motorlara güç verir, FC beyindir. Delik aralıkları (20 ya da 30,5 mm) çerçeveyle aynı olmalı.', 'The ESC powers the motors, the FC is the brain. Hole spacing (20 or 30.5 mm) must match the frame.'),
      bi('Tepsiden ESC\'ye tıkla, sonra FC\'ye tıkla; ikisi de gövdenin ortasına oturur.', 'Click ESC, then FC in the tray; both seat in the middle of the frame.')) },
    { id: 'alici', done: a.rx, title: bi('Alıcıyı tak', 'Fit the receiver'), hints: h(
      bi('Alıcı kumandanın sinyalini FC\'ye taşır.', 'The receiver carries the radio signal to the FC.'),
      bi('FC\'de boş UART gerekir; alıcı bir tanesini kullanır.', 'It needs a free UART on the FC.'),
      bi('Tepsiden Alıcı\'ya tıkla.', 'Click Receiver in the tray.')) },
    { id: 'vtx', done: a.vtx, title: bi('Kamera ve VTX\'i tak', 'Fit the camera and VTX'), hints: h(
      bi('Kamera öne, VTX gövdenin üstüne gelir.', 'The camera goes in front, the VTX on top.'),
      bi('Dijital sistemler (DJI, Walksnail, HDZero) bir UART ister; analog AIO istemez.', 'Digital systems (DJI, Walksnail, HDZero) need a UART; analog AIO does not.'),
      bi('Tepsiden VTX / kamera\'ya tıkla.', 'Click VTX / camera in the tray.')) },
    { id: 'batarya', done: a.battery, title: bi('Bataryayı askının altına tak', 'Fit the battery under the strap'), hints: h(
      bi('Askı mekanik aşamada takıldı; batarya onun altına girer.', 'The strap was fitted in Mechanics; the battery goes under it.'),
      bi('Hücre sayısı (S), ESC ve motorun gerilim aralığına uymalı.', 'The cell count (S) must fit the ESC and motor voltage range.'),
      bi('Tepsiden Batarya\'ya tıkla.', 'Click Battery in the tray.')) },
    { id: 'uyum', done: electronicsPlaced(a) && noErr, title: bi('Uyumluluk hatalarını gider', 'Clear the compatibility errors'), hints: h(
      bi('Sağ panelde kırmızı hata varsa onu oku: nedenini yazıyor.', 'If the right panel shows a red error, read it: it gives the reason.'),
      bi('Hatayı veren parçayı tepsideki listeden uyumlu bir kardeşiyle değiştir ve yeniden tak.', 'Swap the offending part for a compatible one from the tray list and fit it again.'),
      bi('Amaç kartındaki hazır takım hatasızdır. Hata gördüysen bir parçayı değiştirmişsindir; eski seçime dön.', 'The preset set is error-free. If you see an error you changed a part; go back to the original.')) },
    { id: 'kablo', done: a.wired && electronicsPlaced(a) && !uartBad && build.ok, title: bi('Kablolamayı onayla', 'Confirm the wiring'), hints: h(
      bi('Tüm parçalar takılınca "Kabloları bağla" düğmesi açılır.', 'Once every part is fitted, the "Connect wires" button unlocks.'),
      bi('Özeti oku: güç (kırmızı), motor fazları, sinyal ve UART kabloları.', 'Read the summary: power (red), motor phases, signal and UART wires.'),
      bi('UART sayısı yetmiyorsa daha çok UART\'lı FC ya da UART istemeyen VTX seç.', 'If the UARTs do not suffice, pick an FC with more UARTs or a UART-free VTX.')) },
  ]
}

function ayar(a: Assembly, s: LabState, build: DroneBuild): LabStep[] {
  const t = s.test
  const answersOk = t.answers.every((x, i) => x === EXPECTED_SPIN[i])
  const m = build.metrics
  return [
    { id: 'pervanesiz', done: t.offEver, title: bi('Güvenlik: pervaneleri çıkar', 'Safety: take the propellers off'), hints: h(
      bi('Motor testi her zaman pervanesiz yapılır.', 'Motor tests are always done without propellers.'),
      bi('Pervaneli motor aniden dönerse el kesilir ya da drone masadan fırlar.', 'A motor with a propeller can cut your hand or launch the drone off the table.'),
      bi('"Pervaneleri çıkar" düğmesine bas.', 'Press the "Take props off" button.')) },
    { id: 'sira', done: t.ran, title: bi('Motor sırası testini çalıştır (M1 → M4)', 'Run the motor order test (M1 → M4)'), hints: h(
      bi('"Testi başlat": motorlar sırayla birer kez döner.', '"Start test": motors spin one by one.'),
      bi('FC her motora numara verir. Numara yanlışsa drone yanlış tarafa yatar.', 'The FC numbers each motor. A wrong number makes the drone tilt the wrong way.'),
      bi('Testi başlat ve sahneyi izle; her motorun adı ve yönü yazılır.', 'Start the test and watch the scene; each motor is labelled with its name and direction.')) },
    { id: 'yon', done: t.ran && answersOk, title: bi('Her motorun dönüş yönünü bil', 'Tell each motor\'s direction'), hints: h(
      bi('Testi izle, her motor için CW ya da CCW düğmesine bas.', 'Watch the test, press CW or CCW for each motor.'),
      bi('Mekanik aşamada öğrendin: sağ ön ve sol arka CCW, diğerleri CW.', 'You learned it in Mechanics: front-right and rear-left CCW, the others CW.'),
      bi('M1 CCW, M2 CCW, M3 CW, M4 CW.', 'M1 CCW, M2 CCW, M3 CW, M4 CW.')) },
    { id: 'failsafe', done: !!t.failsafe && SAFE_FAILSAFES.includes(t.failsafe), title: bi('Failsafe seç: sinyal kopunca ne olsun', 'Pick a failsafe: what happens when the link drops'), hints: h(
      bi('Kumanda sinyali koparsa drone tek başına ne yapmalı?', 'If the radio link drops, what should the drone do on its own?'),
      bi('Motorları kesmek ya da son komutu sürdürmek tehlikelidir: drone düşer ya da kaçar.', 'Cutting the motors or holding the last command is dangerous: it falls or flies away.'),
      bi('"Alçalıp in" ya da "Eve dön" güvenlidir.', '"Descend and land" or "Return home" are safe.')) },
    { id: 'tak', done: t.offEver && !t.propsOff, title: bi('Pervaneleri geri tak', 'Put the propellers back'), hints: h(
      bi('Test bitti; pervaneler yerine dönmeli.', 'The test is over; the propellers go back on.'),
      bi('Aynı yönlerle: sağ ön CCW, sol ön CW...', 'With the same directions: front-right CCW, front-left CW...'),
      bi('"Pervaneleri geri tak" düğmesine bas.', 'Press "Put props back".')) },
    { id: 'sonuc', done: !!m && build.ok && m.twr >= 2, title: bi('Sonuç kartı: uçmaya hazır mı?', 'Result card: ready to fly?'), hints: h(
      bi('Sağ kart AUW, TWR ve uçuş süresini gösterir.', 'The card shows AUW, TWR and flight time.'),
      bi('TWR en az 2:1, uyumluluk hatasız olmalı.', 'TWR must be at least 2:1 and there must be no compatibility errors.'),
      bi('Hata varsa Elektronik aşamasına dön ve düzelt.', 'If there is an error go back to Electronics and fix it.')) },
  ]
}

const flightish = (ach: Record<string, boolean>, defs: Array<[string, Bi, [Bi, Bi, Bi], boolean?]>): LabStep[] =>
  defs.map(([id, title, hints, optional]) => ({ id, title, hints, done: !!ach[id], optional }))

function bloklar(ach: Record<string, boolean>): LabStep[] {
  return flightish(ach, [
    ['bl-ilk', bi('"İlk kalkış" programını çalıştır: 1 m çık, 5 s bekle, in', 'Run "First takeoff": climb 1 m, wait 5 s, land'), [
      bi('Üstteki hazır program düğmelerinden "İlk kalkış"ı seç, "Çalıştır ve izle"ye bas.', 'Pick "First takeoff" from the ready-made buttons, press "Run and watch".'),
      bi('Blokların altında "Python\'u göster" ile aynı programın kodunu gör.', 'Open "Show Python" below the blocks to see the same program as code.'),
      bi('Görev 1 m\'ye ±10 cm ve 5 s tutmayı ister.', 'The task wants 1 m ±10 cm held for 5 s.')]],
    ['bl-kare', bi('"Kare çiz" programını başarıyla uçur', 'Fly the "Draw a square" program successfully'), [
      bi('Hazır programlardan "Kare çiz"i seç ve çalıştır.', 'Pick "Draw a square" and run it.'),
      bi('Kenar uzunluğu bir değişken; sayıyı değiştirip tekrar dene.', 'The side length is a variable; change it and run again.'),
      bi('Tekrarla bloğu 4 kez: ileri git, sola dön 90°.', 'The repeat block runs 4 times: forward, turn left 90°.')]],
    ['bl-kapi', bi('Kapıdan geç (ek görev)', 'Fly through the gate (extra)'), [
      bi('"Kapıdan geç"i seç: kapı 4 m ileride, 1,5 m yüksekte.', 'Pick "Through the gate": 4 m ahead, 1.5 m high.'),
      bi('Önce yüksel, sonra ileri git.', 'Climb first, then fly forward.'),
      bi('Kalk 1,5; ileri git 4; in.', 'Take off 1.5; forward 4; land.')], true],
  ])
}
function python(ach: Record<string, boolean>): LabStep[] {
  return flightish(ach, [
    ['py-hover', bi('Python ile 1 m\'ye kalk ve 5 s tut', 'Take off to 1 m and hold 5 s with Python'), [
      bi('"1 m\'ye kalk" görevini seç, hazır kodu çalıştır.', 'Pick the "Take off to 1 m" task and run the starter code.'),
      bi('takeoff(1.0), wait(5), land() üçlüsünü kullan.', 'Use takeoff(1.0), wait(5), land().'),
      bi('Başlangıç kodu zaten çalışır: "Çalıştır ve izle"ye bas.', 'The starter code already works: press "Run and watch".')]],
    ['py-square', bi('2 m kare çiz', 'Fly a 2 m square'), [
      bi('"2 m kare" görevini seç.', 'Pick the "2 m square" task.'),
      bi('Dört köşe için goto(x, y, z) kullan.', 'Use goto(x, y, z) for the four corners.'),
      bi('Köşeler (2,0), (2,2), (0,2), (0,0), irtifa 1 m.', 'Corners (2,0), (2,2), (0,2), (0,0), altitude 1 m.')]],
    ['py-pid', bi('Kendi PID\'inle irtifa tut (ek görev)', 'Hold altitude with your own PID (extra)'), [
      bi('PID görevinde yüksek seviye komutlar yasak.', 'High-level commands are banned in the PID task.'),
      bi('Hata = hedef − ölçülen irtifa; gaz = HOVER + KP·hata + ...', 'Error = target − measured altitude; throttle = HOVER + KP·error + ...'),
      bi('Önce yalnız KP dene, sonra KD ekle.', 'Try only KP first, then add KD.')], true],
  ])
}
function ucus(ach: Record<string, boolean>): LabStep[] {
  return flightish(ach, [
    ['fl-kalk', bi('Kalk: Kalk düğmesine bas (ya da W tuşunu basılı tut)', 'Take off: tap Take off (or hold the W key)'), [
      bi('Dokunmatik ekranda: ekrandaki Kalk düğmesine bas ya da sol çubuğu yukarı it. Klavyede W, gamepadde sol çubuk.', 'On a touch screen: tap Take off or push the left on-screen stick up. Keyboard: W; gamepad: left stick.'),
      bi('Gaz yükselir; Angle kipi çubuk ortadayken irtifayı tutar.', 'Throttle rises; Angle mode holds altitude while the stick is centred.'),
      bi('İnmek için İn düğmesine (klavyede S) bas.', 'Tap Land (S on a keyboard) to come down.')]],
    ['fl-egitim', bi('Eğitim: pist üstündeki 3 alçak kapıdan geç', 'Training: fly through the 3 low gates over the runway'), [
      bi('Mavi kapılar eğitim kapılarıdır; yeşil olan sıradaki kapıdır.', 'The blue gates are the training gates; the green one is next.'),
      bi('Alçaktan, yavaş git: kapılar geniş ve düz bir hatta. Gaz ortada irtifa sabit.', 'Fly low and slow: the gates are wide and in a straight line. Mid throttle holds altitude.'),
      bi('Kalk, burnu hafifçe öne yatır (sağ çubuğu yukarı it ya da yukarı ok) ve 1, 2, 3 numaralı kapılardan sırayla geç.', 'Take off, pitch forward slightly (right stick up or up arrow) and pass gates 1, 2, 3 in order.')]],
    ['fl-kapi', bi('Tam parkurun ilk 3 kapısından geç', 'Fly through the first 3 gates of the full course'), [
      bi('Eğitim bitince turuncu tam parkur başlar; yeşil kapı sıradaki kapıdır.', 'After training the orange full course starts; the green gate is the next one.'),
      bi('Sağ çubuk (ok tuşları) yön verir: yukarı/aşağı burun, sağ/sol yatış; sol çubuk (A/D) dönüş.', 'The right stick (arrow keys) steers: up/down pitch, left/right roll; the left stick (A/D) yaws.'),
      bi('Yavaş git; çarparsan parkur sıfırlanır.', 'Go slowly; a crash resets the course.')]],
    ['fl-bitir', bi('Parkuru bitir (ek görev)', 'Finish the course (extra)'), [
      bi('10 kapının hepsinden sırayla geç.', 'Pass all 10 gates in order.'),
      bi('Acro kipi (M) daha çevik ama zordur.', 'Acro mode (M) is more agile but harder.'),
      bi('Önce Angle ile yavaş bir tur at.', 'Do a slow lap in Angle mode first.')], true],
  ])
}

export function stepsFor(stage: StageId, s: LabState): LabStep[] {
  const build = buildOf(s)
  switch (stage) {
    case 'mekanik': return mechanik(s.assembly)
    case 'elektronik': return elektronik(s.assembly, build)
    case 'ayar': return ayar(s.assembly, s, build)
    case 'bloklar': return bloklar(s.ach)
    case 'python': return python(s.ach)
    case 'ucus': return ucus(s.ach)
  }
}

/** Aşama tamamlandı: zorunlu adımların hepsi bitti. */
export const stageComplete = (stage: StageId, s: LabState): boolean => stepsFor(stage, s).filter((x) => !x.optional).every((x) => x.done)

export type StageStatus = 'done' | 'current' | 'todo'
/** Aşama şeridi durumu: kayıtlı tamamlandı bayrağı ya da şimdiki adımlar; ilk bitmemiş aşama "current". */
export function stageStatuses(s: LabState): Record<StageId, StageStatus> {
  const out = {} as Record<StageId, StageStatus>
  let cur = false
  for (const id of STAGE_IDS) {
    const d = !!s.done[id] || stageComplete(id, s)
    if (d) out[id] = 'done'
    else if (!cur) { out[id] = 'current'; cur = true } else out[id] = 'todo'
  }
  return out
}
/** Önerilen sonraki aşama: ilk bitmemiş; hepsi bitmişse null. */
export function suggestedStage(s: LabState): StageId | null {
  const st = stageStatuses(s)
  return STAGE_IDS.find((id) => st[id] !== 'done') ?? null
}
/** "Bir sonrakine geç" önerisi: bu aşama bittiyse sıradaki aşama. */
export const nextAfter = (stage: StageId, s: LabState): StageId | null => (stageComplete(stage, s) || s.done[stage] ? nextStage(stage) : null)

export { mechanicalDone, propIssues }
