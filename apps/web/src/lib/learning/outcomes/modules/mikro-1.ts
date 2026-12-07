import type { ModWeeks } from '../course-modules'
export const COURSE = 'mikro-kart'
export const WEEKS: ModWeeks = {
  1: { tr: 'Mikro Kart\'ın LED ekranını tanıyıp blokları sırayla ve tekrarla çalıştırarak ekranda hareketli bir proje yapabilir', en: 'Can get to know the Micro Card LED screen and build a moving screen project with blocks run in order and in loops', bloom: 'uygula', lessons: [
    ['merhaba-kart', 'Başlık bloğuna bağlı blokların yukarıdan aşağıya çalıştığını ve yazı ile sayının ekranda nasıl göründüğünü söyleyebilir', 'Can say that blocks attached to a header block run top to bottom and how text and numbers appear on the screen', 'anla'],
    ['led-adresi', 'LED\'leri (x, y) adresiyle yakıp söndürebilir ve çizimin görünmesi için bekle bloğunun gerektiğini gösterebilir', 'Can light and turn off LEDs by their (x, y) address and show that a wait block is needed for a drawing to be seen', 'uygula'],
    ['simge-desen', 'Hazır simgeleri ve 1-0 deseniyle kendi çizdiği şekli gösterebilir, yanık LED\'leri sayabilir', 'Can show ready-made icons and shapes drawn with a 1-0 pattern, and count the lit LEDs', 'uygula'],
    ['sira-tekrar', 'Tekrarla bloğunun içinde ve dışında kalan blokların kaç kez çalışacağını bulup yanıp sönen bir çizim kurabilir', 'Can work out how many times blocks inside and outside a repeat block run and build a blinking drawing', 'uygula'],
    ['atan-kalp', 'Bekleme sürelerini ayarlayarak atan kalp projesinin hızını ve parlaklığını değiştirebilir', 'Can change the speed and brightness of the beating heart project by adjusting wait times', 'uygula'],
  ] },
  2: { tr: 'Düğme olaylarını, değişkenleri ve rastgele sayıları kullanarak düğmeyle çalışan bir zar oyunu ve skor panosu yapabilir', en: 'Can use button events, variables and random numbers to build a button-driven dice game and score board', bloom: 'uygula', lessons: [
    ['dugme-olaylari', 'A, B ve A+B düğme olaylarının ne zaman çalıştığını söyleyebilir', 'Can say when the A, B and A+B button events run', 'anla'],
    ['sayac-degisken', 'Bir değişkenin değerine ekleme yapıp sonucu ekranda gösterebilir', 'Can add to the value of a variable and show the result on the screen', 'uygula'],
    ['elektronik-zar', 'Rastgele sayı ve eğer bloğuyla çalışan bir zar yapabilir, atama ile karşılaştırmayı ayırt edebilir', 'Can build a dice with a random number and an if block, and tell assignment from comparison', 'uygula'],
    ['logo-uzun-basis', 'Logo dokunuşunu ve uzun basışı kısa basıştan ayırarak gizli düğmeler kurabilir', 'Can tell logo touch and long press from a short press and set up hidden buttons', 'uygula'],
    ['zar-skor-panosu', 'Atışları toplamda biriktiren, en yüksek atışı tutan ve sıfırlama kuralı olan bir skor panosu tasarlayabilir', 'Can design a score board that adds up throws, keeps the highest throw and has a reset rule', 'yarat'],
  ] },
  3: { tr: 'İvmeölçer, sıcaklık, ışık, pusula ve ses sensörlerinin okumalarını eşikler ve çubuk grafikle kullanarak bir çevre istasyonu kurabilir', en: 'Can use accelerometer, temperature, light, compass and sound sensor readings with thresholds and bar graphs to build an environment station', bloom: 'uygula', lessons: [
    ['ivmeolcer', 'İvmeölçer değerlerinden kartın duruşunu bulup hareket olayının ne zaman çalıştığını söyleyebilir', 'Can find the position of the card from accelerometer values and say when the motion event runs', 'uygula'],
    ['sicaklik-isik', 'Sıcaklık ve ışık okumalarını çubuk grafikte gösterip eşikle karşılaştırabilir', 'Can show temperature and light readings on a bar graph and compare them with a threshold', 'uygula'],
    ['pusula-kuzey', 'Pusula derecesinden kuzeyi gösteren okun açısını hesaplayabilir', 'Can calculate the angle of the arrow pointing north from the compass degree', 'uygula'],
    ['ses-alkis', 'Ses seviyesini uygun bir eşikle değerlendirip alkış sayan bir değişken kurabilir', 'Can judge sound level with a suitable threshold and set up a variable that counts claps', 'uygula'],
    ['cevre-istasyonu', 'Mod değişkeni ve kalan işlemiyle sensörler arasında geçiş yapan bir çevre istasyonu kurabilir', 'Can build an environment station that switches between sensors with a mode variable and the remainder operation', 'yarat'],
  ] },
}
