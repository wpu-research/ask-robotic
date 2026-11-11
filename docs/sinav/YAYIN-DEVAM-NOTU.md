# Sınav güvenilirliği — yayın devam notu

Kaydedildi: **11 Kasım 2026, 18:04 (Asia/Nicosia, UTC+02:00)**.

## Kesin durum

- Kullanıcı canlıya almayı onayladı; ardından yeni oturum açmadan önce mevcut durumun kaydedilmesini istedi.
- **Yeni sürüm henüz canlıya yüklenmedi. `railway up` çalıştırılmadı.**
- Uygulama değişiklikleri `main` üzerinde commit edildi:
  **`d5580e154330004756cbfdf8a3145616d43b6eea`**
  (`fix(sinav): harden exam timing, submissions and grading`).
- Bu not yazılmadan önce çalışma ağacı temizdi. Git push yapılmadı.
- Hazır yayın paketi yalnız bu commit'in `git archive` çıktısıdır:
  `/tmp/ask-robotic-release-d5580e1-fvpijxvi`.
- Paket bilgisi: `/tmp/ask-robotic-release-d5580e1.json`.
- Bu notun commit'i uygulama sürümünü değiştirmez. Yayın için yukarıdaki sabit uygulama commit'ini kullanın;
  yeni belge commit'ini yanlışlıkla test edilen uygulama commit'i diye raporlamayın.

## Tamamlanan çalışma ve doğrulamalar

Kapsam ve işletim ayrıntıları: `docs/sinav/README.md`.
Onaylı teknik plan: `docs/sinav/tech-spec-vize-sinavi-guvenilirligi.md` (done).

- Sunucu saatine dayalı monoton sayaç, kimlik doğrulamalı `/api/sinav/durum`.
- Süre uzatma, teslim ve yeniden açma yarışları; kaydedilmemiş çalışmanın korunması.
- Manuel/otomatik teslim ayrımı, kayıt sürümü karşılaştırması ve eski kayıtların yeni çalışmayı ezmesinin önlenmesi.
- Yavaş bağlantıda kayıt/teslim önceliği ve eski puanlama sonuçlarına karşı koruma.
- p02, p07, p13 ve p19 için sınırlı, eşdeğer C++ çözümlerini kabul eden kontroller.
- 25 görev, hedef kimlikleri, puanları, proje dağıtımı ve 90 saniyelik taşıma toleransı korunuyor.
- Yeni veritabanı migration'ı yok; sürümler mevcut JSON metadata alanlarında.

Önceki uygulama oturumunda tamamlandı:

- **311 test başarılı, 7 dosya, atlanan test yok.**
- Gerçek Arduino derleme/benzetiminde 25 referans çözümün tamamı 100 puan;
  altı eşdeğer varyant 100, 25 başlangıç çözümünün tamamı 30'un altında.
- TypeScript kontrolü ve production Next.js build başarılı.
- Üç bağımsız inceleme; somut bulgular düzeltildi ve tekrar kontrol edildi.
- İzole Chromium testlerinde 10 senaryo başarılı, sayfa hatası yok.
- Test sunucusu (`localhost:3217`) durduruldu; tarayıcı senaryoları gerçek öğrenci/veritabanı kullanmadı.

Yerel test kanıtları (yeni oturum aynı makinedeyse kullanılabilir; `/tmp` kalıcılığı garanti değildir):

- `/tmp/ask-sinav-browser-check.py`
- `/tmp/ask-sinav-browser-results.json`
- `/tmp/ask-sinav-browser-verified.png`

## Doğrulanan Railway hedefi

| Alan | Değer |
| --- | --- |
| Proje | `ask-robotic` |
| Proje ID | `f25688d1-9460-4d1b-bc8c-77a1b7eadedf` |
| Ortam | `production` |
| Ortam ID | `86952f8d-a72f-469f-8ab5-e758f8373190` |
| Servis | `web` |
| Servis ID | `9b792ec3-96a9-405e-a36e-5441cbc9ead3` |
| Alan adı | `robotix.macademia.com.tr` |
| Son görülen canlı deployment | `006c3ab7-f5fc-4d9f-be60-32a6e0669a8e` |
| Bu eski deployment'ın oluşturulma zamanı | `2026-11-09T18:30:25.559Z` |
| Son görülen durum | `SUCCESS`, instance `RUNNING` |

CLI sürümü: `5.57.2`. Hedef, `railway status --json` ile alan adı dahil doğrulandı.
Yerel arşivden açık proje/ortam/servis parametreleriyle yayın destekleniyor.
Git push gerekli değil.

### Yayın öncesi salt okunur kontrol

