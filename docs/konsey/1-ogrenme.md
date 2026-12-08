# Ürün konseyi 1: Öğrenme bilimi ve öğretim tasarımı değerlendirmesi

Tarih: 2026-12-08. Kapsam: öğrenme çekirdeği (`apps/web/src/lib/learning`), 8 DB modülü (ScratchJr→AI Müh., 258 ders, `content-src/` + `packages/db/src/content`), kod içi dersler (Drone 24 ünite, ML 53, 8 mühendislik dersi), /bugun, /ogretmen, Drone Lab, canlı site (misafir, salt okunur gezinti).
Yöntem: kodu ve planları okudum; 8 DB modülündeki ders JSON'larından istatistik çıkardım (quiz cevap konumu, şık uzunluğu, adım türleri); her kademeden en az 2 ders okudum (ilkokul: ScratchJr "Robot oyunu", "Tekrar etmek", Scratch "Skor: değişkenler"; ortaokul: Arduino "Debounce ve kenar", Mikro Kart "Enstrüman yap"; lise: Drone Ü2 "Multirotor nasıl uçar", AI Müh. "Doğruluk yetmez"). Canlıda hesap açmadım, form göndermedim.
Sınırlar: öğrencilerle gözlem yok; "etki var" iddiası yapamam, yalnız tasarımın literatürle uyumunu değerlendirdim. Atıflar kaynak taraması yapılmadan, bilinen bulgulara göre yaklaşık verilmiştir.

## Genel hüküm

Pedagojik iskelet ciddi ve çoğu rakipten ileri: kazanım kataloğu, madde-kazanım etiketi, çeldiriciye özel "neden yanlış" notu, FSRS tarzı tekrar, ustalık modeli, atıflı koç. İçerik (örneklediğim 8 dersin hepsinde) teknik olarak doğru, yaşa uygun ve "yap-gör-açıkla" mantığında yazılmış. Asıl risk içerikte değil, **ölçüm zincirinin kopuk uçlarında**: tasarlanan ustalık/tekrar/öğretmen ısı haritası, ürünün en büyük kısmı olan DB modül quizlerinde (258 ders) giriş yapmış öğrenci için büyük olasılıkla hiç çalışmıyor; güven derecesi hiç toplanmıyor; ustalık kararı çok az maddeye dayanıyor. Bu hâliyle "ustalık, tekrar, kazanım raporu" vaadi satışta tam karşılık bulmaz.

## Güçlü yönler

