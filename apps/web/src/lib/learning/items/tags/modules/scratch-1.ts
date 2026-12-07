import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'scratch'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1 'program-dansi'
  ...tag(1, 'program-dansi', {
    'm2h1d1-q1': {0: d('robot-kendi-duzeltir', 'Robotun garip komutu kendi aklına göre düzelteceğini sanıyor.', 'Thinks the robot will fix a strange command on its own.', 'Bilgisayar yorum yapmaz, yazılanı aynen uygular. Doğru programı yazmak senin işin.', 'The computer does not interpret; it runs exactly what is written. Writing a correct program is your job.')},
    'm2h1d1-q2': {},
    'm2h1d1-q3': {},
    'm2h1d1-q4': {0: d('ayar-sorunu-sanma', 'Bloklar çalışmıyorsa sorunun açı ya da ses ayarında olduğunu sanıyor.', 'Thinks unrun blocks are caused by an angle or sound setting.', 'Bloklar bayrağa bağlı olmadığı için hiç çalışmaz; açı ya da ses ayarı sonucu görülmez.', 'Unattached blocks never run, so an angle or sound setting would not even show.')},
  }),
  // Hafta 1, ders 2 'sahne-atolyesi'
  ...tag(1, 'sahne-atolyesi', {
    'm2h1d2-q1': {},
    'm2h1d2-q2': {0: d('sprite-arka-plan-karisikligi', 'Sprite\'ın sahnenin arka plan resmi olduğunu sanıyor.', 'Thinks a sprite is the stage backdrop.', 'Sprite karakterdir; arka plan sahnenin resmidir.', 'A sprite is a character; the backdrop is the picture of the stage.'), 3: d('ortak-kod-alani', 'Kod alanının bütün sprite\'lar için ortak olduğunu sanıyor.', 'Thinks the code area is shared by all sprites.', 'Her sprite\'ın kendi kod alanı vardır.', 'Each sprite has its own code area.')},
    'm2h1d2-q3': {},
    'm2h1d2-q4': {},
    'm2h1d2-q5': {1: d('bayrak-ilk-sprite', 'Yeşil bayrağın yalnız ilk sprite\'ı çalıştırdığını sanıyor.', 'Thinks the flag only runs the first sprite.', 'Her sprite yalnız kendi kod alanındaki bloğu çalıştırır; köpeğin kodu boş olduğu için kıpırdamaz.', 'Each sprite only runs its own blocks; the dog\'s code area is empty so it does not move.')},
  }),
  // Hafta 2, ders 1 'kostum-animasyon'
  ...tag(2, 'kostum-animasyon', {
    'm2h2d1-q1': {},
    'm2h2d1-q2': {3: d('kostum-sirasi-hata', 'Son kostümden sonra gelince programın hata vereceğini sanıyor.', 'Thinks the program errors after the last costume.', 'Son kostümden sonra başa dönülür; hata olmaz.', 'After the last costume it wraps back to the first; there is no error.')},
    'm2h2d1-q3': {},
    'm2h2d1-q4': {},
    'm2h2d1-q5': {1: d('tekrar-sayisi-sorunu', 'Animasyon titriyorsa tekrar sayısının az olduğunu sanıyor.', 'Thinks a flickering animation means too few repeats.', 'Sorun tekrar sayısı değil; bekle olmadığı için kostümler gözün göremeyeceği kadar hızlı değişir.', 'The problem is not the repeat count; without a wait, costumes change too fast to see.')},
  }),
  // Hafta 2, ders 2 'sonsuza-kadar-tekrar'
  ...tag(2, 'sonsuza-kadar-tekrar', {
    'm2h2d2-q1': {0: d('tekrarla-hic-bitmez', '5 kere tekrarla bloğunun hiç durmadan çalışacağını sanıyor.', 'Thinks repeat 5 runs forever.', '5 kere tekrarla beş turdan sonra durur; bitmeyen iş için sonsuza kadar gerekir.', 'Repeat 5 stops after five turns; forever is needed for endless work.')},
    'm2h2d2-q2': {},
    'm2h2d2-q3': {0: d('sek-kenarda-durur', 'Kedinin sağ kenara varınca durduğunu sanıyor.', 'Thinks the cat stops when it reaches the right edge.', 'Kenara değince sek kediyi ters yöne çevirir, kedi geri döner.', 'Bounce if on edge turns the cat around so it goes back.')},
    'm2h2d2-q4': {1: d('tekrarla-yerine-sonsuz', 'Sürekli yürüme için tekrarla bloğu gerektiğini sanıyor.', 'Thinks a repeat block is needed for walking continuously.', 'Asıl sorun blokların döngünün dışında kalması; içine alınca her turda çalışır.', 'The real problem is blocks sitting outside the loop; inside it they run every turn.')},
    'm2h2d2-q5': {1: d('sirayla-calisma', 'İki sprite\'ın bayrakla sırayla çalıştığını sanıyor.', 'Thinks two sprites run one after the other on the flag.', 'Yeşil bayrak hepsini aynı anda başlatır; buna paralel çalışma denir.', 'The flag starts all of them at the same time, which is called parallel running.')},
  }),
  // Hafta 3, ders 1 'tusa-basinca-ses'
  ...tag(3, 'tusa-basinca-ses', {
    'm2h3d1-q1': {0: d('baslik-fark-yok', 'Tuş başlığı ile yeşil bayrak başlığının aynı olduğunu sanıyor.', 'Thinks the key hat and the flag hat are the same.', 'Her başlık kendi olayını bekler: biri bayrağı, öbürü tuşu.', 'Each hat waits for its own event: one the flag, the other a key.')},
    'm2h3d1-q2': {},
    'm2h3d1-q3': {0: d('ses-eklenmemis', 'Tıklayınca ses gelmiyorsa sesin eklenmediğini sanıyor.', 'Thinks a missing sound on click means the sound was not added.', 'Ses bayrakta çalardı; sorun tıklama için doğru başlığın olmaması.', 'The sound would play on the flag; the problem is the missing click hat.')},
    'm2h3d1-q4': {},
  }),
  // Hafta 3, ders 2 'kendi-calgim'
  ...tag(3, 'kendi-calgim', {
    'm2h3d2-q1': {1: d('art-arda-sesi-cal', 'Art arda dizilen sesi çal bloklarının sırayla çalacağını sanıyor.', 'Thinks play-sound blocks in a row play one after another.', 'Sesi çal beklemeden devam eder, sesler aynı anda başlar.', 'Play sound does not wait, so the sounds start together.')},
    'm2h3d2-q2': {0: d('sesler-sirayla', 'Ardışık sesi çal bloklarının üç sesi sırayla çalacağını sanıyor.', 'Thinks consecutive play-sound blocks play the sounds in order.', 'Sesi çal beklemez; sırayla çalması için bitene dek çal gerekir.', 'Play sound does not wait; play until done is needed for order.')},
    'm2h3d2-q3': {},
    'm2h3d2-q4': {0: d('yuzde-cok-buyuk', 'Düğme büyük kalıyorsa yüzdenin fazla olduğunu sanıyor.', 'Thinks the button stays big because the percent is too large.', 'Sorun değerin büyüklüğü değil; boyutu eski haline döndüren blok yok.', 'The problem is not the size value; no block returns it to normal.')},
    'm2h3d2-q5': {},
  }),
  // Hafta 4, ders 1 'konusma-zamanlama'
  ...tag(4, 'konusma-zamanlama', {
    'm2h4d1-q1': {0: d('sirayla-konusma', 'Kedi önce konuşur, sonra köpek konuşur sanıyor.', 'Thinks the cat speaks first and then the dog.', 'İkisi de bayrakla başlar ve bekleme yoktur; aynı anda konuşurlar.', 'Both start on the flag with no wait, so they speak at the same time.')},
    'm2h4d1-q2': {},
    'm2h4d1-q3': {},
    'm2h4d1-q4': {1: d('konusma-suresi-sorunu', 'Çakışmanın köpeğin konuşma süresi yüzünden olduğunu sanıyor.', 'Thinks the overlap comes from the dog\'s speech length.', 'Çakışma köpeğin bekleme süresinin kedinin konuşmasından kısa olmasından gelir.', 'The overlap comes from the dog\'s wait being shorter than the cat\'s speech.')},
    'm2h4d1-q5': {1: d('de-hemen-kaybolur', 'Süresiz de balonunun hemen kaybolduğunu sanıyor.', 'Thinks an untimed say bubble vanishes right away.', 'Süresiz de balonu yeni söz gelene ya da program bitene kadar kalır.', 'An untimed say stays until a new say or the program ends.')},
  }),
  // Hafta 4, ders 2 'yayin-sahne'
  ...tag(4, 'yayin-sahne', {
    'm2h4d2-q1': {0: d('mesaj-hiz', 'Mesajın bekleme bloğundan daha hızlı olduğu için iyi olduğunu sanıyor.', 'Thinks messages are better because they are faster.', 'Mesajın yararı hız değil; söz bitince sıranın doğru zamanda gelmesi.', 'The benefit is not speed; the turn comes at the right time when the line ends.')},
    'm2h4d2-q2': {3: d('mesaj-ek-bekleme', 'Mesaj yayınlandıktan sonra ek bir bekleme olduğunu sanıyor.', 'Thinks there is an extra wait after a message is sent.', 'Mesaj yayınlanır yayınlanmaz alıcı başlar; ek bekleme yoktur.', 'The receiver starts as soon as the message is sent; there is no extra wait.')},
    'm2h4d2-q3': {2: d('yesil-bayrak-gerekir', 'Köpeğe de yeşil bayrak başlığı gerektiğini sanıyor.', 'Thinks the dog also needs a green flag hat.', 'Sorun mesaj adlarının farklı olması; aynı adı kullanmak gerekir.', 'The problem is different message names; they must match.')},
    'm2h4d2-q4': {},
  }),
  // Hafta 5, ders 1 'hareket-yakala'
  ...tag(5, 'hareket-yakala', {
    'm2h5d1-q1': {0: d('basilinca-surekli-sanma', 'Tuşa basılınca başlığının tuş basılıyken sürekli çalıştığını sanıyor.', 'Thinks the key-pressed hat runs continuously while the key is held.', 'Bu başlık yalnız basma anında çalışır; düzenli hareket için döngüde basılı mı kontrolü gerekir.', 'This hat runs only at the moment of the press; steady movement needs a held-key check in a loop.')},
    'm2h5d1-q2': {},
    'm2h5d1-q3': {0: d('elma-yerde-durur', 'Elmanın yere inince durduğunu sanıyor.', 'Thinks the apple stops when it hits the ground.', 'Koşul doğru olunca y yeniden 150 olur ve döngü sürdüğü için elma tekrar düşer.', 'The condition resets y to 150 and the loop keeps going, so the apple falls again.')},
    'm2h5d1-q4': {},
    'm2h5d1-q5': {0: d('adim-az', 'Sepet kıpırdamıyorsa adım sayısının az olduğunu sanıyor.', 'Thinks the basket does not move because 10 steps is too few.', 'Kontroller döngüde olmadığı için yalnız bir kez bakılıyor; adım sayısı sorun değil.', 'The checks are not in a loop so they run only once; the step count is not the problem.')},
  }),
  // Hafta 5, ders 2 'skor-degiskenler'
  ...tag(5, 'skor-degiskenler', {
    'm2h5d2-q1': {1: d('degisken-kostum', 'Değişkenin sprite\'ın kostümü olduğunu sanıyor.', 'Thinks a variable is a sprite\'s costume.', 'Değişken adı olan ve değer saklayan bir kutudur.', 'A variable is a named box that holds a value.')},
    'm2h5d2-q2': {},
    'm2h5d2-q3': {},
    'm2h5d2-q4': {0: d('artiran-blok-yanlis', 'Skor devam ediyorsa artıran bloğun yanlış olduğunu sanıyor.', 'Thinks a carried-over score means the increase block is wrong.', 'Değişken eski değerini korur; başta skor = 0 yap koymak gerekir.', 'A variable keeps its old value; set score to 0 at the start.')},
    'm2h5d2-q5': {3: d('yap-ekle-karisikligi', 'Son blok sayıyı değiştirmeden bıraktığını, yani skorun 3 kaldığını sanıyor.', 'Thinks the last block leaves the score at 3.', 'Son blok 1 ekler, bu yüzden skor 4 olur.', 'The last block adds 1, so the score becomes 4.'), 0: d('yap-eski-degeri-korur', '= yap bloğunun eski değeri koruduğunu sanıyor.', 'Thinks set-to keeps the old value.', '= yap eski değeri siler; sonraki skor = 3 yap her şeyi 3 yapar.', 'Set-to erases the old value; the later set score to 3 makes it 3.')},
  }),
  // Hafta 6, ders 1 'sure-can-bitis'
  ...tag(6, 'sure-can-bitis', {
    'm2h6d1-q1': {},
    'm2h6d1-q2': {},
    'm2h6d1-q3': {0: d('yavas-elma-sanma', 'Oyun bitmiyorsa elmanın yavaş olduğunu sanıyor.', 'Thinks the game does not end because the apple is slow.', 'Sorun elmanın hızı değil; can hiç tam 0 olmadığı için koşul doğru olmuyor.', 'The problem is not speed; lives never equal exactly 0 so the condition never holds.')},
    'm2h6d1-q4': {0: d('betigi-dur-hepsi', 'Bu betiği dur bloğunun bütün kodu durduracağını sanıyor.', 'Thinks stop this script stops all code.', 'Bu betiği dur yalnız o yığını durdurur; diğer yığınlar çalışır.', 'Stop this script stops only that stack; other stacks keep running.')},
    'm2h6d1-q5': {},
  }),
  // Hafta 6, ders 2 'rastgele-klon'
  ...tag(6, 'rastgele-klon', {
    'm2h6d2-q1': {0: d('rastgele-uc-dahil-degil', 'Rastgele sayıda uç sayıların gelmediğini sanıyor.', 'Thinks the end numbers can never come up.', 'Uç sayılar da dahildir; 1 ve 6 da gelebilir.', 'The end numbers are included; 1 and 6 can come up.'), 2: d('rastgele-sifirdan', 'Aralığın 0\'dan başladığını sanıyor.', 'Thinks the range starts at 0.', '0 aralığın dışındadır; 1 ile 6 arasında olur.', '0 is outside the range; numbers are from 1 to 6.')},
    'm2h6d2-q2': {},
    'm2h6d2-q3': {3: d('ana-elma-gorunur', 'Ana elmanın da görünür olduğunu sanıyor.', 'Thinks the original apple is also visible.', 'Ana elma gizle ile gizlidir; yalnız üç klon görünür.', 'The original apple is hidden; only the three clones show.')},
    'm2h6d2-q4': {1: d('bekleme-suresi-sorunu', 'Klonların donmasının bekleme süresinden olduğunu sanıyor.', 'Thinks clones freeze because of the wait time.', 'Klonlar bayrak olayını almaz; davranış klon olarak başlayınca başlığı altında olmalı.', 'Clones do not get the flag event; the behavior must be under when I start as a clone.')},
    'm2h6d2-q5': {},
  }),
  // Hafta 7, ders 1 'kendi-blok'
  ...tag(7, 'kendi-blok', {
    'm2h7d1-q1': {0: d('blok-hiz', 'Kendi blok yapınca programın daha hızlı çalıştığını sanıyor.', 'Thinks making your own block makes the program run faster.', 'Kendi blok kodu kısaltır ve değişikliği tek yere toplar; hızla ilgisi yoktur.', 'A custom block shortens code and puts changes in one place; it is not about speed.')},
    'm2h7d1-q2': {},
    'm2h7d1-q3': {0: d('blok-adi-sorunu', 'Zıpla çalışmıyorsa bloğun adının yanlış olduğunu sanıyor.', 'Thinks the block does not work because its name is wrong.', 'Sorun ad değil; tanım ana kodda çağrılmamış.', 'The name is fine; the definition is never called in the main code.')},
    'm2h7d1-q4': {},
    'm2h7d1-q5': {0: d('girdi-hiz', 'Girdi eklemenin bloğu hızlandırdığını sanıyor.', 'Thinks adding an input makes the block faster.', 'Girdi bloğa her çağırışta farklı bir değer vermeye yarar.', 'An input lets you give a different value each time you call the block.')},
  }),
  // Hafta 7, ders 2 'liste-yarisma'
  ...tag(7, 'liste-yarisma', {
    'm2h7d2-q1': {0: d('liste-ekleme-kaydirmaz', 'Başa eklenen öğenin eskileri kaydırmadığını sanıyor.', 'Thinks adding at position 1 does not shift the others.', 'Muz 1. sıraya girince eskiler bir kayar; 3. öğe armut olur.', 'When banana goes in at 1, the old items shift by one; item 3 becomes pear.')},
    'm2h7d2-q2': {},
    'm2h7d2-q3': {2: d('sira-sifirdan', 'Listede sıra numarasının 0\'dan başladığını sanıyor.', 'Thinks list numbering starts at 0.', 'Liste 1. öğeden başlar; sorun, soru ve cevap sırasının uyuşmamasıdır.', 'Lists start at item 1; the real problem is mismatched question and answer order.')},
    'm2h7d2-q4': {0: d('bos-liste-sanma', 'Hep aynı soru soruluyorsa sorular listesinin boş olduğunu sanıyor.', 'Thinks the same question repeats because the list is empty.', 'Liste boş olsaydı soru sorulmazdı; sorun sıra değişkeninin artmaması.', 'An empty list would ask nothing; the problem is that the index never increases.')},
    'm2h7d2-q5': {0: d('liste-bastan-yaz', 'Yeni soru için kodu baştan yazmak gerektiğini sanıyor.', 'Thinks a new question means rewriting the code.', 'Kod listenin uzunluğuna göre döner; yalnız listelere öğe eklenir.', 'The code loops by list length; you only add items to the lists.')},
  }),
  // Hafta 8, ders 1 'fikir-plan'
  ...tag(8, 'fikir-plan', {
    'm2h8d1-q1': {0: d('hepsini-birden-ekle', 'Projeyi bir kerede tamamlamanın en iyisi olduğunu sanıyor.', 'Thinks adding everything at once is best.', 'Hepsini birden eklemek hata olunca nedenini bulmayı zorlaştırır.', 'Adding everything at once makes bugs hard to trace.')},
    'm2h8d1-q2': {},
    'm2h8d1-q3': {1: d('adim-az', 'Kedi kıpırdamıyorsa adım sayısının az olduğunu sanıyor.', 'Thinks the cat does not move because 10 steps is too few.', 'Sorun adım sayısı değil; başlıkta planlanan tuş yerine başka tuş seçilmiş.', 'The step count is fine; the hat uses a different key than planned.')},
    'm2h8d1-q4': {},
    'm2h8d1-q5': {0: d('tek-calisma-etkilesim', 'Bayrakla bir kez çalışan programın etkileşim olduğunu sanıyor.', 'Thinks a program that runs once on the flag is an interaction.', 'Etkileşimde oyuncu bir şey yapar ve sahne tepki verir.', 'In an interaction the player does something and the stage reacts.')},
  }),
  // Hafta 8, ders 2 'yap-test-sergile'
  ...tag(8, 'yap-test-sergile', {
    'm2h8d2-q1': {0: d('test-arkadasa-ipucu', 'Test arkadaşına takılınca hemen yardım edilmesi gerektiğini sanıyor.', 'Thinks you should help the tester as soon as they get stuck.', 'Yardım edersen oyunun nerede anlaşılmaz olduğunu göremezsin.', 'If you help, you cannot see where the game is unclear.')},
    'm2h8d2-q2': {},
    'm2h8d2-q3': {1: d('elma-hizli', 'Elma görünmüyorsa çok hızlı düştüğünü sanıyor.', 'Thinks the apple is missing because it falls too fast.', 'Sorun hız değil; tekrar başlarken göster ve başlangıç konumu yok.', 'Speed is not the issue; there is no show and start position on restart.')},
    'm2h8d2-q4': {0: d('hepsini-yaz-sonra-dene', 'Hepsini yazıp sonunda denemenin iyi olduğunu sanıyor.', 'Thinks writing everything and testing at the end is fine.', 'Küçük adımlarla ilerlemek hatayı son eklenen parçaya daraltır.', 'Small steps narrow a bug down to the last piece you added.')},
    'm2h8d2-q5': {},
  }),
]
