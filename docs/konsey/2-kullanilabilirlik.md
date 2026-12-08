# Konsey 2 — Kullanılabilirlik (UX) raporu

Tarih: 2026-12-08 · Site: https://robotix.macademia.com.tr (canlı) · Yöntem: Playwright (Chromium, 1280x900 ve 390x844), axe-core 4.14 (wcag2a/aa + best-practice), 721 site içi URL taraması, klavye Tab turu, kaba LCP.
Ekran görüntüleri: `/tmp/claude-1000/-home-wpu-Desktop-Urunler-ask-robotic/0408158d-34b9-4cba-9d4e-b76282042c53/scratchpad/konsey-ux/` (aşağıda `SS/` ile kısaltıldı).
Hesap açılmadı, form gönderilmedi. Not: tek oturum, temiz tarayıcı (yeni ziyaretçi) gözüyle; gerçek çocuk/öğretmenle test yerine uzman gezintisidir.

## Özet

Genel olarak sağlam: 721 URL'de kırık bağlantı yok, yatay taşma yok (9 sayfa x 2 genişlik), ana sayfa LCP ~0,85 sn (soğuk ilk yükleme 4,2 sn), konsol hatası yok, klavye odak halkası her yerde görünür, "İçeriğe geç" bağlantısı var. En büyük sorun ilk izlenim: **her sayfada ilk ziyarette çıkan "taslak" onam penceresi**, mobilde ekranın ~%70'ini kapatıyor.

---

## Bulgular (önem sırasıyla)

### B1. Onam penceresi ilk ekranı kapatıyor; çocuk için okunmaz; "taslak" yazısı görünüyor — YÜKSEK, efor M
- Sayfa: tüm sayfalar (ilk ziyaret). Kanıt: `SS/390-_.png`, `SS/390-_basla.png`, `SS/1280-_.png`, `SS/390-_muhendislik_drone_lab.png`.
- 390 px'te pencere hero başlığını ve /basla'da Mac sihirbazını örtüyor; ilk ekranda sayfa ne olduğu anlaşılmıyor. Başlık "Öğrenme verisi (taslak, pilot)" ve metin "Bu metin pilot için hazırlanmış bir taslaktır; hukuki KVKK aydınlatma metninin yerini tutmaz" satın alacak okul/veli gözünde güveni düşürür. 7-10 yaş çocuk için metin uzun ve "16 yaşından büyüğüm" kutusu çocuğu yanlış yönlendirir; "Kaydetme" düğmesi ana eylem gibi durmuyor, ana renkli düğme "Yalnız bu cihazda tut" (soluk/disabled görünümlü, onay kutusu işaretlenene dek).
- Düzeltme: küçük alt şerit (2 satır + "Ayrıntı" + "Tamam/Kaydetme"), içeriği örtmeyen; "taslak" ifadesini üretimde kaldır (hukuki metin hazır olunca); çocuk akışında (/basla çocuk yaşı) bu pencereyi ebeveyn adımına ertele.

### B2. Drone Lab "Uçuş" aşaması dokunmatik cihazda uçurulamıyor — YÜKSEK (mobil/tablet), efor M
- Sayfa: /muhendislik/drone/lab, aşama 6. Kanıt: `SS/390-lab-6-Uçuş.png`; kod: `components/drone/lab/lab-flight.tsx:54` (dokunmatikte "klavye ya da gamepad gerekir" uyarısı).
- Okul sınıfında tablet/telefon varsa aşama 6 tamamlanamaz; ilerleme "0/4" kalır. Düzeltme: ekranda sanal çubuk/düğmeler (sol: gaz/yaw, sağ: yön) ya da aşamayı dokunmatikte "izle" moduna çevirip ilerlemeyi saymak.
- Ek: aşama sekmeleri "Elektronik" ve "Ayar" kilitli geliyor ("Önce Mekanik..."), "Bloklar/Python/Uçuş" kilitsiz; tutarsız ama kasıtlı olabilir. Kilitli sekmede neden kilitli olduğu hem görünür olsun (şu an görünüyor, iyi).

### B3. Anonim "Bugün çalış" yaşa uygun değil — ORTA, efor S
- Sayfa: /bugun (temiz tarayıcı). Kanıt: `SS/1280-_bugun.png`.
- "0 / 18 tamamlandı"; "Sıradaki ünite: Bir dil modelinin metni parçalara bölüp sayımlara bakarak..." (ileri düzey). Sihirbazı geçmemiş ya da 7-10 yaş çocuğa ilk gösterilen şey bu. Düzeltme: profil yoksa "/basla" CTA'sı ya da yaş sor; yalnız yaşa uygun üniteyi öner.

