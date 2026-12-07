# TEKNOFEST 2026 drone/İHA parkurları: simülatör spesifikasyonu

Kaynak: 2026 resmi şartnameler (cdn.teknofest.org/media/upload/userFormUpload/…), araştırma 2026-12-07.
Ölçüsü şartnamede **olmayan** her değer simülatörde parametre olur ve arayüzde "varsayılan, şartnamede yok" diye işaretlenir.

## 1. Liseler Arası İHA / Uluslararası İHA: Döner Kanat (İHA Şartnamesi V7)
- Alan 200 × 300 m (Malatya Tulga). Direk 1 ile Direk 2 arası 150 m (s.22).
  - *Varsayılan, şartnamede yok:* direk yüksekliği 10 m, çapı 0,3 m.
- Pist Direk 1 tarafında; başlangıç/bitiş çizgisi pistin içinden geçer.
- İrtifa üst sınırı 120 m AGL. Kalkış ağırlığı en çok 4 kg (yük dahil).
- **Görev 1 (yüksüz, en çok 5 dk):**
  1. Kalkıştan Direk 2'ye git, onu dışarıdan dön.
  2. İki direk arasında yatay sekiz (∞) çiz, iki tur. Direkler sekizin içinde kalır.
  3. Direk 2'yi dışarıdan dönüp başlangıç çizgisini geç; süre burada durur.
  4. İki direk arasına in.
  - Direği içeriden almak −10 puan; ikincisinde uçuş geçersiz.
- **Görev 2 (iki yük, en çok 10 dk):**
  - Aynı rotada, Direk 2 alındıktan sonra hedefler aranır.
  - Hedefler 30 × 100 m tarama alanına (iki direk arası) rastgele yerleşir.
  - Liseler döner kanat hedefleri:
    - 2×2 m mavi kare: dışı kırmızı yük bırakılır.
    - 1×1 m kırmızı kare: dışı mavi yük bırakılır.
  - Uluslararası döner kanat hedefleri:
    - kenarı 2 m mavi altıgen,
    - kenarı 1 m kırmızı eşkenar üçgen.
    - 4×4 / 2×2 m sabit kanat hedefleri de alanda bulunur, bunlar yok sayılmalı.
  - Mesafe yükün durduğu yerden hedef merkezine ölçülür; döner kanatta 10 m üstü 0 puan.
  - Görev 3 (yalnız Uluslararası, isteğe bağlı): bırakılan yükü al ve diğer hedefe bırak (+10, +10).
