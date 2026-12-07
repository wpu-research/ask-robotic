# Drone Lab tanıtım videosu: senaryo

Toplam ~121 sn · 1920x1080 · H.264+AAC · ses: edge-tts tr-TR-AhmetNeural (+8%) · altyazı burned-in · müzik yok.
Üretim: Playwright recordVideo (sahne başına ayrı kayıt) + ffmpeg (hızlandırma/dondurma ile süre eşleme).

| # | Süre | Sahne | Metin |
|---|---|---|---|
| 1 | 0-18 sn | Açılış: Lab ekranı ve aşama şeridi | MacademiaX Drone Lab: drone mühendisliğini ekranda, kendi ellerinle öğrenmek için hazırlandı. Tek ekranda altı aşama var: mekanik, elektronik, ayar, bloklar, Python ve serbest uçuş. Hepsi aynı drone, aynı üç boyutlu sahne. |
| 2 | 18-36 sn | Mekanik montaj (motor, pervane yönü uyarısı) | Önce amacına göre bir gövde seçiyorsun. Motorları ve pervaneleri üç boyutlu masada kendin takıyorsun. Motorlar farklı yöne döner: yanlış yönde pervane takarsan sistem uyarır ve nedenini açıklar. Doğrusunu takınca montaj tamamlanır. |
| 3 | 36-57 sn | Elektronik ve ayar (uyumluluk, motor testi, TWR, uçuş süresi) | Sonra elektronik: hız kontrolcü, uçuş kartı, alıcı ve batarya yerine oturur; uyumluluk denetimi uyumsuz parçayı bildirir. Ayar aşamasında pervanesiz motor testi yapılır, her motorun yönü sorulur, sinyal kaybı davranışı seçilir. Sonuç kartı ağırlığı, itki ağırlık oranını ve tahmini uçuş süresini gösterir. |
| 4 | 57-74 sn | Bloklar: hazır program, pist uçuşu, kamera geçişi | Bloklar aşamasında hazır bir program seçiliyor: bir metre kalk, beş saniye bekle, in. Çalıştır deyince kendi drone'un pistte uçuyor. Oynatmayı durdurabilir, hızı ve kamerayı değiştirebilirsin: takip, üstten ya da serbest. |
| 5 | 74-88 sn | Python: CodeMirror, çalıştır, iz oynatma | Python aşamasında aynı program kod olarak karşında. Editörde çalıştırıyorsun; sonuç hedeflere göre değerlendirilir ve uçuş izi sahnede yeniden oynatılır. Bloktan koda geçiş doğal bir adım olur. |
| 6 | 88-100 sn | Serbest uçuş (W kalkış, ok tuşları) | Son aşamada kumanda sende. W tuşuyla kalkış, ok tuşlarıyla yön. Klavye ya da gamepad yeterli; kurduğun drone kendi ağırlığı ve itkisiyle uçar. |
| 7 | 100-110 sn | Bugün çalış (kazanım kaydı) | Her aşama bir öğrenme kazanımı olarak kaydedilir. Bugün çalış sayfası neyi, ne zaman tekrar edeceğini öğrenciye gösterir. |
| 8 | 110-121 sn | Kapanış kartı | MacademiaX Drone Lab Kit gerekmez. |

Not: seslendirme telaffuzu için ('Makademiya Eks', 'dron') TTS metni ekran altyazısından farklı yazıldı. /bugun sahnesi oturum açmadan Drone Lab kazanımlarıyla seed edilmiş yerel durumla çekildi.
