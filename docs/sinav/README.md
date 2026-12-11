# ESOF 323 çevrimiçi sınav (/sinav)

Öğrenci: `robotix.macademia.com.tr/sinav` → sınav kodu + öğrenci no + ad soyad. Üç bölüm: A çoktan seçmeli (42'lik bankadan
haftalara dengeli, seçenek sırası karışık), B tanım sorusu (8'lik bankadan biri, öğretmen puanlar), C proje (25 projeden biri,
sınav içinde dengeli dağıtılır). Varsayılan sınav **yalnız proje, 100 puan**; A/B bölümleri etkinleştirilirse görünür.
Cevap değişiklikleri kısa gecikmeyle, devre/kod ve diğer bekleyen değişiklikler 10 sn'de bir kaydedilir.
Sınav ekranında site menüsü, arama ve Robi (yapay zekâ) kapalıdır; pencereden çıkma ve büyük yapıştırmalar sayılır.

Öğretmen (admin hesabı): `/sinav/yonetim`
- Sınav oluştur (süre, soru sayısı, puanlar; varsayılan 0 + 0 + 100 = 100) → **Open exam** → kodu tahtaya yaz.
- Canlı tablo 5 sn'de bir yenilenir: kayıt saati, kalan süre, pencereden çıkma sayısı, puanlar.
- **Relogin**: öğrenci başka cihaza geçerse bir kez devralma izni. Gerçek sınavda **+Time**: süre uzatma (teslimi geri alır).
  Süresiz MOCK'ta teslim edilmiş giriş için **Reopen** aynı çalışmayı geri açar. **Submit**: tek öğrenciyi teslim et.
- **Close & submit all**: tüm açık girişleri son kayıtla teslim eder.
- Öğrenci ayrıntısında: tanım cevabı + rubrik → puan gir; proje hedefleri (✓/✗), derleme hatası, seri çıktı; öğrencinin devresini
  ve kodunu çalıştırabilirsin; gerekirse proje puanını elle düzelt; **Regrade**.
- **Download CSV**: Excel'e uygun not listesi. **All exam sheets (PDF)**: tüm öğrencilerin üniversite formatındaki sınav kâğıtları tek dosyada; satırdaki **PDF** tek öğrencinin kâğıdı.
- `/sinav/yonetim/projeler`: 25 projenin görev metni, puanlanan gereksinimler ve örnek çözümü (laboratuvarda çalışır).

Proje puanlaması sunucuda: öğrencinin kodu arduino-cli ile derlenir, öğrencinin KENDİ devresinde benzetim çalıştırılır, projenin
senaryosu sensörleri değiştirip davranışı ölçer. Derlenmeyen kod davranış puanı alamaz (devre ve kod puanları yine verilir).

Sınav günü ortam değişkenleri (Railway `web`): `COMPILE_ENABLED=true`, `COMPILE_MAX_CONCURRENT=4`, `COMPILE_MAX_QUEUE=80`.
Derleme kotası sınavdaki öğrenci için IP değil giriş başınadır (dakikada 12).

Kod: `apps/web/src/lib/sinav` (types, grade, service, grader, questions, projects/a|b|c), rotalar `app/api/sinav`, sayfalar `app/sinav`.
Test: `cd apps/web && npx vitest run src/lib/sinav` (her projenin çözümü 100, boş başlangıç < 30).

## MOCK: herkese aynı, gerçek sınavdan ayrı örnek

- **Canlı oturum açık:** adı `MOCK`, giriş kodu **`MOCK01`**. Bu sürümde MOCK **süresizdir**.
  Giriş: `robotix.macademia.com.tr/sinav`. Yayın ve canlı doğrulama kaydı: [MOCK.md](./MOCK.md).
- Öğretmen sınav oluştururken **Project mode → Practice · one shared mock question** seçeneğini kullanabilir. Bu mod mevcut JSON
  `config.projectMode: "mock"` alanıyla saklanır; migration gerektirmez.
- Her katılımcıya aynı `mock01` görevi ve aynı boş başlangıç verilir. Öğrencilerin
  girişleri, devreleri, kodları ve puanları birbirinden bağımsızdır.
- `mock01` ayrı bir alıştırmadır; gerçek sınavın `p01`–`p25` havuzunda yer almaz.
  Gerçek sınavların dengeli atama havuzu hâlâ tam 25 projedir.