- **Puan:**
  - G1 = c·[6·Vol_min/Vol + 6·t_haz,min/t_haz + 6·W0,min/W0 + 12·t_uçuş,min/t_uçuş] − ceza
  - G2 (döner kanat) = c·[4·Vol + 4·t_haz + 4·W0 terimleri + 20·Wyük/Wyük,max + 10·d1,min/d1 + 10·d2,min/d2 + 8·t_uçuş terimi] (+10·(AY+BY) Uluslararası)
  - Otonomi katsayısı c:
    - tam otonom 1,
    - manuel kalkış/iniş 0,7,
    - tam manuel 0,5 (yalnız Liseler Arası'nda).
  - Simülatörde `*_min` değerleri için referans bir "en iyi takım" sabiti kullanılır.
- Failsafe 5 s içinde devreye girer: döner kanatta yarım gazla kontrollü iniş, RTL yok.

## 2. Savaşan İHA Avcı Drone (lise + üniversite; organizasyonun FPV dronu)
- **Avcı drone:**
  - 1100 g, gövde çapı 311 mm, 6S Li-ion,
  - kamera FOV 125°, 25° eğik (yön belirsiz, varsayılan yukarı),
  - Angle modu, yatış ve dikilme sınırı 60°,
  - ELRS/CRSF, gecikme ~17 ms.
- **Hedef:** sabit kanat Talon İHA (kanat açıklığı 1718 mm). GNSS verisi kasıtlı bozuk (sıçrama, kayıp).
- **Görev (10 dk):**
  1. Bozuk GNSS verisiyle hedef bölgeye otonom git.
  2. Görüntüyle tespit et; tek kare yetmez.
  3. Kilitlen: 10 s'lik pencerede toplam 5 s kilit.
  4. Angajman: son 3 s aktif takip, çarpışma vektörü hedefe doğru.
- **Kilit kuralları:**
  - Vuruş alanı ekranın ortadaki %50 (yatay) × %80'i (dikey).
  - Hedef ekranın en az %5'i olmalı.
  - Kilit kutusu hedefin en az %90'ını içermeli, merkez sapması yarım kutuyu aşmamalı.
  - Kutu kırmızı (#FF0000), en çok 3 piksel; kare kaybı toleransı %5.
- **Puan:** otonom kilit 400, vuruş 500, otonom seyir 50, en hızlı 300.
- **Ceza:** hatalı kilit −30, sınır dışı −200.
- Alan ölçüsü yok; varsayılan 400 × 400 m, irtifa 10-120 m.

## 3. Savaşan İHA (sabit kanat, en çok 12 kg; üniversite)
- Akademide yalnız **kavramsal**: kilitlenme algoritması ve REST telemetri.
- Döner kanat simülatörümüzde araç sınıfı farklı olduğu için tam parkur yok.
- **Kilitlenme:**
  - Vuruş alanı Avcı Drone ile aynı.
  - Kilit 4 s kesintisiz; kayma payı 1 s, kare kaybı toleransı %5.
- **Kamikaze:**
  - Hedef yerde 2×2 m QR, etrafı 45° eğimli 3 m plakalarla kapalı.
  - Dalış ≥100 m'den başlar; QR dalışta okunur.
- **Hava savunma bölgeleri:** sanal daireler (örnek r = 50 m), içeride geçen her saniye −5 puan.
- **Telemetri:** REST/JSON 1-2 Hz, `/api/telemetri_gonder`. Alanlar: `iha_enlem`, `iha_boylam`, `iha_irtifa`, `iha_dikilme`, `iha_yonelme`, `iha_yatis`, `iha_hiz`, `iha_otonom`, `iha_kilitlenme`, `hedef_merkez_X/Y`, `hedef_genislik/yukseklik`. Haberleşme ünitesinde sahte sunucu alıştırması olur.

## 4. Sürü İHA (üniversite; ≥3 multikopter, dağıtık algoritma)
- Başlangıç: formasyon aralığı 5 m, irtifa 15 m. Alt irtifa sınırı 10 m.
- QR kodları 1,5 × 1,5 m, sabit konumlu.
  - *Varsayılan, şartnamede yok:* QR1..QR5 graf yerleşimi.
- **Görev 1:** QR'dan sıradaki komutu oku ve uygula:
  - formasyon değişimi (okbaşı, çizgi, V),
  - pitch/roll manevrası,
  - irtifa değişimi (5-30 m),
  - bireyi rotadaki renkli alana (r = 1 m, kırmızı/mavi) indirip sürüye geri katma,
  - sonraki QR numarası; "0" eve dönüş demek.
  - Formasyon her noktaya giderken Z ekseninde döner, her İHA ilerleme yönüne bakar.
- **Görev 2:** tek joystick ile yarı otonom yönetim. Sürü hareket modu ve manevra modu.
- **Puan:** G1 250, G2 150. Birey çıkarma 30, birey ekleme 20.
- **Ceza:** çarpışma −20, irtifa ihlali −20.

## 5. TEKNOFEST Drone Şampiyonası (FPV yarış, yaş sınırı yok)
- **Araç:** motordan motora 180-250 mm, pervane ≤5,5", ≤6S. Garaj kuralı olarak eklenir.
- **Parkur:** şartnamede geometri YOK; hakemler belirler.
  - Simülatörde 3 örnek parkur, kapı ölçüleri dış standarttan alınır: MultiGP kapısı ~1,5 × 1,5 m iç açıklık.
  - Arayüzde "temsili parkur" etiketi bulunur.
- **Sıralama:** en iyi ardışık 3 tur süresi.
- **Kurallar:** atlanan kapıya geri dönülmezse tur geçersiz. Eşitlikte tur sayısı, sonra kapı sayısı, sonra sıradaki kapıya yakınlık.
