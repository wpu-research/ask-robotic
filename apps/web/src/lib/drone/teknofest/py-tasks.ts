// TEKNOFEST otonom Python görevleri: Avcı Drone (tek drone, macx_drone + macx_hunter) ve Sürü İHA (3 drone, macx_swarm).
// Klasik DRONE_TASKS dizisinden ayrıdır (iz tabanlı 0-100 puan); bunların puanı şartname ölçeğindedir. DOM yok.
import type { Sample } from '../pyodide/bridge'
import type { RunRequest } from '../pyodide/protocol'
import type { Bi } from './common'
import { AVCI_RULES } from './avci'
import { HUNTER_SEED, HUNTER_START_ENU, evaluateHunter } from './hunter'
import { G1_GRAPH_MAX, type SwarmScore } from './swarm'
import { G2_MAX } from './semi'

export interface PyRun { trajectory: Sample[]; calls: Record<string, number>; crashed: boolean; error?: string | null; extra?: unknown }
export interface PyPart { id: string; label: Bi; points: number; max: number }
export interface PyEvaluation { score: number; max: number; passed: boolean; parts: PyPart[]; penalty: number; feedback: Bi }

export interface PyTask {
  id: 'hunter' | 'swarm' | 'swarm2'
  kind: NonNullable<RunRequest['kind']>
  level: 1 | 2 | 3
  title: Bi
  brief: Bi
  /** Geçmek için gereken en düşük puan (şartname ölçeğinde). */ passScore: number
  max: number
  scenario: RunRequest['scenario']
  starter: Bi
  evaluate(r: PyRun): PyEvaluation
}

function feedback(parts: PyPart[], score: number, max: number, passed: boolean, penalty: number, passScore: number, error?: string | null): Bi {
  const last = (e: string) => e.split('\n').filter(Boolean).slice(-1)[0]
  const tr = [passed ? `Geçtin: ${score}/${max} puan.` : `Henüz geçmedin: ${score}/${max} puan (en az ${passScore} gerekli).`]
  const en = [passed ? `Passed: ${score}/${max} points.` : `Not yet: ${score}/${max} points (${passScore} needed).`]
  if (error) { tr.push(`Program hata verdi: ${last(error)}`); en.push(`The program raised an error: ${last(error)}`) }
  for (const p of parts) { const m = p.points >= p.max; tr.push(`${m ? '✓' : '✗'} ${p.label.tr} (${Math.round(p.points)}/${p.max})`); en.push(`${m ? '✓' : '✗'} ${p.label.en} (${Math.round(p.points)}/${p.max})`) }
  if (penalty > 0) { tr.push(`Ceza: −${penalty}`); en.push(`Penalty: −${penalty}`) }
  return { tr: tr.join('\n'), en: en.join('\n') }
}