### B4. "Taslak/Örnek" ve promosyon metinlerinin tutarsızlığı; mobilde taşan şerit — ORTA, efor S
- Sayfa: /ders/11 (misafir). Kanıt: `SS/390-basla-Okul-8.png`.
- Misafir şeridi "İlk 1000 kayda 6 ay Premium ücretsiz — kalan: 989" 390 px'te sağdan kesiliyor. Okul satış mesajıyla ("Okullar için", pilot) bireysel Premium kampanyası aynı ekranda karışık sinyal veriyor. Düzeltme: satır kaydır/kısalt; okul akışından gelen kullanıcıya promosyonu gizle.

### B5. Yazım hatası: "Sen en çok neyi merak ediyor?" — ORTA (görünürlük yüksek), efor S
- Sayfa: /basla (kendisi/okul yolu, ilgi adımı). Kanıt: `SS/1280-basla-Okul-3.png` (metin satırı); kaynak `apps/web/src/i18n/tr/onboarding.ts:22`. Doğrusu: "Sen en çok neyi merak ediyorsun?". Çocuğun gördüğü ilk sorulardan biri.

### B6. Gezinti kalabalığı ve çift adlandırma — ORTA, efor M
- "Eğitimler" menüsünde ~40 öğe, 5 sütun (`SS/1280-menu-egitimler.png`). Seviye sütunları (İlkokul/Ortaokul/Lise/İleri) bulmayı kolaylaştırıyor, ama: "Okullar için" (üst menü) ile "Okullar / Öğretmen" (menü) ve "Okullar için / Kurumlar için" (altbilgi) aynı sayfaya; "İletişim" ve "Size Ulaşalım" /okullar#teklif'e gidiyor, yani **veli "İletişim"e basınca okul teklif formuna düşüyor**; "Hakkımızda/Yöntemimiz" ayrı sayfa değil ana sayfa çapaları (`/#hakkimizda`). Ana düğme "Ücretsiz Seviye Tespit" iyi. Düzeltme: veli/okul için ayrı "İletişim"; menüyü seviye başına 4-5 öğeye indir; çocuk için "Bugün çalış/Panelim" gibi öğeleri ayrı "Hesabım" menüsüne al.
- Ayrıca: `/lig` ve `/ogretmen/sezonlar` /giris'e yönleniyor (tarama; giriş duvarı). Herkese açık bir bağlantıdan geliyorsa "giriş gerekir" bilgisi ver.