- MOCK yalnız bir proje içerir (100 puan); çoktan seçmeli ve tanım bölümleri sunucuda kapatılır.
- MOCK ekranı, yönetim paneli ve PDF'te **No time limit** yazılır. Eski 90 dakikalık
  süre geçse bile kaydetme/devam etme engellenmez; süre nedeniyle otomatik teslim yapılmaz.
  Eski açık tarayıcıların otomatik teslim istekleri de sunucuda etkisizdir; yeni gösterge için sayfayı yenileyin.
- Oturum öğretmen kapatmadıkça yeni katılıma açıktır; zamanlanmış kapanış yoktur.
  Öğrencinin elle **Submit** yapması hâlâ kesin teslimdir. Önceden teslim edilmiş girişler
  kendiliğinden geri açılmaz; mevcut çalışmalar ve gerçek sınav ayarları değiştirilmez.
- Oturumun başlığı/kodu modu belirlemez. Eski ve normal sınavlarda mod eksikse gerçek
  sınav havuzu kullanılır; sırf başlığı `MOCK` olan normal bir oturumun davranışı değişmez.
- Sınav kodunu bilen herkes kendi öğrenci numarası ve ad-soyadıyla girebilir; ayrıca
  site hesabı gerekmez. Aynı öğrenci numarası için mevcut cihaz/devralma kuralları korunur.
- MOCK giriş çerezi bir yıl saklanır. Kimliği doğrulanmış görünüm/durum sorguları,
  aktif sınavı değiştirmeden girişe özel bir MOCK devam çerezini bir yıl için yeniler.
  Önceki bir günlük aktif çerez süresi dolarsa aynı tarayıcıda kod/no/ad-soyadı yeniden
  girilerek aynı çalışmaya dönülebilir. Çerezler silinirse veya cihaz değiştirilirse
  öğretmenin **Relogin** izni gerekir. Gerçek sınavın bir günlük çerez süresi değişmez.
- Örnek projenin kod puanları sınırlı statik sözdizimi göstergeleridir; genel C++
  erişilebilirlik/veri akışı kanıtı değildir. Davranış puanları sonlu benzetim
  senaryolarıyla ölçülür; her olası zamanlama ve kötü niyetli programa karşı tam kanıt sayılmaz.

## Süre, kayıt ve teslim güvenilirliği

- Süre kuralları yalnız gerçek sınavlarda geçerlidir; açık `config.projectMode: "mock"`
  oturumları süresizdir. `untimed` değeri sunucudaki oturumdan türetilir; öğrencinin
  gönderdiği bayraklar veya sınavın adı/kodu süreyi kaldıramaz. Mevcut `deadlineAt` alanı
  MOCK'ta süre sınırı değil, eşzamanlı kayıt/yeniden açma ve puanlama kimliğinin parçasıdır.
- Gerçek sınavın öğrenci sayacı sunucunun `serverNow`/`deadlineAt` değerlerine ve tarayıcının monoton geçen süresine dayanır;
  bilgisayarın duvar saatini ileri/geri almak süreyi değiştirmez. Ağ gecikmesi nedeniyle gösterge sunucudan biraz geride kalabilir.
- Kimliği çerezle doğrulanan, önbelleğe alınmayan `/api/sinav/durum` beş saniyede bir, pencereye dönüşte ve bağlantı
  yeniden geldiğinde okunur. Yalnız giriş kimliği, sunucu zamanı, son süre, süresizlik bayrağı, teslim durumu ve kayıt/yeniden açma sürümleri
  döner; cevap/çözüm/puanlama ayrıntısı dönmez.
  Normal durum sorgusu editörü yeniden kurmaz, devreyi/kodu veya kaydedilmemiş cevapları değiştirmez.
- Süre bitimi `automatic`, öğrencinin onayladığı teslim `manual` olarak gönderilir. Otomatik teslimi yalnız sunucu,
  gerçek sınavın güncel son süresi gerçekten dolmuşsa kabul eder; MOCK için asla otomatik teslim geçişi yapmaz.
  Eski son süreyle yola çıkmış kayıt/teslim isteği uzatmayı geçersiz kılamaz;
  öğrenciye güncel durum döner, bekleyen çalışma korunur. Manuel teslim bu durumda yeniden onaylanır.