const hunter: PyTask = {
  id: 'hunter', kind: 'hunter', level: 2,
  title: { tr: 'Avcı Drone: bozuk GNSS ile hedefi bul, kilitlen, vur', en: 'Hunter Drone: find the target with bad GNSS, lock, hit' },
  brief: {
    tr: 'Hedef uçak 40 m irtifada 60 m yarıçaplı daire çizer (8 m/s). GNSS verisi bozuktur: 20-80 m sıçrama ve 1-4 s kayıp olur. Alan 400×400 m, irtifa 10-120 m (ihlal −200). Kameraya hedefi al: ekranın ortadaki %50×%80\'inde, en az %5 genişlikte iken 10 s\'lik pencerede 5 s kilit. Kilitten sonra hedefe çarp. Puan: seyir 50, kilit 400, vuruş 500, en hızlı en çok 300.',
    en: 'The target aircraft flies a 60 m-radius circle at 40 m altitude (8 m/s). GNSS is corrupted: 20-80 m jumps and 1-4 s dropouts. Arena 400×400 m, altitude 10-120 m (violation −200). Put the target in the camera: inside the central 50%×80% of the screen and at least 5% wide, 5 s of lock within a 10 s window. After lock, collide with the target. Points: cruise 50, lock 400, hit 500, fastest up to 300.',
  },
  passScore: AVCI_RULES.points.lock + AVCI_RULES.points.cruise,
  max: AVCI_RULES.points.lock + AVCI_RULES.points.hit + AVCI_RULES.points.cruise + AVCI_RULES.points.fastest,
  scenario: { maxSimTime: 280, start: HUNTER_START_ENU, hunter: { seed: HUNTER_SEED, route: 'circle' }, forbid: [] },
  starter: {
    tr: `import macx_drone as d
import macx_hunter as h

d.takeoff(40)
est = None           # güvenilir hedef konumu tahmini (x, y, z)
for _ in range(6000):
    g = h.target_gnss()          # bozuk: sıçrama ve kayıp var
    if g is not None and (est is None or ((g[0] - est[0]) ** 2 + (g[1] - est[1]) ** 2) ** 0.5 < 40):
        est = g                  # 40 m'den büyük sıçramaya güvenme
    box = h.detect()             # kamerada hedef: (cx, cy, genişlik, yükseklik) ya da None
    px, py, pz = d.position()
    if est is not None:
        dx, dy = est[0] - px, est[1] - py
        dist = (dx * dx + dy * dy) ** 0.5 + 1e-6
        v = min(10.0, 0.6 * dist)
        d.set_velocity(v * dx / dist, v * dy / dist, 0.5 * (est[2] - pz))
    # TODO: hedef kamerada görününce ardına geç (box ile ortala), kilit için 5 s tut, sonra çarp
    d.wait(0.1)
`,
    en: `import macx_drone as d
import macx_hunter as h

d.takeoff(40)
est = None           # trusted target position estimate (x, y, z)
for _ in range(6000):
    g = h.target_gnss()          # corrupted: jumps and dropouts
    if g is not None and (est is None or ((g[0] - est[0]) ** 2 + (g[1] - est[1]) ** 2) ** 0.5 < 40):
        est = g                  # do not trust jumps larger than 40 m
    box = h.detect()             # target in the camera: (cx, cy, width, height) or None
    px, py, pz = d.position()
    if est is not None:
        dx, dy = est[0] - px, est[1] - py
        dist = (dx * dx + dy * dy) ** 0.5 + 1e-6
        v = min(10.0, 0.6 * dist)
        d.set_velocity(v * dx / dist, v * dy / dist, 0.5 * (est[2] - pz))
    # TODO: once the target is visible, trail it (centre it with box), hold lock for 5 s, then collide
    d.wait(0.1)
`,
  },
  evaluate(r) {
    const rep = evaluateHunter(r.trajectory)
    const parts: PyPart[] = rep.parts.map((p) => ({ id: p.id, label: p.label, points: p.points, max: p.max }))
    const passed = rep.total >= hunter.passScore && !r.error
    return { score: Math.round(rep.total), max: hunter.max, passed, parts, penalty: rep.penalty, feedback: feedback(parts, Math.round(rep.total), hunter.max, passed, rep.penalty, hunter.passScore, r.error) }
  },
}

