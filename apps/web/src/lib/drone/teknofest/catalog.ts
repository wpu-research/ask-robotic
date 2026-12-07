// TEKNOFEST yarışma kataloğu: seçici, kısa açıklamalar (hedef kitle, görevler, puan) ve kaynak bağlantıları. DOM yok.
import { AVCI_PARAMS } from './avci'
import type { Bi, ParamDef } from './common'
import { LISE_PARAMS } from './lise'
import { CHAMP_PARAMS } from './sampiyona'
import { SWARM_PARAMS } from './swarm'

export type CompId = 'lise' | 'avci' | 'sampiyona' | 'suru' | 'savasan'
export type CompKind = 'fly' | 'fly+python' | 'python' | 'concept'

export interface Competition {
  id: CompId
  name: Bi
  kind: CompKind
  audience: Bi
  tasks: Bi[]
  points: Bi
  /** Simülatörde ne yapılır. */ here: Bi
  params: ParamDef[]
  sources: Array<{ label: Bi; url: string }>
}

const LIST = { label: { tr: 'TEKNOFEST yarışmalar listesi', en: 'TEKNOFEST competitions list' }, url: 'https://www.teknofest.org/tr/yarismalar/' }

export const COMPETITIONS: Competition[] = [
  {
    id: 'lise', kind: 'fly',
    name: { tr: 'Liseler Arası / Uluslararası İHA: Döner Kanat', en: 'High-School / International UAV: Rotary Wing' },
    audience: { tr: 'Lise öğrencileri (Liseler Arası) ve uluslararası takımlar (Uluslararası kategori).', en: 'High-school students (High-School category) and international teams (International category).' },
    tasks: [
      { tr: 'Görev 1 (yüksüz, en çok 5 dk): Direk 2\'yi dışarıdan dön, iki direk arasında iki tur yatay sekiz (∞), Direk 2\'yi dönüp başlangıç çizgisini geç, iki direk arasına in. Direği içeriden almak −10, ikincisinde uçuş geçersiz.', en: 'Task 1 (no payload, max 5 min): round Pole 2 from outside, fly two figure-eight (∞) laps between the poles, round Pole 2 and cross the start line, land between the poles. Taking a pole from inside is −10, a second time voids the flight.' },
      { tr: 'Görev 2 (iki yük, en çok 10 dk): aynı rota; Direk 2\'den sonra 30×100 m tarama alanındaki hedeflere yük bırak (mavi hedefe kırmızı, kırmızıya mavi yük). Mesafe hedef merkezinden ölçülür, 10 m üstü 0 puan.', en: 'Task 2 (two payloads, max 10 min): same route; after Pole 2 drop payloads on the targets in the 30×100 m scan area (red on blue, blue on red). Distance is measured from the target centre, above 10 m scores 0.' },
      { tr: 'Görev 3 (yalnız Uluslararası, isteğe bağlı): bırakılan yükü al, diğer hedefe bırak (+10, +10).', en: 'Task 3 (International only, optional): pick up a dropped payload and drop it on the other target (+10, +10).' },
    ],
    points: { tr: 'G1 en çok 30, G2 en çok 60 (+20 Uluslararası). Otonomi katsayısı c: tam otonom 1, manuel kalkış/iniş 0,7, tam manuel 0,5 (yalnız Liseler Arası).', en: 'T1 max 30, T2 max 60 (+20 International). Autonomy coefficient c: full autonomy 1, manual takeoff/landing 0.7, fully manual 0.5 (High-School only).' },
    here: { tr: 'Elle uçarsın (tam manuel, c = 0,5). Alan, direkler, ∞ hakemi, hedef yerleşimi (tohumlu) ve yük bırakma (B tuşu) simüle edilir.', en: 'You fly by hand (fully manual, c = 0.5). The field, poles, figure-eight referee, seeded target layout and payload drops (B key) are simulated.' },
    params: LISE_PARAMS,
    sources: [{ label: { tr: 'Liseler Arası İHA Yarışması', en: 'High-School UAV Competition' }, url: 'https://teknofest.org/tr/yarismalar/liseler-arasi-insansiz-hava-araclari-yarismasi/' }, LIST],
  },
  {
    id: 'avci', kind: 'fly+python',
    name: { tr: 'Savaşan İHA: Avcı Drone', en: 'Fighting UAV: Hunter Drone' },
    audience: { tr: 'Lise ve üniversite öğrencileri; organizasyonun sağladığı FPV drone ile tam otonom hava muharebesi.', en: 'High-school and university students; fully autonomous air combat with the organiser\'s FPV drone.' },
    tasks: [
      { tr: 'Bozuk GNSS verisiyle hedef bölgeye otonom git, hedef uçağı görüntüyle tespit et.', en: 'Fly autonomously to the target area with corrupted GNSS data and detect the target aircraft in the image.' },
      { tr: 'Kilitlen: hedef ekranın ortadaki %50×%80\'inde, en az %5 kaplamada; 10 s\'lik pencerede toplam 5 s.', en: 'Lock on: target inside the central 50%×80% of the screen, at least 5% coverage; 5 s total within a 10 s window.' },
      { tr: 'Angajman: son 3 s aktif takip, çarpışma vektörü hedefe doğru. Görev 10 dk.', en: 'Engagement: the last 3 s of active tracking, collision vector towards the target. Mission 10 min.' },
    ],
    points: { tr: 'Otonom kilit 400, vuruş 500, otonom seyir 50, en hızlı 300. Hatalı kilit −30, sınır dışı −200.', en: 'Autonomous lock 400, hit 500, autonomous cruise 50, fastest 300. False lock −30, out of bounds −200.' },
    here: { tr: 'Elle uç: FPV kamerada hedef uçak, vuruş alanı dörtgeni, kilit kutusu ve kilit sayacı görünür. Otonom görev için Python laboratuvarı (macx_hunter).', en: 'Fly by hand: the FPV camera shows the target aircraft, the hit-area rectangle, the lock box and the lock counter. Python lab (macx_hunter) for the autonomous task.' },
    params: AVCI_PARAMS,
    sources: [{ label: { tr: 'Avcı Drone duyurusu', en: 'Hunter Drone announcement' }, url: 'https://teknofest.org/tr/duyurular/teknofest-2026da-otonom-hava-muharebesi-sahneye-cikiyor-savasan-iha-avci-drone-yarismasi-basvurulari-devam-ediyor/' }, { label: { tr: 'Savaşan İHA Yarışması', en: 'Fighting UAV Competition' }, url: 'https://teknofest.org/tr/yarismalar/savasan-iha-yarismasi/' }],
  },
  {
    id: 'sampiyona', kind: 'fly',
    name: { tr: 'TEKNOFEST Drone Şampiyonası', en: 'TEKNOFEST Drone Championship' },
    audience: { tr: 'FPV yarış pilotları, yaş sınırı yok. Araç: motordan motora 180-250 mm, pervane ≤ 5,5", ≤ 6S.', en: 'FPV racing pilots, no age limit. Vehicle: 180-250 mm motor to motor, propeller ≤ 5.5", ≤ 6S.' },
    tasks: [
      { tr: 'Hakemlerin belirlediği kapı parkurunu en hızlı tur.', en: 'Fly the referee-designed gate course as fast as possible.' },
      { tr: 'Atlanan kapıya geri dönülmezse tur geçersiz.', en: 'A lap is void if a skipped gate is not revisited.' },
    ],
    points: { tr: 'Sıralama: en iyi ardışık 3 tur süresi. Eşitlikte tur sayısı, kapı sayısı, sıradaki kapıya yakınlık.', en: 'Ranking: best 3 consecutive laps. Ties: lap count, gate count, proximity to the next gate.' },
    here: { tr: 'Şartnamede parkur geometrisi yoktur: 3 "temsili parkur" (1,5×1,5 m kapılar) elle uçulur. Garaj\'da araç uygunluğu uyarı olarak denetlenir.', en: 'The rulebook has no course geometry: you fly 3 "representative courses" (1.5×1.5 m gates) by hand. The Garage checks vehicle eligibility as a warning.' },
    params: CHAMP_PARAMS,
    sources: [{ label: { tr: 'TEKNOFEST Drone Şampiyonası', en: 'TEKNOFEST Drone Championship' }, url: 'https://teknofest.org/tr/yarismalar/teknofest-drone-sampiyonasi/' }, LIST],
  },
  {
    id: 'suru', kind: 'python',
    name: { tr: 'Sürü İHA', en: 'Swarm UAV' },
    audience: { tr: 'Üniversite takımları; en az 3 multikopter, dağıtık algoritma.', en: 'University teams; at least 3 multicopters, distributed algorithm.' },
    tasks: [
      { tr: 'Görev 1: QR\'dan sıradaki komutu oku ve uygula: formasyon (okbaşı, çizgi, V), pitch/roll manevrası, irtifa (5-30 m), bireyi renkli alana indir ve geri kat, sonraki QR (0 = eve dön).', en: 'Task 1: read and execute the next command from the QR: formation (arrow, line, V), pitch/roll manoeuvre, altitude (5-30 m), land an individual on a coloured area and rejoin, next QR (0 = return home).' },
      { tr: 'Görev 2: tek joystick ile yarı otonom yönetim (kavramsal).', en: 'Task 2: semi-autonomous control with one joystick (conceptual).' },
    ],
    points: { tr: 'G1 250, G2 150. Birey çıkarma 30, ekleme 20. Çarpışma −20, irtifa ihlali (< 10 m) −20.', en: 'T1 250, T2 150. Detach 30, attach 20. Collision −20, altitude violation (< 10 m) −20.' },
    here: { tr: 'Python görevi: 3 İHA\'yı macx_swarm ile sen yönetirsin. QR grafı varsayılandır, şartnamede yok.', en: 'A Python task: you command 3 UAVs with macx_swarm. The QR graph is a default, not in the rulebook.' },
    params: SWARM_PARAMS,
    sources: [LIST],
  },
  {
    id: 'savasan', kind: 'concept',
    name: { tr: 'Savaşan İHA (sabit kanat)', en: 'Fighting UAV (fixed wing)' },
    audience: { tr: 'Üniversite takımları; en çok 12 kg sabit kanat İHA.', en: 'University teams; fixed-wing UAV up to 12 kg.' },
    tasks: [
      { tr: 'Kilitlenme: vuruş alanı Avcı Drone ile aynı; 4 s kesintisiz kilit, 1 s kayma payı, %5 kare kaybı toleransı.', en: 'Lock-on: same hit area as Hunter Drone; 4 s continuous lock, 1 s slip allowance, 5% frame-loss tolerance.' },
      { tr: 'Kamikaze: yerde 2×2 m QR, 45° eğimli 3 m plakalarla çevrili; dalış ≥ 100 m\'den, QR dalışta okunur.', en: 'Kamikaze: a 2×2 m QR on the ground ringed by 45° 3 m plates; dive from ≥ 100 m, QR is read during the dive.' },
      { tr: 'Hava savunma bölgeleri (örnek r = 50 m) içinde geçen her saniye −5; REST/JSON telemetri 1-2 Hz (/api/telemetri_gonder).', en: 'Every second inside air-defence zones (example r = 50 m) is −5; REST/JSON telemetry at 1-2 Hz (/api/telemetri_gonder).' },
    ],
    points: { tr: 'Akademide yalnız kavramsal: döner kanat simülatörümüzde araç sınıfı farklı olduğu için parkur yok. Kilit algoritması Avcı Drone sahnesinde çalışır.', en: 'Conceptual only: our rotary-wing simulator is a different vehicle class, so there is no course. The lock algorithm runs in the Hunter Drone scene.' },
    here: { tr: 'Bu yarışma için kavramsal özet. Telemetri alanları: iha_enlem, iha_boylam, iha_irtifa, iha_dikilme, iha_yonelme, iha_yatis, iha_hiz, iha_otonom, iha_kilitlenme, hedef_merkez_X/Y, hedef_genislik/yukseklik.', en: 'A conceptual summary for this competition. Telemetry fields: iha_enlem, iha_boylam, iha_irtifa, iha_dikilme, iha_yonelme, iha_yatis, iha_hiz, iha_otonom, iha_kilitlenme, hedef_merkez_X/Y, hedef_genislik/yukseklik.' },
    params: [],
    sources: [{ label: { tr: 'Savaşan İHA Yarışması', en: 'Fighting UAV Competition' }, url: 'https://teknofest.org/tr/yarismalar/savasan-iha-yarismasi/' }],
  },
]
export const compById = (id: string) => COMPETITIONS.find((c) => c.id === id)
