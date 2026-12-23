# Dönem sonu robot projesi: çoklu robot + ESOF 323 finali (plan)

Tarih: 2026-12-23 · Durum: onay bekliyor · Temel: docs/rover/PLAN.md (commit 7adac9e)

## Karar (kullanıcı)
- /rover'a aynı akışla 3 robot daha: **Kıskaçlı robot**, **Çizgi izleyen robot**, **Robot köpek (dört bacak)**.
- **ESOF 323 finali = robot projesi**: final notu, rubrik notundan gelir; ESOF 323 sayfasında bağlantı ve not görünür.

## Veri
- Şema değişmez (uygulamada karar): robot `task.robot` (jsonb) içinde tutulur; yoksa 'rover'. Göç 0020 aynen kalır.
  Benzersizlik değişmez: sınıf başına öğrenci başına tek proje (finalde bir robot seçilir).
- Proje yoksa API `project: null` döner, arayüz robot seçtirir (`?robot=`).
- `task` şuna dönüşür: `{robot, kind, seed, level}`. Görev türü robota göre seçilir.
- Sınıf ayarı: öğretmen robotu sabitler ya da öğrenciye seçtirir (`classes` ayarı yoksa API'de `robotMode` parametresi).

## Kod yapısı
- `lib/rover/robots.ts` (yeni): robot tanımları kaydı. Her robotta şunlar var: parça listesi + montaj adımları, kablolama
  şablonu, mikro profil kimliği, blok seti, `.ino` üretici kancaları, görev türleri, sahne üreticileri.
- task/projects/contract/missions/assembly/wiring/ino bu kayda göre çalışacak şekilde genelleştirilir. Mevcut rover davranışı ve testleri aynı kalır.
- UI: /rover → robot seçme ekranı → aynı 6 adım. Öğretmen sayfasında robot sütunu ve süzgeci olur.

## Robotlar
| Robot | Profil | Donanım | Görevler (tohumlu) |
|---|---|---|---|
| Kıskaçlı | `kiskac` (var) | 2WD + SG90 kıskaç + HC-SR04 + kuvvet sensörü | nesne taşı, renge göre ayıkla, kule kur |
| Çizgi izleyen | `gezgin` tabanlı `cizgi` | 2WD + 5'li IR dizisi, PID | hızlı tur, kavşak sayma, kesik çizgi |
| Robot köpek | yeni `kopek` | 8× servo (2 eklemli bacak) + MPU6050 + HC-SR04 + PCA9685 | yürüme (gait), engelden dönme, rampada denge |

- Köpek için mikro/robot.ts'e basitleştirilmiş bacak kinematiği eklenir: adım fazı → gövde hızı, kayma, devrilme (IMU).
  Bloklar: `kp_gait(tip,hız)`, `kp_poz`, `kp_bacak(i,açı)`. Bu en büyük ve riskli parça.
- Her görev için 200 tohumda hazır çözümün hedefe ulaştığını gösteren test yazılır (rover'daki gibi).

## ESOF 323 bağlantısı
- /muhendislik/robotik (ESOF 323) sayfasına "Final projesi" kartı eklenir: /rover bağlantısı, öğrencinin durumu ve notu.
- Öğretmen sınıf sayfasında "Final notu" sütunu bulunur (rubrik notu). Lovable portalı yalnız bağlantı verir.

## Dağıtım (orkestra)
| Parça | Kim |
|---|---|
| 0020 göçü + robots.ts kaydı + genelleştirme (sözleşme) | ana oturum |
| Kıskaçlı robot (montaj, kablolama, görevler, testler) | Sonnet ajanı |
| Çizgi izleyen robot | Sonnet ajanı |
| Robot köpek kinematiği + görevler | Opus ajanı (zor iş) |
| UI seçici + öğretmen + ESOF kartı | ana oturum |
| Doğrulama: test, tsc, build, Playwright uçtan uca | ana oturum |

Ajanlar commit, push ve deploy yapmaz. Canlıya alma (göç 0020 + railway up) en sonda ayrıca onayla yapılır.
