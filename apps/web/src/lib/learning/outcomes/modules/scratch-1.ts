import type { ModWeeks } from '../course-modules'
export const COURSE = 'scratch'
export const WEEKS: ModWeeks = {
  1: { tr: 'Robotun komutları sırayla ve aynen uyguladığını, Sahne Atölyesi\'nde sprite, kostüm ve kod alanını ayırt ederek ilk projesini kurabilir.', en: 'Can run commands in order, tell sprite, costume and code area apart, and build a first project in the Stage Studio.', bloom: 'anla', lessons: [
    ['program-dansi', 'Bir programın komutları sırayla ve aynen uyguladığını söyleyip bayrağa bağlı olmayan blokların neden çalışmadığını bulabilir.', 'Can explain that a program runs commands in order exactly as written and find why unattached blocks do not run.', 'anla'],
    ['sahne-atolyesi', 'Sprite, kostüm ve arka planı ayırt edip her sprite\'ın kendi kod alanı olduğunu gösterebilir.', 'Can tell sprite, costume and backdrop apart and show that each sprite has its own code area.', 'uygula'],
  ] },
  2: { tr: 'Kostüm değiştirme ve döngülerle karakteri canlandırabilir.', en: 'Can animate a character using costume changes and loops.', bloom: 'uygula', lessons: [
    ['kostum-animasyon', 'Kostümleri bekleme süresiyle art arda değiştirerek yürüme animasyonu yapabilir ve süresini hesaplayabilir.', 'Can make a walking animation by switching costumes with a wait and calculate its duration.', 'uygula'],
    ['sonsuza-kadar-tekrar', 'Sonsuza kadar ve tekrarla döngülerini ayırt edip döngünün içindeki ve dışındaki blokların farkını söyleyebilir.', 'Can tell forever and repeat loops apart and explain blocks inside versus outside a loop.', 'uygula'],
  ] },
  3: { tr: 'Olay başlıklarıyla tuşa ve tıklamaya tepki veren sesli bir çalgı yapabilir.', en: 'Can build a sound instrument that reacts to keys and clicks using event hats.', bloom: 'uygula', lessons: [
    ['tusa-basinca-ses', 'Yeşil bayrak, tuş ve tıklama başlıklarının hangi olayı beklediğini ayırt edip tuşa basınca ses çaldırabilir.', 'Can tell what event the flag, key and click hats wait for and play a sound on a key press.', 'uygula'],
    ['kendi-calgim', 'Sesleri sırayla çaldırıp görsel geri bildirim ve ses seviyesiyle kendi çalgısını tasarlayabilir.', 'Can play sounds one after another and design an instrument with visual feedback and volume.', 'uygula'],
  ] },
  4: { tr: 'Konuşma süreleri ve mesajlarla iki karakterli bir hikâyeyi sırayla ilerletebilir.', en: 'Can run a two-character story in order using speech timing and messages.', bloom: 'uygula', lessons: [
    ['konusma-zamanlama', 'Konuşma ve bekleme sürelerini hesaplayarak iki karakterin balonlarının üst üste binmesini önleyebilir.', 'Can calculate speech and wait times so two characters\' bubbles do not overlap.', 'uygula'],
    ['yayin-sahne', 'Mesaj yayınlayıp alarak karakterlerin sırayla konuşmasını ve arka planın değişmesini sağlayabilir.', 'Can use broadcast and receive messages to make characters speak in turn and change the backdrop.', 'uygula'],
  ] },
  5: { tr: 'Tuşla hareket eden ve skor tutan bir yakalama oyunu kurabilir.', en: 'Can build a catching game with key movement and a score.', bloom: 'uygula', lessons: [
    ['hareket-yakala', 'Sonsuza kadar döngüsü ve eğer koşuluyla sepeti tuşla kaydırıp düşen elmayı yeniden başlatabilir.', 'Can move a basket with keys and restart a falling apple using a forever loop and an if condition.', 'uygula'],
    ['skor-degiskenler', 'Değişkenin ne olduğunu söyleyip skoru sıfırlayabilir ve artırabilir.', 'Can explain what a variable is and reset and increase a score.', 'uygula'],
  ] },
  6: { tr: 'Can, süre ve klonlarla oyunu geliştirip bitiş koşulunu doğru kurabilir.', en: 'Can improve a game with lives, time and clones and set the end condition correctly.', bloom: 'uygula', lessons: [
    ['sure-can-bitis', 'Can ve süre değişkenlerini hesaplayıp oyunu doğru koşulla ve hepsini dur bloğuyla bitirebilir.', 'Can work out lives and time variables and end the game with the right condition and stop all.', 'uygula'],
    ['rastgele-klon', 'Rastgele sayı ve klon bloklarıyla birden çok elma düşürebilir.', 'Can drop many apples using random numbers and clone blocks.', 'uygula'],
  ] },
  7: { tr: 'Kendi blokları ve listelerle düzenli bir bilgi yarışması yazabilir.', en: 'Can write an organized quiz game using custom blocks and lists.', bloom: 'uygula', lessons: [
    ['kendi-blok', 'Kendi bloğunu tanımlayıp girdiyle çağırarak tekrar eden komutları tek yerde toplayabilir.', 'Can define a custom block and call it with an input to put repeated commands in one place.', 'uygula'],
    ['liste-yarisma', 'Listenin sıra numarasını kullanarak soru ve cevap listeleriyle yarışma döngüsü kurabilir.', 'Can build a quiz loop with question and answer lists using the list index.', 'uygula'],
  ] },
  8: { tr: 'Kendi oyununu ya da hikâyesini planlayıp deneyerek düzeltebilir ve sergileyebilir.', en: 'Can plan, test, fix and present their own game or story.', bloom: 'yarat', lessons: [
    ['fikir-plan', 'En küçük çalışan hali ve etkileşimi belirleyip planı koda uydurabilir.', 'Can define the smallest working version and an interaction and match the code to the plan.', 'yarat'],
    ['yap-test-sergile', 'Küçük adımlarla yapıp test arkadaşıyla deneyerek hataları düzeltebilir ve projeyi sergileyebilir.', 'Can build in small steps, test with a friend, fix bugs and present the project.', 'yarat'],
  ] },
}