1. **Çeldiriciye özel geri bildirim.** ~1194 DB modül maddesi + 324 mühendislik maddesi etiketli; ~750 DB çeldiricisi için "muhtemel yanlış anlama + neden yanlış" yazılmış (`lib/learning/items/tags/modules/*`, `items/drone.ts`). Bu, tanısal soru (Wylie & Wiliam) ve hedefli geri bildirim (Hattie & Timperley 2007: görev ve süreç düzeyi) literatürüne tam oturur; çoğu K12 ürününde "doğru/yanlış" ile bitiyor.
2. **Testle öğrenme (retrieval practice) yapısal.** Her derste 3-5 soru, anında geri bildirim, "Testi yeniden çöz" (`components/learn/quiz-player.tsx`); /bugun yalnız vadesi gelen maddeleri soruyor, kazanımlar karıştırılıyor (`selector.ts` interleave). Roediger & Karpicke (2006) ve Cepeda ve ark. (2006) yönüyle uyumlu.
3. **Soru türü çeşitliliği doğru seçilmiş.** mcq, sayısal, "çıktıyı tahmin et", "hatayı bul" dengeli (örn. modul-3: 59 sayısal, 49 mcq, 34 hata bul, 33 tahmin). Hata bulma ve tahmin soruları, kod okuma becerisini (Lopez/Lister hiyerarşisi: önce izleme, sonra yazma) ölçer; Debounce dersindeki `onceki = simdi` hata bulma sorusu örnek kalitede.
4. **Çözümlü örnek → soluklaşma → bağımsız iş.** Arduino derslerinde önce tam çalışan taslak ve "Nasıl çalışıyor" adımları, sonra "Dene" ve "Sık yapılan hatalar" var (Sweller/Renkl worked-example etkisinin düzgün hâli). Drone dersinde her ünitede "Tuzaklar" bölümü yanlış kavramları açıkça adlandırıyor.
5. **Dürüst sim sınırı.** Debounce dersi, laboratuvarda butonun ideal olduğunu ve sıçramanın görünmeyeceğini açıkça yazıyor. Kitsiz modelin bedelini gizlemeyen içerik, güven için nadir bir artı.
6. **Yaş ayrımı içerikte gerçek.** ScratchJr (5-7) kısa etkinlik + "Ebeveyn için" + yansıtma sorusu; Scratch (8-12) değişken/klon/liste; Arduino ve üstü (12-13+) kod ve fizik. Ders metinlerinde sesli okuma (TTS) var (`lesson-v2/voice.ts`), okuma bilmeyenler için gerekli.
7. **Sunucuda değerlendirme tasarımı doğru.** Kod içi derslerde cevap anahtarı sunucuda, öz-bildirim "bitirdim" olayları `verified=false` (`lib/learning/verify.ts`); koç yalnız ünite metninden atıflı konuşuyor, bilmiyorsa "bilmiyorum" diyor (`coach.ts`).
8. **Simülasyon üniteye bağlı.** Drone Ü1-24 her biri doğru Lab aşamasını görev parametresiyle açıyor (`lib/drone/lab/unit-lab.ts`); fizik saf ve tohumlu (`physics.ts`), tekrarlanabilir.

## Kritik eksikler (önem sırası)

### 1. DB modül quizleri sunucu tarafı ustalık ve tekrar hattına girmiyor (en yüksek etki)
- **Kanıt:** `answer-key.ts` yalnız `<ders>.uNN.qK` kimlikli kod içi ders maddelerini çözüyor (`ITEM_RE`). DB modül maddelerinin kimliği `m3h2d6-q1` biçiminde. `verify.ts`: anahtarı çözülemeyen ve kaynağı `bitirdim`/`drone-lab` olmayan olay `correct=false`, `project=false` oluyor; `server.ts` yalnız `project` olanı ustalık/tekrar izdüşümüne alıyor. `quiz-player.tsx` olayları `source: 'ders-quiz'` ile gönderiyor. Giriş yapmış öğrencide /bugun sunucu durumunu çekiyor, yani yerelde hesaplanan ustalık sunucu durumuyla değişiyor. (Kod okumasından çıkarım; gerçek veritabanıyla uçtan uca çalıştırılmadı. Ayrıca 0014/0016 göçlerinin canlıya uygulandığı belgelerde "uygulanmadı" yazıyor; canlıdaki durumu doğrulayın.)
- **Etki:** Ürünün K12 gövdesi olan 258 ders ve ~1500 soru için, hesaplı öğrencide /bugun tekrar listesi ve öğretmen kazanım ısı haritası boş kalır. Misafirde yerel çalışır ama o da cihaz değişince/hesapta kaybolur. Satış vaadinin ("neyi ne zaman tekrar edeceğini söylüyoruz") okul müşterisi için karşılığı yalnız Drone + 7 mühendislik dersi olur. Ayrıca bu hattın DB modüller için ucu açık kalınca etiketleme emeği (1194 madde) boşa gidiyor.
- **Düzeltme:** Modül maddeleri için de sunucu anahtar çözücü yaz (`packages/db` içeriğinden `id → answer/optionCount/tag`); `m\d+h\d+d\d+-q\d+` kimliğini `resolveItemKey`'e ekle. Sayısal sorular için `chosen` yerine sayısal cevap alanı ekle (bkz. madde 2). Sonra uçtan uca test: giriş yapmış kullanıcı, modül quizi, /bugun'da vade, öğretmen ısı haritası.
- **Efor:** M.

