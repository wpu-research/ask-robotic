# Yedekleme ve geri yükleme

Veri: Railway Postgres. Üyelik, ilerleme, okul teklifleri, sınav sonuçları burada; kayıp, tek başına en büyük risk.

## 1. Railway panelinde Backups kontrolü (ilk iş)

1. Railway > proje > **Postgres** servisi > **Backups** sekmesi.
2. Otomatik yedek açık mı (günlük/haftalık/aylık takvim)? Kapalıysa aç. Bu özellik plana bağlıdır; panelde görünmüyorsa planı kontrol et.
3. Son yedeğin tarihine bak; 24 saatten eskiyse sorun var.
4. Ayda bir **Restore** denemesi yap (aşağıda "yeni servise geri yükleme"); yedek, geri yüklenebildiği sürece yedektir.

Panel yedeği ile bu depodaki betik birbirinin yerine değil, tamamlayıcıdır: panel yedeği aynı hesaba bağlıdır, betik dosyayı senin elinde tutar.

## 2. Betikle yedek (`scripts/db-yedek.sh`)

`railway` CLI gerekmez; yalnız `pg_dump` (postgresql-client) ve `DATABASE_URL`.

```bash
# Railway > Postgres > Variables > DATABASE_PUBLIC_URL (dışarıdan erişim için; iç adres yerelden çözülmez)
export DATABASE_URL='postgresql://...'
scripts/db-yedek.sh                 # ./yedekler/db-YYYYMMDD-HHMMSS.sql.gz, son 14 tutulur
BACKUP_KEEP=30 scripts/db-yedek.sh /güvenli/klasör
```

- Çıktı: `db-<tarih>.sql.gz` (sıkıştırılmış düz SQL, sahiplik/yetki satırları yok). Dosya yalnız sahibine okunur (0600), klasör 0700.
- Yarım kalan ya da boş yedek bırakılmaz; yeni yedek doğrulanmadan eskiler silinmez.
- `yedekler/` klasörünü git'e koyma, makine dışına da kopyala (şifreli disk, ayrı bulut). Dosyada öğrenci/okul kişisel verisi var (KVKK): şifreli sakla.
- Otomasyon (cron, kendi makinen): `0 3 * * * DATABASE_URL=... /yol/scripts/db-yedek.sh /yol/yedekler`

## 3. Geri yükleme

Önce **asla canlı veritabanının üstüne doğrudan yükleme**; yeni bir veritabanında dene.

### Panel yedeğinden
Postgres > Backups > yedeği seç > **Restore** (yeni bir servis olarak). Uygulamanın `DATABASE_URL` değişkenini yeni servise çevirmeden önce tabloları kontrol et.

### Betik yedeğinden (`.sql.gz`)
```bash
# 1) Boş bir hedef veritabanı (Railway'de yeni Postgres servisi, ya da yerelde)
export HEDEF='postgresql://...'
# 2) Yükle (hata olursa dur)
gunzip -c yedekler/db-20261208-030000.sql.gz | psql -v ON_ERROR_STOP=1 "$HEDEF"
# 3) Doğrula
psql "$HEDEF" -c 'select count(*) from users;' -c 'select count(*) from school_leads;'
```
4. Uygulamanın `DATABASE_URL` değişkenini hedefe çevir ve yeniden başlat; `/api/health` `db: "up"` dönmeli.
5. Geri yükleme sonrası göçler yedeğin aldığı sürümde kalır; sonraki dağıtım eksik göçleri uygular (`docker-entrypoint.sh`).

## 4. Kontrol listesi
- [ ] Panelde otomatik yedek açık, son yedek 24 saatten yeni
- [ ] Betik haftalık çalışıyor, dosya makine dışına kopyalanıyor
- [ ] Son 90 gün içinde bir geri yükleme denendi (tarih: ____)
- [ ] `/api/health` bir dış izleyiciye bağlı (UptimeRobot vb.; 503 dönerse veritabanı düşmüştür)
