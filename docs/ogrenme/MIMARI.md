# Öğrenme çekirdeği: mimari (A2, 2026-12-07)

Amaç: kitsiz robotik + yapay zekâ ders platformunda her cevabı olay olarak kaydetmek; olaylardan kazanım bazlı ustalık ve tekrar takvimi türetmek;
öğrenciye "bugün ne çalışayım" ve "neden yanlış" demek; öğretmene kazanım bazlı izleme vermek. Model HMGS'den uyarlandı
(`~/Desktop/Urunler/HMGS/MIMARI.md` §2-3, `KONSEY-KARARI.md` "Öğrenme bilimi özeti"). Vaat "%X başarı" değil: yanlışı nedeniyle öğretmek, neyi ne zaman tekrar edeceğini söylemek.

## 1. Mevcut durum (A2 başında)
- `kazanim-deger.ts` + `/ogretmen/kazanim`: modül haftası başına TYMM değeri ve gözlenebilir çıktı (metin matrisi). Ölçüm yok, öğrenciye bağlı değil.
- DB: `progress` (ders başladı/bitti), `events` (anonim cihaz olay günlüğü, rıza ile), `xp_events`, `skill_runs` (sanal beceri puanı), `assignments`, `classes`, `exam_*`. Madde düzeyi cevap, kazanım, ustalık, tekrar yok.
- Drone quiz: `UnitQuiz` cevapları yalnız `localStorage` (`drone:quiz:v1`) içinde ünite başına en iyi sonuç olarak durur (sertifika). Madde kimliği ve çeldirici bilgisi yok, sunucuya gitmez, cihaz değişince kaybolur.
- Quiz maddesi tipi `QuizItem {q, options, answer, why}`: kazanım etiketi yok.

## 2. Boşluklar
1. Madde → kazanım bağı yok (ölçülen şeyin adı yok). 2. Cevaplar olay olarak tutulmuyor (yeniden hesap, analiz mümkün değil).
3. Ustalık/belirsizlik yok. 4. Aralıklı tekrar yok. 5. Çeldiriciden "neden yanlış" yok. 6. Misafir ↔ hesap senkronu yok. 7. Öğretmen için kazanım bazlı veri yok (B2'nin girdisi).

## 3. Karar: ikinci sistem yok
`kazanim-deger.ts` (değer/gözlem) öğretmen karnesi olarak kalır. Ölçülebilir kazanım katmanı (`lib/learning/outcomes`) onun yanına eklenir; MEB kodu gerekirse `Outcome.meb` alanına okulun eşlemesiyle girilir (tahmin edilmez).
Kazanım kimliği `ders.seviye.konu` (`drone.s1.kuvvet-dengesi`). Etiketsiz içerik için ünite düzeyi varsayım: `drone.u05` (24 ünite). B3 konu bazlı kazanımları ekledikçe olaylar yeni kimliklerle birikir; ünite düzeyi eski veri bozulmaz.

## 4. Veri modeli
İçerik kodda yaşar (kazanım listesi, madde etiketleri). DB'de yalnız öğrenci verisi; kimlikler metindir, yabancı anahtar yoktur (içerik yeniden adlandırılırsa veri yetim kalmaz, kayıt defterinde olmayan kimlik ustalığa girmez ama günlükte kalır).

| Tablo (göç `0014_ogrenme_cekirdegi.sql`, UYGULANMADI) | Rol |
|---|---|
| `learning_events` | Append-only gerçek kaynak: kullanıcı, `client_id` (tekilleştirme, `UNIQUE(user_id, client_id)`), madde, kazanımlar[], doğru/yanlış, güven 1-3, seçilen şık, çeldirici etiketi, süre, kaynak, zaman. |
| `learning_mastery` | İzdüşüm: (kullanıcı, kazanım) → Beta(alpha, beta), deneme sayısı, son kanıt. |
| `learning_reviews` | İzdüşüm: (kullanıcı, madde) → kararlılık S, zorluk D, tekrar/unutma sayısı, son ve vade zamanı. `(user_id, due_at)` indeksli. |

Hesap silinince hepsi silinir (`ON DELETE CASCADE`). İzdüşümler olaylardan `rebuild()` ile yeniden üretilebilir (formül değişirse). Mevcut tablolara dokunulmadı.

Tip tarafı: `AttemptEvent`, `LearnerState {mastery, reviews}`, `Outcome`, `ItemTag {itemId, outcomeIds, distractors[şık]→{id, misconception, why, href}}` (`lib/learning/types.ts`, `outcomes.ts`, `items.ts`).

## 5. Akışlar
**Cevap → olay → ustalık/tekrar.** `recordAttempt({itemId, outcomeIds, correct, confidence?, chosen?, distractor?, source})` → `applyAttempt` (saf motor; istemci ve sunucu aynı kodu çalıştırır):
- Ustalık: her kazanım için Beta güncellenir. Ağırlık güvene göre: doğruda 0.6/1.0/1.3, yanlışta 0.6/1.0/1.5 (güvenle yapılan yanlış yanlış kavram sinyalidir). Düzey: ustalaştı = ortalama ≥ 0.8 ve %95 alt sınır ≥ 0.6; gelişiyor = ≥ 2 olay ve ortalama ≥ 0.5; aksi başlangıç. Tek şanslı doğru ustalık sayılmaz.
- Tekrar (FSRS-lite, `review.ts`, kod kopyalanmadı): R(t) = 0.9^(t/S). Yanlış → 10 dk sonra, S küçülür, D artar. Doğru → S büyür (zorluğa ve unutmaya yakınlığa göre), derece güvenden: 1 zor, 2 iyi, 3 kolay. Sabitler dışa açıktır; gerçek veriyle ayarlanacak.
**Seçici** (`selectToday`): 1) vadesi gelen tekrar (hatırlama olasılığı en düşük önce, kazanımlar karıştırılır) → 2) zayıf/belirsiz kazanım ((1−ortalama)+belirsizlik büyük önce, ustalaşılmamış) → 3) sıradaki yeni kazanım (kanıtı yok, önkoşulları en az "gelişiyor"). Sınırlar parametre.
**Geri bildirim** (`explainWrong`): seçilen şıkta çeldirici etiketi varsa "muhtemel yanlış anlama + neden yanlış + bölüm bağlantısı"; yoksa maddenin `why` metni ve kazanımın sayfası.
**Etki ölçümü** (HMGS önerisi, sonra): benzer kavram çiftlerinde kişi-içi randomizasyon, 7 gün sonra paralel varyant testi; "yön sinyali" olarak raporlanır.