### 2. Sayısal sorular (~%27) ustalığa hiç girmiyor, "hesapla" becerisi ölçülmüyor
- **Kanıt:** `quiz-player.tsx` `chosen: numeric ? undefined : value`; `verify.ts` `chosen === undefined` ise "değerlendirilemez, ustalığa girmez". Modül başına sayısal soru payı: 41-69 (örn. modul-4: 62/200). `course-modules.test.ts` sayısal soruda çeldirici olmadığını da zorluyor.
- **Etki:** Fizik/elektronik/ML gibi en çok "uygula" düzeyi ölçen soru türü sunucu ölçümünün dışında. Bu, ölçme geçerliliğinde sistematik yanlılık: öğrenci hesaplamada zayıfken kazanım "iyi" görünür.
- **Düzeltme:** `AttemptEvent`'e `value?: number` ekle; sunucuda `|answer - value| <= tolerance` ile değerlendir. Yaygın hatalı sayılar (birim, çarpan unutma) için isteğe bağlı "hata kalıbı" etiketi.
- **Efor:** S-M.

### 3. Ustalık kararı çok az kanıta dayanıyor; aynı madde tekrar sorulunca "ezber" ölçülüyor
- **Kanıt:** Drone'da 96 madde / ~74 konu kazanımı (~1,3 madde/kazanım); her ünite 4 soru. "Ustalaştı" eşiği (`mastery.ts`) güven 2'de yaklaşık 4 doğru gerektiriyor; bu ancak aynı maddelerin tekrarıyla olur. Madde havuzu yok, paralel (izomorfik) varyant yok. Tekrar kuyruğu (`review.ts`) maddeyi kimlikle saklıyor.
- **Etki:** İkinci kez gördüğü soruda öğrenci cevabın konumunu/metnini hatırlar; bu, kavram tutmayı değil madde tanımayı ölçer. "Ustalaştı" rozeti yanıltıcı olur; öğretmen "kazanım edinildi" diye okur. Literatür: kavram transferi için aynı kavramın farklı yüzey özellikli örnekleri gerekir (Bjork "desirable difficulties", varyasyon).
- **Düzeltme:** (a) Kısa vadede arayüz dilini "ustalaştı" yerine "kanıt yetersiz / ilk işaretler / tutarlı" yap ve etiketin yanında kanıt sayısını göster. (b) Kazanım başına en az 3 madde hedefle ve tekrar için `weak` görevinde aynı maddeyi değil kazanımın başka maddesini seç. (c) Sayısal sorular için parametreli üretim (aynı mantık, farklı sayı; birkaç yüz satırlık üretici yeterli). (d) Kazanım başına ~8-12 maddelik havuzu ilk 5 ders kazanımında pilotla.
- **Efor:** (a) S, (b) S, (c) M, (d) L.

### 4. Güven derecesi arayüzde hiç toplanmıyor; "yanlış kavram" ayrımı kâğıt üzerinde
- **Kanıt:** `confidence` yalnız `mastery.ts/review.ts/engine.ts`'te; `quiz-player.tsx`, `unit-quiz.tsx`, `today-view.tsx` içinde yok. Dolayısıyla ağırlık hep 1 ve tekrar derecesi hep "iyi"/"again".
- **Etki:** MIMARI.md'deki "güvenle yapılan yanlış = yanlış kavram sinyali" ve "kolay/zor derece" işlemiyor; tekrar aralıkları kaba kalır. Kısa ve ucuz kazanım olduğu hâlde kullanılmıyor (güven işaretleme ayrıca üstbilişi de geliştirir).
- **Düzeltme:** Cevaptan önce 3 düğmeli ("emin değilim / sanırım / eminim"), ilkokul için emoji; sadece 8+ yaşta aç. Alternatif: karmaşıklığı artırmadan yalnız /bugun tekrar kartlarında "Zordu / İyi / Kolaydı" öz-değerlendirmesi.
- **Efor:** S.