### B7. Öğretmen demosu: tablo kaydırması klavyeyle erişilemiyor, düşük kontrast — YÜKSEK (erişilebilirlik), efor S
- /ogretmen/demo, /okullar. Kanıt: axe çıktısı (`SS/k1.json`), `SS/390-ogretmen-demo-tam.png`.
- `color-contrast` (12 düğüm): "14/16" hücreleri #b45309 / #fdf0d5 = 4,44:1 (eşik 4,5) → rengi bir ton koyulaştır.
- `scrollable-region-focusable` (390 px): `.og-table-wrap` kaydırılabilir ama odaklanamaz → `tabindex="0"` + `role="region"` + `aria-label`.
- `link-in-text-block`: metin içi bağlantılar yalnız renkle ayrılıyor (`a[href$="okullar#meb"]` demo'da, `kvkk-aydinlatma` /okullar'da, `/basla` bağlantısı /konular'da) → altı çizili yap.

### B8. Diğer erişilebilirlik ihlalleri — DÜŞÜK-ORTA, efor S
| Kural | Önem | Sayfalar | Düzeltme |
|---|---|---|---|
| heading-order (`.foot-brand`, altbilgi başlığı atlıyor) | orta | tüm sayfalar | altbilgi marka başlığını h2/h3 sırasına uydur ya da `<p>` yap |
| region (`.topbar-text` landmark dışı) | orta | 1280 px tüm sayfalar | üst şeridi `<header>` içine al |
| color-contrast (`.pr-badge`) | ciddi | /fiyatlar (2 düğüm) | rozet rengini koyulaştır |
- Pozitif: skip link var, odak halkası 2-3 px, sayfa dili ve başlıklar tamam; dokunma hedefleri: ana sayfada 390 px'te 78 öğe 44 px'in altında (TR/EN 38x22, tema düğmesi 28x28, "Öğrenci Girişi" 87x21, metin bağlantıları). Çocuk/öğretmen mobil kullanımında yanlış basma riski → min 44x44 (WCAG 2.5.8 için en az 24x24, TR/EN ve ⚡ sayacı karşılamıyor olabilir). Efor S.

### B9. Sayfa hızı ve kararlılık — bilgi
- LCP: ana sayfa 0,81-0,88 sn (3 ölçüm, 1159 KB), /basla 0,5, /okullar 0,28, /ogretmen/demo 0,24 sn; 390 px'te benzer. İlk soğuk ölçümde ana sayfa 4,2 sn (CDN/önbellek ısınması); tek seferlik, izlenmeli.
- Drone Lab: swiftshader'da bile sahne yüklendi (`data-gl=ok`), konsol hatası yok. Gerçek okul bilgisayarında (düşük donanım) ölçüm yapılmadı.

---

## Kırık bağlantılar
Sitemap (235) + ana sayfadan BFS ile 721 site içi URL tarandı (HTML sayfalar, API/statik hariç): **404 yok.**
- Yönlendirmeler (kırık değil, giriş duvarı): `/lig` → `/giris`, `/ogretmen/sezonlar` → `/giris`.
- `/ders` (dizin) 404 döner ama hiçbir yerden bağlı değil; kullanıcı adresi kısaltırsa 404 görür → `/konular`'a yönlendir (S, düşük).
- Dış bağlantılar (Wikimedia/Creative Commons, ana sayfa görsel atıfları) doğrulanmadı.
- Sınırlama: tarama `href="/..."` HTML bağlantılarını izler; yalnız tarayıcıda oluşan (JS) bağlantılar kapsam dışı.

## Persona bazında takıldığı yerler

| Persona | Görev | Sonuç |
|---|---|---|
| 7-10 yaş çocuk | Ana sayfa → ders, /basla, ilk ders | Onam penceresi önce engelliyor (B1). /basla sihirbazı iyi: büyük emojili kartlar, ilerleme çubuğu, Mac, ~7 adım; sonunda /ders/11 "Robot'a dans öğret" açıldı. Sorun: "Sen en çok neyi merak ediyor?" (B5), misafir promosyon şeridi çocuğa fazla (B4), TR/EN ve Giriş küçük hedefler. |
| 11-14 ortaokul | Menüden ders bulma | "Ortaokul" sütunu açık; 5-6 seçenek, doğru. Bugün çalış ünitesi yaşa uymuyor (B3). |
| Lise | Drone Lab baştan sona | Altı sekme net, "Şimdi:" yönergesi ve ipucu iyi; kilit nedeni açık. Aşama 6 dokunmatikte çalışmaz (B2). Menüde "Drone" kalın vurgulu iyi. |
| Öğretmen | /ogretmen/demo | "DEMODUR" uyarısı çok net (iyi); sınıf tablosu, "kim takıldı", CSV örnek, MEB kazanımı haritası. Takılma: tablo klavyeyle kaydırılamıyor, kontrast (B7). Sınıf kurma/öğrenci davet akışı demoda görünmedi → "Sınıfı nasıl kurarım?" 3 adımlık özet eklenmesi önerilir (S). |
| Okul yöneticisi | /okullar | Başlık ve iki CTA ("Pilot program için yazın", "Öğrenci gibi deneyin") net; kutuplar ("Donanım gerekmez", "öğretmene hazır") doğru mesaj. Onam penceresi ilk ekranı örtüyor (B1); "taslak/KVKK yerini tutmaz" dili güven kırıyor. Fiyat bilgisi /okullar'da değil /fiyatlar'da (bireysel Premium odaklı): okul fiyat sorusu yanıtsız kalabilir (orta, S). |
| Veli | /basla "Çocuğum için" | Yaş ("Çocuğunuz kaç yaşında?") ve ilgi adımları ebeveyn dilinde; iyi ayrım. "İletişim" okul formuna gidiyor (B6). Çocuk verisi ve onam metni için ayrı "Veli bilgisi" sayfası bulunmuyor (KVKK bağlantısı altbilgide). |

## Mobil sorunları (390 px)
1. Onam penceresi ekranın ~%70'i (B1).
2. Misafir promosyon şeridi sağdan kesiliyor (B4).
3. Drone Lab aşama 6 dokunmatikte uçurulamaz (B2); tüm lab tek sütunda ~4000 px, "Görev | Uygulama" sekmeleri ile yönetiliyor (iyi), fakat görev metni ile sahne arasında sürekli geçiş gerekiyor.
4. Kaydırılabilir tablolar odaklanamıyor (B7); 78 küçük dokunma hedefi (B8).
5. Yatay taşma yok, hamburger menü çalışıyor (`SS/390-menu-acik.png`), "Eğitimler" mobilde açılır liste olarak var.

## Önerilen öncelik
1. B1 onam şeridi (satış etkisi en yüksek) 2. B2 dokunmatik uçuş 3. B7 erişilebilirlik toplu düzeltme (kontrast/tabindex/altı çizili) 4. B5 + B4 + B3 küçük metin/mantık düzeltmeleri 5. B6 menü sadeleştirme.
