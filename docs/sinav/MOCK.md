# Canlı MOCK sınavı

**Durum: açık.** 11 Kasım 2026 tarihinde oluşturuldu ve iki ayrı tarayıcı kimliğiyle doğrulandı.

| Alan | Değer |
| --- | --- |
| Giriş adresi | `https://robotix.macademia.com.tr/sinav` |
| Sınav adı | `MOCK` |
| Giriş kodu | `MOCK01` |
| Süre | Süresiz ("No time limit"). Eski 90 dakikalık kural kaldırıldı; kod değişikliği yerelde hazır, canlı dağıtım ve canlı doğrulama beklemede |
| İçerik | Tek örnek proje, 100 puan; çoktan seçmeli/tanım bölümü yok |
| Soru | `mock01` — Button-Controlled Status LED (Practice Only) |
| Oturum ID | `ed5053bd-8fb0-4319-82d3-8e114593e957` |
| Uygulama commit'i | `47238b081d82c0aae1c6c6bb8e60c4831c725bfa` |
| Railway deployment | `e6049eec-892f-4577-b86a-7cf955a16ab4` (`SUCCESS`) |
| Deployment oluşturulma zamanı | `2026-11-11T20:55:13.621Z` |
| Sınavın açıldığı kontrol zamanı | `2026-11-11T20:59:22.771Z` |

## Katılım ve gerçek sınavdan ayrım

- Kodu bilen herkes kendi öğrenci numarası ve ad-soyadıyla katılabilir; site hesabı/parola gerekmez.
- Her öğrenci aynı görevi ve aynı boş başlangıcı alır; cevaplar, süreler ve giriş belirteçleri ayrıdır.
- `mock01`, gerçek sınavın `p01`–`p25` havuzuna **dahil değildir**. Normal sınavlarda dağıtılmaz.
- Mod, başlıktan/koddan değil `config.projectMode: "mock"` değerinden belirlenir.
- Aynı öğrenci numarası için mevcut cihaz/devralma ve teslim kuralları korunur.
- Bir adet MOCK oturumu oluşturuldu; önceki sınavların durumları ve öğrenci girişleri değiştirilmedi.

## Doğrulama

- 372/372 test, dokuz dosya, sıfır atlanan test; gerçek Arduino derleme/benzetimleri dahil.
- MOCK referansı ve sabit takma adlı eşdeğeri 100 puan; boş başlangıçlar 30'un altında.
- Normal 25 proje havuzu, bağımsız öğrenci kayıtları, yönetici yetkisi ve tanım sorusu sızıntısının
  önlenmesi test edildi. Son TypeScript ve production build başarılı.
- Canlı tarayıcı kontrolü `2026-11-11T21:01:39.576040Z` tarihinde başladı:
  iki farklı öğrenci numarası aynı `mock01` görevini aldı; kod/devre başlangıçları aynı,
  giriş kimlikleri farklı; sayfa hatası yok.
- Kimliksiz durum API'si HTTP 401 ve `Cache-Control: no-store` döndürdü.
- Yalnız doğrulama için oluşturulan **iki QA girişi**, oturum/kimlik eşleşmeleri kontrol edilerek silindi.
  `2026-11-11T21:02:25.533Z` kontrolünde tek MOCK kaydı hâlâ açıktı. Gerçek katılımcı girişlerine dokunulmadı.

Yerel kanıtlar (geçici dosyalar):

- `/tmp/ask-mock-release.json`
- `/tmp/ask-mock-provision-result.json`
- `/tmp/ask-mock-live-results.json`
- `/tmp/ask-mock-live-verified.png`
- `/tmp/ask-mock-cleanup-smoke-result.json`

## İşletim notu

`d5580e1` gibi MOCK modunu tanımayan eski sürümleri bu oturum açıkken yeniden yayınlamayın:
eski atama kodu bu yapılandırmayı anlamaz. Sonraki yayınlarda MOCK desteğini ve gerçek
havuzdan ayrımı koruyun. Sınavı kapatma/katılımcıları sıfırlama bu çalışma kapsamında yapılmadı.
