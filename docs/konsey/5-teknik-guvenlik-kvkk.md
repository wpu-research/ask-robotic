# Ürün Konseyi 5: Teknik, Güvenlik ve KVKK Denetimi (satışa hazırlık)

Tarih: 2026-12-08. Kapsam: robotix.macademia.com.tr (apps/web, packages/db, Railway). Yöntem: yalnız kod incelemesi, `railway` CLI okuma, `tsc` ve `vitest`. Kod değiştirilmedi, canlıda deneme yapılmadı. Satır numaraları apps/web/src altındadır (aksi belirtilmedikçe).

## 0. Özet

Kod tabanının yetki modeli sağlam: tüm öğretmen API'leri `requireClassStaff/requireOrgStaff` kapısından geçiyor, öğrenci uçları kimliği yalnız oturumdan alıyor, parola scrypt, oturum jetonu SHA-256 özetli ve çerez httpOnly/secure/lax. Okula satışı engelleyenler teknik değil, **hukuki ve işletme** eksikleri (yer tutucu yasal metinler, VERBİS/VİS, çocuk verisinin yurt dışı yapay zekâ sağlayıcısına rızasız gitmesi, doğrulanamayan yedekleme) ve **okul ölçeğinde IP tabanlı hız sınırlarının sınıfı kilitlemesi**.

Kalite: `tsc --noEmit` kaynak kodunda hatasız (tek hata, eskimiş `.next/types/validator.ts` içinde silinmiş `muhendislik/drone/unite/[n]` sayfasına referans; üretilen dosya, `.next` temizlenince gider). Vitest: ikinci koşuda tüm testler geçti (6489); ilk koşudaki tek hata yük kaynaklı zaman aşımıydı (bölüm 4).

Sayım: Kritik 3, Yüksek 9, Orta 9, Düşük 5.

---

## 1. Okula satmadan önce ZORUNLU liste

1. [K1] Yasal metinleri gerçek şirket bilgileriyle doldur, hukukçuya onaylat, "TASLAK" bandını kaldır. (M, hukuk)
2. [K1] Okul için Veri İşleme Sözleşmesi (VİS) şablonu + okul tarafı aydınlatma/açık rıza metni hazırla; veri sorumlusu (okul) / veri işleyen (biz) ayrımını sözleşmeye bağla. (M, hukuk)
3. [K1] VERBİS yükümlülüğünü değerlendir ve gerekiyorsa kaydol (bölüm 3.4). (S-M)
4. [K2] Yapay zekâ koçunu okul hesaplarında varsayılan KAPALI yap (opt-in) ya da okul/veli açık rızasına bağla; kullanılan sağlayıcıları (NVIDIA yedeği dahil) aydınlatma metnine yaz; yurt dışı aktarım dayanağını (md. 9) netleştir. (M)
5. [K3/Y7] Postgres yedeğini doğrula ve bağımsız günlük `pg_dump` (şifreli, farklı bölgeye) kur; geri yükleme provası yap. (M)
6. [Y1/Y2] Hız sınırı: güvenilir IP kaynağı (en sağdaki / `x-real-ip`) + okul NAT'ı için IP sınırlarını gevşet (QR girişi 30/15 dk, Mac 40/dk, olaylar 120/dk). 500 öğrencili okulda sabah girişi bunlara takılır. (S)
7. [Y3] Öğretmen/okul oluşturmayı doğrulamaya bağla (admin onayı ya da e-posta doğrulaması); SMTP'yi aç ya da admin destekli kurtarma prosedürü yaz (bölüm 5). (M)
8. [Y9] Okul sözleşmesi sona erince / talep üzerine okul verisini topluca silme ve dışa aktarma aracı; saklama süreleri politikası. (M-L)
9. [Y8] Hata izleme (Sentry vb.) + `/api/health` içinde DB kontrolü + Railway healthcheck. (S)
10. [Y4] 16 yaş altı için gerçek veli onayı akışı (en az veli e-postasıyla onay) ve QR öğrenci hesapları için okulun yazılı rızasının kaydı. (M)