### 5. Öğretmen/okul raporunda öz-bildirim ile sınanmış kanıt karışıyor
- **Kanıt:** ML dersi (53 ünite) yalnızca "Bitirdim" düğmesi, quiz yok (`course-quiz.ts`, `ML_COMPLETE_SOURCE`); Drone Lab aşaması "tamamlandı" olduğunda `correct: true` olay gönderiyor (`drone-lab.tsx` satır 74) ve `project=true` ile ustalığa giriyor. `outcome-insights.ts`'te `verified` ayrımı yok; ısı haritası `learning_mastery` okuyor. Yalnız karne "son 10 doğrulanmış deneme" gösteriyor.
- **Etki:** Isı haritasında "yeşil" ünitenin bir kısmı "tıkladı/bitirdi"dir; öğretmen bunu öğrenme kanıtı sanar. Ölçme geçerliliğinde yapı karışıklığı (etkinlik tamamlama ≠ edinim). Okul denetiminde risk.
- **Düzeltme:** Ayrı iki kanal göster: "çalıştı (etkinlik)" ve "sınandı (doğrulanmış quiz)". Isı haritası yalnız doğrulanmış ustalığı renklendirsin, tamamlama ayrı simgeyle. ML ünitelerine 3-4 maddelik mini quiz ekle (en büyük tek içerik boşluğu: 53 ünite, hiç ölçüm yok).
- **Efor:** S (ayrım) + L (ML quizleri; Sonnet ajanıyla yazılıp insan gözden geçirmeli).

### 6. Quiz madde yazım hataları: doğru cevabı sezdiriyor, konum dengesiz
- **Kanıt (kendi sayımım, `content-src/modul-*/h*/ek/*.json`, 6 modül, çoktan seçmeli+tahmin+hata bul):** doğru şık, şıkların en uzunu olma oranı %52-74 (modül 3: %52, modül 5: %66, modül 7: %74, modül 11: %72; rastgelede ~%25). Doğru şık konumu dağılımı modül 7'de A:31, B:56, C:46, D:23 (D en az, B en çok); tüm modüllerde B ve C baskın, A ve D az. Mikro Kart ve Oyun modüllerinde en uzun şık = doğru oranı %68-72.
- **Etki:** "Uzun cevap doğru" ipucu (Haladyna ve ark. 2002 madde yazım yönergeleri) test bilgisi olmayan öğrenciye ek puan verir; özellikle ortaokul ve lise düzeyinde ölçüm geçerliliğini şişirir, ustalığı hafifçe abartır. İlkokul ve kolej için de kolay hileye yol açar.
- **Düzeltme:** Otomatik linter: doğru şık en uzun olma oranı %40 üstüyse uyarı; derleme adımında şık sırasını sabit tohumlu karıştır (içerikte `answer` indeksini yeniden hesaplayan betik, kaynakta değil üretimde); cevap konumu eşit dağılsın. Açıklama metinleri bu düzeltmeden etkilenmez (açıklamalar şık harfine atıf yapmıyor; örneklediklerimde yapmıyor, betik taramalı).
- **Efor:** S.

### 7. Kazanımın kendisi Bloom'un alt-orta basamağında ve "kanıt" yalnız çoktan seçmeli
- **Kanıt:** Kazanım kayıtları `bloom` alanı taşıyor ama ölçüm yalnız çoktan seçmeli/sayısal/hata bul. Drone Lab açık uçlu görevleri ("sapmanın neden kısıldığını açıkla", `units-s1.ts` `lab:` alanı) ve "Konuşalım" yansıtmaları kaydedilmiyor, puanlanmıyor, öğretmene gitmiyor. Sim görevlerinde "tahmin et, sonra gözle" (POE) zorunlu değil. Üst düzey kazanım (tasarla, değerlendir) için ölçüt yok.
- **Etki:** Kodlama/tasarım kazanımlarının ("sıralama kur", "karıştırıcıyı açıkla") yalnız tanıma düzeyi ölçülür; öğretmen "uygulayabilir" bilgisini panelde göremez. Simülasyonun kavram katkısı (Rutten, van Joolingen, van der Veen 2012; de Jong ve Lazonder 2014: sim + yönlendirme + tahmin etkili, serbest keşif zayıf) ölçülmeden kalıyor.
- **Düzeltme:** (a) Lab'da her ünitede tek bir "önce tahmin et" sorusu (sayı/seçenek) ve sonra gözlem eşleşmesi; sonuç `source: 'lab-tahmin'` olayı, sunucuda hesaplanan (tahmin ile simülasyon çıktısı karşılaştırması). (b) Lab/proje yansıtmaları için öğretmen ölçeği (rubrik 3 düzey) ve öğrenciye "kendi cümlenle yaz" alanı; puanlama öğretmenin, koç yalnız geri bildirim. (c) Proje çıktısı (sketch/program) için ünitede 1 kez otomatik denetim (çalıştır, sonucu doğrula) — Drone Python görevlerinde zaten mümkün.
- **Efor:** (a) M, (b) M, (c) M-L.

