# Okul BT koordinatörü için: izin verilecek alan adları

Platform tarayıcıda çalışır; kurulum gerektirmez. Aşağıdaki liste okul güvenlik duvarı / içerik filtresinde açılması gerekenleri verir.
Tüm bağlantılar HTTPS (443). WebSocket, eklenti ya da özel port gerekmez.

## 1. Zorunlu

| Alan adı | Ne için |
|---|---|
| `robotix.macademia.com.tr` | Platform (sayfalar, Python çalıştırıcıları, 3B simülasyonlar, MediaPipe modelleri, yazı tipleri) |
| `macademia.com.tr` ve `*.macademia.com.tr` | Kurumsal site, akademi alt alanı, `dilkur.macademia.com.tr` iş ortağı sitesi |

Python (Drone, Makine Öğrenmesi, OpenCV, MuRoKo), yazı tipleri (Poppins), kamera/poz modelleri ve simülasyon dosyaları **kendi alan adımızdan** sunulur; ek alan adı gerekmez.

## 2. İsteğe bağlı

| Alan adı | Ne için | Engellenirse |
|---|---|---|
| `cdn.jsdelivr.net` | Yalnızca **yedek**: kendi alan adımızdan Python yüklenemezse Pyodide buradan indirilir | Bir şey olmaz (birincil kaynak çalışıyorsa) |
| `www.youtube-nocookie.com`, `www.youtube.com`, `i.ytimg.com`, `*.googlevideo.com` | Ders videoları (gömülü YouTube oynatıcı) | Videolar açılmaz; metin ve laboratuvarlar çalışır |
| `wokwi.com` | ESP32/STM32 devre simülasyonu (yeni sekmede açılan dış bağlantı) | Yalnız Wokwi alıştırmaları |
| `colab.research.google.com`, `github.com` | Bazı derslerdeki "Colab'de aç" / kaynak bağlantıları (yeni sekme) | Yalnız o bağlantılar |
| `commons.wikimedia.org`, `creativecommons.org` | Fotoğraf lisans/kaynak bağlantıları (fotoğrafların kendisi kendi alanımızdan gelir) | Yalnız o bağlantılar |

Kamera dersleri (OpenCV, MediaPipe) için tarayıcıya kamera izni verilmelidir; görüntü cihazdan çıkmaz, sunucuya gönderilmez.

## 3. İndirme boyutu (ilk ziyaret, sonra tarayıcı önbelleğinden)

Pyodide dosyaları sürümlüdür ve `Cache-Control: public, max-age=31536000, immutable` ile sunulur; aynı tarayıcıda yeniden indirilmez.

| Çalıştırıcı | İlk indirme (sıkıştırılmamış) |
|---|---|
| Drone / Whoop / MuRoKo (çekirdek) | ~13 MB (pyodide.asm.wasm 9,6 MB + stdlib 2,2 MB + js) |
| Makine Öğrenmesi (çekirdek + NumPy) | ~25 MB |
| Matplotlib grafikleri (ilk grafikte) | +~24 MB |
| OpenCV (çekirdek + NumPy + OpenCV) | ~72 MB |

Sunucu tarafında sıkıştırma açıksa gerçek aktarım daha azdır. 30 öğrencili sınıfta aynı anda ilk açılış için okul ağında HTTP önbellek vekili (proxy cache) açıksa `immutable` dosyalar bir kez iner. Öğretmenin dersten önce bir cihazda sayfayı açıp bir kez "Çalıştır"a basması yeterli ısındırmadır (önbellek tarayıcı başınadır).

## 4. Yöneticiler için not (barındırma)

- Pyodide dosyaları depoda tutulmaz; build sırasında `apps/web/scripts/fetch-pyodide.mjs` indirir (Dockerfile'da `--strict`). Tabanı değiştirmek için build ortamında `PYODIDE_BASE` (yol ya da tam adres; tam adres başka bir alan adıysa CSP `script-src` / `connect-src` listelerine de eklenmelidir). Sürüm ve paket listesi: `apps/web/pyodide.config.json` ve koddaki `macxPyodide.load([...])` çağrıları.
- Dış sağlayıcılar (ödeme, e-posta, yapay zekâ eğitmeni, sesli okuma) yalnızca sunucudan çağrılır; öğrenci tarayıcısından bu alanlara bağlantı gerekmez.
