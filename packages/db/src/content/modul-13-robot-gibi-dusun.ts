import type { QuizQuestion, ModuleContent } from './types'
import { modul13En } from './modul-13-robot-gibi-dusun.en'

// 1-2. sınıf (6-8 yaş) kitsiz düşünme modülü: algoritma, sıralama, örüntü, yön komutları ve "makine nasıl öğrenir".
// Bütün etkinlikler kâğıt, kalem ve beden hareketiyle yapılır; ekran yalnızca isteğe bağlıdır. Metinler özgündür;
// resmi bir kazanım kodu eşlemesi yoktur.
const q = (x: Omit<QuizQuestion, 'kind'> & { kind?: QuizQuestion['kind'] }): QuizQuestion => ({ kind: 'mcq', ...x })

const modul13Tr: ModuleContent = {
  slug: 'robot-gibi-dusun',
  title: 'Robot Gibi Düşün',
  track: 'cocuk',
  position: 13,
  minAge: 6,
  weeks: [
    {
      title: 'Adım adım düşün, örnekten öğren',
      project: 'Arkadaşıma robot gibi komut veriyorum',
      lessons: [
        {
          title: 'Sıra önemli: sabah rutini',
          durationMin: 30,
          problem: 'Bir robot okula hazırlanmak istiyor ama sırayı bilmiyor. Önce ayakkabıyı giyse, sonra çorabı giysen ne olur?',
          contentMd: `## Hazırlık
Beş kâğıt şeridi ya da kart hazırla. Kalem yeterli, ekran gerekmez.

## Etkinlik
1. **Robot oyunu.** Bir arkadaşın robot olsun. Robot yalnızca söylediğin şeyi yapar, başka hiçbir şey yapmaz. Ona "kalem al" de. Robot ne yaptı? "Kalemi al ve masaya koy" demen gerekebilir.
2. **Sabah rutini kartları.** Şu beş işi ayrı kartlara yaz ya da çiz: *uyan*, *yüzünü yıka*, *çorapları giy*, *ayakkabıları giy*, *çantayı al*. Kartları karıştır, sonra doğru sıraya diz.
3. **Yanlış sıra.** İki kartın yerini değiştir: ayakkabıyı çoraptan önce koy. Robot bu sırayı aynen yaparsa ne olur? Sınıfla güldükten sonra düzelt.
4. **Algoritma.** Doğru sıraya dizilmiş kartlar bir **algoritmadır**: bir işi adım adım anlatan sıralı talimat. Aynı işi bir de **elini yıkama** için kendi kartlarınla yap (en az 4 adım).
5. İstersen yan sınıfa gösterin: iki farklı kartlı sıra da doğru olabilir mi? (Örnek: çantayı almak ile ayakkabıyı giymek yer değiştirebilir mi?)

## Öğretmen ve ebeveyn için
Amaç "sıra" kavramı: komutlar tek tek ve sırayla yapılır, bilgisayar atlamaz ve kendi aklıyla düzeltmez. Çocuk yanlış sıra kurarsa düzeltmeyin; robot oyununda sonucu birlikte izleyin ve "Robot ne yaptı? Sen ne istemiştin?" diye sorun.`,
          question: 'Robot, söylediğin sırayı aynen yapıyor. Sırayı değiştirirsek sonuç neden değişebilir?',
          concepts: [
            { term: 'Algoritma', definition: 'Bir işi adım adım anlatan, sıralı talimatlar listesi.', example: 'Elini yıkamak: musluğu aç, ıslat, sabunla, durula, kurula.', pitfall: 'Adımların yerini değiştirebileceğini sanmak; çoğu işte sıra sonucu değiştirir.' },
            { term: 'Sıra', definition: 'Komutların hangisinin önce, hangisinin sonra yapılacağı.', example: 'Önce çorap, sonra ayakkabı.', pitfall: 'Robotun yanlış sırayı kendiliğinden düzelteceğini sanmak; o yalnızca söyleneni yapar.' },
            { term: 'Komut', definition: 'Robota ya da bilgisayara söylenen tek bir iş.', example: '"İleri git", "çantayı al".', pitfall: 'Komutu eksik söylemek; robot söylenmeyeni tahmin edemez.' },
          ],
          quiz: [
            q({ id: 'm13h1d1-q1', prompt: 'Dökmeden bardağa su doldurmak için hangi sıra doğrudur?', options: ['Bardağı al, musluğu aç, doldur, musluğu kapat', 'Musluğu kapat, doldur, bardağı al, musluğu aç', 'Doldur, bardağı al, musluğu aç, kapat', 'Musluğu aç, kapat, bardağı al, doldur'], answer: 0, explanation: 'Su akmadan önce bardak elde olmalı, doldurunca musluk kapanmalı. Sıra bozulunca işin sonucu da bozulur.', skills: ['rg-algoritma'] }),
            q({ id: 'm13h1d1-q2', prompt: 'Robot oyununda "kalem al" dedin ama robot kalemi bulamadı. Ne yaparsın?', options: ['Robota kızarım', 'Kalemin nerede olduğunu ve nasıl alacağını adım adım söylerim', 'Robot bozulmuştur derim', 'Hiçbir şey demem'], answer: 1, explanation: 'Robot yalnızca söylenen komutları yapar. Eksik komutu biz tamamlarız.', skills: ['rg-algoritma', 'rg-hata-ayikla'] }),
            q({ id: 'm13h1d1-q3', prompt: 'Algoritma ne demektir?', options: ['Bir işi adım adım anlatan sıralı talimatlar', 'Bir bilgisayar oyunu', 'Çok hızlı bir robot', 'Bir şarkı'], answer: 0, explanation: 'Algoritma, bir işi sırayla yapılacak adımlara bölen listedir. Kart dizerken algoritma yazıyorsun.', skills: ['rg-algoritma'] }),
          ],
        },
        {
          title: 'Örüntü dedektifi',
          durationMin: 30,
          problem: 'Kırmızı, mavi, kırmızı, mavi, kırmızı... Sıradaki renk ne? Bunu nasıl bildin?',
          contentMd: `## Hazırlık
Renkli kalemler, kâğıt, birkaç düğme ya da farklı renkte taş. Ekran gerekmez.

## Etkinlik
1. **Alkış örüntüsü.** Öğretmen şunu yapar: alkış, çıt, alkış, çıt. Sıradakini sınıf birlikte yapar. Sonra yeni örüntü dene: alkış, alkış, çıt, alkış, alkış, çıt...
2. **Boncuk dizisi.** Kâğıda renkli yuvarlaklarla bir örüntü çiz (ör. kırmızı, mavi, mavi, kırmızı, mavi, mavi). Yanındaki arkadaşın sıradaki üç yuvarlağı tahmin etsin.
3. **Tekrar eden parça.** Her örüntüde kendini tekrar eden küçük bir parça vardır: *kırmızı, mavi, mavi*. Buna **örüntü birimi** diyelim. Çizdiğin örüntüde birimin etrafına bir çerçeve çiz.
4. **Hata avı.** Öğretmen tahtaya hatalı bir örüntü yazar: ▲ ● ▲ ● ● ▲ ●. Hatayı kim bulur? Doğrusu nasıl olmalı?
5. **Kısa yol.** "Alkış, çıt" yazmak yerine "2 kere: alkış, çıt" demek daha kısa. Bilgisayarlar da tekrarı böyle kısa yazar: **tekrar** komutu. Kendi örüntünü "... kere tekrarla" diye kısaca yaz.

## Öğretmen ve ebeveyn için
Örüntü, bilgisayarın en sevdiği şeydir: tekrar eden işleri kısa yazmak. Çocuk "neden böyle devam ediyor?" sorusunu cevaplayabiliyorsa örüntüyü kavramıştır. Hatalı örüntüyü bulmak hata ayıklamanın ilk adımıdır.`,
          question: 'Bir örüntünün hangi bölümü tekrar eder? Bunu bulunca sıradakini nasıl tahmin edersin?',
          concepts: [
            { term: 'Örüntü', definition: 'Belli bir düzenle tekrar eden şekil, renk, ses ya da hareket dizisi.', example: 'Kırmızı, mavi, kırmızı, mavi...', pitfall: 'Örüntüyü rastgele sanmak; her örüntünün bir kuralı vardır.' },
            { term: 'Örüntü birimi', definition: 'Örüntüde kendini tekrar eden en küçük parça.', example: 'Kırmızı, mavi, mavi, bir birimdir.', pitfall: 'Birimi yanlış kesmek; yanlış kesersen tahmin de yanlış çıkar.' },
            { term: 'Tekrar', definition: 'Aynı komutların birkaç kez yapılması.', example: '3 kere: alkış, çıt.', pitfall: 'Tekrarlanan işleri her seferinde uzun uzun yazmak; kısa yazılabilir.' },
          ],
          quiz: [
            q({ id: 'm13h1d2-q1', prompt: '🔴🔵🔴🔵🔴 örüntüsünde sıradaki renk hangisi?', options: ['Kırmızı', 'Mavi', 'Yeşil', 'Sarı'], answer: 1, explanation: 'Kırmızı ile mavi sırayla gidiyor. Kırmızıdan sonra mavi gelir.', skills: ['rg-oruntu'] }),
            q({ id: 'm13h1d2-q2', prompt: '▲ ● ● ▲ ● ● ▲ ... örüntüsünün tekrar eden birimi hangisi?', options: ['▲', '▲ ●', '▲ ● ●', '● ● ▲ ●'], answer: 2, explanation: 'Üç şekil aynı sırayla tekrar ediyor: ▲ ● ●. Birim budur.', skills: ['rg-oruntu'] }),
            q({ id: 'm13h1d2-q3', prompt: '"3 kere: alkış, çıt" diye yazmanın faydası ne?', options: ['Daha kısa ve düzenli yazılır', 'Çok daha yavaş yapılır', 'Hiçbir faydası yoktur', 'Çıt sesi kaybolur'], answer: 0, explanation: 'Tekrar komutu aynı işi her seferinde yeniden yazmaktan kurtarır.', skills: ['rg-oruntu', 'rg-algoritma'] }),
          ],
        },
        {
          title: 'Yön komutlarıyla robot yürütme',
          durationMin: 35,
          problem: 'Gözleri kapalı bir arkadaşını sadece "ileri", "sağa dön", "sola dön" diyerek yıldıza götürebilir misin?',
          contentMd: `## Hazırlık
Yere maskeleme bandıyla 4x4 kareli bir ızgara yap ya da kâğıda 4x4 kare çiz. Bir oyuncak ya da düğme robot olsun; bir tarafa yıldız (ya da küçük kâğıt) koy.

## Etkinlik
1. **Komutlar.** Robot yalnızca üç komutu bilir: **İleri** (bir kare), **Sağa dön** (yerinde çeyrek tur), **Sola dön**. İleri bakan robot sağa dönünce sağ eline doğru bakar.
2. **Beden robotu.** Bir arkadaşın ızgarada robot olsun. Yıldız önünde iki kare ileride: komutlar *İleri, İleri*. Robot yaptı mı? Şimdi yıldızı sağa doğru yerleştir. Hangi komutları vermen gerekir?
3. **Önce yaz, sonra çalıştır.** Komutları bir kâğıda ok işaretleriyle yaz (↑ ileri, ↱ sağa dön, ↰ sola dön). Sonra arkadaşın yazdığın sırayla yapsın. Başaramadıysa **hata ayıklama**: hangi komut yanlış, neden?
4. **Engel.** Izgaranın ortasına bir engel (kitap) koy. Robot engele çarpmadan yıldıza ulaşsın.
5. **Ters yön.** Robotun başladığı yere dönmesi için komutları tersten yaz: ilk komutun tersi en sonda gelir.

## Öğretmen ve ebeveyn için
Sağ-sol karışıklığı bu yaşta çok doğaldır; çocuk önce kendi vücuduyla (sağ el, sol el) denesin. Robotu yürüten kişi komutu yapan olduğu için sıranın değişince sonucun değiştiğini hemen görür. Bu ders, ekrandaki blok programlamanın zemini olan sıralı komut fikrini kâğıt ve beden üzerinden sağlamlaştırır.`,
          question: 'Robota "sağa dön" dediğinde hangi yöne bakıyordu, dönünce nereye bakıyor? Sonra "ileri" derse nereye gider?',
          concepts: [
            { term: 'Yön komutu', definition: 'Robota nereye gideceğini söyleyen komut: ileri, sağa dön, sola dön.', example: 'İleri, İleri, Sağa dön, İleri.', pitfall: 'Sağa dönmekle sağa kaymayı karıştırmak; dönünce robot yerinde yön değiştirir, ilerlemez.' },
            { term: 'Hata ayıklama', definition: 'Programdaki yanlış komutu bulup düzeltmek.', example: 'Robot yıldızı geçti; bir fazla İleri vardı.', pitfall: 'Her şeyi baştan yazmak; önce hatalı adımı bulmak yeter.' },
            { term: 'Izgara', definition: 'Eşit karelerden oluşan harita; robot kare kare ilerler.', example: '4x4 kareli kâğıt.', pitfall: 'Robotun aradaki iki kareyi atlayabileceğini sanmak; her İleri bir kare yürütür.' },
          ],
          quiz: [
            q({ id: 'm13h1d3-q1', prompt: 'Robot sağa bakıyor. Komutlar: İleri, Sağa dön, İleri. Robot nerede olur?', options: ['Bir kare sağda', 'İki kare sağda', 'Bir kare sağda, bir kare aşağıda', 'Bir kare sağda, bir kare yukarıda'], answer: 2, explanation: 'İleri ile bir kare sağa gider. Sağa dönünce aşağıya bakar. İleri ile bir kare aşağı iner.', skills: ['rg-yon'] }),
            q({ id: 'm13h1d3-q2', prompt: 'Robot yıldızı bir kare geçti. Ne yaparız?', options: ['Bütün programı sileriz', 'Hatalı adımı bulup bir İleri\'yi çıkarırız', 'Yıldızı yerinden oynatırız', 'Robota kızarız'], answer: 1, explanation: 'Hata ayıklama, hatalı adımı bulmaktır. Burada bir İleri fazlaydı.', skills: ['rg-hata-ayikla', 'rg-yon'] }),
            q({ id: 'm13h1d3-q3', prompt: 'İleri bakan robot "Sağa dön" komutunu yapınca ne olur?', options: ['Bir kare sağa kayar', 'Yerinde dönüp sağ tarafa bakar', 'Geri gider', 'Hareket etmez'], answer: 1, explanation: 'Dönme komutu robotu ilerletmez; yalnızca bakış yönünü değiştirir.', skills: ['rg-yon'] }),
          ],
        },
        {
          title: 'Proje: Makine nasıl öğrenir? Sınıflandırma oyunu',
          durationMin: 35,
          problem: 'Yeni bir hayvan kartı geldi: "kanatlı, küçük, öter". Bir makine bunun kuş mu kedi mi olduğunu nasıl öğrenir?',
          contentMd: `## Hazırlık
Hayvan kartları (8-10 tane; çizilmiş ya da basılmış): kedi, köpek, kuş, balık... Kalem ve iki kutu ya da iki kâğıt: "Evde yaşar" ve "Doğada yaşar" gibi iki grup. Ekran gerekmez.

## Etkinlik
1. **Makineye örnek göster.** Öğretmen "makine" rolünde. Sen ona kartları tek tek göster ve söyle: "bu *kedi*, bu *kuş*". Bu isimler **etiket**tir. Makine kuralı sana sormaz; örneklere bakarak neyin neye benzediğini öğrenir.
2. **Az örnek, çok örnek.** Önce yalnızca 2 kart göster, sonra "makine" yeni bir karta bakıp tahmin etsin. Yanıldı mı? Şimdi 6 kart göster ve aynısını dene. Örnek arttıkça tahmin iyileşiyor mu?
3. **Eksik örnek.** Makineye yalnızca küçük kuşlar göster, sonra büyük bir kartal kartı ver. Makine "kuş" diyebilir mi? Çeşitli örnekler neden önemli?
4. **Yanlış etiket.** Bir kartı kasten yanlış etiketle ("köpek" kartına "kuş" de). Makine ne öğrenir? Yanlış etiket makineyi yanıltır.
5. **Proje: kendi oyunun.** İki grup seç (ör. "yuvarlak" ve "köşeli" şekiller ya da "tatlı" ve "tuzlu" yiyecekler), 6 örnek kartı etiketleyip arkadaşına öğret, sonra yeni bir kartla sına.
6. **Son karar.** Makine yanıldığında kim kontrol eder? Sınıfla konuşun: makine yalnızca örneğe bakar, doğruyu insan kontrol eder.

## Öğretmen ve ebeveyn için
Bu ders yapay zekânın "örneklerden öğrenme" fikrinin ekransız tanıtımıdır. Makine düşünmez; elindeki etiketli örneklere benzerlik arar. Kişisel bilgi (adres, okul adı, fotoğraf) paylaşmama kuralını kısaca hatırlatın.`,
          question: 'Makineye az ve hep aynı türden örnek gösterirsek ne olur? Neden çeşitli örnek gerekir?',
          concepts: [
            { term: 'Örnekten öğrenme', definition: 'Kuralı yazmak yerine örneklere bakarak örüntüyü yakalamak.', example: 'Çok kedi resmine bakıp kediyi tanımayı öğrenmek.', pitfall: 'Makinenin insan gibi anladığını sanmak; o benzerlik arar.' },
            { term: 'Etiket', definition: 'Bir örneğin doğru adı ya da cevabı.', example: 'Kedi resminin altındaki "kedi" yazısı.', pitfall: 'Etiketi makinenin kendiliğinden bildiğini sanmak; çoğu zaman insanlar koyar.' },
            { term: 'Çeşitli örnek', definition: 'Farklı durumları gösteren çok sayıda örnek.', example: 'Küçük, büyük, renkli, tek renkli kuşlar.', pitfall: 'Az ve hep aynı türden örnekle makinenin her şeyi öğreneceğini sanmak.' },
          ],
          quiz: [
            q({ id: 'm13h1d4-q1', prompt: 'Makineye "bu kedi, bu kuş" diye söylediğin isimlere ne denir?', options: ['Etiket', 'Oyun', 'Elektrik', 'Ekran'], answer: 0, explanation: 'Bir örneğin doğru adı etikettir. Makine örnek ve etiket çiftlerinden öğrenir.', skills: ['rg-ornek-ogren'] }),
            q({ id: 'm13h1d4-q2', prompt: 'Makineye yalnızca küçük kuşlar gösterildi. Büyük bir kartal gelirse ne olabilir?', options: ['Her zaman doğru bilir', 'Kuş olduğunu bilemeyebilir', 'Hiç tahmin etmez ve kapanır', 'Kartalı otomatik olarak kuş diye adlandırır'], answer: 1, explanation: 'Makine yalnızca gördüğü örneklere benzeri tanır. Çeşitli örnek gösterilmeli.', skills: ['rg-ornek-ogren'] }),
            q({ id: 'm13h1d4-q3', prompt: 'Makine yanıldı. Son kararı kim vermeli?', options: ['Makine', 'İnsan, çünkü doğruyu kontrol edebilir', 'Hiç kimse', 'Başka bir makine'], answer: 1, explanation: 'Makine örneklere bakarak tahmin eder ve yanılabilir. Önemli işlerde son karar insandadır.', skills: ['rg-ornek-ogren', 'rg-hata-ayikla'] }),
          ],
        },
      ],
    },
  ],
}

/** Türkçe modül + her dersin İngilizcesi (contentEn). */
export const modul13: ModuleContent = {
  ...modul13Tr,
  weeks: modul13Tr.weeks.map((w) => ({ ...w, lessons: w.lessons.map((l, i) => ({ ...l, contentEn: modul13En[i] })) })),
}