## 6. Misafir ↔ giriş yapmış
- Misafir: `localStorage['learning:v1']` = {durum, gönderilmemiş olay kuyruğu (en çok 500)}. Sunucu gerekmez; ders çalışır.
- Giriş yapmışken `recordAttempt` 4 sn sonra `POST /api/learning/sync` ile kuyruğu (≤100 olay) gönderir. Sunucu olayları tekilleştirerek yazar, yalnız yeni olayları izdüşüme uygular, tam durumu döner; istemci durumu sunucununkine eşitler, uçuştaki yeni olayları üstüne yeniden uygular.
- Girişten önce biriken misafir verisi ilk senkronda hesaba taşınır (olay idempotent). Yanıtlar: 401 `guest` (yerelde kal), 200 `disabled` (`DATABASE_URL` yok, yerelde kal), 5xx/ağ hatası (kuyruk korunur, sonra yeniden).
- `GET /api/learning/state`: cihaz değiştirince hesabın durumunu çekmek için.
- Paylaşılan cihaz: çıkışta `clearLocalLearning()` çağrılmalı (oturum bileşenine bağlamak B1 işi); aksi halde önceki öğrencinin kuyruğu sonrakinin hesabına gider.
- Sunucu zaman damgasını sınırlar (gelecek → şimdi, 400 günden eski atılır), kullanıcı başına dakikada 30 istek.

## 7. KVKK ve 18 yaş altı
- Olay günlüğü kişisel veridir (kullanıcıya bağlı öğrenme davranışı). Okulda veri sorumlusu okuldur; kimliksiz/anonim `events` tablosundan ayrıdır. Aydınlatma metni ve veli/okul rızası kapsamı `consents` ile uyumlu güncellenmeli (hukuk teyidi gerekir).
- Misafir verisi cihazdan çıkmaz. Hesaplı öğrencide veri minimizasyonu: ad/e-posta olaya yazılmaz, yalnız kimlikler ve cevap.
- Hesap silme ve dışa aktarma (`lib/account-data.ts`) yeni tabloları KAPSAMIYOR: göç uygulanmadan önce `exportUserData`'ya eklenmeli (silme cascade ile zaten çalışır).
- Küçük yaş: sıralama/karşılaştırma yok; öğretmen ve veli yalnız kendi sınıfı/çocuğu için kazanım düzeyi görür (B2'de `class_members` kontrolüyle). Çeldirici/süre verisi öğrenci arayüzünde "teşhis"tir, not değildir.
- Saklama süresi: önerilen, olaylar öğrenci sınıftan ayrıldıktan 1 yıl sonra anonimleştirilir/silinir (karar bekler).

## 8. Dosyalar
`apps/web/src/lib/learning/`: `types`, `outcomes` (+`outcomes/drone`, `outcomes/index`), `items` (+`items/index`), `mastery`, `review`, `engine`, `selector`, `feedback`, `store`, `sync`, `browser` (istemci), `api-types`, `server` (DB izdüşümü). API: `app/api/learning/{sync,state}`. Bağlantı: `components/drone/unit-quiz.tsx`.
Testler: `core.test.ts`, `store.test.ts`. DB sunucu yapıştırıcısı (`server.ts`) gerçek Postgres ile henüz çalıştırılmadı.

## 9. Açık riskler
Cevap anahtarı istemcide olduğu için `correct` istemci beyanıdır (kendi ilerlemesi için sorun değil; öğretmen notu olarak kullanılmamalı). Eşikler ve FSRS-lite sabitleri varsayımdır, pilot veriyle ayarlanır. Ünite düzeyi kazanımlar kaba; B3 olmadan öğretmen ısı haritası ünite çözünürlüğünde kalır.