### 8. Etkileşimli ders sayısı çok az; çoğu ders "uzun oku sonra sor"
- **Kanıt:** Adım tabanlı (v2: ipucu, "neden", sürükle sırala, widget) ders yalnızca ~10 adet (`steps`: ai-müh 3, arduino 5, mikro 2) + modül 1'de 2; diğer ~250 ders 20-30 dk'lık Markdown (örn. Debounce dersi ≈ 1000 kelime, 4 kod parçası). Canlıda /ders/60 "Metin ~25 dakika" etiketli.
- **Etki:** Bilişsel yük: dikkat/çalışma belleği için 25 dakikalık düz anlatı ortaokul öğrencisinde en riskli yer (Sweller: bölünmüş dikkat, segmenting; Mayer segmenting ilkesi). Çözümlü örnek iyi, ama "tek tek kendi hamlesini yapma" yok. Okulda 40 dakikalık ders için de uzun.
- **Düzeltme:** Önce en çok kullanılacak yol için (Arduino Temelleri, Scratch, Mikro Kart) her derse 2-3 adımlık "dene-tahmin et-kontrol" ayrımı: kodu parçalara böl, her parça sonrası tek soru. Aracı mevcut (`LessonStep`); üretim ajan işi, gözden geçirme insan. Önce 20 en kritik ders.
- **Efor:** L (kademeli).

### 9. Yaş ve okul bağlamı: ilkokulda "ebeveyn" dili, okulda öğretmen dili yok
- **Kanıt:** ScratchJr ve Scratch derslerinde her derste "Ebeveyn için" bölümü; Scratch'ta "Ebeveyn / öğretmen notu". ScratchJr minAge 5 ama etkinlik metni okuma gerektiriyor ("Bloğun içindeki sayıya dokunup yeni sayıyı yazarak…"); TTS var, ama canlıda varsayılan kapalı. Hafta rehberleri ("Hafta hedefleri, Ön koşul kontrolü, Proje değerlendirme ölçütü") var — güçlü, ama ebeveyn çerçevesinde.
- **Etki:** Okul satışında öğretmen için ders planı, süre blokları ve "bir sınıf 25 öğrenci, 40 dk" uyarlaması yok; ilkokul 1-2. sınıf öğrencisi bağımsız çalışamaz. Okula teklifte "sınıf akışı"nın hazır olması karar verici.
- **Düzeltme:** İlkokul için ders başına "Öğretmen için" bölümü (hedef, görevler, sık takılma, kısa değerlendirme sorusu), sesli anlatımı 5-7 yaş dersinde varsayılan aç, metni ≤ 2 cümlelik adımlara böl. `/ogretmen/ders-planlari` var; modül rehberleriyle eşle.
- **Efor:** M.