const swarm: PyTask = {
  id: 'swarm', kind: 'swarm', level: 3,
  title: { tr: 'Sürü İHA: QR grafını izle, formasyonu yönet', en: 'Swarm UAV: follow the QR graph, manage the formation' },
  brief: {
    tr: '3 İHA, 15 m irtifada, 5 m aralıkla başlar. QR1\'den başla; her QR bir komut verir: formasyon (okbaşı/çizgi/V), irtifa (5-30 m), birey çıkar (renkli alana indir) ya da ekle (sürüye kat) ve sıradaki QR (0 = eve dön). QR JSON\'unda w (görevler arası bekleme), komşu aralığı (frm) ve pitch/roll manevrası (mnv) da vardır. Şartname Tablo 5 ağırlıkları: formasyon 15, manevra 15, rotasyon 5, navigasyon (QR okuma) 5, irtifa 5, birey çıkarma 30, ekleme 20 puan (bu grafta toplam 250). QR\'ı yer istasyonunda göster (show_qr), yoksa −20. Renkli alana iniş: merkezden 2,5 m içinde. Cezalar: çarpışma −20, İHA düşmesi −20, 10 m altına inme −20, osilasyon ve formasyon bütünlüğü −(1-15). Tablo 7: aktif İHA 3\'ün altına düşerse formasyon/manevra/rotasyon puanı alınmaz.',
    en: '3 UAVs start at 15 m altitude, 5 m apart. Start at QR1; each QR gives a command: formation (arrow/line/V), altitude (5-30 m), detach (land on a coloured area) or attach (rejoin the swarm), and the next QR (0 = return home). The QR JSON also carries w (wait between tasks), the neighbour spacing (frm) and a pitch/roll manoeuvre (mnv). Rulebook Table 5 weights: formation 15, manoeuvre 15, rotation 5, navigation (QR read) 5, altitude 5, detach 30, attach 20 points (250 in total on this graph). Show the QR at the ground station (show_qr) or lose 20. Landing on a coloured area: within 2.5 m of the centre. Penalties: collision −20, UAV crash −20, below 10 m −20, oscillation and formation integrity −(1-15). Table 7: below 3 active UAVs formation/manoeuvre/rotation score nothing.',
  },
  passScore: 150, max: G1_GRAPH_MAX,
  scenario: { maxSimTime: 600, swarm: { n: 3 } },
  starter: {
    tr: `import macx_swarm as sw

konum = sw.qr_map()      # {numara: (x, y)}
qr = 1
while qr != 0:
    x, y = konum[qr]
    sw.goto(x, y)        # formasyon QR'ın üstüne gider, ilerleme yönüne bakar
    cmd = sw.read_qr()   # {'id', 'w', 'next', 'formation', 'spacing', 'maneuver', 'altitude', 'detach', 'attach', 'cmds'}
    sw.show_qr()         # yer istasyonunda göster (şartname: en az bir kez)
    print(cmd)
    # TODO: komutu uygula (her komuttan sonra sw.wait(cmd["w"])):
    #   sw.set_formation(cmd["formation"], cmd["spacing"])   sw.set_maneuver(pitch, roll)   sw.set_altitude(cmd["altitude"])
    #   sw.detach(cmd["detach"]["drone"], cmd["detach"]["color"])   sw.attach(cmd["attach"]["drone"])
    qr = cmd["next"]
sw.goto(0, 0)            # eve dön
`,
    en: `import macx_swarm as sw

pos = sw.qr_map()        # {number: (x, y)}
qr = 1
while qr != 0:
    x, y = pos[qr]
    sw.goto(x, y)        # the formation flies over the QR, facing its travel direction
    cmd = sw.read_qr()   # {'id', 'w', 'next', 'formation', 'spacing', 'maneuver', 'altitude', 'detach', 'attach', 'cmds'}
    sw.show_qr()         # show it at the ground station (at least once)
    print(cmd)
    # TODO: apply the command (sw.wait(cmd["w"]) after each one):
    #   sw.set_formation(cmd["formation"], cmd["spacing"])   sw.set_maneuver(pitch, roll)   sw.set_altitude(cmd["altitude"])
    #   sw.detach(cmd["detach"]["drone"], cmd["detach"]["color"])   sw.attach(cmd["attach"]["drone"])
    qr = cmd["next"]
sw.goto(0, 0)            # return home
`,
  },
  evaluate(r) {
    const sc = (r.extra as { score?: SwarmScore } | undefined)?.score
    if (!sc) {
      const parts: PyPart[] = []
      return { score: 0, max: swarm.max, passed: false, parts, penalty: 0, feedback: feedback(parts, 0, swarm.max, false, 0, swarm.passScore, r.error ?? 'no result') }
    }
    const parts: PyPart[] = sc.parts
    const passed = sc.total >= swarm.passScore && !r.error
    return { score: Math.round(sc.total), max: swarm.max, passed, parts, penalty: sc.penalty, feedback: feedback(parts, Math.round(sc.total), swarm.max, passed, sc.penalty, swarm.passScore, r.error) }
  },
}

