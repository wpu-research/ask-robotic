# MacademiaX: okulunuzun robotik ve yapay zekâ laboratuvarı, tarayıcıda

**Okullar ve kolejler için, 5-18 yaş.** MacademiaX, Macademia'nın okul programıdır. Kit, laboratuvar ya da kurulum gerektirmez; her öğrenci dersini tarayıcıda, kendi sanal laboratuvarında yapar. Öğretmen hazır ders planlarıyla 40 dakikalık dersi yürütür ve sınıfta kimin takıldığını canlı görür.

## Okulların en sık yaşadığı üç sorun, üç yanıt

| Sorun | MacademiaX'te |
|---|---|
| Kit almak, saklamak, bakımını yapmak; kayıp parça, sıra bekleme | Arduino, devre, robot, drone ve mikro kart tarayıcıda benzetimle çalışır. Donanım gerekmez. |
| Robotik dersine hazırlanacak öğretmen yok ya da zamanı yok | Dönem çekirdeği hazır: kademenize göre 13 haftalık ders listesi, 40 dakikalık ders akışı, cevap anahtarı, sık hatalar, akıllı tahta için sunum modu. |
| Ölçme: "öğrenci gerçekten öğrendi mi?" | Her soru bir beceriye bağlıdır. Sınıf × beceri ısı haritası, öğrenci karnesi ve dönem raporu öğretmen panelinde. |

## Tek merdiven, beş kademe

| Kademe | Yaş | Ne yapar |
|---|---|---|
| Minikler (anaokulu-2. sınıf) | 5-7 | Okuma bilmeden blokla kodlama: sıra, tekrar, olay, hikâye |
| Kâşifler (3-4. sınıf) | 8-10 | Kendi oyununu yapar, ilk elektronik kartını programlar |
| Yapıcılar (5-6. sınıf) | 10-12 | Oyun tasarımı, kart projeleri, yapay zekâyı tanıma |
| Mühendis Adayları (7-8. sınıf) | 12-14 | Arduino, devreler, sensörler |
| Mühendisler (lise) | 14-18 | Robotik, kontrol, drone, makine öğrenmesi, yapay zekâ mühendisliği |

Ayrıntı: `02-kademe-mufredat-ozeti.md`.

## İçerik bir bakışta

- 9 ders modülü, toplam 245 ders ve yaklaşık 1.200 değerlendirme sorusu; ayrıca Drone Akademisi (24 ünite, 3B simülasyon, Python), Robot Kolu (10 ünite) ve Makine Öğrenmesi (48 etkileşimli ders). [DOĞRULA: ilan edilecek güncel sayıları yayın öncesi bir kez sayın]
- Her ders kısa adımlardan oluşur: kısa açıklama, hemen etkileşim, anında geri bildirim.
- Python (Drone, makine öğrenmesi, OpenCV) tarayıcıda çalışır; kurulum yoktur.

## Öğretmen için

- Sınıf açma; öğrencileri CSV ile toplu ekleme ya da sınıf koduyla katılım.
- Küçükler için QR kartla giriş: öğrenciden e-posta ya da parola istenmez.
- Ders, hafta ya da kurs atama; teslim tarihi. Öğrenci kendi ödevlerini görür.
- "Kim takıldı?" canlı sınıf görünümü; kazanım ısı haritası; öğrenci karnesi; dönem raporu (yazdırılabilir).
- Sunum modu: akıllı tahtada Merak ve Konuşalım adımları; cevaplar yalnız öğretmen ekranında.
- Öğretmen kılavuzu (`/ogretmen/kilavuz`): ilk 15 dakika, derste kullanım, internet zayıfsa, değerlendirme, veli iletişimi, sık sorunlar.

## Okul yönetimi için

- Okul hesabı altında birden fazla öğretmen (davet), öğrenci düzenleme/sınıf değiştirme/çıkarma, sınıf arşivleme.
- Pilot lisansı okul için tanımlanır (okul adına açılış tarafımızdan yapılır).
- Okul ağı için izin listesi belgesi hazırdır: yalnızca `robotix.macademia.com.tr` ve `*.macademia.com.tr` zorunludur (bkz. `06-bt-ve-veri-guvenligi-ozeti.md`).

## Veriye saygı

Okul veri sorumlusudur, MacademiaX veri işleyendir. Öğrenci için e-posta gerekmez; reklam yoktur; öğrenciler arası mesajlaşma yoktur. Ölçüm çerezsizdir ve kişisel veri tutmaz. Sözleşme ve aydınlatma ayrıntıları: [HUKUK ONAYI BEKLİYOR].

## MEB programıyla ilişki

Platformdaki kurslar, MEB öğretim programlarının ilgili kazanımlarıyla ilişkilendirilmiştir (BTY 5-6, Fen Bilimleri, Bilgisayar Bilimi). Bu eşleme bizim önerimizdir ve okulunuzun planında öğretmen tarafından doğrulanır; "MEB onaylıdır" iddiası yoktur.

## Nasıl başlarız?

1. 15 dakikalık çevrimiçi demo (öğretmen panelini ve bir dersi canlı gösteririz).
2. 8 haftalık pilot: 1-3 sınıf, öğretmen eğitimi, kullanım raporu (`03-pilot-teklif-sablonu.md`).
3. Pilot sonunda karar görüşmesi. Ücret: [FİYAT — Murat].

**İletişim:** [İLETİŞİM E-POSTASI / TELEFON — Murat] · Demo paneli (giriş gerekmez, örnek veri): robotix.macademia.com.tr/ogretmen/demo [DOĞRULA: bağlantı canlıda açılıyor mu]
