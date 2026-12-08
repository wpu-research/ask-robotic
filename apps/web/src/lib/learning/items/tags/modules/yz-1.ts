import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'yapay-zeka-tanis'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1
  ...tag(1, 'kural-mi-ornek-mi', {
    'm12h1d1-q1': {
      0: d('kesin-kural-ornek', 'Toplamayı da örneklerden öğrenilen bir iş sanıyor.', 'Thinks addition is also learned from examples.', 'Toplamanın kuralı kesindir; örnekten öğrenmeye gerek yoktur.', 'Addition has an exact rule; no need to learn it from examples.'),
      1: d('zil-kural-ornek', 'Zil saatini örnekten öğrenilen bir iş sanıyor.', 'Thinks the bell time is learned from examples.', 'Saat 8 olunca çalmak kesin bir kuraldır.', 'Ringing at 8 is an exact rule.'),
    },
    'm12h1d1-q2': { 1: d('etiket-program-adi', 'Etiketi programın adı sanıyor.', 'Thinks a label is the name of the program.', 'Etiket, örneğin doğru cevabıdır; programın adı değildir.', 'A label is the right answer of an example, not the name of a program.') },
    'm12h1d1-q3': { 0: d('yz-her-zaman-dogru', 'Yapay zekâ cevabının her zaman doğru olduğunu sanıyor.', 'Thinks AI answers are always right.', 'Yapay zekâ yanılabilir; önemli bilgiyi doğrulamak gerekir.', 'AI can be wrong; important information needs checking.') },
  }),
  // Hafta 1, ders 2
  ...tag(1, 'en-yakin-komsu', {
    'm12h1d2-q1': { 0: d('komsu-rastgele', 'Tahminin rastgele yapıldığını sanıyor.', 'Thinks the prediction is random.', 'Tahmin, en yakın örneklerin oyuna dayanır; rastgele değildir.', 'The prediction comes from the vote of the nearest examples, not chance.') },
    'm12h1d2-q2': { 0: d('k1-hata-etkisiz', 'Tek bir yanlış noktanın etkisiz kalacağını sanıyor.', 'Thinks one wrong point has no effect.', 'k = 1 iken yalnızca en yakın nokta karar verir; hatalıysa tahmin de bozulur.', 'With k = 1 only the nearest point decides; if it is wrong, so is the prediction.') },
    'm12h1d2-q3': { 0: d('test-yer-kaplar', 'Test verisini yalnızca yer tasarrufu için ayrılan bir şey sanıyor.', 'Thinks test data is set aside just to save space.', 'Test verisi modeli yeni örneklerde sınamak içindir; yer tasarrufuyla ilgisi yoktur.', 'Test data checks the model on new examples; it has nothing to do with saving space.') },
  }),
  // Hafta 1, ders 3
  ...tag(1, 'veri-kalitesi-esik', {
    'm12h1d3-q1': { 1: d('esik-ekran', 'Eşiğin ekranla ilgili olduğunu sanıyor.', 'Thinks the threshold has to do with the screen.', 'Eşik, modelin "evet" deme sınırıdır; ekranla ilgisi yoktur.', 'The threshold is the model\'s limit for saying yes; it has nothing to do with the screen.') },
    'm12h1d3-q2': { 0: d('gece-agirlik', 'Gece fotoğrafının daha ağır olduğunu sanıyor.', 'Thinks night photos are heavier.', 'Sorun dosya ağırlığı değil, modelin geceyi hiç görmemesidir.', 'The problem is not file size but that the model never saw night.') },
    'm12h1d3-q3': { 0: d('model-duzeltir', 'Modelin yanlış etiketleri kendiliğinden düzelteceğini sanıyor.', 'Thinks the model fixes wrong labels by itself.', 'Model etiketleri doğru kabul eder; yanlışı da öğrenir.', 'The model trusts the labels, so it learns the mistake too.') },
  }),
  // Hafta 1, ders 4
  ...tag(1, 'proje-sorumlu-kullanim', {
    'm12h1d4-q1': { 0: d('renk-kisisel', 'Sevdiği rengin de gizli tutulması gereken bir bilgi olduğunu sanıyor.', 'Thinks a favourite colour must also be kept secret.', 'Sevdiğin renk seni tanıtmaz; adres ve okul adı tanıtır.', 'A favourite colour does not identify you; an address and school name do.') },
    'm12h1d4-q2': { 0: d('komsu-azinlik', 'Azınlıktaki komşunun sınıfını seçiyor.', 'Picks the class of the minority neighbour.', 'Çoğunluk oy alan sınıf seçilir; 3 komşudan ikisi kedi.', 'The majority class wins; two of three neighbours are cats.') },
    'm12h1d4-q3': { 0: d('video-bitti', 'Aynı videoların başka video kalmadığı için çıktığını sanıyor.', 'Thinks the same videos appear because no others exist.', 'Sistem geçmiş seçimlerindeki örüntüye benzeyenleri öne çıkarır.', 'The system surfaces whatever resembles your earlier choices.') },
  }),
]
