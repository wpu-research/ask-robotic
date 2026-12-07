import type { ModWeeks } from '../course-modules'
export const COURSE = 'mikro-kart'
export const WEEKS: ModWeeks = {
  4: { tr: 'Frekans, süre, liste ve eşleme bloklarıyla kartta nota çalan, enstrüman ve piyano yapan bir program kurabilir.', en: 'Can build a program that plays notes and makes an instrument and a piano on the card using frequency, duration, list and map blocks.', bloom: 'uygula', lessons: [
    ['ilk-nota', 'Frekansın sesin tizliğini belirlediğini, oktav inince frekansın yarıya düştüğünü ve nota bloklarının başlığın içinde sırayla çaldığını söyleyebilir.', 'Can say that frequency sets pitch, that going down an octave halves it, and that note blocks play in order inside a header.', 'anla'],
    ['sure-sus-tempo', 'Tempoya göre bir notanın veya susun kaç milisaniye sürdüğünü hesaplayabilir ve bekle ile sus bloğunun farkını söyleyebilir.', 'Can calculate how many milliseconds a note or rest lasts for a given tempo and tell the wait block from the rest block.', 'uygula'],
    ['ezgi-listesi', 'Ezgiyi bir listede tutup numarayla öğe seçebilir ve her öğe için döngüsüyle çaldığında süreyi hesaplayabilir.', 'Can keep a melody in a list, pick an item by index and work out the time when playing it with a for-each loop.', 'uygula'],
    ['enstruman-yap', 'Eşle bloğuyla ışık seviyesini frekansa çevirip logoya dokunulunca ses çalan, bırakılınca susan bir enstrüman kurabilir.', 'Can use the map block to turn light level into frequency and build an instrument that sounds while the logo is touched and stops when released.', 'uygula'],
    ['sanal-piyano', 'Tuşlara nota ve LED atayıp çalınanları kayıt listesine ekleyen ve geri oynatan sanal piyano projesini yapabilir.', 'Can build a virtual piano that assigns notes and LEDs to keys, adds played notes to a recording list and plays them back.', 'yarat'],
  ] },
  5: { tr: 'Radyo bloklarıyla kartlar arasında sayı, yazı, ad = değer ve şifreli mesaj gönderip alan bir uzaktan kumanda kurabilir.', en: 'Can build a remote control that sends and receives numbers, text, name = value and encrypted messages between cards using radio blocks.', bloom: 'uygula', lessons: [
    ['mesaj-gonder-al', 'Aynı gruptaki iki kart arasında radyoyla sayı gönderip alınan sayıyı alma başlığında kullanabilir.', 'Can send a number by radio between two cards in the same group and use the received number inside the receive header.', 'uygula'],
    ['ad-deger-yazi', 'Ad = değer mesajı göndererek ölçümleri ayırt edebilir ve yazı ile ad uzunluk sınırlarını söyleyebilir.', 'Can tell measurements apart by sending name = value messages and state the length limits for text and names.', 'uygula'],
    ['gizli-mesaj', 'Toplama ve çıkarmayla anahtarlı basit bir şifre kurup yanlış anahtarın sonucunu hesaplayabilir.', 'Can build a simple keyed cipher with addition and subtraction and calculate the result of a wrong key.', 'uygula'],
    ['iki-kartla-sohbet', 'Ortak bir komut tablosuna göre mesajı değişkene alıp iç içe eğer zinciriyle yanıtlayabilir.', 'Can store a message in a variable and answer it with nested if blocks according to a shared command table.', 'uygula'],
    ['uzaktan-kumanda', 'Komut tablosuna göre kumanda ve araç kartlarını yazıp bilinmeyen komutta güvenli davranan bir uzaktan kumanda yapabilir.', 'Can write remote and vehicle cards from a command table, with safe behavior on an unknown command.', 'yarat'],
  ] },
  6: { tr: 'Ölçüm, sayma, durum, eşleme ve radyoyu birleştirerek nabız ölçer, adımsayar, alarm ve akıllı saksı projelerini kurup hatalarını bulabilir.', en: 'Can combine measuring, counting, state, mapping and radio to build and debug a pulse meter, step counter, alarm and smart plant pot.', bloom: 'yarat', lessons: [
    ['nabiz-olcer', 'Bayrak ve sayaçla belirli sürede atışları sayıp dakikadaki atışa çevirebilir.', 'Can count beats over a fixed time with a flag and a counter and convert them to beats per minute.', 'uygula'],
    ['adimsayar', 'Sallanma olayını sayıp koşul ve kalanla belirli adımlarda kutlama yapan bir adımsayar kurabilir.', 'Can count shake events and build a step counter that celebrates at certain steps using conditions and remainder.', 'uygula'],
    ['alarm', 'Kurulu ve alarm değişkenleriyle durum makinesi kurup alarmı tam kapatabilir.', 'Can build a state machine with armed and alarm variables and switch the alarm fully off.', 'uygula'],
    ['nem-sicaklik', 'Analog girişi eşle bloğuyla yüzdeye çevirip eşik ve çubuk grafikle gösterebilir.', 'Can map an analog input to a percentage and show it with a threshold and a bar graph.', 'uygula'],
    ['akilli-saksi', 'İki kartlı akıllı saksıda nemi eşleyip radyoyla gönderen ve alınan değere göre uyarı veren programı yazabilir.', 'Can write the two-card smart pot program that maps moisture, sends it by radio and warns based on the received value.', 'yarat'],
  ] },
}