### 10. "Seviye tespiti" aslında öz bildirim anketi; başlangıç yolu geçersiz olabilir
- **Kanıt:** `/basla` akışı `Level` seçimini kartla öğrenciden alıyor (`onboarding.tsx`); doğrulayıcı soru yok. Menüde "Ücretsiz Seviye Tespit" adıyla ana CTA.
- **Etki:** Yanlış seviye = ya sıkıntı ya aşırı yük (expertise reversal: uzmanlar için çözümlü örnek gereksiz, acemi için kaba). Ad, "ölçülmüş" izlenimi veriyor; okula karşı yanıltıcı olabilir.
- **Düzeltme:** Adı "Öğrenme yolu önerisi" yap ya da 5-6 soruluk gerçek yerleştirme testi (kazanım etiketli; sonucu `learning_events`'e yaz) ekle. Test, kullanıcının ilk 5 dakikasında da değer verir.
- **Efor:** S (ad) / M (test).

### 11. Kit yokluğunun bedeli ölçülmüyor ve içerikte kısmen çözülüyor
- **Kanıt:** Debounce, sıçrama ve gürültü gibi gerçek donanım olgularını sim göstermiyor ("laboratuvarın butonu temiz"). Drone'da parça verisi gerçek, fizik doğru ama motor titreşimi/pil sagi vb. yok olabilir (kontrol etmedim).
- **Etki:** Kitsiz öğrenmenin kaybı: dokunsal beceri (lehim, kablo), ölçüm belirsizliği, "çalışmayan devre" deneyimi. Tüm ürün vaadini zayıflatmasa da, bunun kabul edilmiş bir sınır olarak okul satışında şeffaf anlatılması gerek.
- **Düzeltme:** Sim'e "gerçekçilik modu" (sıçrama, ADC gürültüsü, kablo hatası enjekte et) ve ilgili derslerde "hata enjekte edilmiş devre" görevi (debugging transferi için en güçlü kitsiz araç). Teklif metnine "tarayıcıda yapılan / kit isteyen" ayrımı; isteğe bağlı sınıf kiti partnerliği.
- **Efor:** M (gerçekçilik modu, 3-4 ders), L (genel).

### 12. FSRS-lite sabitleri ve eşikler hiç veriyle ayarlanmadı; etki ölçümü yok
- **Kanıt:** `review.ts` ve `mastery.ts` açıkça "varsayım, pilot veriyle ayarlanacak"; MIMARI.md "Etki ölçümü: sonra". İlk tekrar 2 gün (good), ilk "zor" 1 gün; yanlışta 10 dakika sonra aynı oturumda yeniden: bu aynı-oturum tekrarı için iyi (relearning), ama sınıf ortamında "10 dakika" öğrenci için yapay.
- **Etki:** Okul "ne kanıt var" sorusunu soracak; cevap şu an yok. Öğrenme kazancı iddiası yapılamaz (yapılmıyor, doğru).
- **Düzeltme:** Pilot için önce/sonra (ön test + 7 gün sonra paralel form) tasarımı; 2-3 sınıfla, öğretmen onayıyla anonim. FSRS parametrelerini ilk 2000 cevaptan sonra yeniden uydur; o zamana dek vaadi "öneri" dilinde tut.
- **Efor:** M (tasarım+araç), L (analiz).

### 13. İçerik doğruluğu için otomatik güvence yok; hatalar elle yakalanıyor
- **Kanıt:** Son commit `5ccefe2` modül sorularında sayı ve ders atfı hataları düzeltmiş (9,4 mA, 3,4 V). Örneklediğim 8 dersin hepsinde hata bulamadım; Drone motor numaralandırması ve enerji hesabı doğru. Ama sayısal soruların cevap anahtarı elle yazılmış; hata yine olur. EN çeviri aynası testlenmiş (iyi), ama bilimsel doğruluk testi yok.
- **Etki:** Tek bir yanlış cevaplı sorunun öğretmen güvenini yıkma maliyeti yüksek; sınıfta 25 öğrenci aynı anda yanlış öğrenir.
- **Düzeltme:** Sayısal sorular için hesap betiği (`answer = f(prompt params)`), ya da en azından build'de ikinci bağımsız çözüm (ajan) ve fark raporu; okul pilotundan önce uzman öğretmen/mühendis 1 geçiş (örneklem %10).
- **Efor:** M.

### 14. Misafir akışı: ders sayfası görünüyor ama başlatma/soru yanıtlama üyelik duvarına çarpıyor
- **Kanıt:** Canlıda `/ders/1` "Başla" tıklanınca "Dersi başlatmak, soruları yanıtlamak, ilerlemeni kaydetmek ve Mac ile konuşmak için ücretsiz üye ol". /bugun metni "ilerlemeni kaybetmemek için giriş yap" diyor, MIMARI.md ise "misafir ders çalışır" tasarlamıştı.
- **Etki:** Okul müdürü/öğretmen ürünü denerken ilk quizi bile çözemiyor; yaş 13 altı hesap açma ise veli onayı gerektiriyor (KVKK; hukuk teyidi bekliyor). Satış demosu etkilenir.
- **Düzeltme:** Okul teklif/demo için `/demo` modunda tam oynanabilir ders + quiz (kayıtsız, cihazda). Ayrıca ücretli deneme dili ("kart gerekmez") okul satışına uygun değil; okul için ayrı giriş.
- **Efor:** S-M.

## "Satışa hazır" için zorunlu minimum

Bunlar olmadan okula "kazanım bazlı ölçme ve tekrar" iddiasıyla satılmamalı:

1. DB modül quizlerinin sunucu hattına bağlanması ve uçtan uca testi (madde 1). Göçlerin canlıya uygulandığının doğrulanması.
2. Sayısal soruların değerlendirmeye girmesi (madde 2).
3. Öğretmen panelinde "etkinlik tamamlama" ile "sınanmış kanıt"ın ayrılması; "ustalaştı" etiketinin kanıt sayısıyla birlikte ve temkinli dille gösterilmesi (madde 3 a, madde 5).
4. Quiz madde yazım linter'i ve konum karıştırma (madde 6); sayısal cevapların doğrulanması ve ilk 100 sorunun insan gözden geçirmesi (madde 13).
5. İlkokul için "Öğretmen için" ders bölümü ve sesli anlatım varsayılanı (madde 9); okul demo modu (madde 14).
6. Tek sınıfta 2-3 haftalık pilot ve önce/sonra ölçümü; sonuç çıkana dek "öğrenme kazancı" iddiası yok, "öneri ve izleme" dili (madde 12).
7. ML'ye (53 ünite) en azından 3'er maddelik quiz (madde 5); aksi hâlde "lisede yapay zekâ" kazanım raporu boş.

Zorunlu olmayan ama sonraki sprint: güven işaretleme (4), POE ve açık uçlu çıktı rubriği (7), adım tabanlı ders genişletmesi (8), sim gerçekçilik modu (11).

## Literatürle karşılaştırma özeti

| Kanıt tabanlı ilke | Platformda | Durum |
|---|---|---|
| Retrieval practice (Roediger & Karpicke 2006) | Her ders quiz, anında geri bildirim | Var; ölçüm hattı eksik (1, 2) |
| Aralıklı tekrar (Cepeda 2006; FSRS) | /bugun tekrar kuyruğu | Tasarım iyi, DB modüllerinde bağlantı yok, madde havuzu yok (1, 3) |
| Çözümlü örnek ve soluklaşma (Sweller; Renkl) | Arduino/Drone tam taslak + dene | Güçlü |
| Bilişsel yük/segmenting (Mayer) | Uzun Markdown, ~10 adım tabanlı ders | Zayıf (8) |
| Hedefli geri bildirim (Hattie & Timperley) | Çeldirici notu ~750 | Güçlü |
| Madde yazımı (Haladyna 2002) | Uzun doğru şık, konum eğilimi | Zayıf (6) |
| Sim + yönlendirme (de Jong & Lazonder 2014) | Lab görevleri, "lab:" soruları | Yönlendirme var, tahmin/çıktı yakalama yok (7) |
| Üstbiliş/güven (Metcalfe) | Mimaride var | Arayüzde yok (4) |
| Uzman-tersine-dönüş (Kalyuga) | Seviye anketi | Doğrulanmamış (10) |

Kullanılan modeller: ana oturum Sonnet 5.5 (ajan devri yok).
