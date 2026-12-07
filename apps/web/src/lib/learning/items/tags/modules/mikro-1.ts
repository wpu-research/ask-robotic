import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'mikro-kart'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1 'merhaba-kart'
  ...tag(1, 'merhaba-kart', {
    'm10h1d1-q1': { 0: d('baglantisiz-blok-calisir', 'Ekranda duran bloğun çalıştığını sanıyor.', 'Thinks a block sitting on the screen runs.', 'Başlık bloğuna bağlı olmayan blok soluk görünür ve çalışmaz; ekranda durması yetmez.', 'A block not attached to a header block looks faded and does not run; just being on the screen is not enough.') },
    'm10h1d1-q2': {
      1: d('sira-ters', 'Yazı bloğunun önce çalışacağını sanıyor.', 'Thinks the text block runs first.', 'Bloklar yukarıdan aşağıya çalışır; sayı bloğu üstte olduğu için 7 önce görünür.', 'Blocks run top to bottom; the number block is on top, so 7 appears first.'),
      2: d('ayni-anda-gosterim', 'İki şeyin ekranda aynı anda görüneceğini sanıyor.', 'Thinks two things appear on the screen at the same time.', 'Bloklar sırayla çalışır; önce 7, sonra yazı gelir.', 'Blocks run one after another; 7 comes first, then the text.'),
    },
    'm10h1d1-q3': {},
    'm10h1d1-q4': {
      0: d('baska-baslik-gerekir', 'Hatanın başlık bloğunda olduğunu sanıyor.', 'Thinks the mistake is in the header block.', 'onStart doğru başlık bloğudur; sorun iki bloğun sırasındadır.', 'onStart is the right header block; the problem is the order of the two blocks.'),
      2: d('uzun-yazi-siralamayi-bozar', 'Yazının uzunluğunun sıralamayı etkilediğini sanıyor.', 'Thinks the length of the text affects the order.', 'Yazının uzunluğu sıralamayı etkilemez; bloklar yukarıdan aşağıya çalışır.', 'Text length does not change the order; blocks run top to bottom.'),
    },
    'm10h1d1-q5': { 2: d('iki-basamak-ortada-durur', 'İki basamaklı sayının da ortada durduğunu sanıyor.', 'Thinks a two-digit number also stays in the middle.', 'Yalnız tek karakter ortada durur; 25 iki karakterdir ve yazı gibi kayar.', 'Only a single character stays in the middle; 25 has two characters and scrolls like text.') },
  }),
  // Hafta 1, ders 2 'led-adresi'
  ...tag(1, 'led-adresi', {
    'm10h1d2-q1': { 1: d('x-y-ters', 'Önce y, sonra x yazıldığını sanıyor.', 'Thinks y is written first, then x.', 'Önce x (yatay), sonra y (dikey) yazılır. Sol alt köşe (0, 4) olurdu.', 'x (horizontal) is written first, then y (vertical). The bottom left corner would be (0, 4).') },
    'm10h1d2-q2': {},
    'm10h1d2-q3': {
      1: d('y-asagidan-sayilir', 'y = 4\'ün en üst satır olduğunu sanıyor.', 'Thinks y = 4 is the top row.', 'y = 0 en üst, y = 4 en alt satırdır; (2, 4) alt satırın ortasıdır.', 'y = 0 is the top row and y = 4 is the bottom row; (2, 4) is the middle of the bottom row.'),
      2: d('temizle-silmez', 'Ekranı temizle bloğunun önceki LED\'leri silmediğini sanıyor.', 'Thinks the clear screen block does not erase the earlier LEDs.', 'Temizle bloğu yanık LED\'lerin hepsini söndürür; yalnız (2, 4) yanık kalır.', 'The clear block turns off all lit LEDs; only (2, 4) stays lit.'),
    },
    'm10h1d2-q4': { 0: d('1den-sayim', 'Sayımın 1\'den başladığını sanıyor.', 'Thinks counting starts at 1.', 'Sayım 0\'dan başlar; sol üst köşe (0, 0)\'dır ve doğrudur.', 'Counting starts at 0; the top left corner is (0, 0), which is correct.') },
    'm10h1d2-q5': {
      0: d('bekle-kendiliginden', 'LED blokları kendiliğinden bir süre beklediğini sanıyor.', 'Thinks LED blocks wait for a while on their own.', 'LED blokları beklemez; çizim ve temizleme neredeyse aynı anda olur.', 'LED blocks do not wait; drawing and clearing happen almost at once.'),
      2: d('led-kendiliginden-sirayla', 'LED\'lerin kendiliğinden sırayla yandığını sanıyor.', 'Thinks LEDs light up one by one on their own.', 'Işıkların sırayla yanması için bloklar arasına bekle koymak gerekir.', 'For lights to come on one by one, wait blocks must be placed between the blocks.'),
    },
  }),
  // Hafta 1, ders 3 'simge-desen'
  ...tag(1, 'simge-desen', {
    'm10h1d3-q1': { 1: d('hazir-simge-her-sey', 'simgeyi göster ile her deseni çizebileceğini sanıyor.', 'Thinks the show icon block can draw any pattern.', 'simgeyi göster yalnızca hazır listedeki çizimleri verir; kendi desenin için LED\'leri göster gerekir.', 'The show icon block only gives drawings from the ready list; your own pattern needs the show LEDs block.') },
    'm10h1d3-q2': {
      1: d('simgeler-birikir', 'İki simgenin üst üste birikeceğini sanıyor.', 'Thinks two icons pile up together.', 'Yeni simge öncekinin yerini alır; küçük kalp büyük kalbi siler.', 'A new icon replaces the old one; the small heart replaces the big heart.'),
      2: d('bekle-siler', 'Bekle bloğunun çizimi sildiğini sanıyor.', 'Thinks the wait block erases the drawing.', 'Bekle yalnızca programı bekletir, çizimi silmez; küçük kalp ekranda kalır.', 'Wait only pauses the program and does not erase the drawing; the small heart stays on the screen.'),
    },
    'm10h1d3-q3': {},
    'm10h1d3-q4': { 3: d('son-bekle-hata', 'Sondaki beklemenin hata olduğunu sanıyor.', 'Thinks the wait at the end is the mistake.', 'Sondaki wait üzgün yüzü biraz tutar ve hata değildir; eksik olan, iki simge arasındaki bekleme.', 'The last wait just holds the sad face a bit and is not the mistake; what is missing is a wait between the two icons.') },
    'm10h1d3-q5': { 0: d('1den-sayim', 'Sayımın 1\'den başladığını sanıyor.', 'Thinks counting starts at 1.', 'Sayım 0\'dan başlar; 1\'ler x = 0, 2 ve 4\'tedir. x = 5 ekranda zaten yoktur.', 'Counting starts at 0; the 1s are at x = 0, 2 and 4. There is no x = 5 on the screen.') },
  }),
  // Hafta 1, ders 4 'sira-tekrar'
  ...tag(1, 'sira-tekrar', {
    'm10h1d4-q1': { 1: d('bekle-siler', 'Bekle bloğunun çizimi sildiğini sanıyor.', 'Thinks the wait block erases the drawing.', 'Kareden sonraki bekleme çizimi silmez; kare ekranda kalır.', 'The wait after the square does not erase the drawing; the square stays on the screen.') },
    'm10h1d4-q2': {},
    'm10h1d4-q3': { 3: d('bekle-kendiliginden-siler', 'Beklemeyi uzatınca kare kendiliğinden söner sanıyor.', 'Thinks the square goes out on its own if the wait is longer.', 'Bekleme süresi yalnızca hızı değiştirir; karenin sönmesi için temizle bloğu gerekir.', 'The wait time only changes the speed; a clear block is needed to turn the square off.') },
    'm10h1d4-q4': {
      0: d('dongu-alti-her-tur', 'Döngünün altındaki bloğun her turda çalıştığını sanıyor.', 'Thinks the block under the loop runs every round.', 'Altına takılan blok döngü bitince bir kez çalışır; içine takılan her turda çalışır.', 'A block placed under the loop runs once when the loop ends; one placed inside runs every round.'),
      1: d('dis-blok-gizli', 'Döngünün dışındaki bloğun hiç çalışmadığını sanıyor.', 'Thinks a block outside the loop never runs.', 'Altına takmak simgeyi gizlemez; simge döngü bitince bir kez gösterilir.', 'Placing it under the loop does not hide the icon; it is shown once after the loop ends.'),
    },
    'm10h1d4-q5': { 2: d('dongu-bir-fazla', 'Sayım 0\'dan başlayınca bir tur fazla döndüğünü sanıyor.', 'Thinks starting the count at 0 gives one extra round.', '_i değeri 0, 1, 2, 3, 4 olur; beş tur eder, altı değil.', '_i takes the values 0, 1, 2, 3, 4; that is five rounds, not six.') },
  }),
  // Hafta 1, ders 5 'atan-kalp'
  ...tag(1, 'atan-kalp', {
    'm10h1d5-q1': {},
    'm10h1d5-q2': {},
    'm10h1d5-q3': {
      0: d('forever-bir-kez', 'Sonsuza kadar bloğunun içindekilerin yalnız bir kez çalıştığını sanıyor.', 'Thinks the blocks in forever run only once.', 'Sonsuza kadar bloğundaki her şey her turda yeniden çalışır; yazı da tekrar tekrar kayar.', 'Everything in the forever block runs again every round; the text scrolls again and again.'),
      3: d('forever-hata-verir', 'Yazıyı sonsuza kadar bloğuna koymanın hataya yol açtığını sanıyor.', 'Thinks putting the text in the forever block causes an error.', 'Program hata vermez; yalnızca yazı her turda yeniden kayar.', 'The program does not give an error; the text just scrolls again every round.'),
    },
    'm10h1d5-q4': { 1: d('gorunmek-icin-forever', 'Ekranda görünmek için sonsuza kadar bloğu gerektiğini sanıyor.', 'Thinks the forever block is needed to see something on the screen.', 'Başlangıç bloğu doğru yerdedir; sorun parlaklığın 0 olmasıdır.', 'The start block is in the right place; the problem is that brightness is 0.') },
    'm10h1d5-q5': {
      0: d('uzun-bekleme-hizlandirir', 'Beklemeyi uzatınca kalbin hızlanacağını sanıyor.', 'Thinks a longer wait makes the heart faster.', 'Bekleme uzayınca tur uzar ve kalp yavaşlar; hızlanması için beklemeyi kısaltmak gerekir.', 'A longer wait makes each round longer and the heart slower; shorten the wait to speed it up.'),
      2: d('parlaklik-hizi-etkiler', 'Parlaklığın kalp atışının hızını değiştirdiğini sanıyor.', 'Thinks brightness changes the speed of the heartbeat.', 'Parlaklık ritmi değil görüntüyü etkiler; hızı bekleme süreleri belirler.', 'Brightness affects the picture, not the rhythm; wait times set the speed.'),
    },
  }),
  // Hafta 2, ders 1 'dugme-olaylari'
  ...tag(2, 'dugme-olaylari', {
    'm10h2d6-q1': {
      0: d('olay-surekli-tekrar', 'Olay bloğunun sürekli tekrar ettiğini sanıyor.', 'Thinks an event block repeats all the time.', 'Sürekli tekrar sonsuza kadar bloğunun işidir; olay bloğu olay gelene kadar bekler.', 'Repeating all the time is the job of the forever block; an event block waits until the event comes.'),
      2: d('olay-baslangicta', 'Olay bloğunun kart başlarken çalıştığını sanıyor.', 'Thinks an event block runs when the card starts.', 'Başlarken bir kez çalışmak başlangıçta bloğunundur; olay bloğu düğmeye basılınca çalışır.', 'Running once at the start is the start block\'s job; an event block runs when the button is pressed.'),
    },
    'm10h2d6-q2': {
      0: d('ab-ayri-a-calisir', 'A+B basılınca A bloğunun çalıştığını sanıyor.', 'Thinks the A block runs when A+B is pressed.', 'A ve B birlikte basılınca kart bunu ayrı bir A+B olayı sayar; yalnız A+B bloğu çalışır.', 'When A and B are pressed together the card counts it as a separate A+B event; only the A+B block runs.'),
      3: d('ab-sirayla-calisir', 'A+B basılınca A ve B bloklarının sırayla çalıştığını sanıyor.', 'Thinks the A and B blocks run one after the other on A+B.', 'A ve B\'nin kendi blokları çalışmaz; yalnız A+B bloğu çalışır.', 'The A and B blocks do not run; only the A+B block runs.'),
    },
    'm10h2d6-q3': {},
    'm10h2d6-q4': {},
    'm10h2d6-q5': { 0: d('sirayla-basis-ab', 'Düğmelere art arda basmanın A+B olayı üreteceğini sanıyor.', 'Thinks pressing the buttons one after the other makes an A+B event.', 'Birbiri ardına basmak iki ayrı olay üretir; A+B için ikisine birlikte basılır.', 'Pressing one after the other makes two separate events; A+B needs both pressed together.') },
  }),
  // Hafta 2, ders 2 'sayac-degisken'
  ...tag(2, 'sayac-degisken', {
    'm10h2d7-q1': {
      0: d('ekle-esitler', 'Ekle bloğunun kutuyu verilen sayıya eşitlediğini sanıyor.', 'Thinks the add block sets the box to the given number.', 'Ekle mevcut sayıya toplar: 4 + 3 = 7. Kutuyu 3 yapmak değerini yap bloğunun işidir.', 'Add adds to the current number: 4 + 3 = 7. Setting the box to 3 is the job of the set value block.'),
      3: d('ekle-carpar', 'Ekle bloğunun çarpma yaptığını sanıyor.', 'Thinks the add block multiplies.', 'Ekle toplama yapar, çarpma yapmaz; sonuç 7 olur.', 'Add adds, it does not multiply; the result is 7.'),
    },
    'm10h2d7-q2': {},
    'm10h2d7-q3': {},
    'm10h2d7-q4': {},
    'm10h2d7-q5': { 3: d('otomatik-gosterim', 'Değişken artınca sayının ekranda kendiliğinden görüneceğini sanıyor.', 'Thinks the number shows on the screen by itself when the variable grows.', 'Değişkeni değiştirmek ekranı değiştirmez; görmek için sayıyı göster bloğu gerekir.', 'Changing a variable does not change the screen; you need the show number block to see it.') },
  }),
  // Hafta 2, ders 3 'elektronik-zar'
  ...tag(2, 'elektronik-zar', {
    'm10h2d8-q1': { 0: d('uclar-dahil-degil', 'Aralığın uç sayılarının gelmediğini sanıyor.', 'Thinks the end numbers of the range never come up.', 'Blok iki ucu da içerir; 1 ve 6 da gelebilir.', 'The block includes both ends; 1 and 6 can also come up.') },
    'm10h2d8-q2': {},
    'm10h2d8-q3': {},
    'm10h2d8-q4': { 0: d('buyuk-esit-karisik', '5 > 5 ifadesinin doğru olduğunu sanıyor.', 'Thinks 5 > 5 is true.', '5, 5\'ten büyük değildir; bu yüzden eğer\'in içi atlanır ve kalp görünmez.', '5 is not greater than 5, so the inside of the if is skipped and the heart does not show.') },
    'm10h2d8-q5': {
      0: d('atama-karsilastirma-ayni', 'Atama ile karşılaştırmanın aynı şey olduğunu sanıyor.', 'Thinks assignment and comparison are the same thing.', 'Atama kutuya değer koyar, karşılaştırma yalnız bakar ve doğru ya da yanlış verir.', 'Assignment puts a value in the box; comparison only looks and gives true or false.'),
      2: d('atama-karsilastirma-ters', 'Atamanın soru, karşılaştırmanın emir olduğunu sanıyor.', 'Thinks assignment is a question and comparison is a command.', 'Tersi doğrudur: atama emirdir, karşılaştırma sorudur.', 'It is the other way round: assignment is a command, comparison is a question.'),
    },
  }),
  // Hafta 2, ders 4 'logo-uzun-basis'
  ...tag(2, 'logo-uzun-basis', {
    'm10h2d9-q1': {
      1: d('uzun-basis-birakinca', 'Uzun basışın parmak çekilince geldiğini sanıyor.', 'Thinks a long press comes when the finger is lifted.', 'Uzun basış düğme hâlâ basılıyken, 1 saniye dolunca gelir; parmağı çekmek bırakılınca olayıdır.', 'A long press comes after 1 second while the button is still held; lifting the finger is the release event.'),
      3: d('uzun-basis-birakinca', 'Uzun basışın bırakınca sayıldığını sanıyor.', 'Thinks a long press is counted when released.', 'Uzun basış bırakmayı beklemez; 1 saniye dolunca basılıyken gelir.', 'A long press does not wait for release; it comes after 1 second while the button is held.'),
    },
    'm10h2d9-q2': {},
    'm10h2d9-q3': { 1: d('birakinca-de-kalir', 'Parmak çekilince de kalbin ekranda kaldığını sanıyor.', 'Thinks the heart stays on the screen after the finger is lifted.', 'Parmak çekilince bırakılınca bloğu çalışır ve ekranı temizler; 3. saniyede ekran boştur.', 'When the finger is lifted the release block runs and clears the screen; at second 3 the screen is empty.') },
    'm10h2d9-q4': {},
    'm10h2d9-q5': { 2: d('uzun-basis-kisa-basista', 'Kısa basışta da uzun basış bloğunun çalıştığını sanıyor.', 'Thinks the long press block also runs on a short press.', 'Düğme 1 saniye dolmadan bırakılırsa uzun basış hiç doğmaz.', 'If the button is released before 1 second, a long press never happens.') },
  }),
  // Hafta 2, ders 5 'zar-skor-panosu'
  ...tag(2, 'zar-skor-panosu', {
    'm10h2d10-q1': {},
    'm10h2d10-q2': {},
    'm10h2d10-q3': {},
    'm10h2d10-q4': { 2: d('toplami-sifirlamak', 'Her atışta toplamı sıfırlamanın en yüksek atışı bulacağını sanıyor.', 'Thinks resetting the total every throw finds the highest throw.', 'En yüksek atış ayrı bir kutuda tutulur; toplamı sıfırlamak puanı bozar.', 'The highest throw is kept in a separate box; resetting the total breaks the score.') },
    'm10h2d10-q5': {},
  }),
  // Hafta 3, ders 1 'ivmeolcer'
  ...tag(3, 'ivmeolcer', {
    'm10h3d1-q1': { 0: d('kucuk-eksen-yon-belirler', 'x eksenindeki 650\'nin kartı sağa yatık yaptığını sanıyor.', 'Thinks the 650 on the x axis makes the card tilted right.', 'Duruş en büyük eksene bakılarak bulunur; x 700\'e ulaşmıyor ve z\'den küçük, bu yüzden kart yüzü yukarıdır.', 'The position is found from the largest axis; x does not reach 700 and is smaller than z, so the card is face up.') },
    'm10h3d1-q2': { 0: d('ayni-durus-olay-uretir', 'Aynı duruşa yeniden yatırınca da olay doğduğunu sanıyor.', 'Thinks tilting to the same position again makes an event.', 'Hareket olayı yalnız duruş değişince çalışır; kart zaten sola yatıktır.', 'The motion event runs only when the position changes; the card is already tilted left.') },
    'm10h3d1-q3': { 0: d('her-basis-olay-uretir', 'Her basışın yeni bir olay ürettiğini sanıyor.', 'Thinks every press makes a new event.', 'Duruş değişmeyen basış olay üretmez; yalnız değişimler sayılır, sonuç 2 olur.', 'A press that does not change the position makes no event; only changes count, so the result is 2.') },
    'm10h3d1-q4': {},
    'm10h3d1-q5': {},
  }),
  // Hafta 3, ders 2 'sicaklik-isik'
  ...tag(3, 'sicaklik-isik', {
    'm10h3d2-q1': {},
    'm10h3d2-q2': {},
    'm10h3d2-q3': { 0: d('buyuk-esit-karisik', '30 > 30 ifadesinin doğru olduğunu sanıyor.', 'Thinks 30 > 30 is true.', '30 kendisinden büyük değildir; eğer\'in içi çalışmaz ve üzgün yüz çıkmaz.', '30 is not greater than itself; the inside of the if does not run and the sad face does not show.') },
    'm10h3d2-q4': {},
    'm10h3d2-q5': { 0: d('kayan-sayi-guncellenir', 'Kayan sayının kaydırıcıyla birlikte güncellendiğini sanıyor.', 'Thinks the scrolling number updates with the slider.', 'Sıcaklık bloğu çalıştığı an değeri okur; sonradan kaydırıcıyı oynatmak eski okumayı değiştirmez.', 'The temperature block reads the value the moment it runs; moving the slider later does not change the old reading.') },
  }),
  // Hafta 3, ders 3 'pusula-kuzey'
  ...tag(3, 'pusula-kuzey', {
    'm10h3d3-q1': {},
    'm10h3d3-q2': {},
    'm10h3d3-q3': { 1: d('hata-360-sayisinda', 'Sorunun 360 sayısında olduğunu sanıyor.', 'Thinks the problem is in the number 360.', '360 sayısı doğrudur; sorun toplama işaretidir, çıkarma gerekir.', 'The number 360 is correct; the problem is the plus sign, subtraction is needed.') },
    'm10h3d3-q4': {},
    'm10h3d3-q5': {},
  }),
  // Hafta 3, ders 4 'ses-alkis'
  ...tag(3, 'ses-alkis', {
    'm10h3d4-q1': {},
    'm10h3d4-q2': {},
    'm10h3d4-q3': {},
    'm10h3d4-q4': { 2: d('esik-degisken-ister', 'Eşiğin ancak değişkenle karşılaştırılabildiğini sanıyor.', 'Thinks a threshold can only be compared with a variable.', 'Eşik karşılaştırması ve ses bloğu değişkensiz de çalışır; değişken, sayıyı hatırlamak için gerekir.', 'Threshold comparison and the sound block work without a variable; a variable is needed to remember the count.') },
    'm10h3d4-q5': {},
  }),
  // Hafta 3, ders 5 'cevre-istasyonu'
  ...tag(3, 'cevre-istasyonu', {
    'm10h3d5-q1': {},
    'm10h3d5-q2': {},
    'm10h3d5-q3': {},
    'm10h3d5-q4': {},
    'm10h3d5-q5': {
      0: d('artis-miktari-mod-sayisi', '(mod + 1) içindeki 1\'i 4 yapınca mod sayısının artacağını sanıyor.', 'Thinks changing the 1 in (mod + 1) to 4 adds a mode.', '+1 aynı kalır; kaç değer olacağını bölen belirler, bu yüzden bölen 4 olmalı.', 'The +1 stays; the divisor decides how many values there are, so the divisor must be 4.'),
      2: d('encok-mod-sayisi', 'enCok değerini değiştirmenin mod sayısını artıracağını sanıyor.', 'Thinks changing enCok adds a mode.', 'enCok çubuk grafiğin ölçeğidir; A bloğunun mod sayısıyla ilgisi yoktur.', 'enCok is the scale of the bar graph; it has nothing to do with the number of modes in the A block.'),
    },
  }),
]
