import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'mikro-kart'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 4, ders 1 'ilk-nota'
  ...tag(4, 'ilk-nota', {
    'm10h4d16-q1': { 1: d('ses-seviyesi-perde', 'Sesi tizleştirmek için ses seviyesini artırmak gerektiğini sanıyor.', 'Thinks raising the volume makes a sound higher pitched.', 'Ses seviyesi yalnızca sesin ne kadar gür olduğunu değiştirir. Tizlik frekansa bağlıdır.', 'Volume only changes how loud a sound is. Pitch depends on frequency.') },
    'm10h4d16-q2': {},
    'm10h4d16-q3': {},
    'm10h4d16-q4': {},
    'm10h4d16-q5': { 2: d('frekans-toplama', 'Sıralı notaların frekanslarının toplanıp aynı anda çaldığını sanıyor.', 'Thinks notes in sequence add their frequencies and play together.', 'Bloklar yukarıdan aşağı sırayla çalar. Frekanslar toplanmaz.', 'Blocks play from top to bottom in order. Frequencies are not added.') },
  }),
  // Hafta 4, ders 2 'sure-sus-tempo'
  ...tag(4, 'sure-sus-tempo', {
    'm10h4d17-q1': {},
    'm10h4d17-q2': {},
    'm10h4d17-q3': { 0: d('tempo-tek-deger', 'Bütün blokların son verilen tempoyla çaldığını sanıyor.', 'Thinks all blocks play at the last tempo set.', 'Tempo bloğundan önceki bloklar eski tempoyla çalar. İlk iki blok tempo 60 ile 2000 ms sürer.', 'Blocks before a tempo block use the old tempo. The first two blocks take 2000 ms at tempo 60.') },
    'm10h4d17-q4': {},
    'm10h4d17-q5': { 0: d('tempo-sinirsiz', 'Tempo için bir üst sınır olmadığını sanıyor.', 'Thinks tempo has no upper limit.', 'Kart tempoyu 20 ile 400 arasında tutar. 500 değeri 400\'e çekilir.', 'The card keeps tempo between 20 and 400. A value of 500 is pulled down to 400.'), 2: d('sinir-hata-sanma', 'Sınırın dışındaki bir değerin hata verip programı durduracağını sanıyor.', 'Thinks an out-of-range value causes an error and stops the program.', 'Kart değeri sınıra çeker, program durmaz.', 'The card clamps the value to the limit and the program keeps running.') },
  }),
  // Hafta 4, ders 3 'ezgi-listesi'
  ...tag(4, 'ezgi-listesi', {
    'm10h4d18-q1': { 0: d('listede-1den-sayma', 'Liste numaralarının 1\'den başladığını sanıyor.', 'Thinks list indexes start at 1.', 'Numaralama 0\'dan başlar. 2 numaralı öğe üçüncü öğedir: 392.', 'Indexing starts at 0. Index 2 is the third item: 392.') },
    'm10h4d18-q2': {},
    'm10h4d18-q3': { 3: d('dongu-bir-fazla', 'Döngünün listedeki öğe sayısından bir tur fazla döndüğünü sanıyor.', 'Thinks the loop runs one more time than the list has items.', 'Döngü liste öğesi kadar döner. 3 öğe için 3 nota çalar.', 'The loop runs once per item. A list of 3 items plays 3 notes.') },
    'm10h4d18-q4': {},
    'm10h4d18-q5': {},
  }),
  // Hafta 4, ders 4 'enstruman-yap'
  ...tag(4, 'enstruman-yap', {
    'm10h4d19-q1': {},
    'm10h4d19-q2': {},
    'm10h4d19-q3': {},
    'm10h4d19-q4': {
      0: d('esle-alt-uc', 'Eşle bloğunun hep alt uçtaki değeri verdiğini sanıyor.', 'Thinks the map block always gives the lower end value.', 'Işık 255 olunca eşle üst uç olan 1000 Hz\'i verir. 200 Hz ışık 0 iken çalar.', 'At light 255 the map block gives the upper end, 1000 Hz. 200 Hz plays when light is 0.'),
      1: d('esle-etkisiz', 'Frekansın doğrudan ışık değeri olduğunu, eşlemenin işe karışmadığını sanıyor.', 'Thinks the frequency is the raw light value and mapping does nothing.', 'Frekans eşle bloğundan çıkar: 255 ışık değeri 1000 Hz olur.', 'The frequency comes out of the map block: a light value of 255 becomes 1000 Hz.'),
    },
    'm10h4d19-q5': {},
  }),
  // Hafta 4, ders 5 'sanal-piyano'
  ...tag(4, 'sanal-piyano', {
    'm10h4d20-q1': {},
    'm10h4d20-q2': {},
    'm10h4d20-q3': { 3: d('tekrarlar-silinir', 'Aynı notanın listeye yalnız bir kez girdiğini sanıyor.', 'Thinks the same note is added to the list only once.', 'Liste basılan her notayı sırayla ekler. Tekrarlar silinmez.', 'The list adds every pressed note in order. Repeats are not removed.') },
    'm10h4d20-q4': {},
    'm10h4d20-q5': {},
  }),
  // Hafta 5, ders 1 'mesaj-gonder-al'
  ...tag(5, 'mesaj-gonder-al', {
    'm10h5d21-q1': {
      0: d('farkli-grup-duyar', 'Farklı gruptaki kartların birbirinin mesajını aldığını sanıyor.', 'Thinks cards in different groups receive each other\'s messages.', 'Mesaj yalnız aynı gruptaki kartlara gider.', 'A message only reaches cards in the same group.'),
      1: d('gruptan-hata-bekleme', 'Mesaj kimseye ulaşmazsa kartın hata mesajı göstereceğini sanıyor.', 'Thinks the card shows an error if nobody receives the message.', 'Kart alıcı olup olmadığını bilemez. Bu yüzden hata mesajı çıkmaz.', 'The card cannot know whether anyone received it, so no error appears.'),
    },
    'm10h5d21-q2': {
      0: d('alan-kartta-gonder-blogu', 'Düğmenin içindeki kalp bloğunun alan kartta da çalıştığını sanıyor.', 'Thinks the heart block inside the button header also runs on the receiving card.', 'Düğme başlığı yalnız düğmeye basılan kartta çalışır. Kart 2 yalnızca mutlu yüzü gösterir.', 'The button header only runs on the card where the button was pressed. Card 2 shows only the happy face.'),
      2: d('gonderen-kendi-mesajini-alir', 'Gönderen kartın kendi mesajını da aldığını sanıyor.', 'Thinks the sending card also receives its own message.', 'Gönderen kendi mesajını almaz. Kart 1 kalpte kalır.', 'The sender does not receive its own message. Card 1 stays on the heart.'),
    },
    'm10h5d21-q3': {},
    'm10h5d21-q4': {},
    'm10h5d21-q5': { 1: d('alinan-baslangicta', 'Alınan sayıyı program açılırken okuyabileceğini sanıyor.', 'Thinks the received number can be read when the program starts.', 'Gelen mesaj alma başlığının içinde bulunur. Başlangıçta henüz alınmış mesaj olmayabilir.', 'The incoming message exists inside the receive header. At start there may be no message yet.') },
  }),
  // Hafta 5, ders 2 'ad-deger-yazi'
  ...tag(5, 'ad-deger-yazi', {
    'm10h5d22-q1': { 0: d('duz-sayilar-karisir', 'Üç sayıyı düz sayı olarak yollayınca hangisinin neyi ölçtüğünün anlaşılacağını sanıyor.', 'Thinks three plain numbers are enough for the receiver to tell what each measures.', 'Düz sayılarda hangisinin neyi ölçtüğü karışır. Ad = değer her ölçümü ayırt eder.', 'With plain numbers it gets mixed up which measures what. Name = value tells them apart.') },
    'm10h5d22-q2': {},
    'm10h5d22-q3': {
      0: d('ad-kontrolu-yok-sanma', 'Adı uyuşmasa da ise kolunun çalışacağını sanıyor.', 'Thinks the if branch runs even when the name does not match.', 'Ad isik, kontrol edilen ad sicak. Eşit olmadığı için ise kolu atlanır.', 'The name is isik and the checked name is sicak. They differ, so the if branch is skipped.'),
      3: d('degilse-kolu-bos-sanma', 'Ad uyuşmazsa hiçbir şeyin olmayacağını sanıyor.', 'Thinks nothing happens when the name does not match.', 'Ad uyuşmayınca değilse kolu çalışır ve yazıyı gösterir.', 'When the name does not match the else branch runs and shows the text.'),
    },
    'm10h5d22-q4': {},
    'm10h5d22-q5': {
      0: d('ad-kesilmesi-unutma', 'Adın uzunluğunun sınırı olmadığını, her zaman aynen gittiğini sanıyor.', 'Thinks a name has no length limit and always arrives as written.', 'Ad en çok 12 karakterdir. Uzun ad gönderilirken kesilir, bu yüzden eşleşmez.', 'A name is at most 12 characters. A long name is cut when sent, so it does not match.'),
      1: d('kesilmede-hata-sanma', 'Kesilen adın hata mesajı verdiğini sanıyor.', 'Thinks a cut name produces an error message.', 'Kesme sessizce olur. Hata mesajı çıkmaz, yalnızca karşılaştırma tutmaz.', 'Cutting happens silently. No error appears; the comparison just fails.'),
    },
  }),
  // Hafta 5, ders 3 'gizli-mesaj'
  ...tag(5, 'gizli-mesaj', {
    'm10h5d23-q1': {},
    'm10h5d23-q2': {},
    'm10h5d23-q3': {
      0: d('yolda-sifresiz-sanma', 'Yolda giden sayının şifresiz, ekrandakiyle aynı olduğunu sanıyor.', 'Thinks the number on the way is plain and equals the one on screen.', 'Radyodan giden sayı şifrelidir: 4 + 7 = 11. Ekranda çözülmüş 4 görünür.', 'The number sent by radio is encrypted: 4 + 7 = 11. The decoded 4 shows on screen.'),
      1: d('cozmeden-gosterme', 'Alan kartın gelen şifreli sayıyı çözmeden gösterdiğini sanıyor.', 'Thinks the receiver shows the encrypted number without decoding.', 'Alan kart alınan sayıdan anahtarı çıkarır: 11 − 7 = 4.', 'The receiver subtracts the key from the received number: 11 − 7 = 4.'),
    },
    'm10h5d23-q4': {},
    'm10h5d23-q5': {
      1: d('toplama-geri-alinamaz', 'Toplamanın geri alınamayan bir işlem olduğunu sanıyor.', 'Thinks addition cannot be undone.', 'Toplama çıkarmayla geri alınır; şifrenin çalışması buna dayanır. Zayıflık küçük anahtardadır.', 'Addition is undone by subtraction; the cipher relies on that. The weakness is the small key.'),
      0: d('yavaslik-guvenlik', 'Radyonun yavaş olmasının şifreyi zayıf yaptığını sanıyor.', 'Thinks radio being slow makes the cipher weak.', 'Radyonun hızı güvenlikle ilgisizdir. Küçük anahtar denenerek bulunur.', 'Radio speed has nothing to do with security. A small key can be found by trying.'),
    },
  }),
  // Hafta 5, ders 4 'iki-kartla-sohbet'
  ...tag(5, 'iki-kartla-sohbet', {
    'm10h5d24-q1': { 0: d('mesaj-kendiliginden-kopyalanir', 'Gelen sayının değişkene kendiliğinden kopyalandığını sanıyor.', 'Thinks the incoming number is copied to the variable automatically.', 'Değişkene sabit 0 konmuş. Gelen sayı değişkene kopyalanmazsa hep 0 kalır.', 'The variable was set to a constant 0. If the incoming number is not copied it stays 0.') },
    'm10h5d24-q2': {},
    'm10h5d24-q3': {
      0: d('tablo-farkinda-kayip', 'Tablolar farklıysa mesajın hiç ulaşmayacağını sanıyor.', 'Thinks the message never arrives if the tables differ.', 'Mesaj ulaşır. Bozulan şey anlamdır: iki taraf farklı tablo kullanıyor.', 'The message arrives. What breaks is the meaning: the two sides use different tables.'),
      2: d('tablo-farkinda-hata', 'Tablolar farklıysa kartın hata mesajı vereceğini sanıyor.', 'Thinks the card shows an error if the tables differ.', 'Kart tabloları karşılaştırmaz. Hata çıkmaz, yalnızca beklenmeyen simge görünür.', 'The card does not compare tables. No error, just an unexpected icon.'),
    },
    'm10h5d24-q4': { 2: d('alici-zinciri-suclama', 'Gönderilen sayı yanlışken hatayı alıcının eğer zincirinde arıyor.', 'Looks for the bug in the receiver\'s if chain when the sent number is wrong.', 'Üç düğme de 1 yolluyor. Hata gönderen tarafta, yanlış sayıdadır.', 'All three buttons send 1. The bug is on the sender side, in the wrong number.') },
    'm10h5d24-q5': {},
  }),
  // Hafta 5, ders 5 'uzaktan-kumanda'
  ...tag(5, 'uzaktan-kumanda', {
    'm10h5d25-q1': {},
    'm10h5d25-q2': {
      1: d('bilinmeyen-komut-hata', 'Bilinmeyen bir komutun hata verip programı durduracağını sanıyor.', 'Thinks an unknown command causes an error and stops the program.', 'Hiçbir koşula uymayan komutta son değilse kolu çalışır. Hata çıkmaz.', 'For a command that matches no condition, the last else branch runs. No error appears.'),
      3: d('bilinmeyen-komut-yok-sayilir', 'Bilinmeyen komutun yok sayıldığını ve önceki durumun kaldığını sanıyor.', 'Thinks an unknown command is ignored and the old state stays.', 'Son değilse kolu bilinmeyen komutta "hayır" simgesini gösterir ve servoyu 90° yapar.', 'The last else branch shows the "no" icon and sets the servo to 90° on an unknown command.'),
    },
    'm10h5d25-q3': { 0: d('alici-zinciri-suclama', 'Yanlış simge görününce hatayı alıcının zincir sırasında arıyor.', 'Looks for the bug in the receiver\'s chain order when a wrong icon shows.', 'Araç tarafı tabloyla uyumlu. Hata gönderen tarafta, yanlış sayıdadır.', 'The vehicle side matches the table. The bug is on the sender side, in the wrong number.') },
    'm10h5d25-q4': { 1: d('durus-olayi-tekrar', 'Zaten o duruştayken tekrar yatırınca yeni olay doğduğunu sanıyor.', 'Thinks tilting again while already in that pose creates a new event.', 'Olay duruş değiştiğinde doğar. Aynı duruşta yeni olay çıkmaz.', 'The event fires when the pose changes. No new event appears in the same pose.') },
    'm10h5d25-q5': { 1: d('plansiz-baslama', 'Önce bir şeyi çalıştırıp sayıları sonra düşünmenin yeterli olduğunu sanıyor.', 'Thinks it is fine to get something running first and think about the numbers later.', 'Kumanda ve araç aynı komut tablosunu paylaşmalı. Sayıları sonraya bırakınca iki taraf farklı sayılar kullanabilir.', 'The remote and vehicle must share one command table. Leaving numbers for later lets the two sides use different ones.') },
  }),
  // Hafta 6, ders 1 'nabiz-olcer'
  ...tag(6, 'nabiz-olcer', {
    'm10h6d26-q1': {},
    'm10h6d26-q2': {
      0: d('bekleme-tum-karti-durdurur', 'bekle bloğunun bütün kartı durdurduğunu sanıyor.', 'Thinks the wait block stops the whole card.', 'bekle yalnız kendi başlığını durdurur. A başlığı hemen çalışır.', 'Wait only pauses its own header. The A header runs right away.'),
      3: d('basislar-toplu', 'Beklerken yapılan basışların bekleme bitince toplu işlendiğini sanıyor.', 'Thinks presses made during a wait are processed together afterwards.', 'A başlığı her basışta hemen çalışır, toplu işlenmez.', 'The A header runs immediately on each press, not in a batch.'),
    },
    'm10h6d26-q3': {},
    'm10h6d26-q4': { 0: d('sayac-kendiliginden-sifirlanir', 'Sayacın her ölçümde kendiliğinden sıfırlandığını sanıyor.', 'Thinks the counter resets itself on each measurement.', 'Program sayacı B\'de sıfırlamıyor. 12 + 9 = 21 olur ve 21 x 6 = 126 çıkar.', 'The program does not reset the counter in B. 12 + 9 = 21 and 21 x 6 = 126.') },
    'm10h6d26-q5': {},
  }),
  // Hafta 6, ders 2 'adimsayar'
  ...tag(6, 'adimsayar', {
    'm10h6d27-q1': {
      0: d('buyuk-esit-ile-esit', '>= koşulunun yalnız eşit olduğu anda doğru olduğunu sanıyor.', 'Thinks >= is true only at the moment of equality.', 'adim >= 10 koşulu 10\'dan sonra da doğrudur: 10, 11 ve 12 için 3 kez çalar.', 'adim >= 10 stays true after 10: it plays for 10, 11 and 12, so 3 times.'),
      3: d('kosul-ilk-sallanista', 'Koşulun ilk sallanıştan itibaren doğru olduğunu sanıyor.', 'Thinks the condition is true from the first shake.', 'Koşul adım 10\'a gelene kadar yanlıştır. Ezgi yalnız 3 kez çalar.', 'The condition is false until the step count reaches 10. The melody plays only 3 times.'),
    },
    'm10h6d27-q2': {},
    'm10h6d27-q3': {},
    'm10h6d27-q4': { 0: d('kalan-yalniz-onuncu', 'Kalanın 0 olmasının yalnız 10. adımda gerçekleştiğini sanıyor.', 'Thinks a remainder of 0 only happens at step 10.', 'Kalan 10\'un her katında 0 olur: 10, 20, 30...', 'The remainder is 0 at every multiple of 10: 10, 20, 30...') },
    'm10h6d27-q5': {},
  }),
  // Hafta 6, ders 3 'alarm'
  ...tag(6, 'alarm', {
    'm10h6d28-q1': { 0: d('kurulmadan-calar', 'Alarmın kurulmadan da sallanınca çalacağını sanıyor.', 'Thinks the alarm sounds on a shake even if it was not armed.', 'Sallanış başlığı önce kurulu = 1 mi diye bakar. Kurulu 0 ise hiçbir şey olmaz.', 'The shake header first checks whether armed = 1. If it is 0 nothing happens.') },
    'm10h6d28-q2': {},
    'm10h6d28-q3': { 1: d('kurulu-kontrolu-yok', 'Kurulu olmasa da her sallanışın alarmı başlattığını sanıyor.', 'Thinks every shake starts the alarm even when it is not armed.', 'Birinci sallanışta kurulu 0 olduğu için alarm 0 kalır. Alarm yalnız kurulu iken başlar.', 'On the first shake armed is 0, so alarm stays 0. The alarm only starts when armed.') },
    'm10h6d28-q4': {},
    'm10h6d28-q5': { 1: d('iki-degisken-durumu', 'İki değişkenin 1 olmasının "kurulu ama çalmıyor" demek olduğunu sanıyor.', 'Thinks both variables being 1 means "armed but not ringing".', 'Alarm yalnız kurulu iken 1 olur. İkisi de 1 ise cihaz çalıyordur.', 'Alarm is 1 only while armed. If both are 1 the device is ringing.') },
  }),
  // Hafta 6, ders 4 'nem-sicaklik'
  ...tag(6, 'nem-sicaklik', {
    'm10h6d29-q1': {},
    'm10h6d29-q2': {
      0: d('esle-aralik-sirasi', 'Aralıkların sırasına bakmadan sonucun 50 çıkacağını sanıyor.', 'Thinks the result is 50 without checking the order of the ranges.', 'Aralıklar ters yazılmış: 512 x 1023 / 100 = 5238 çıkar.', 'The ranges are written the wrong way round: 512 x 1023 / 100 = 5238.'),
      1: d('esle-etkisiz-sanma', 'Eşle bloğunun değeri değiştirmediğini sanıyor.', 'Thinks the map block leaves the value unchanged.', 'Eşle bloğu değeri aralıktan aralığa çevirir. Burada 512 yerine 5238 çıkar.', 'The map block converts the value between ranges. Here it gives 5238, not 512.'),
    },
    'm10h6d29-q3': {},
    'm10h6d29-q4': {},
    'm10h6d29-q5': {
      0: d('kalibrasyonsuz-calismaz', 'Sensörlerin kalibre edilmeden hiç çalışmadığını sanıyor.', 'Thinks sensors do not work at all without calibration.', 'Sensör kalibrasyonsuz da sayı üretir. Sorun o sayının yüzde olarak anlamıdır.', 'A sensor gives numbers without calibration. The problem is what those numbers mean as a percentage.'),
      2: d('kalibrasyon-hiz', 'Kalibrasyonun sensörün hızını artırdığını sanıyor.', 'Thinks calibration makes the sensor faster.', 'Kalibrasyon hızı değil, en küçük ve en büyük sayıları ölçmeyi sağlar.', 'Calibration is not about speed. It measures the smallest and largest numbers.'),
    },
  }),
  // Hafta 6, ders 5 'akilli-saksi'
  ...tag(6, 'akilli-saksi', {
    'm10h6d30-q1': {
      1: d('gonderen-kendi-mesajini-alir', 'Gönderen kartın kendi mesajını da aldığını sanıyor.', 'Thinks the sending card also receives its own message.', 'Kart kendi mesajını almaz. Mesaj yalnız öteki karta gider.', 'A card does not receive its own message. It goes only to the other card.'),
      3: d('gonderen-kendi-mesajini-alir', 'Gönderen kartın kendi mesajını da aldığını sanıyor.', 'Thinks the sending card also receives its own message.', 'Gönderen kendi mesajını almaz. Yalnız öteki kart alır.', 'The sender does not get its own message. Only the other card does.'),
    },
    'm10h6d30-q2': {},
    'm10h6d30-q3': {},
    'm10h6d30-q4': {
      2: d('esik-esit-dahil', 'nem = 30 için de uyarının başladığını sanıyor.', 'Thinks the warning also starts for moisture = 30.', '30 < 30 yanlıştır. nem = 30 değilse koluna gider.', '30 < 30 is false. Moisture = 30 goes to the else branch.'),
      3: d('ad-kontrolu-yok-sanma', 'Adı uyuşmayan mesajın da işlendiğini sanıyor.', 'Thinks a message with a different name is processed too.', 'sicak = 12 adı eşleşmediği için hiç işlenmez.', 'sicak = 12 does not match the name, so it is never processed.'),
    },
    'm10h6d30-q5': {},
  }),
]
