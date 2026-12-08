import type { QuizQuestion, ModuleContent } from './types'
import { modul12En } from './modul-12-yapay-zeka-tanis.en'

// Ortaokul 5-6. sınıf (10-12 yaş) yapay zekâ teması. Kit ve kurulum yok: bütün etkinlikler platformun kendi
// "Makine öğrenmesi" sahnelerinde (tarayıcıda) yapılır. Sahneler lise düzeyi kod da içerir; bu modülde yalnız
// sahnenin üstündeki ayarlarla oynanır, kod okutulmaz. Metinler özgündür; resmi bir kazanım kodu eşlemesi yoktur.
const q = (x: Omit<QuizQuestion, 'kind'> & { kind?: QuizQuestion['kind'] }): QuizQuestion => ({ kind: 'mcq', ...x })

const modul12Tr: ModuleContent = {
  slug: 'yapay-zeka-tanis',
  title: 'Yapay Zekâ ile Tanış',
  track: 'ai',
  position: 12,
  minAge: 10,
  weeks: [
    {
      title: 'Makine örneklerden nasıl öğrenir?',
      project: 'Kendi küçük sınıflandırıcım',
      lessons: [
        {
          title: 'Kural mı, örnek mi?',
          durationMin: 30,
          problem: 'Telefonun fotoğraftaki kediyi tanıyor. Bunu bir programcı "kulakları sivriyse kedidir" diye yazarak mı yaptı?',
          contentMd: `## Hazırlık
Defter ve kalem yeterli. Bilgisayar yalnızca sonda sahneyi açmak için gerekir.

## Etkinlik
1. **Elle yazılmış kural.** "Bir e-posta, içinde *bedava* kelimesi geçiyorsa gereksizdir" kuralını düşün. Üç normal e-posta cümlesi yaz ("Bedava yemek hakkında toplantı notları" gibi). Kural hangisini yanlış yakalar? Bir kural çoğu zaman gerçek hayattaki istisnaları kaçırır.
2. **Örnekten öğrenme.** Bu sefer kural yazma. 10 e-posta cümlesine "gereksiz" ya da "normal" diye **etiket** koy. Makine bu etiketli örneklere bakarak hangi kelimelerin hangi gruba yakın olduğunu kendisi çıkarır. Yapay zekânın yaptığı budur: kuralı biz yazmayız, örnekleri veririz.
3. **Hangisi hangisi?** Şu işleri iki sütuna ayır: *kuralla yapılır* / *örneklerden öğrenilir*: (a) Çarpma tablosu hesaplayan program, (b) elle yazılmış bir fotoğrafın hangi rakam olduğunu bulmak, (c) sınıf zili için saati kontrol etmek, (d) bir şarkının hoşuna gidip gitmeyeceğini tahmin etmek.
4. Platformda **Makine öğrenmesi** bölümündeki **Naive Bayes ile spam süzgeci** sahnesini aç. Sahnede süzgeç, etiketli e-postalardaki kelimeleri sayar. Sadece izle ve bir cümleyle yaz: Süzgeç kuralı kim yazdı?

## Öğretmen ve ebeveyn için
Amaç "yapay zekâ düşünür" yanılgısını düzeltmek: makine örneklerdeki örüntüyü sayıyla yakalar. Kodu okutmaya gerek yok; sahnenin üstündeki grafikleri anlatmak yeterli.`,
          question: 'Bir işi makineye kuralla öğretmek ile örneklerle öğretmek arasındaki fark ne? Hangisini ne zaman seçerdin?',
          concepts: [
            { term: 'Kural', definition: 'İnsanın adım adım yazdığı "şöyleyse böyle yap" talimatı.', example: 'Sayı 5 ile bitiyorsa 5\'e tam bölünür.', pitfall: 'Her duruma uyan kuralı yazabileceğini sanmak; gerçek hayatta çok istisna çıkar.' },
            { term: 'Yapay zekâ (makine öğrenmesi)', definition: 'Kuralı elle yazmak yerine örneklerden örüntüyü çıkaran program.', example: 'Binlerce etiketli e-postaya bakıp gereksiz postayı ayıran süzgeç.', pitfall: 'Makinenin insan gibi anladığını sanmak; o yalnızca örnekteki sayısal örüntüyü yakalar.' },
            { term: 'Etiket', definition: 'Bir örneğin doğru cevabı: "kedi", "gereksiz", "normal".', example: 'Fotoğrafın altına yazılan "kedi" etiketidir.', pitfall: 'Etiketi makinenin kendiliğinden bildiğini sanmak; çoğu zaman insanlar koyar.' },
          ],
          quiz: [
            q({ id: 'm12h1d1-q1', prompt: 'Hangisi örneklerden öğrenen bir yapay zekâ işine en uygun örnektir?', options: ['İki sayıyı toplamak', 'Saat 8 olunca zili çalmak', 'Yüz fotoğrafından kişinin gülümsediğini bulmak', 'Listeyi küçükten büyüğe sıralamak'], answer: 2, explanation: 'Gülümsemeyi tarif eden kesin bir kural yazmak çok zordur; binlerce etiketli fotoğraftan öğrenmek daha kolaydır. Diğer işlerin kuralı açıktır.', skills: ['yz-kural-ornek'] }),
            q({ id: 'm12h1d1-q2', prompt: 'Makine öğrenmesinde "etiket" neyi ifade eder?', options: ['Bir örneğin bilinen doğru cevabını', 'Programın adını', 'Bilgisayarın hızını', 'Ekrandaki düğmenin rengini'], answer: 0, explanation: 'Etiket, örneğin doğru cevabıdır (ör. "kedi"). Makine, örnek ve etiket çiftlerine bakarak öğrenir.', skills: ['yz-etiketli-veri'] }),
            q({ id: 'm12h1d1-q3', prompt: 'Bir yapay zekâ uygulaması sana bir bilgi verdi. En doğru davranış hangisidir?', options: ['Her zaman doğrudur, hemen kabul ederim', 'Önemli bir şeyse başka bir kaynaktan da kontrol ederim', 'Hata yaparsa makine bozuktur', 'Hiçbir yapay zekâ cevabına bakmam'], answer: 1, explanation: 'Yapay zekâ örneklerdeki örüntüyü kullanır ve yanılabilir. Önemli bilgiyi doğrulamak sorumlu kullanımın parçasıdır.', skills: ['yz-sorumlu'] }),
          ],
        },
        {
          title: 'En yakın komşu: benzer olanlara bak',
          durationMin: 35,
          problem: 'Yeni gelen öğrenci hangi kulübe katılır? İlk fikrin, ona benzeyen arkadaşlarına bakmak olabilir. Makine de böyle yapabilir mi?',
          contentMd: `## Hazırlık
Tarayıcıda **Makine öğrenmesi** bölümünü aç ve **k en yakın komşu (k-NN)** sahnesini bul. Sahnede iki sayıyla (ton ve parlaklık) ölçülmüş nesneler noktalar olarak çizilir.

## Etkinlik
1. Sahnede noktaların renklerine bak: her renk bir nesne türü. Aynı renkli noktalar neden birbirine yakın duruyor?
2. Yeni bir ölçümün hangi nesne olduğunu bulmak için **en yakın k noktanın oyu** sayılır. Sahnedeki **k** ayarını 1 yap, sonra 5, sonra daha büyük bir değere getir. Her seferinde bölge sınırlarının nasıl değiştiğini yaz.
3. **k = 1** iken tek bir gürültülü nokta sınırı bozabilir. Büyük k değerlerinde sınırlar yumuşar. Sence k çok küçük ya da çok büyük olması neden iyi olmayabilir? Bir cümleyle yaz.
4. Sahnedeki test doğruluğuna bak. Hangi k değerinde en yüksek? Bulduğun değeri defterine yaz.

## Öğretmen ve ebeveyn için
Bu ders "model = verinin kendisi" fikrini gösterir. Sahnede kod var; bu yaşta kod okutmaya gerek yoktur, ayarları değiştirip sonuca bakmak yeterlidir.`,
          question: 'k en yakın komşu yönteminde k sayısını değiştirince tahminler neden değişir?',
          concepts: [
            { term: 'En yakın komşu', definition: 'Yeni örneğe en çok benzeyen (en yakın) eski örneklere bakarak sınıf seçme yöntemi.', example: 'Yeni gelen nesne mavi noktalara daha yakınsa "mavi nesne" denir.', pitfall: 'Yalnızca tek en yakın noktaya güvenmek; o nokta hatalı ya da sıra dışı olabilir.' },
            { term: 'k', definition: 'Kaç komşunun oy vereceğini belirleyen sayı.', example: 'k = 5 ise en yakın 5 nokta oy verir.', pitfall: '"k ne kadar büyükse o kadar iyi" sanmak; çok büyük k, farklı grupları birbirine karıştırır.' },
            { term: 'Test verisi', definition: 'Eğitimde kullanılmayıp modelin sonradan sınandığı ayrı örnekler.', example: '90 örnekle öğren, 45 örnekle sına.', pitfall: 'Modeli öğrendiği örneklerle sınayıp çok iyi sanmak; ezber ile öğrenme karışır.' },
          ],
          quiz: [
            q({ id: 'm12h1d2-q1', prompt: 'En yakın komşu yönteminde yeni bir örnek nasıl sınıflandırılır?', options: ['Rastgele bir sınıf seçilir', 'Yeni örnek hiç sınıflandırılamaz', 'Ona en yakın örneklerin çoğunluğunun sınıfı seçilir', 'Her zaman en büyük gruba atılır'], answer: 2, explanation: 'Yeni örneğe en yakın k örnek bulunur ve en çok oy alan sınıf tahmin olur.', skills: ['yz-komsu'] }),
            q({ id: 'm12h1d2-q2', prompt: 'k = 1 iken tek bir yanlış etiketli nokta ne yapabilir?', options: ['Hiçbir etkisi olmaz', 'Çevresindeki tahminleri bozabilir', 'Bütün noktaları siler', 'Sahneyi durdurur'], answer: 1, explanation: 'k = 1 olunca yalnızca en yakın tek nokta karar verir; o nokta hatalıysa çevresindeki yeni örnekler de yanlış sınıflanır.', skills: ['yz-komsu', 'yz-veri-kalitesi'] }),
            q({ id: 'm12h1d2-q3', prompt: 'Test verisi neden eğitim verisinden ayrı tutulur?', options: ['Daha çok yer kaplamasın diye', 'Model daha önce görmediği örneklerde de iyi mi diye sınanabilsin', 'Eğitim daha hızlı bitsin diye', 'Etiketler karışmasın diye hepsini silmek için'], answer: 1, explanation: 'Model ezberlemiş mi yoksa gerçekten öğrenmiş mi, yeni örneklerle sınanarak anlaşılır.', skills: ['yz-etiketli-veri'] }),
          ],
        },
        {
          title: 'Veri iyiyse model iyi, veri kötüyse model de kötü',
          durationMin: 30,
          problem: 'Bir spam süzgeci yalnızca İngilizce e-postalarla eğitilirse Türkçe postada ne yapar?',
          contentMd: `## Hazırlık
**Makine öğrenmesi** bölümünde **Naive Bayes ile spam süzgeci** sahnesini aç.

## Etkinlik
1. Sahnede süzgeç kelimelere puan verir: sıfırın üstü gereksiz posta, altı normal posta yönünü gösterir. Hangi kelimeler en güçlü puanı alıyor? Üç tanesini defterine yaz.
2. Sahnedeki **spam eşiğini** düşür. Daha çok e-posta gereksiz sayılır; bu arada normal postalar da yanlışlıkla gereksiz kutusuna düşebilir. Eşiği yükselt: bu sefer gereksiz postalar kaçabilir. Her iki durumu da tablo yap: *eşik düşük* / *eşik yüksek* ve *hangi hata artıyor*.
3. **Düşünme sorusu.** Süzgeç yalnızca bir şirketin resmî yazışmalarıyla eğitilmiş olsaydı arkadaşlar arası mesajlarda ne olurdu? Ya da çok az gereksiz örnek görmüş olsaydı?
4. Kendi sınıfın için 6 etiketli örnek yaz: 3 normal, 3 gereksiz. Başka bir öğrenciyle değiş ve birbirinizin etiketlerinde "emin değilim" dediğiniz örnek var mı bakın. Etiket koymak insan işidir ve hata içerebilir.

## Öğretmen ve ebeveyn için
Bu dersin kalbi veri kalitesi ve iki tür hata: yanlış alarm (normal postayı gereksiz sanmak) ve kaçırma (gereksizi normal sanmak). Hangi hatanın daha kötü olduğu işe bağlıdır; bu bir değer kararıdır.`,
          question: 'Bir model yalnızca belirli bir grup insanın verisiyle eğitilirse diğer gruplara karşı neden adaletsiz olabilir?',
          concepts: [
            { term: 'Eğitim verisi', definition: 'Modelin öğrenmek için baktığı etiketli örnekler.', example: '300 etiketli e-posta.', pitfall: 'Veriyi "ne kadar çoksa o kadar iyi" sanmak; çeşitlilik ve doğru etiket de gerekir.' },
            { term: 'Veri önyargısı', definition: 'Verinin bazı durumları az ya da hiç içermesi yüzünden modelin onlarda kötü çalışması.', example: 'Yalnızca gündüz fotoğraflarıyla eğitilen model geceyi tanıyamaz.', pitfall: 'Önyargıyı makinenin "niyetinden" sanmak; kaynağı genellikle veridir.' },
            { term: 'Eşik', definition: 'Modelin "evet" demek için geçmesi gereken puan sınırı.', example: 'Eşiği düşürünce daha çok e-posta gereksiz sayılır.', pitfall: 'Tek bir doğru eşik olduğunu sanmak; eşik, hangi hatanın daha kötü olduğuna göre seçilir.' },
          ],
          quiz: [
            q({ id: 'm12h1d3-q1', prompt: 'Spam eşiğini çok düşürürsek hangi hata artar?', options: ['Normal postaların gereksiz sayılması', 'Ekranın kararması', 'Hiç hata kalmaz', 'Süzgecin kelime saymayı unutması'], answer: 0, explanation: 'Eşik düşünce süzgeç daha kolay "gereksiz" der; bu yüzden normal postalar da yanlışlıkla gereksiz kutusuna düşebilir.', skills: ['yz-hata-turleri'] }),
            q({ id: 'm12h1d3-q2', prompt: 'Yalnızca gündüz çekilmiş fotoğraflarla eğitilen bir model geceki fotoğraflarda neden zorlanır?', options: ['Gece fotoğrafı daha ağır olduğu için', 'Model geceyi hiç görmediği için', 'Bilgisayar geceleri yavaşladığı için', 'Etiketler gece silindiği için'], answer: 1, explanation: 'Model yalnızca eğitimde gördüğü örnekteki örüntüleri öğrenir; hiç görmediği duruma karşı zayıf kalabilir.', skills: ['yz-veri-kalitesi'] }),
            q({ id: 'm12h1d3-q3', prompt: 'Etiketleri yanlış konmuş bir veriyle eğitilen model ne yapar?', options: ['Yanlışları kendiliğinden düzeltir', 'Yanlış örüntüyü de öğrenir', 'Hiçbir şey öğrenmez, durur', 'Daha hızlı çalışır'], answer: 1, explanation: 'Model etiketleri doğru kabul eder. Etiket yanlışsa model de yanlış örüntü öğrenir; bu yüzden veri kontrolü önemlidir.', skills: ['yz-veri-kalitesi', 'yz-etiketli-veri'] }),
          ],
        },
        {
          title: 'Proje: Kendi küçük sınıflandırıcım ve sorumlu kullanım',
          durationMin: 35,
          problem: 'Yapay zekâ bir öneri yaptı. Ona uyman mı gerekir, yoksa karar sende mi kalır?',
          contentMd: `## Hazırlık
**Makine öğrenmesi** bölümünde **Öneri sistemi: hangi robot projesi sana uygun?** sahnesini aç. Defterin yanında olsun.

## Etkinlik
1. **Kendi sınıflandırıcın (kâğıt üstünde).** Konu seç: örneğin "hangi hayvan?" Her örnek için iki sayı belirle (ör. boy ve ağırlık) ve her örneğe etiket koy. 8 örnek yaz. Yeni bir 9. hayvanın iki sayısını ver ve en yakın 3 örneğe bakarak etiketini tahmin et. Bu, en yakın komşu yöntemidir.
2. **Öneri sahnesi.** Sahnede gizli boyut sayısını 1'e indir, sonra artır. Sistem önerilerini nasıl değiştiriyor? Sonuçları kısaca yaz. Sistem sana bir şey önerse de "sen ne istersin" sorusunu o sormaz.
3. **Sorumlu kullanım listesi.** Şu dört soruyu kendi cümlelerinle yanıtla: (a) Bu sistem hangi veriyle eğitilmiş olabilir? (b) Hangi tür hata yapabilir? (c) Bu çıktıya güvenmeden önce ne kontrol ederim? (d) Hangi bilgimi bu sisteme yazmam: adım, okulum, adresim, fotoğrafım?
4. Sınıfta bir arkadaşınla listelerini karşılaştır. Ortak 3 kuralı tahtaya yazın.

## Öğretmen ve ebeveyn için
Bu ders projedir. Yapay zekâ araçlarında kişisel veri paylaşmama kuralı mutlaka konuşulmalıdır. Çocuğun kendi sınıflandırıcısını kâğıtta kurması, makinenin ne yaptığını ekransız da anlamasını sağlar.`,
          question: 'Bir yapay zekâ sana bir öneri verirse son kararı kim vermeli ve neden?',
          concepts: [
            { term: 'Öneri sistemi', definition: 'Geçmiş seçimlere bakarak sana uygun olabilecek şeyleri sıralayan yapay zekâ.', example: 'Videoları "bunu da beğenebilirsin" diye sıralayan sistem.', pitfall: 'Önerinin senin için en iyi seçim olduğunu sanmak; o yalnızca benzer örüntüleri öne çıkarır.' },
            { term: 'Kişisel veri', definition: 'Seni tanıtan bilgiler: gerçek adın, okulun, adresin, fotoğrafın.', example: 'Okul adını bir uygulamaya yazmak.', pitfall: 'Küçük görünen bilgileri paylaşmak; birleşince seni bulmaya yeter.' },
            { term: 'Son karar insanda', definition: 'Önemli işlerde makinenin çıktısı bir öneridir, karar insana aittir.', example: 'Ödev kaynağını yapay zekâ önerdiyse de doğruluğunu sen kontrol edersin.', pitfall: 'Makine söylediyse doğrudur diye düşünmek.' },
          ],
          quiz: [
            q({ id: 'm12h1d4-q1', prompt: 'Bir yapay zekâ uygulamasına hangisini yazmamalısın?', options: ['Sevdiğin bir renk', 'Ev adresin ve okulunun adı', 'Hangi konuyu çalışmak istediğin', 'Bir bilmece sorusu'], answer: 1, explanation: 'Ev adresi ve okul adı kişisel veridir; seni bulmaya yarar. Bunları bilmeden kimseye, hiçbir sisteme yazma.', skills: ['yz-sorumlu'] }),
            q({ id: 'm12h1d4-q2', prompt: 'Yeni bir hayvanın boyu ve ağırlığı elinde. En yakın 3 örneğin ikisi "kedi", biri "köpek". Tahmin ne olur?', options: ['Köpek', 'Kedi', 'Belirsiz, hiç tahmin yapılamaz', 'Kuş'], answer: 1, explanation: '3 komşudan 2 oy "kedi" yönünde olduğu için çoğunluk "kedi" der.', skills: ['yz-komsu'] }),
            q({ id: 'm12h1d4-q3', prompt: 'Öneri sistemi sana sürekli aynı türden videoyu gösteriyor. Bunun olası nedeni nedir?', options: ['Dünyada başka video kalmamıştır', 'Sistem geçmiş seçimlerindeki örüntüye benzeyenleri öne çıkarır', 'Telefon bozulmuştur', 'Yapay zekâ seni kişisel olarak tanımaktadır'], answer: 1, explanation: 'Öneri sistemleri geçmiş tıklamalarındaki örüntüye benzeyenleri sıralar. Başka şeyleri de aramak senin kararındır.', skills: ['yz-veri-kalitesi', 'yz-sorumlu'] }),
          ],
        },
      ],
    },
  ],
}

/** Türkçe modül + her dersin İngilizcesi (contentEn). */
export const modul12: ModuleContent = {
  ...modul12Tr,
  weeks: modul12Tr.weeks.map((w) => ({ ...w, lessons: w.lessons.map((l, i) => ({ ...l, contentEn: modul12En[i] })) })),
}
