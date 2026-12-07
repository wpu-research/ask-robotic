# robotix: eğitim odaklı, kitsiz, öğrenme çıktılı okul platformu — 2-3 saatlik plan (2026-12-07 akşam)

Kullanıcı kararı: Macademia → çocuktan mühendisliğe **robotik + yapay zekâ platformu**; okullara (ilkokul, ortaokul, lise, kolej) satılacak; fiziksel kit yok; öğrenci, öğretmen ve **öğrenme çıktıları (kazanımlar)**; öğrenci kendi kendine de öğrenebilmeli. Model: HMGS adaptif öğrenme kararları (`~/Desktop/Urunler/HMGS/KONSEY-KARARI.md`, `MIMARI.md`): bilgi birimi etiketli sorular, ustalık (Beta α/β), aralıklı tekrar kuyruğu (FSRS), hata-odaklı geri bildirim ("neden yanlış"), güven derecesi, atıflı AI koç. Vaat "%X başarı" değil: "yanlışını nedeniyle öğretiyoruz, neyi ne zaman tekrar edeceğini söylüyoruz".

Mevcut altyapı (kullanılacak): DB tabloları users, modules/weeks/lessons, enrollments, progress, events, organizations/campuses/classes/class_members, assignments, licenses, consents, xp_events, tutor_messages, skill_runs, exam_*; sayfalar /ogretmen (kazanim, sinif, sunum, okul, sezonlar), /sinif, /ilerleme, /testler, /sinav.

## Fazlar

| Faz | İş | Kim | Durum |
|---|---|---|---|
| A0 | Ders/içerik denetimi (koru/birleştir/kaldır) | Sonnet (salt okunur) | bitti → docs/ogrenme/SADELESTIRME.md |
| A1 | Drone gerçekçi 3B model; bloklarla uçuş | 2 Sonnet | çalışıyor |
| A2 | Öğrenme çekirdeği: kazanım kataloğu, madde etiketleme, ustalık, tekrar kuyruğu, olay kaydı; mevcut /ogretmen/kazanim ve DB üstüne; tasarım notu `docs/ogrenme/MIMARI.md` | Sonnet | başlıyor |
| B1 | Öğrenci "Bugün çalış" (kendi kendine öğrenme): vadesi gelen tekrar, zayıf kazanım, sıradaki ünite; hata-odaklı geri bildirim | Sonnet | A2 sonrası |
| B2 | Öğretmen paneli: mühendislik dersleri + ML'yi (lib/<ders>/course.ts) ödev/ilerleme sistemine bağla (denetimin bulduğu en büyük boşluk); sınıf × kazanım ısı haritası mevcut beceri ısı haritasını genişletir; öğrenci detay, rapor | Sonnet | A2 sonrası |
| B3 | Pilot içerik: Drone Ü1-14 için kazanım listesi + quiz maddelerinin kazanımla etiketlenmesi | Sonnet | A2 sonrası |
| C | Denetim sonucuna göre menü/ders sadeleştirme önerisi (uygulama kullanıcı onayıyla) | Opus | A0 sonrası |

Kurallar: ajanlar commit/push/deploy/silme yapmaz; ana oturum doğrular ve main'e commit eder (push yok, deploy yok). DB göçleri yalnız dosya olarak üretilir, canlıya uygulanmaz. Sinav dosyalarına dokunulmaz.