---

## 2. Bulgular

### KRİTİK

**K1. Yasal metinler canlıda taslak ve yer tutucu dolu; VERBİS/VİS yok**
- Kanıt: `app/yasal/metinler.ts:1-2,9-12` (`[ŞİRKET UNVANI]`, `[ADRES]`, `[MERSİS NO]`), `:66-69` (`[HUKUKÇU: KVKK md. 9 ...]`, `[YAPILACAK ...]`). `app/yasal/[slug]/page.tsx:22` her sayfada "TASLAK — bağlayıcı değildir" bandı. Repoda "VERBİS" ve veri işleme sözleşmesi geçen hiçbir dosya yok (yalnız eğitim içeriği).
- Etki: Okul, veri sorumlusu kimliği boş bir sağlayıcıyla sözleşme yapamaz. Aydınlatma metni kimlik bilgisi olmadan geçersiz; çocuk verisi işleyen bir üründe KVKK Kurulu için ilk bakılacak yer.
- Düzeltme: Metinleri tamamla; okul için ayrı "Veri İşleme Sözleşmesi", "Okul Aydınlatma Metni Şablonu" (okulun velilere vereceği), alt işleyen listesi (Railway, NVIDIA/Anthropic, ElevenLabs, iyzico) ve silme/iade süreçlerini ekle. Efor: M (ağırlık hukukçuda).

**K2. Çocuk verisi, rıza ve aydınlatma olmadan yurt dışı yapay zekâ sağlayıcısına gidiyor; üretimde belgelenmemiş NVIDIA yolu etkin**
- Kanıt: Okul ayarı varsayılanı `aiTutor: true` (`lib/org-settings.ts:12`); Mac rotasında hiçbir `consents` kontrolü yok (`app/api/tutor/route.ts:28-65`, kapı yalnız `tutorGate` → okul bayrağı + yetki). Aydınlatma metni "AI öğretmen için açık rıza" diyor (`metinler.ts:67`) ama kod bunu uygulamıyor. Railway `web` değişkenlerinde `ANTHROPIC_API_KEY` YOK, `NVIDIA_API_KEY` VAR; `lib/tutor/claude.ts:54` Anthropic anahtarı yoksa `integrate.api.nvidia.com` (NVIDIA ücretsiz API kataloğu, `lib/tutor/nvidia.ts:7`) çağırıyor, yani canlıda öğrenci mesajları (serbest metin, çocuğun kendi yazdığı) NVIDIA'ya gidiyor olabilir. Aydınlatma metni NVIDIA'yı anmıyor (yalnız Anthropic).
- Etki: Çocuk kişisel verisi + yurt dışı aktarım (md. 9, açık rıza ya da yeterli koruma/taahhüt) + aydınlatma eksikliği. Okul bunu öğrenirse sözleşme riski.
- Düzeltme: (a) Okul hesaplarında `aiTutor` varsayılan false; öğretmen açarken okul rızası onay kutusu ve kayıt (`consents.kind='ai_tutor'`, `grantedBy`). (b) Bireysel hesapta ilk kullanımda rıza/veli onayı. (c) Sağlayıcıyı sabitle (yalnız ticari API, veri eğitimde kullanılmaz sözleşmeli; ücretsiz/katalog NVIDIA uç noktası okul verisiyle kullanılmaz) ve metne yaz. (d) Mac girdisine kişisel veri uyarısı (zaten sistem isteminde var, `lib/tutor/prompt.ts:32`). Efor: M.