- Kayıt, durum ve teslim istekleri aynı anda çalışmaz; otomatik teslim denemeleri en sık beş saniye arayla yapılır.
  Yavaş bağlantıda bekleyen teslim/kayıt istekleri durum sorgularından önce işlenir; yeni sorgular kayıtları aç bırakamaz.
  Başarısız kayıt kirli değişiklikleri temizlemez; kayıt sürerken yapılan yeni düzenlemeler sonraki kayda kalır.
  Her kabul edilen kayıt sunucu sürümünü artırır. Zaman aşımına uğramış eski istek sonradan ulaşsa bile daha yeni
  kaydı ezemez; eski sürümlü istek güncel durumu alır ve istemci son çalışmasını sonraki kayıtta yeniden gönderir.
  Ağ isteği zaman aşımı 15 saniyedir. Uzun bağlantı kesintisinde son kayıt sunucuda kalır; henüz kaydedilmemiş çalışma
  yalnız açık tarayıcı belleğindedir, sekme kapatılırsa kurtarma garantisi yoktur.
- **90 saniyelik taşıma toleransı korunur:** gerçek son süreden sonraki ilk 90 saniyede ulaşan son çalışma teslimle
  kaydedilebilir; daha geç gelen değişiklikler alınmaz, son sunucu kaydı teslim edilir. Bu, ek çalışma süresi değildir.
- Öğretmenin teslimi öğrenci ekranına yansır. **+Time** ile geri açılan giriş için güncel kaydedilmiş çalışma yeniden
  yüklenir; yalnız aktif sınavdaki normal süre uzatması editörü değiştirmez. Teslim/uzatma/kayıt veritabanında aynı
  giriş satırı kilidiyle sıralanır. Puanlama yalnız başarılı teslim geçişi commit edildikten sonra kuyruğa alınır;
  eski bir derlemenin sonucu geri açılmış girişe yazılmaz.
- Teslim ve yeniden açma iki durum sorgusu arasında gerçekleşse de yeniden açma sürümü sayesinde güncel kayıt yüklenir.
  Bu sürümler mevcut JSON metadata alanında tutulur; eski kayıtlarda sıfır kabul edilir, veritabanı migration'ı gerekmez.
  Bekleyen manuel teslim onayı süre değişince geçersizleşir; öğrenci yeniden onaylar.

## Puanlayıcının sınırları ve dağılım adaleti

Devre, kod ve davranış puanları bağımsızdır; hedeflerin kimlikleri ve puanları değişmemiştir. Derlenmeyen kod
davranış puanı alamaz, geçerli devre/kod kısmi puanları korunur. Bu değişiklik eski notları kendiliğinden yeniden hesaplamaz.

Yalnız dört kod hedefi kurulu C++ sözdizimi ayrıştırıcısını kullanır:

| Proje / hedef | Desteklenen eşdeğer örnek |
|---|---|
| p02 `k-read` | `const int SENSOR_PIN = A0;` ve `analogRead(SENSOR_PIN)` (tek anlamlı sabit pin takma adı) |
| p07 `k-serial` | `Serial . begin(9600)` ve gerçek `Serial.print/println` çağrısı |
| p13 `volatile` | Kesme işleyicisinde artırılan/azaltılan ve ana kodda kullanılan `long volatile ticks` |
| p19 `pulsein` | `pulseIn((ECHO), HIGH, 30000)` (üç ayrı argüman) |

Bu kontroller `setup`/`loop`, doğrudan çağrılan tek anlamlı yardımcılar ve doğrudan kaydedilmiş kesme işleyicileriyle
sınırlıdır. Yorum/dize, çağrılmayan fonksiyon, basit yanlış dal, koşulsuz dönüş sonrası ve kapalı önişlemci bölgesi
kanıt sayılmaz. Gölgeleme, yinelenen bağlama ve belirsiz takma adlar reddedilir. Makro genişletme, aşırı yükleme,
fonksiyon işaretçileri, genel C++ erişilebilirlik/veri akışı çözümlemesi yapılmaz. Bilinmeyen önişlemci koşulları ve
desteklenmeyen kontrol akışı (`for`, `switch`, vb.) olumlu kanıt üretmez; geçerli fakat bu dar altkümenin dışındaki
çözümler öğretmen incelemesi gerektirebilir. Diğer hedeflerin metin/sabit duyarlı kuralları olduğu gibi kalır.

Proje atamasının **sayıca dengeli** olması, projelerin iş yükünün eşit olduğu anlamına gelmez. Zorluk ve süre adaleti
öğretmenin görev/rubrik incelemesi ve pilot çözüm süreleriyle doğrulanmalıdır; kaynak dosyası uzunluğundan zorluk puanı
türetilmez. Proje görevlerini değiştirmek, kimlikten çözümlenen tarihî sınavları da etkileyebilir.

## Sınav öncesi kontrol listesi

