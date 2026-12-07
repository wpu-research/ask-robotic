import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'scratchjr'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1
  ...tag(1, 'robot-komut-sirasi', {
    'm1h1d1-q1': { 0: d('robot-dusunur', 'Robotun kendi aklından bir şey yapacağını sanıyor.', 'Thinks the robot does things on its own.', 'Robot düşünmez. Yalnızca verdiğin komutları sırayla yapar.', 'A robot does not think. It only does the commands you give, in order.') },
    'm1h1d1-q2': {
      0: d('saga-don-yukari', 'Sağa dönünce robotun yukarı bakacağını sanıyor.', 'Thinks turning right makes the robot face up.', 'Sağa bakan robot Sağa dön yapınca aşağı bakar. Yukarı için Sola dön gerekir.', 'A robot facing right faces down after Turn right. Turn left is needed to face up.'),
      2: d('donunce-yon-ayni', 'Robot dönse de aynı yöne yürüyeceğini sanıyor.', 'Thinks the robot keeps walking the same way after turning.', 'Sağa dön robotun yönünü değiştirir. Sonraki İleri yeni yöne yürütür.', 'Turn right changes the direction. The next Forward walks the new way.'),
    },
    'm1h1d1-q3': {},
    'm1h1d1-q4': {},
  }),
  // Hafta 1, ders 2
  ...tag(1, 'yesil-bayrak-adim', {
    'm1h1d2-q1': {},
    'm1h1d2-q2': {},
    'm1h1d2-q3': {
      1: d('geri-yok-sayma', 'Geri bloğunu yok sayıp kedinin 3 adım ileride kalacağını sanıyor.', 'Ignores the Back block and thinks the cat stays 3 steps ahead.', 'Geri 3, kediyi 3 adım geri götürür. Kedi başladığı yere döner.', 'Back 3 takes the cat 3 steps back. It returns to where it started.'),
      2: d('geri-ileri-gibi-sayma', 'Geri adımlarını da ileri sayıp toplayacağını sanıyor.', 'Thinks Back steps add to the forward steps.', 'Geri adımlar kediyi geri götürür, ileri adımlara eklenmez.', 'Back steps move the cat backward. They do not add to the forward steps.'),
    },
    'm1h1d2-q4': { 0: d('cok-blok-hata-sanma', 'Çok İleri bloğu olunca betiğin çalışmayacağını sanıyor.', 'Thinks too many Forward blocks stop the script from working.', 'Blok sayısı çok olsa da sorun olmaz. Eksik olan üstteki Yeşil bayraktır.', 'Many blocks are fine. What is missing is the green flag on top.') },
  }),
  // Hafta 2, ders 1
  ...tag(2, 'tekrarla-blogu', {
    'm1h2d1-q1': { 0: d('tekrar-yerine-kopyalama', 'Aynı işi yaptırmak için blokları kopyalamanın en iyi yol olduğunu sanıyor.', 'Thinks copying blocks is the best way to repeat something.', 'Kopyalamak betiği uzatır. Tekrarla aynı işi tek seferde yazıp sayı kadar tekrar ettirir.', 'Copying makes the script long. Repeat writes it once and runs it that many times.') },
    'm1h2d1-q2': {},
    'm1h2d1-q3': {
      0: d('tekrari-saymama', 'Tekrarla bloğunu görmeyip yalnız bir turu sayıyor.', 'Ignores Repeat and counts only one round.', 'İleri 2, üç kez çalışır. 2 adım yalnız bir turdur.', 'Forward 2 runs three times. 2 steps is only one round.'),
      2: d('tekrar-sayisini-adim-sanma', 'Tekrar sayısını adım sayısı sanıyor.', 'Thinks the repeat count is the number of steps.', 'Tekrar sayısı turu belirtir. Adım sayısı için her turdaki adımla çarpılır.', 'The repeat count is the number of rounds. Multiply it by the steps in each round.'),
    },
    'm1h2d1-q4': {},
  }),
  // Hafta 2, ders 2
  ...tag(2, 'sonsuza-kadar', {
    'm1h2d2-q1': { 0: d('tekrarla-sonsuz-sanma', 'Tekrarla 4 bloğunun hiç bitmeyeceğini sanıyor.', 'Thinks Repeat 4 never ends.', 'Tekrarla 4 dört kez yapar ve biter. Hiç bitmeyen Sonsuza kadar bloğudur.', 'Repeat 4 does it four times and ends. Only Forever never ends.') },
    'm1h2d2-q2': { 0: d('sonsuza-kadar-kendi-biter', 'Sonsuza kadar bloğunun kendiliğinden biteceğini sanıyor.', 'Thinks Forever stops by itself.', 'Sonsuza kadar kendiliğinden bitmez. Kırmızı Dur düğmesi betiği durdurur.', 'Forever does not stop by itself. The red Stop button stops the script.') },
    'm1h2d2-q3': { 0: d('sonsuzun-arkasina-blok', 'Sonsuza kadar bloğunun arkasına blok ekleyebileceğini sanıyor.', 'Thinks blocks can be added after Forever.', 'Sonsuza kadar hiç bitmez. Arkadaki blok hiçbir zaman çalışmazdı.', 'Forever never ends, so a block after it would never run.') },
    'm1h2d2-q4': {
      0: d('tekrar-icindekini-saymama', 'Büyü bloğunun yalnız bir kez çalışacağını sanıyor.', 'Thinks the Grow block runs only once.', 'Büyü, Tekrarla\'nın içinde. Tekrarla 2 olduğu için 2 kez çalışır.', 'Grow is inside Repeat. Repeat 2 makes it run 2 times.'),
      2: d('blok-sayisiyla-carpma', 'İçerideki blok sayısıyla tekrar sayısını çarpıp 4 kez diyor.', 'Multiplies the block count by the repeat count and says 4.', 'Her blok kendi başına 2 kez çalışır. Büyü yalnız 2 kez büyütür.', 'Each block runs 2 times on its own. Grow happens only 2 times.'),
    },
    'm1h2d2-q5': {},
  }),
  // Hafta 3, ders 1
  ...tag(3, 'olay-dokununca', {
    'm1h3d1-q1': { 0: d('betiksiz-konusma', 'Betiği olmayan karakterin kendiliğinden konuşacağını sanıyor.', 'Thinks a character with no script talks on its own.', 'Betik yoksa olay da yoktur. Bilgisayar yalnızca betiğe bakar.', 'No script means no event. The computer only follows scripts.') },
    'm1h3d1-q2': { 1: d('bayrak-her-seyi-baslatir', 'Yeşil bayrağın dokununca da betiği başlatacağını sanıyor.', 'Thinks the green flag also starts a script on touch.', 'Yeşil bayrak yalnız Başlat düğmesine basınca çalışır. Dokununca için Dokununca bloğu gerekir.', 'The green flag only works with the Start button. Touching needs the Touch block.') },
    'm1h3d1-q3': { 2: d('bekle-oncekini-siler', 'Bekle bloğunun önceki sözü sileceğini sanıyor.', 'Thinks Wait erases the earlier speech.', 'Bloklar sırayla çalışır. "Kim o?" önce söylenir, sonra beklenir, sonra "Gir!" denir.', 'Blocks run in order. It says "Kim o?", waits, then says "Gir!".') },
    'm1h3d1-q4': { 0: d('zipla-yanlis-sanma', 'Zıpla bloğunun yanlış olduğunu sanıyor.', 'Thinks the Jump block is the problem.', 'Zıpla doğru. Eksik olan, Dokununca bloğudur. Yeşil bayrak dokununca çalışmaz.', 'Jump is fine. The Touch block is missing. The green flag does not run on touch.') },
  }),
  // Hafta 3, ders 2
  ...tag(3, 'konusan-hayvan', {
    'm1h3d2-q1': { 0: d('betik-baska-karakterde', 'Betik köpeğin olsa da topa dokununca çalışacağını sanıyor.', 'Thinks a dog\'s script runs when the ball is touched.', 'Betik köpeğe ait. Köpeğe dokununca köpek konuşur. Topa dokunmak onu çalıştırmaz.', 'The script belongs to the dog. Touching the dog makes it talk, not the ball.') },
    'm1h3d2-q2': {},
    'm1h3d2-q3': {},
    'm1h3d2-q4': {},
    'm1h3d2-q5': { 0: d('dokununca-baslat-gerekir', 'Dokununca betiği için de Başlat\'a basmak gerektiğini sanıyor.', 'Thinks a Touch script also needs the Start button.', 'Dokununca betiği karaktere dokununca başlar. Başlat yalnız Yeşil bayraklı betikler içindir.', 'A Touch script starts when the character is touched. Start is only for green flag scripts.') },
  }),
  // Hafta 4, ders 1
  ...tag(4, 'hikaye-sirasi', {
    'm1h4d1-q1': {},
    'm1h4d1-q2': {},
    'm1h4d1-q3': { 0: d('cop-kutusu-manzara', 'Çöp kutusuyla manzaranın değiştirileceğini sanıyor.', 'Thinks the trash can changes the scenery.', 'Çöp kutusu blok siler. Manzarayı arka plan listesinden seçeriz.', 'The trash can deletes blocks. The scenery comes from the background list.') },
    'm1h4d1-q4': {
      0: d('sahne-sirasi-karistirma', 'Yağmurun hikâyenin başında olması gerektiğini sanıyor.', 'Thinks the rain should come first in the story.', 'Kedi önce evden çıkar, sonra yağmur başlar. Yağmur ortadadır.', 'The cat leaves home first, then the rain starts. The rain is in the middle.'),
      1: d('cikis-sona-sanma', 'Evden çıkmanın hikâyenin sonu olduğunu sanıyor.', 'Thinks leaving home is the end of the story.', 'Evden çıkmak hikâyenin başıdır. Sonda kedi eve döner.', 'Leaving home is the beginning. At the end the cat returns home.'),
    },
  }),
  // Hafta 4, ders 2
  ...tag(4, 'iki-sayfali-hikaye', {
    'm1h4d2-q1': {
      0: d('sayfa-degistirmeyen-blok', 'Zıpla bloğunun sayfayı değiştireceğini sanıyor.', 'Thinks the Jump block changes the page.', 'Zıpla karakteri hareket ettirir, sayfa değiştirmez. Sayfa için Sayfaya git gerekir.', 'Jump moves the character, not the page. Go to page changes the page.'),
      1: d('sayfa-degistirmeyen-blok', 'Bekle bloğunun sayfayı değiştireceğini sanıyor.', 'Thinks the Wait block changes the page.', 'Bekle yalnız bekletir, sayfa değiştirmez. Sayfa için Sayfaya git gerekir.', 'Wait only waits, it does not change the page. Go to page changes the page.'),
    },
    'm1h4d2-q2': { 0: d('sayfa-sayisini-sure-sanma', 'Sayfaya git\'teki sayının bekleme süresi olduğunu sanıyor.', 'Thinks the number in Go to page is a waiting time.', 'Sayı gidilecek sayfanın numarasıdır. 2 yazılırsa 2. sayfaya geçilir.', 'The number is the page to go to. 2 means page 2.') },
    'm1h4d2-q3': {
      0: d('ilk-sayfayi-atlama', 'Sayfa geçilince yalnız evin konuşacağını sanıyor.', 'Thinks only the house talks after the page change.', 'Önce 1. sayfadaki kedi yürür ve konuşur. Sonra sayfa değişir ve ev konuşur.', 'First the cat on page 1 walks and talks. Then the page changes and the house talks.'),
      2: d('iki-sayfa-ayni-anda', 'İki sayfanın aynı anda görüneceğini sanıyor.', 'Thinks both pages show at once.', 'Ekranda tek sayfa görünür. Sayfaya git hikâyeyi diğer sayfaya geçirir.', 'Only one page shows at a time. Go to page moves the story to the other page.'),
    },
    'm1h4d2-q4': {},
    'm1h4d2-q5': {},
  }),
  // Hafta 5, ders 1
  ...tag(5, 'hata-avi', {
    'm1h5d1-q1': { 0: d('hata-olunca-birakma', 'Program çalışmayınca bilgisayarı kapatmak gerektiğini sanıyor.', 'Thinks you should turn off the computer when a program fails.', 'Programcı hatanın nerede olduğuna bakar, düzeltir ve yeniden dener. Hata yapmak normaldir.', 'A programmer looks for the mistake, fixes it and tries again. Mistakes are normal.') },
    'm1h5d1-q2': {
      0: d('saga-don-yukari', 'Sağa dönünce kedinin yukarı bakacağını sanıyor.', 'Thinks turning right makes the cat face up.', 'Sağa bakan kedi Sağa dön yapınca aşağı bakar. Yukarı için Sola dön gerekir.', 'A cat facing right faces down after Turn right. Turn left is needed to face up.'),
      2: d('sagi-sola-karistirma', 'Sağa dönünce kedinin sola bakacağını sanıyor.', 'Thinks turning right makes the cat face left.', 'Sağa bakan kedi Sağa dön yapınca aşağı bakar. Sola bakması için iki kez dönmesi gerekir.', 'A cat facing right faces down after Turn right. It needs two turns to face left.'),
    },
    'm1h5d1-q3': { 0: d('yon-hatasi-sanma', 'Hatanın Sola dön bloğunda olduğunu sanıyor.', 'Thinks the mistake is the Turn left block.', 'Sola dön yukarı çıkmak için doğrudur. Hata Tekrarla sayısındadır: 2 × 3 = 6, 9 değil.', 'Turn left is right for going up. The mistake is the Repeat count: 2 × 3 = 6, not 9.') },
    'm1h5d1-q4': {},
    'm1h5d1-q5': { 0: d('baslatmasiz-calisir', 'Başlatma bloğu olmayan betiğin yine de çalışacağını sanıyor.', 'Thinks a script with no start block still runs.', 'Başlatma bloğu olmayan betik soluk görünür ve Başlat\'a basınca çalışmaz.', 'A script with no start block looks faded and does not run when Start is pressed.') },
  }),
  // Hafta 5, ders 2
  ...tag(5, 'benim-hikayem', {
    'm1h5d2-q1': {},
    'm1h5d2-q2': {},
    'm1h5d2-q3': {},
    'm1h5d2-q4': {},
    'm1h5d2-q5': {
      0: d('sonsuz-bir-kez-sanma', 'Sonsuza kadar bloğunun içindekini bir kez yapıp biteceğini sanıyor.', 'Thinks Forever does its blocks once and ends.', 'Sonsuza kadar hiç bitmez. Kedi sürekli zıplar.', 'Forever never ends. The cat keeps jumping.'),
      2: d('sonsuza-kadar-kendi-biter', 'Sonsuza kadar bloğunun kendiliğinden biteceğini sanıyor.', 'Thinks Forever stops by itself.', 'Sonsuza kadar kendiliğinden bitmez. Dur düğmesine basılana kadar sürer.', 'Forever does not stop by itself. It goes on until Stop is pressed.'),
    },
  }),
]