**K3. Yedekleme doğrulanamadı (tek kopya veri)**
- Kanıt: Postgres, Railway şablon imajı `postgres-ssl:18`, tek volume (`postgres-volume`, 247 MB/5 GB, bölge ams). `railway volume list` yedek zamanlaması göstermiyor; CLI'da yedek komutu yok. Repoda `pg_dump`/yedek betiği/belgesi yok (grep). `docker-entrypoint.sh` her dağıtımda migrasyon çalıştırıyor (geri alma planı yok).
- Etki: Volume bozulması ya da hatalı migrasyonla tüm okul verisi kaybolabilir; okul "yedek var mı" diye soracaktır. NOT: Railway volume yedeklerinin açık olup olmadığı yalnız panelden (Postgres > Volume > Backups) görülebilir; ben doğrulayamadım.
- Düzeltme: Paneli kontrol et ve günlük otomatik yedeği aç; ek olarak Railway cron/ayrı servis ile günlük `pg_dump` -> şifreli harici depolama (farklı sağlayıcı), 30 gün saklama, aylık geri yükleme provası; migrasyon öncesi anlık yedek. Efor: M.

### YÜKSEK

**Y1. Hız sınırı IP'si sahtelenebilir; oturum açma kaba kuvvetine açık; sınırlayıcı bellek sızdırır**
- Kanıt: `lib/auth/http.ts:24,27` `x-forwarded-for`'un İLK değerini alıyor. Giriş anahtarı `ip|login` (`app/api/auth/login/route.ts:10`, 5 deneme/15 dk). Proxy istemci başlığının önüne ekliyorsa saldırgan her denemede başlığı değiştirip limiti sıfırlar. `app/api/compile/route.ts:37-42` aynı sorunu bilip en sağdaki değeri kullanıyor; tutarsız. `lib/auth/rate-limit.ts:2-12` Map hiç temizlenmiyor (anahtar sayısı sınırsız: rastgele IP/e-posta ile bellek şişirme) ve yeniden dağıtımda sıfırlanır.
- Düzeltme: Tek `clientIp()` (Railway'in eklediği en sağdaki / `x-real-ip`), tüm rotalarda kullan. Giriş için ayrıca yalnız-hesap anahtarı (ör. 20/saat) ekle. Limiti DB/Redis'e taşı ya da Map'e boyut tavanı + süre temizliği koy. Efor: S-M. (Railway'in XFF davranışı doğrulanmalı; kod savunmasızca varsayıyor.)

**Y2. Okul ağında (NAT) IP bazlı limitler sınıfı kilitler**
- Kanıt: QR girişi IP başına 30/15 dk (`lib/auth/qr.ts:33,39`); Mac IP başına 40/dk (`app/api/tutor/route.ts:41`); olaylar IP başına 120/dk (`app/api/events/route.ts:24`); TTS 300/dk. Okuldaki tüm öğrenciler tek çıkış IP'sinden görünür.
- Etki: 500 öğrenci ders başında QR kartla girerken 31. girişten itibaren "Çok fazla deneme" alır; sınıf Mac'i kullanınca aynı. Satış demosunda ilk gün görülür.
- Düzeltme: IP sınırını (yalnız kaba kötüye kullanım için) 10x gevşet ve asıl sınırı kullanıcı başına tut; QR'da IP sınırı yerine kullanıcı sınırı yeterli (zaten 10/15 dk). Okul NAT'ı için admin allowlist. Efor: S.

**Y3. Doğrulanmamış e-posta ile serbest öğretmen/okul oluşturma**
- Kanıt: `lib/auth/service.ts:22` kayıtta `role: 'teacher'` serbest; `app/api/ogretmen/okul/route.ts:20` yalnız `loginMode==='email'` aranıyor; e-posta doğrulaması zorunlu değil (`app/api/auth/register/route.ts:18`, SMTP yoksa hiç gitmez). Başkasının e-postasıyla kayıt mümkün (e-posta sahipliği kanıtlanmıyor).
- Etki: Kimse "okul" açıp öğrenci hesapları/QR kartları üretebilir (sahte kurum, spam, e-posta işgali). Doğrudan veri sızıntısı yok (başka okulun verisine erişemez), ama kurumsal güveni zedeler.
- Düzeltme: Okul oluşturmayı admin onayına ya da doğrulanmış e-postaya bağla; satılan okulları yalnız sizin açmanız (admin) en güvenlisi. Efor: S-M.