- [ ] Öğretmen 25 görev/rubriği ve pilot çözüm sürelerini inceleyip iş yükü adaletini onayladı.
- [ ] İzole testte Arduino CLI gerçekten kullanılabiliyor; testlerin atlanmadığı doğrulandı:
  `cd apps/web && rtk proxy pnpm exec vitest run src/lib/sinav src/app/api/sinav`.
  p01–p25 örnek çözümleri 100, boş başlangıçlar <30; dört eşdeğer varyant gerçek derleme/benzetimde 100.
- [ ] `rtk proxy pnpm exec tsc --noEmit`, bağımsız inceleme ve `rtk proxy pnpm exec next build` tamamlandı.
  `@ask/db` türleri değiştiyse önce depo kökünden
  `rtk proxy pnpm --filter @ask/db build` çalıştırılmalı; bu yalnız paketi derler, migration çalıştırmaz.
- [ ] İzole deneme girişinde düzenleme sürerken **+Time**, öğretmen teslimi, manuel teslim ve yeniden açma denendi;
  kaydedilmemiş çalışma normal sorguda korunuyor, yeniden açılış güncel kaydı kullanıyor.
- [ ] İleri/geri tarayıcı saati, başarısız durum/kayıt isteği ve yeniden bağlantı denendi; üst üste teslim yok.
- [ ] Sınav başlığı, gerçek tarih/süre, puan dağılımı ve derleme kapasitesi öğretmen tarafından doğrulandı.
  Gerçek sınavı açma/yayınlama ve üretim ayarlarını değiştirme ayrıca yetkilendirilmeli; bu kontrol listesi bunları yapmaz.
- [ ] Onaylı yayın sınav başlamadan önce yapıldı; öğrenci tarayıcıları güncel ekranı yeniden yükledi.
  Eski istemcinin sürümsüz kayıt/teslim istekleri yeni API tarafından reddedilir; aktif sınav sırasında habersiz yayın yapılmamalı.

## Yayın durumu (2026-11-11)

**Güncel uygulama:** `47238b0`; MOCK deployment'ı
`e6049eec-892f-4577-b86a-7cf955a16ab4` (`SUCCESS`).
372 test ve production build başarılı; iki canlı öğrenci kimliğinde aynı örnek soru doğrulandı.
Ayrıntılar: [MOCK.md](./MOCK.md).

### Önceki güvenilirlik yayını

Güvenilirlik düzeltmeleri `d5580e1` commit'inden canlıya alındı.
Railway deployment: `a7f9a032-9404-4064-af07-3d477af43533` (`SUCCESS`).
Canlıda altı HTTP kontrolü ve üç Chromium sayfa kontrolü başarılı; sınav/öğrenci kaydı oluşturulmadı.
Sınav öncesinde öğrenci tarayıcılarını yenileyin; eski açık ekranların kayıt/teslim istekleri yeni API ile uyumlu değil.
Doğrulanan hedef, yayın kaydı ve test ayrıntıları:
[YAYIN-DEVAM-NOTU.md](./YAYIN-DEVAM-NOTU.md).

## Durum (2026-11-09)

- Canlıda: öğrenci `/sinav`, öğretmen `/sinav/yonetim` (`admin@macademia.com.tr`). Varsayılan sınav yalnız proje (100 puan).
- Lovable portalı (muratarslan.site/nisantasi) yalnız bağlantı verir; ESOF 323 sayfasındaki "Online Exam" kartı canlı.
- Sınav kâğıdı PDF'i: kapaktaki Grade satırı bilerek boş (puan kalemle yazılır); panel ve CSV puanları gösterir.
  Devre resmini PDF'i indiren öğretmenin tarayıcısı çizer, sunucu resvg ile PNG'ye çevirir; PDF'i paneldeki düğmelerle alın.
- Ara sınav: 13 Kasım 2026 Cuma 12:00–13:30, C202. Başlıkta "Midterm" olsun, süre 90 dk.
- `DENEME` 2026-11-09 kapatıldı (15 giriş; 4 teslimli, 11 yarım kaldı, puanlanmadı).
- Yapılacak: asıl sınavı oluştur (başlıkta "Midterm", 90 dk), sınav günü açıp kodu tahtaya yaz. Sınavdan sonra admin parolasını değiştir.
- Yayın: `git archive HEAD` → geçici dizin → `railway up --service web --detach`; en yeni yayının tarihini doğrula
  (başarısız yükleme eski SUCCESS'i üstte bırakır). Yerel modül ya da react-dom/server değişikliğinden önce `npx next build`.