**2026-11-11T16:02:28.970Z** tarihinde Railway `web` konteynerinden,
PostgreSQL **read-only transaction** içinde yalnız toplu sayılar okundu:

```json
{
  "open_sessions": "0",
  "unsubmitted_in_open_sessions": "0",
  "grading_attempts": "0"
}
```

Kişisel veri veya bağlantı sırrı yazdırılmadı; sınav/veri değiştirilmedi.
Bu sonuç yalnız belirtilen an için geçerlidir; **yayına devam etmeden önce yeniden kontrol edin**.
Kontrol için kullanılan sorgu:

```sql
BEGIN READ ONLY;
SELECT
  now() AS checked_at,
  (SELECT count(*) FROM exam_sessions WHERE status = 'open') AS open_sessions,
  (
    SELECT count(*)
    FROM exam_attempts a
    JOIN exam_sessions s ON s.id = a.session_id
    WHERE s.status = 'open' AND a.submitted_at IS NULL
  ) AS unsubmitted_in_open_sessions,
  (SELECT count(*) FROM exam_attempts WHERE grade_status = 'grading') AS grading_attempts;
COMMIT;
```

Konteynerde PostgreSQL istemcisi:
`require('/app/deploy-db/node_modules/postgres')`.
Bağlantı bilgisini konteynerin `process.env.DATABASE_URL` değerinden kullanın; yazdırmayın.

## Yeni oturumda sıradaki adımlar

1. Depodaki `AGENTS.md` ve `/home/wpu/.codex/RTK.md` talimatlarını okuyun.
   Kabuk komutlarını `rtk` ile çalıştırın.
2. Git durumunu ve Railway hedefini yeniden doğrulayın. Açık sınav/puanlama kontrolünü yenileyin.
   Aktif sınava habersiz yayın yapmayın.
3. Yukarıdaki `/tmp` arşivi hâlâ mevcutsa kullanın; yoksa
   **`d5580e154330004756cbfdf8a3145616d43b6eea`** commit'inden temiz arşiv oluşturun.
4. Arşiv dizininde aşağıdaki yayını başlatın:

   ```bash
   rtk proxy railway up \
     --project f25688d1-9460-4d1b-bc8c-77a1b7eadedf \
     --environment 86952f8d-a72f-469f-8ab5-e758f8373190 \
     --service 9b792ec3-96a9-405e-a36e-5441cbc9ead3 \
     --detach \
     --message "d5580e1: harden exam timing, submissions and grading"
   ```

5. **Yeni deployment ID ve oluşturulma zamanını kaydedin.**
   `railway deployment list --json` ve o ID'nin sınırlı build/runtime loglarıyla tamamlanmasını izleyin.
   Eski `SUCCESS` kaydını yeni yayın başarılı sanmayın.
6. Yeni deployment başarılı olduktan sonra canlıda salt okunur doğrulama yapın:
   - `/api/health`: HTTP 200, `{"ok":true}`.
   - `/sinav`: giriş ekranı açılmalı.
   - `/sinav/yonetim` ve `/sinav/yonetim/projeler`: oturumsuz ziyaretçi yönetim içeriğini görememeli.
   - **Yeni `/api/sinav/durum`: sınav çerezi olmadan HTTP 401 ve `Cache-Control: no-store`.**
     Bu, öğrenci girişi oluşturmadan yeni rotanın yayında olduğunu sınar.
   - Yeni deployment'ın runtime loglarında başlangıç/istek hatalarını kontrol edin.
7. Kullanıcıya yayın sonucunu, sürümü ve canlı sınav adresini bildirin.
   Öğrenci sayfalarının yenilenmesi gerektiğini hatırlatın.

## Sınırlar ve önemli uyumluluk notu

- **Eski açık öğrenci sayfaları yeni API'ye kaydedemez/teslim edemez.**
  Yeni API `expectedDeadlineAt`, `expectedWriteVersion` ve teslimde
  `mode: "manual" | "automatic"` bekler. Yayını sınav başlamadan tamamlayın,
  öğrenci tarayıcılarını güncel ekranla yeniden yükletin.
- Sınav açma/kapatma/oluşturma, toplu yeniden puanlama, öğrenci atamalarını veya üretim ayarlarını değiştirme yapmayın.
  Kullanıcının bu aşamadaki talebi yalnız uygulamayı yayınlamaktır.
- Docker giriş noktası mevcut idempotent migration/içerik hazırlığını çalıştırır; yeni migration eklenmedi.
  Yayın için bu davranışı değiştirmeyin.
- Projelerin zorluk/süre adaleti ve gerçek sınavın açılması öğretmen onayında kalan işlerdir.
- Ağ/sandbox engeli olursa yürürlükteki araç izin akışını kullanın; korumaları araçlarla aşmaya çalışmayın.