**Y4. 16 yaş altı "veli onayı" yalnız kendi beyanlı kutu; QR öğrencilerde onay kaydı yok**
- Kanıt: `lib/auth/service.ts:30-33` kutu işaretlenince geçer; `:65` otomatik `veli_acik_riza granted:true` (onaylayanı doğrulayan bir şey yok, `grantedBy` boş). Öğretmenin açtığı QR öğrenci hesapları (`lib/classroom.ts:177`) için hiç `consents` satırı yok. Eşik 16 (yaş 13 değil); KVKK'da çocuk için yasal temsilci rızası pratikte 18 altı için istenir.
- Düzeltme: Okul hesaplarında rıza okulun yazılı beyanına dayanır: `consents` satırı + okul VİS'e atıf; bireysel <18 için veli e-postasına onay bağlantısı (SMTP gerekir) ya da öğretmen/veli bağlama. Efor: M.

**Y5. AI koç güvenliği: moderasyon, kriz tespiti ve bildirim yok**
- Kanıt: Güvenlik kuralları yalnız sistem isteminde (`lib/tutor/prompt.ts:31-33`: tehlikeli konu, kişisel bilgi, üzgün öğrenci). Girdi/çıktı filtresi, kendine zarar/istismar tespiti ve öğretmene uyarı yok; yalnız `flag` ('refusal' vb.) tutuluyor (`app/api/tutor/route.ts:130-140`). Konuşma kayıtları öğretmene açık (`lib/class-insights.ts:236`) ama bildirim üretmiyor. Girişsiz (anonim) çocuklar da kullanabiliyor.
- Düzeltme: Ucuz anahtar kelime/sınıflandırıcı ile kriz sinyali -> sabit güvenli yanıt (yardım hattı + güvendiğin yetişkin) ve öğretmen panosunda işaret; kişisel veri maskeleme (telefon/TC/adres desenleri) sunucu tarafında; okul için "AI sohbetleri öğretmene görünür" bilgilendirmesi. Prompt-injection için çıktı denetimi (cevap verme kuralı zaten var). Efor: M.

**Y6. Mac/TTS maliyet kontrolü sahtelenebilir ve yeniden başlatmada sıfırlanır**
- Kanıt: Misafir kotası cihaz kimliği (istemci üretimi, `request.ts:8`) + sahtelenebilir XFF IP'sine bağlı; sayaç bellek içi (`lib/tutor/limits.ts:15`, yeniden dağıtımda sıfırlanır; giriş yapmış kullanıcıda DB tabanı var, misafirde yok). Varsayılan model `claude-opus-5-5` (`lib/tutor/claude.ts:9`), en pahalı seçenek; site genelinde günlük tavan yalnız TTS'de var (`tts-site`), Mac'te yok.
- Düzeltme: Mac için site geneli günlük bütçe tavanı (token/TL) + uyarı; misafirleri kapat ya da IP sınırını Y1'deki güvenilir IP ile uygula; kota sayaçlarını DB'ye al; okul trafiğinde ucuz model (Haiku/Sonnet) varsayılanı. Efor: S-M.

**Y7. Hata izleme ve sağlık kontrolü yok**
- Kanıt: Sentry/instrumentation/pino yok (grep); hatalar `console.error` ile Railway loguna gidiyor. `app/api/health/route.ts` yalnız `{ok:true}` döner, DB'ye bakmaz; Railway'de `healthcheckPath` ayarlı görünmüyor. 5xx yakalayıcı yerine çoğu rota `catch { 503 }` ile hatayı yutuyor (`events`, `okul-teklif`, `kariyer-anketi`).
- Düzeltme: Sentry (PII kapalı, çocuk verisi göndermeden), `/api/health` DB `select 1`, Railway healthcheck + uyarı, yapılandırılmış log. Efor: S.

