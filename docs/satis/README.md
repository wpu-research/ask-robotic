# Satış seti: MacademiaX okul programı

İç kullanım dizini. Dış belgeler (okula giden) numaralı dosyalardır; bu dosya yalnız ekip içindir, okula gönderilmez.
Kaynak plan: `docs/konsey/KONSEY-KARARI.md`, P2. İçerik koddan çıkarılmıştır (modüller `packages/db/src/content/`, dönem çekirdekleri `apps/web/src/lib/ders-planlari.ts`, kılavuz `apps/web/src/lib/ogretmen-kilavuz.ts`, BT `docs/okul-bt.md`).

| Dosya | Kime | Ne |
|---|---|---|
| `01-okul-tanitim-tek-sayfa.md` | Müdür, müdür yardımcısı | Tek sayfa tanıtım / broşür metni |
| `02-kademe-mufredat-ozeti.md` | Müdür, zümre, BT öğretmeni | 5 kademe için dönem çekirdeği ve zenginleştirme, MEB dili |
| `03-pilot-teklif-sablonu.md` | Karar verici | 8 haftalık pilot teklifi (okula özel doldurulur) |
| `04-pilot-sozlesme-iskeleti.md` | Okul + hukuk | Pilot sözleşmesi madde iskeleti (hukukçu yazacak) |
| `05-sss-itirazlar.md` | Müdür, öğretmen, veli | SSS ve itiraz yanıtları |
| `06-bt-ve-veri-guvenligi-ozeti.md` | BT sorumlusu | Ağ, cihaz, hesap, veri ve güvenlik özeti |
| `07-demo-senaryosu-15dk.md` | Satışı yapan kişi | 15 dakikalık demo akışı (iç kullanım) |

## Yer tutucu ve işaret sözlüğü

- `[FİYAT — Murat]`: Fiyat/ücret; hiçbir belgede rakam yoktur.
- `[HUKUK ONAYI BEKLİYOR]`: Hukuki, KVKK ya da sözleşme niteliğindeki her ifade; hukukçu onaylamadan okula gitmez.
- `[DOĞRULA]`: Koddan ya da belgeden doğrulanamayan, canlıda denenmesi ya da Murat'ın teyidi gereken iddia.
- `[OKUL ADI]`, `[TARİH]` vb.: okula özel doldurulacak alanlar. Pilot okul adı uydurulmamıştır.

## Bilerek yazılmayanlar

- Yapay zekâ asistanı (Mac) şu an kapalıdır; hiçbir belgede özellik olarak geçmez.
- E-posta gönderimi (SMTP) yoktur; parola kurtarma, veli bildirimi vb. vaat edilmemiştir.
- Fiyat, sözleşme hükmü, KVKK taahhüdü, referans okul, rakamsal başarı iddiası yoktur.
- "MEB onaylı" denmez; "ilgili kazanımlarla ilişkilendirilmiş" denir.

## Pilot öncesi kapanması gereken iç riskler (belgelerdeki işaretlerin kaynağı)

1. Yasal metinler (`apps/web/src/app/yasal/metinler.ts`) taslak; unvan/MERSİS/adres, aydınlatma, VİS, VERBİS değerlendirmesi hukukçuda.
2. Yedek: Railway panelinde Backups açık mı doğrulanmadı; `scripts/db-yedek.sh` betiği var (`docs/yedekleme.md`).
3. Arduino derlemesi sunucuda (`/api/compile`, varsayılan 2 eşzamanlı + 10 kuyruk); 30 kişilik sınıf için yük testi yapılmadı.
4. Okul ağında gerçek QR giriş denemesi (30+ öğrenci) pilot öncesi BT ile 30 dk test edilmeli.
5. Tablette Drone Lab dokunmatik çubuklar gerçek cihazda denenmedi.
6. Öğretmen/okul hesabı açılışı admin eliyle yapılmalı (e-posta doğrulaması SMTP'ye bağlı, SMTP yok).