const swarm2: PyTask = {
  id: 'swarm2', kind: 'swarm', level: 3,
  title: { tr: 'Sürü İHA Görev 2: yarı otonom sürü kontrolü (basit kip)', en: 'Swarm UAV Task 2: semi-autonomous swarm control (simple mode)' },
  brief: {
    tr: 'Sürü yerde başlar. Kumandadaki gibi: kalkış (10), formasyon değişimi çizgi → V → okbaşı (30), sürü hareket modu: ileri, sağ, sağ ön çapraz, yaw, throttle (40), manevra modu: yaw, pitch, roll, throttle (60), eve dönüp birlikte iniş (10): toplam 150 (Tablo 6). Puanın direktiflere bölünmesi simülatörün seçimidir. Cezalar: çarpışma −20, İHA düşmesi −20, osilasyon ve formasyon bütünlüğü −(1-15). 3 İHA\'dan 2\'ye düşerse sonraki puanlar azalır (şartname oranı vermez; burada ×0,5).',
    en: 'The swarm starts on the ground. Like the controller: takeoff (10), formation change line → V → arrow (30), movement mode: forward, right, front-right diagonal, yaw, throttle (40), manoeuvre mode: yaw, pitch, roll, throttle (60), return home and land together (10): 150 in total (Table 6). How the points split across directives is this simulator\'s choice. Penalties: collision −20, UAV crash −20, oscillation and formation integrity −(1-15). Dropping from 3 to 2 UAVs reduces later points (the rulebook gives no ratio; ×0.5 here).',
  },
  passScore: 100, max: G2_MAX,
  scenario: { maxSimTime: 600, swarm: { n: 3, mode: 'semi' } },
  starter: {
    tr: `import macx_swarm as sw

sw.takeoff(15)
sw.set_formation("line", 5)
sw.set_formation("v", 5)

sw.set_mode("move")          # sürü hareket modu
sw.move(3, 0, 4)             # ileri 3 m/s, 4 s
sw.move(0, 3, 4)             # sağa
# TODO: sağ ön çapraz, sw.yaw(90), sw.climb(7)
sw.set_formation("arrow", 5)

sw.set_mode("maneuver")      # manevra modu: merkez sabit
# TODO: sw.yaw(-60), sw.set_maneuver(-15, 0), sw.set_maneuver(0, -15), sw.set_maneuver(0, 0), sw.climb(-6)

sw.set_mode("move")
sw.goto(0, 0)                # eve dön
sw.land()
`,
    en: `import macx_swarm as sw

sw.takeoff(15)
sw.set_formation("line", 5)
sw.set_formation("v", 5)

sw.set_mode("move")          # swarm movement mode
sw.move(3, 0, 4)             # forward 3 m/s, 4 s
sw.move(0, 3, 4)             # right
# TODO: front-right diagonal, sw.yaw(90), sw.climb(7)
sw.set_formation("arrow", 5)

sw.set_mode("maneuver")      # manoeuvre mode: centre fixed
# TODO: sw.yaw(-60), sw.set_maneuver(-15, 0), sw.set_maneuver(0, -15), sw.set_maneuver(0, 0), sw.climb(-6)

sw.set_mode("move")
sw.goto(0, 0)                # return home
sw.land()
`,
  },
  evaluate(r) {
    const sc = (r.extra as { score?: SwarmScore } | undefined)?.score
    const parts: PyPart[] = sc?.parts ?? []
    if (!sc) return { score: 0, max: swarm2.max, passed: false, parts, penalty: 0, feedback: feedback(parts, 0, swarm2.max, false, 0, swarm2.passScore, r.error ?? 'no result') }
    const passed = sc.total >= swarm2.passScore && !r.error
    return { score: Math.round(sc.total), max: swarm2.max, passed, parts, penalty: sc.penalty, feedback: feedback(parts, Math.round(sc.total), swarm2.max, passed, sc.penalty, swarm2.passScore, r.error) }
  },
}

export const TK_PY_TASKS: PyTask[] = [hunter, swarm, swarm2]
export const pyTaskById = (id: string) => TK_PY_TASKS.find((t) => t.id === id)