**Y8. Güvenlik başlıkları yok**
- Kanıt: `next.config.ts` ve kaynakta CSP, HSTS, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy yok (grep sonuç boş).
- Etki: Tıklama hırsızlığı (clickjacking), çocuk platformunda XSS'in sonuçlarını büyütür. Mevcut `dangerouslySetInnerHTML` kullanımları depo içeriği/QR SVG (kullanıcı girdisi değil), şu an somut XSS bulunmadı.
- Düzeltme: `headers()` ile CSP (report-only başlat), HSTS, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`. Efor: S.

**Y9. Saklama/silme/dışa aktarma boşlukları (okul gereksinimi)**
- Kanıt: Saklama süresi/temizleme işi yok (grep: retention yok); `tutor_messages`, `events`, `learning_events` süresiz. Öğretmen/okul bir öğrenci hesabını ya da tüm okulu silemiyor (öğretmen kodunda silme işlevi yok; yalnız öğrenci kendi hesabını silebilir, `app/api/hesap/route.ts`; QR ile giren küçük çocuk "HESABIMI SİL" yazarak silebilir, parola/yeniden kimlik doğrulaması yok). `lib/account-data.ts:84-86` ödemeleri de cascade siliyor (VUK saklama ile çelişir, dosyada not var). Dışa aktarma sınav denemeleri, tasarım/beceri koşuları, kariyer anketi ve sınıf verisini kapsamıyor (`account-data.ts:15-43`).
- Düzeltme: Saklama politikası (ör. AI sohbet 1 yıl, olay günlüğü 90 gün) + günlük temizlik işi; okul yöneticisi için "sınıfı/öğrenciyi sil", "okulu kapat ve sil", "okul verisini dışa aktar"; ödemeleri anonimleştir; dışa aktarmayı tamamla. Efor: M-L.

### ORTA

**O1. Öğretmen, okuldaki TÜM sınıfları görür (sınıf bazlı atama yok).** `lib/class-access.ts:36-44`: yetki kurum rolüne bakıyor. Başka okulun sınıfı görülemez (doğrulandı); aynı okulda her öğretmen her sınıfı ve AI sohbet kayıtlarını görür. Okul bunu bilmeli; istenirse `class_staff` ataması. Efor: M.

**O2. Sınav girişi hız sınırı yalnız öğrenci numarasına bağlı** (`app/api/sinav/route.ts:18`). 6 karakterli sınav kodunu tahmin için numara döndürerek sınırsız deneme; ayrıca başkasının numarasıyla kilitleme. IP + kod başına sınır ekle. S.

**O3. Ölçek: tek örnek, bellek içi durum, küçük havuzlar.** Hız sınırı, Mac kotası, TTS önbelleği bellekte (`rate-limit.ts:1`, "tek sunucu örneği" yorumu); ikinci kopyaya çıkılırsa bozulur. DB bağlantı havuzu varsayılan (`postgres(url)` = 10, `packages/db/src/index.ts:15`); Next 500 eşzamanlı öğrenci için yeterli olabilir ama sınama yok. Derleme servisi varsayılan 2 eşzamanlı + 10 kuyruk (`lib/compile/compile.ts:26-27`), 60 sn zaman aşımı: sınıf aynı anda derleyince "sıra dolu 503". Yük testi (k6) + havuz/`COMPILE_MAX_*` ayarı + Postgres/web kaynak boyutu gerekir. M.

**O4. Derleme servisi anonim ve web süreciyle aynı konteynerde.** Savunma iyi (izin listeli başlıklar, `asm` yasak, gizli env aktarılmıyor `compile.ts:115-118`, `node` kullanıcısı), ama kullanıcı kodunu gcc ile derleme kalan risk yüzeyi. Ayrı servis/ağsız izole konteyner önerilir. M.

**O5. Hesap silmede kimlik yeniden doğrulaması yok** (`app/api/hesap/route.ts`): çalınmış oturum hesabı siler. Parolalı hesapta parola iste. S.

**O6. Oturum: sabit 30 gün, aktif oturum listesi/çıkış yok** (`lib/auth/session.ts:5`). Okul bilgisayarında paylaşılan cihaz için kısa ömür (ör. QR öğrenciler için 8-12 saat) ve "tüm oturumları kapat" düğmesi. S.

**O7. Kayıtta e-posta numaralandırma:** 409 "Bu e-posta zaten kayıtlı" (`auth/register/route.ts`). Düşük etki ama doğrulama akışı gelince nötr yanıta çevir. S.

**O8. Sınıf katılım kodu tek başına yetki (6 karakter), kullanıcı başına 10/dk** (`app/api/sinif/katil/route.ts:14`). Kod tahtada görünür; ayrılmış öğrenci/yabancı katılabilir, öğretmen onayı yok. Katılımı öğretmen onayına bağlama seçeneği. S-M.

**O9. Rıza/olay verisi:** anonim olay günlüğü kullanıcı kimliğiyle eşleşebiliyor (`events/route.ts:28`); `DELETE /api/events` yalnız cihaz kimliğini bilen herkesin silmesine izin veriyor (kimlik rastgele ve gizli olduğundan düşük). Okul modunda olay toplamayı varsayılan kapat. S.

### DÜŞÜK

- D1. Parola scrypt N=16384 (OWASP alt sınırı); N=2^17 ya da argon2id düşünülebilir. `lib/auth/password.ts:3`.
- D2. QR gizli kodu 60 bit, SHA-256 (tuzsuz, kullanıcı başına sınır var); kabul edilebilir, kart kaybında yenileme var (`classroom.ts:187`).
- D3. `ipOf` fonksiyonu 8 yerde kopyalanmış (tutor, tts, events, tasarim...); Y1 ile tek yere topla.
- D4. `/api/health` herkese açık, yalnız ok; sürüm/ortam sızdırmıyor (iyi).
- D5. Bilinen eksiklik: sandbox'a karşı doğrulanmamış iyzico akışı (`odeme/iyzico/callback/route.ts:9` notu). Ödeme canlıda kapalı (`PAYMENTS_PROVIDER` ayarlı değil), sahte ödeme sağlayıcısı üretimde varsayılan kapalı (`lib/payments/index.ts:12-20`): iyi.

---

## 3. KVKK

### 3.1 Aydınlatma ve açık rıza
- Aydınlatma taslak ve eksik (K1). "Açık rıza gereken işlemler (16 yaş altı, AI öğretmen)" yazıyor; kodda AI rızası yok (K2), veli onayı doğrulanmıyor (Y4).
- Çerez/yerel depolama rıza kipi var (`lib/consent.ts`): olay günlüğü için `local/sync/denied`; iyi bir başlangıç. Sağlayıcılar (ElevenLabs TTS: metin gönderiliyor, `TTS_PROVIDER` ayarlı) aydınlatmada yok.

### 3.2 Saklama/silme/dışa aktarma
- Var: "Verilerimi indir" (`api/hesap/veri`) ve hesap silme (`api/hesap`), FK cascade; parola/QR özeti dışarı verilmiyor (iyi).
- Eksik: Y9 maddeleri (saklama süreleri, okul toplu silme, ödeme kaydı, eksik dışa aktarma kapsamı).

### 3.3 Yurt dışı aktarım
- Railway: Postgres bölgesi ams (Amsterdam, AB, yurt dışı). Web servisi aynı proje, yurt dışı varsayılır. Anthropic (ABD) ve canlıda NVIDIA (ABD) ve ElevenLabs (TTS) yurt dışıdır.
- KVKK md. 9 (2024 değişikliği sonrası): yeterlilik kararı yoksa uygun güvence (standart sözleşme, taahhütname, BCR) ve Kurum'a bildirim; açık rıza yalnız arızi aktarımda. Düzenli, sürekli aktarım için standart sözleşme imzalanıp 5 iş günü içinde Kurum'a bildirilmeli. Hukukçu ile netleştirilecek; metindeki yer tutucu bunu zaten işaretliyor.
- Öneri: Çocuk verisini AI sağlayıcıya göndermeden önce kişisel veri maskeleme; sağlayıcıyla veri işleme ve eğitimde kullanmama taahhüdü (Anthropic ticari API varsayılanı bu yönde, NVIDIA/ElevenLabs şartları kontrol edilmeli).

### 3.4 VERBİS
- Kurulumda yıllık çalışan sayısı ve mali tutar eşikleri ile "ana faaliyet konusu özel nitelikli veri işleme" ölçütlerine bakılır. Çocuk verisi özel nitelikli değildir (sağlık/biyometri yok); küçük şirket eşiğin altındaysa sicile kayıt zorunluluğu olmayabilir. Ancak eşik tutarlı olmasa bile okul tarafı (veri sorumlusu) büyük kurum ise kendi VERBİS'ine bizi veri işleyen/alıcı grubu olarak işler. Muhasebeci/hukukçu eşik kontrolü yapsın; sonucu yazılı kayda geç.

### 3.5 Okulla veri işleme sözleşmesi
- Zorunlu: metin zaten "okul hesaplarında veri sorumlusu okul, biz veri işleyeniz" diyor (`metinler.ts:61`). Bu rolü sözleşmeyle bağlamak gerekir: işleme amacı/süresi, alt işleyenler, güvenlik tedbirleri, ihlal bildirimi (72 saat), silme/iade, denetim hakkı. Şablon yok (K1).

---

## 4. Kalite (testler)

- `npx tsc --noEmit`: 1 hata, `.next/types/validator.ts(368,39)` silinmiş `src/app/muhendislik/drone/unite/[n]/page.js`'e referans (üretilmiş, eskimiş dosya; kaynak kodunda tip hatası yok). Çözüm: `.next` klasörünü temizle ya da `next build` çalıştır. Bu bir yeniden yönlendirmeye çevrilen eski sayfadır (`next.config.ts:12-14`).
- `npx vitest run`: 324 test dosyasının 322'si geçti, 1 atlandı, 1 başarısız; 6466 test geçti, 377 atlandı (süre 429 sn). Başarısız dosya `src/lib/auth/email-tokens.test.ts`: `Hook timed out in 10000ms` (PGlite başlatma kancası zaman aşımı, test mantığı hatası değil; aynı anda iki vitest çalıştığı için makine yüklüydü, büyük olasılıkla kararsız/yük kaynaklı). Tek başına yeniden çalıştırılıp kancanın zaman aşımı artırılmalı. Başka kırık test yok. Yalnız çalışan ikinci bir tam koşuda (makine boştayken) 323 dosya geçti, 1 atlandı, 0 başarısız (6489 test geçti, 354 atlandı): ilk koşudaki hata kararsız/yük kaynaklıydı. 377 atlanan testin (çoğu veritabanı gerektiren) CI'da çalıştığından emin olunmalı.

## 5. SMTP kapalı: okul için etkisi

Kod: `lib/mail/config.ts:3-4` SMTP değişkenlerinden biri eksikse e-posta özellikleri tamamen kapalı; `app/api/auth/forgot/route.ts:14` kapalıyken 404. Railway'de SMTP_* ve APP_URL değişkenleri yok (doğrulandı).

Etkiler:
- **QR kartlı öğrenciler (okulun asıl kitlesi): etkilenmez.** Parolaları yok; kart kaybında öğretmen yeni kart üretir (`classroom.ts:187`). Bu iyi bir tasarım.
- **Öğretmen/okul yöneticisi (e-posta+parola): parolayı unutursa kurtarma yok.** Tek yol sizin admin paneliniz (`/api/admin/parola`). Okul sahibi kilitlenirse tüm sınıf yönetimi (kart yenileme, ödev, rapor) durur. Her destek talebi sizin elinizle çözülür; kimlik doğrulama yöntemi yok (kim olduğunu nasıl bilirsiniz?).
- Doğrulanmamış e-posta (Y3): öğretmen e-postası yanlış yazılırsa fark edilmez; başkası o e-postayla kayıt olabilir.
- Veli bildirimi/onayı, aile planı davetleri, ders/ödev e-postaları ve okul teklif bildirimi (`LEAD_NOTIFY_TO`) çalışmaz; teklif formundan gelen müşteriler yalnız admin panelinde görünür, anlık bildirim yok (kaçırma riski).
- Öneri: Satıştan önce transactional e-posta sağlayıcısı (Resend/Brevo/Amazon SES AB bölgesi) aç, SPF/DKIM/DMARC ayarla; en azından okul açılışında admin tarafından öğretmene tek kullanımlık "ilk parola belirleme" bağlantısı ve belgelenmiş admin kurtarma prosedürü (kimlik doğrulama adımlı) hazırla. Efor: S (SMTP) + S (prosedür).

---

## 6. Yetki doğrulaması özeti (kod incelemesi, canlı deneme yok)

| Konu | Sonuç | Kanıt |
|---|---|---|
| Öğretmen başka OKULUN sınıfını görebilir mi | Hayır | `lib/class-access.ts:33-44`, tüm `api/ogretmen/*` rotaları `requireClassStaff/requireOrgStaff` kullanıyor |
| Öğretmen aynı okulun başka sınıfını görebilir mi | Evet (tasarım gereği, O1) | aynı dosya, rol kurum düzeyinde |
| Öğrenci başka öğrencinin verisini çekebilir mi | Hayır | `api/me/*`, `learning/*`, `progress`, `hesap/veri` kimliği yalnız oturumdan alıyor; `beceri` GET'te başkasının `userId`'si ayıklanıyor |
| Ödev silme başka sınıfa taşabilir mi | Hayır | `lib/classroom.ts:275-278` `classId` ile birlikte siliyor |
| Kart yenileme başka sınıfın öğrencisine uygulanır mı | Hayır | `classroom.ts:187-191` öğrenci sınıf üyeliği doğrulanıyor |
| Admin uçları | Yalnız `role='admin'` | `lib/auth/admin.ts`, `api/admin/*`, `api/sinav/yonetim/*` `requireAdmin` |
| CSRF | Kabul edilebilir | SameSite=lax + zorunlu `application/json` (`lib/auth/http.ts:30-33`); iyzico geri dönüşü token+sunucu doğrulaması |
| Gizli anahtarlar | Depoda yok; ortamdan | Railway değişkenleri; derleyici alt sürecine env aktarılmıyor |
| Girdi doğrulama | Genel olarak iyi | zod şemaları, gövde boyutu sınırları, `isUuid` |
| XSS | Somut bulgu yok | `dangerouslySetInnerHTML` yalnız depo içeriği/QR SVG; CSP yok (Y8) |

---

## 7. Yapılanlar ve sınırlar

- İncelenen: kimlik doğrulama (`lib/auth/*`), sınıf yetkisi, 64 API rotasının kimlik/yetki kapıları (örneklem derinlemesine), Mac/TTS/derleme rotaları, hesap verisi, yasal metinler, şema (consents/tutor_messages), Railway durumu (değişken ADLARI; değerler okunmadı).
- Yapılmayanlar: canlı saldırı/yük testi, Railway panelindeki yedek ayarı (CLI'dan görülemedi), web servisi bölgesi/replika sayısı (CLI çıktısında yok), iyzico sandbox testi, sınav modülü (üzerinde kaydedilmemiş değişiklikler var; yalnız kapı yapısı okundu).
