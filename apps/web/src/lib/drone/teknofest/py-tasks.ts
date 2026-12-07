// TEKNOFEST otonom Python görevleri: Avcı Drone (tek drone, macx_drone + macx_hunter) ve Sürü İHA (3 drone, macx_swarm).
// Klasik DRONE_TASKS dizisinden ayrıdır (iz tabanlı 0-100 puan); bunların puanı şartname ölçeğindedir. DOM yok.
import type { Sample } from '../pyodide/bridge'
import type { RunRequest } from '../pyodide/protocol'
import type { Bi } from './common'
import { AVCI_RULES } from './avci'
import { HUNTER_SEED, HUNTER_START_ENU, evaluateHunter } from './hunter'
import { G1_GRAPH_MAX, type SwarmScore } from './swarm'

export interface PyRun { trajectory: Sample[]; calls: Record<string, number>; crashed: boolean; error?: string | null; extra?: unknown }
export interface PyPart { id: string; label: Bi; points: number; max: number }
export interface PyEvaluation { score: number; max: number; passed: boolean; parts: PyPart[]; penalty: number; feedback: Bi }

export interface PyTask {
  id: 'hunter' | 'swarm'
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
    tr: '3 İHA, 15 m irtifada, 5 m aralıkla başlar. QR1\'den başla; her QR bir komut verir: formasyon (okbaşı/çizgi/V), irtifa (5-30 m), birey çıkar (renkli alana indir) ya da ekle (sürüye kat) ve sıradaki QR (0 = eve dön). Şartname Tablo 5 ağırlıkları: formasyon 15, rotasyon 5, navigasyon (QR okuma) 5, irtifa 5, birey çıkarma 30, ekleme 20 puan (bu grafta toplam 235; pitch/roll manevrası yok). Renkli alana iniş: merkezden 2,5 m içinde. Çarpışma −20, 10 m altına inme −20.',
    en: '3 UAVs start at 15 m altitude, 5 m apart. Start at QR1; each QR gives a command: formation (arrow/line/V), altitude (5-30 m), detach (land on a coloured area) or attach (rejoin the swarm), and the next QR (0 = return home). Rulebook Table 5 weights: formation 15, rotation 5, navigation (QR read) 5, altitude 5, detach 30, attach 20 points (235 in total on this graph; no pitch/roll manoeuvre). Landing on a coloured area: within 2.5 m of the centre. Collision −20, dropping below 10 m −20.',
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
    cmd = sw.read_qr()   # {'id', 'next', 'formation', 'altitude', 'detach', 'attach'}
    print(cmd)
    # TODO: komutu uygula:
    #   sw.set_formation(cmd["formation"])   sw.set_altitude(cmd["altitude"])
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
    cmd = sw.read_qr()   # {'id', 'next', 'formation', 'altitude', 'detach', 'attach'}
    print(cmd)
    # TODO: apply the command:
    #   sw.set_formation(cmd["formation"])   sw.set_altitude(cmd["altitude"])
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

export const TK_PY_TASKS: PyTask[] = [hunter, swarm]
export const pyTaskById = (id: string) => TK_PY_TASKS.find((t) => t.id === id)
