// Seviye 4-6 yeni ünitelerin kod örnekleri (15-22 ve 23'ün taşıma katmanı, 24'ün kabul denetimi). Kod aynı, yalnız yorumlar dile göre: c(tr, en).
// Her Python parçası saf Python'dur (ağ ve kurulum gerektirmeyenler) ve ders sayfasındaki çıktıyla aynı sonucu verir; sayılar araçlarla tutarlıdır.
import type { CodeBlock } from '@/lib/robotik/course'
import type { Lang } from './course'

type Src = (c: (tr: string, en: string) => string) => string
const block = (lang: Lang, tr: string, en: string, src: Src): CodeBlock => ({ title: lang === 'en' ? en : tr, src: src((a, b) => (lang === 'en' ? b : a)) })

// ---------------------------------------------------------------- Ü15
export const kalman1dPy = (l: Lang) => block(l, 'Python: 1B Kalman süzgeci ve durağan kazanç', 'Python: a 1D Kalman filter and its steady-state gain', (c) => `import random

def kalman_1d(zs, q, r, dt, p0=4.0):
    x, p, out = zs[0], p0, []
    for z in zs:
        p += q * dt                  # ${c('tahmin: model "yükseklik aynı kalır", belirsizlik büyür', 'predict: the model says "altitude stays the same", uncertainty grows')}
        k = p / (p + r)              # ${c('kazanç: ölçüme ne kadar güvenelim (0..1)', 'gain: how much to trust the measurement (0..1)')}
        x += k * (z - x)             # ${c('güncelleme: yeniliği (z - x) kazançla ekle', 'update: add the innovation (z - x) scaled by the gain')}
        p *= 1 - k                   # ${c('ölçüm belirsizliği azaltır', 'a measurement reduces uncertainty')}
        out.append((x, k))
    return out

def steady_gain(q, r, dt):
    a = q * dt                       # ${c('kararlı hâlde P⁻² - a·P⁻ - a·R = 0', 'at steady state P⁻² - a·P⁻ - a·R = 0')}
    p_minus = (a + (a * a + 4 * a * r) ** 0.5) / 2
    return p_minus / (p_minus + r)

rng = random.Random(7)               # ${c('sabit tohum: sonuç hep aynı', 'fixed seed: same result every run')}
truth = [2.0] * 50 + [2.0 + 0.1 * i for i in range(40)] + [6.0] * 110
zs = [t + rng.gauss(0, 0.8) for t in truth]     # ${c('barometre: σ = 0,8 m', 'barometer: sigma = 0.8 m')}
est = kalman_1d(zs, q=0.05, r=0.64, dt=0.1)
rms = lambda e: (sum(v * v for v in e) / len(e)) ** 0.5
print("meas_rms", round(rms([z - t for z, t in zip(zs, truth)]), 2))
print("filt_rms", round(rms([e[0] - t for e, t in zip(est, truth)]), 2))
print("steady_K", round(steady_gain(0.05, 0.64, 0.1), 3), "last_K", round(est[-1][1], 3))`)

export const fusionPy = (l: Lang) => block(l, 'Python: GPS + IMU füzyonu (konum, hız), GPS kesintisiyle', 'Python: GPS + IMU fusion (position, velocity) with a GPS outage', (c) => `import math, random

def run(outage=None, seed=3):
    rng = random.Random(seed)
    dt, n, bias = 0.01, 6000, 0.08             # ${c('100 Hz IMU, 60 s, ivme sapması 0,08 m/s²', '100 Hz IMU, 60 s, acceleration bias 0.08 m/s²')}
    R, sa, q_acc = 1.5 ** 2, 0.1, 1.0          # ${c('GPS varyansı, IMU gürültüsü, süzgecin IMU\'ya güvensizliği (Q)', 'GPS variance, IMU noise, the filter distrust of the IMU (Q)')}
    p = v = 0.0                                # ${c('gerçek durum', 'true state')}
    xp = xv = 0.0                              # ${c('süzgeç tahmini', 'filter estimate')}
    P = [[1.0, 0.0], [0.0, 1.0]]
    err, err_out = [], []
    for i in range(n):
        t = i * dt
        a = 0.5 * math.sin(0.4 * t)            # ${c('gerçek ivme', 'true acceleration')}
        p += v * dt + 0.5 * a * dt * dt
        v += a * dt
        am = a + bias + rng.gauss(0, sa)       # ${c('IMU ölçümü: sapmalı ve gürültülü', 'IMU reading: biased and noisy')}
        # ${c('tahmin: IMU ile ilerle, belirsizlik büyür', 'predict: advance with the IMU, uncertainty grows')}
        xp += xv * dt + 0.5 * am * dt * dt
        xv += am * dt
        q = q_acc ** 2                         # ${c('sapmayı modellemediğimiz için Q\'yu şişir', 'inflate Q because we do not model the bias')}
        P = [[P[0][0] + dt * (P[1][0] + P[0][1]) + dt * dt * P[1][1] + q * dt ** 4 / 4, P[0][1] + dt * P[1][1] + q * dt ** 3 / 2],
             [P[1][0] + dt * P[1][1] + q * dt ** 3 / 2, P[1][1] + q * dt * dt]]
        gps_on = i % 20 == 0 and not (outage and outage[0] <= t < outage[1])   # ${c('5 Hz GPS', '5 Hz GPS')}
        if gps_on:
            z = p + rng.gauss(0, 1.5)
            s = P[0][0] + R
            k0, k1 = P[0][0] / s, P[1][0] / s
            y = z - xp                         # ${c('yenilik', 'innovation')}
            xp, xv = xp + k0 * y, xv + k1 * y
            P = [[(1 - k0) * P[0][0], (1 - k0) * P[0][1]], [P[1][0] - k1 * P[0][0], P[1][1] - k1 * P[0][1]]]
        err.append(abs(xp - p))
        if outage and outage[0] <= t < outage[1]:
            err_out.append(abs(xp - p))
    rms = lambda e: (sum(x * x for x in e) / len(e)) ** 0.5
    return rms(err), (rms(err_out) if err_out else None)

print("gps ok  ", run())
print("outage  ", run(outage=(25, 40)))        # ${c('25-40 s arası GPS yok: hata t² ile büyür', 'no GPS from 25 to 40 s: the error grows with t²')}
print("bias-only 10 s:", 0.5 * 0.08 * 10 ** 2, "m")`)

// ---------------------------------------------------------------- Ü16
export const missionSafetyPy = (l: Lang) => block(l, 'Python: geofence, eve dönüş maliyeti ve failsafe önceliği', 'Python: geofence, return cost and failsafe priority', (c) => `import math

def point_in_polygon(p, poly):
    x, y, inside = p[0], p[1], False
    j = len(poly) - 1
    for i in range(len(poly)):                  # ${c('ışın atma: sağa giden ışın kenarları kaç kez keser?', 'ray casting: how many edges does a ray to the right cross?')}
        (xi, yi), (xj, yj) = poly[i], poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside

def return_cost_pct(pos, home, vmax=8.0, base=0.04, v2=0.004, scale=1.0):
    # ${c('mesafe / hız = süre; süre × vmax\'taki tüketim (%/s)', 'distance / speed = time; time x drain at vmax (% per s)')}
    d = math.hypot(pos[0] - home[0], pos[1] - home[1])
    return d / vmax * (base + v2 * vmax ** 2) * scale

def failsafe(mode, battery, link_lost_s, pos, fence, rtl_pct=25, crit_pct=10, link_timeout=3):
    if mode in ("land", "landed"):
        return None
    if battery <= crit_pct:
        return "land: battery-critical"         # ${c('en yüksek öncelik: olduğu yerde in', 'highest priority: land where you are')}
    if mode == "mission":
        if battery <= rtl_pct:
            return "rtl: battery"
        if link_lost_s >= link_timeout:
            return "rtl: link"
        if not point_in_polygon(pos, fence):
            return "rtl: geofence"
    return None

fence = [(0, 0), (200, 0), (200, 140), (0, 140)]
print(point_in_polygon((80, 40), fence), point_in_polygon((210, 40), fence))   # True False
print(round(return_cost_pct((140, 20), (20, 20)), 2), "%")                      # ${c('120 m: ≈ 4,4 %', '120 m: about 4.4 %')}
print(failsafe("mission", 24, 0, (80, 40), fence), failsafe("mission", 9, 5, (80, 40), fence))`)

// ---------------------------------------------------------------- Ü17
export const crsfPy = (l: Lang) => block(l, 'Python: CRSF RC paketi, CRC8 ve bozulma denemesi', 'Python: a CRSF RC packet, its CRC8 and a corruption test', (c) => `def crc8(data, poly=0xD5):
    crc = 0
    for b in data:
        crc ^= b
        for _ in range(8):
            crc = ((crc << 1) ^ poly) & 0xFF if crc & 0x80 else (crc << 1) & 0xFF
    return crc

def us_to_ticks(us):                           # ${c('988..2012 µs → 172..1811 (11 bit)', '988..2012 us to 172..1811 (11 bits)')}
    return max(0, min(2047, round((us - 1500) * 8 / 5 + 992)))

def pack(ticks):                               # ${c('16 kanal × 11 bit = 22 bayt, en düşük bit önce', '16 channels x 11 bits = 22 bytes, least significant bit first')}
    bits = 0
    for i, t in enumerate(ticks):
        bits |= (t & 0x7FF) << (11 * i)
    return list(bits.to_bytes(22, "little"))

def build(ticks):
    body = [0x16] + pack(ticks)                # ${c('tip 0x16 + yük', 'type 0x16 + payload')}
    return [0xC8, len(body) + 1] + body + [crc8(body)]   # ${c('adres, uzunluk (tip+yük+CRC), ..., CRC', 'address, length (type+payload+CRC), ..., CRC')}

def check(frame):
    if len(frame) != frame[1] + 2:
        return "length error"
    return "ok" if crc8(frame[2:-1]) == frame[-1] else "crc error"

frame = build([us_to_ticks(us) for us in [1500, 1500, 1000, 1500, 1000, 1500, 1500, 1500]] + [992] * 8)
print(len(frame), check(frame))                # ${c('26 bayt, ok', '26 bytes, ok')}
for idx, name in [(0, "address"), (1, "length"), (2, "type"), (10, "payload"), (25, "crc")]:
    bad = list(frame)
    bad[idx] ^= 1                              # ${c('bir bit bozul', 'flip one bit')}
    print(name, check(bad))                    # ${c('adres hariç hepsi yakalanır: CRC adresi kapsamaz', 'all caught except the address: the CRC does not cover it')}`)

export const linkBudgetPy = (l: Lang) => block(l, 'Python: serbest uzay yol kaybı ve paket hızına göre menzil', 'Python: free-space path loss and range by packet rate', (c) => `import math

def fspl_db(d_km, f_mhz):
    return 20 * math.log10(d_km) + 20 * math.log10(f_mhz) + 32.44

def range_km(tx_dbm, gain_db, sens_dbm, fade_db, f_mhz=2400):
    allowed = tx_dbm + gain_db - sens_dbm - fade_db      # ${c('izin verilen yol kaybı', 'allowed path loss')}
    return 10 ** ((allowed - 20 * math.log10(f_mhz) - 32.44) / 20)

print(round(fspl_db(1, 2400), 1), "dB")                  # ${c('2,4 GHz, 1 km: ≈ 100 dB', '2.4 GHz at 1 km: about 100 dB')}
for name, hz, sens in [("50 Hz", 50, -117), ("150 Hz", 150, -112), ("250 Hz", 250, -108), ("500 Hz", 500, -105)]:
    print(name, round(1000 / hz, 1), "ms", round(range_km(20, 4, sens, 10), 1), "km")   # ${c('duyarlılıklar yaklaşık, varsayım', 'sensitivities are approximate assumptions')}`)

// ---------------------------------------------------------------- Ü18
export const offboardMavsdkPy = (l: Lang) => block(l, 'MAVSDK-Python: offboard kipi, 10 Hz setpoint akışı', 'MAVSDK-Python: offboard mode with a 10 Hz setpoint stream', (c) => `import asyncio
from mavsdk import System
from mavsdk.offboard import OffboardError, PositionNedYaw, VelocityNedYaw

async def main():
    drone = System()
    await drone.connect(system_address="udpin://0.0.0.0:14540")
    await drone.action.arm()
    # ${c('kural: offboard\'a geçmeden ÖNCE setpoint akışı başlamış olmalı', 'rule: the setpoint stream must already be running BEFORE switching to offboard')}
    await drone.offboard.set_position_ned(PositionNedYaw(0.0, 0.0, 0.0, 0.0))
    try:
        await drone.offboard.start()
    except OffboardError as e:
        print("offboard refused:", e._result.result)
        await drone.action.disarm()
        return
    for _ in range(100):                        # ${c('10 s boyunca her 0,1 s\'de yenile (≥ 2 Hz)', 'refresh every 0.1 s for 10 s (>= 2 Hz)')}
        await drone.offboard.set_position_ned(PositionNedYaw(0.0, 0.0, -5.0, 0.0))   # ${c('NED: 5 m yukarı = z -5', 'NED: 5 m up = z -5')}
        await asyncio.sleep(0.1)
    for _ in range(50):                         # ${c('5 s: 2 m/s kuzeye', '5 s: 2 m/s north')}
        await drone.offboard.set_velocity_ned(VelocityNedYaw(2.0, 0.0, 0.0, 0.0))
        await asyncio.sleep(0.1)
    await drone.offboard.stop()                 # ${c('akış kesilirse PX4 failsafe\'e geçer; bilerek bırakmak için stop()', 'if the stream stops PX4 triggers a failsafe; leave on purpose with stop()')}
    await drone.action.land()

asyncio.run(main())`)

export const modesPy = (l: Lang) => block(l, 'Python: uçuş kipi gereksinimleri (öğretim modeli)', 'Python: flight-mode requirements (a teaching model)', (c) => `# ${c('Basitleştirilmiş model: gerçek gereksinimler PX4 belgesindeki kip sayfalarında', 'Simplified model: the real requirements are on the PX4 docs mode pages')}
NEEDS = {
    "Stabilized": set(),
    "Acro": set(),
    "Altitude": {"height"},
    "Position": {"local_pos"},
    "Hold": {"local_pos"},
    "Mission": {"global_pos", "home"},
    "Return": {"global_pos", "home"},
    "Offboard": {"local_pos", "setpoint_stream"},
}
ARDUPILOT = {"Stabilized": "Stabilize", "Altitude": "AltHold", "Position": "Loiter", "Mission": "Auto", "Return": "RTL", "Offboard": "Guided"}   # ${c('yaklaşık karşılıklar', 'approximate counterparts')}

def available(health):
    return sorted(m for m, need in NEEDS.items() if need <= health)

full = {"height", "local_pos", "global_pos", "home", "setpoint_stream"}
print(available(full))
print(available(full - {"global_pos", "local_pos"}))     # ${c('GPS kayboldu: konum kipleri gider, el kipleri kalır', 'GPS lost: position modes go, manual modes stay')}
print(available(full - {"setpoint_stream"}))              # ${c('akış kesildi: Offboard gider', 'stream stopped: Offboard goes')}`)

// ---------------------------------------------------------------- Ü19
export const colorTrackPy = (l: Lang) => block(l, 'Python: renk maskesi, hedef merkezi ve pikselden metreye hız komutu', 'Python: colour mask, target centre and a pixel-to-metre velocity command', (c) => `import colorsys, math

W, H, FOV = 160, 120, 90.0
F_PX = (W / 2) / math.tan(math.radians(FOV / 2))     # ${c('odak uzaklığı, piksel: 80', 'focal length in pixels: 80')}

def is_red(rgb):
    h, s, v = colorsys.rgb_to_hsv(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255)
    return (h * 360 >= 340 or h * 360 <= 20) and s >= 0.5 and v >= 0.4    # ${c('kırmızı ton 0° çizgisini sarar', 'red hue wraps through 0 degrees')}

def centroid(img):
    pts = [(x, y) for y in range(H) for x in range(W) if is_red(img[y][x])]
    if not pts:
        return None                              # ${c('hedef yok: arama davranışına geç', 'no target: switch to the search behaviour')}
    return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)

def command(c_px, z, kp=1.4, v_max=1.2):
    right = (c_px[0] - W / 2) * z / F_PX         # ${c('piksel hatası × yükseklik / odak uzaklığı = metre', 'pixel error x altitude / focal length = metres')}
    fwd = (H / 2 - c_px[1]) * z / F_PX
    vx, vy = kp * fwd, kp * right
    s = math.hypot(vx, vy)
    if s > v_max:
        vx, vy = vx * v_max / s, vy * v_max / s
    return round(right, 2), round(fwd, 2), round(vx, 2), round(vy, 2)

img = [[(205, 205, 200)] * W for _ in range(H)]  # ${c('gri zemin + (100, 40) merkezli kırmızı disk', 'grey floor + a red disc centred at (100, 40)')}
for y in range(H):
    for x in range(W):
        if (x - 100) ** 2 + (y - 40) ** 2 <= 36:
            img[y][x] = (215, 40, 40)
c_px = centroid(img)
print(c_px, command(c_px, z=2.0))                # ${c('(100, 40): sağa 0,5 m, ileri 0,5 m', '(100, 40): 0.5 m right, 0.5 m forward')}
print(command(c_px, z=0.6))                      # ${c('alçakta aynı piksel daha az metre eder', 'the same pixel error is fewer metres when low')}`)

// ---------------------------------------------------------------- Ü20
export const detectPy = (l: Lang) => block(l, 'Python: IoU, NMS, kesinlik/anma ve kilit koşulu', 'Python: IoU, NMS, precision/recall and a lock condition', (c) => `def iou(a, b):                                   # ${c('kutu: (x, y, w, h, skor, sınıf), x-y sol üst köşe', 'box: (x, y, w, h, score, class), x-y is the top-left corner')}
    ix = max(0, min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = a[2] * a[3] + b[2] * b[3] - inter
    return inter / union if union else 0.0

def nms(boxes, score_thr=0.5, iou_thr=0.5):
    order = sorted((b for b in boxes if b[4] >= score_thr), key=lambda b: -b[4])
    kept = []
    for b in order:                              # ${c('en yüksek skordan başla; aynı sınıfta çakışanı bastır', 'start from the highest score; suppress same-class overlaps')}
        if all(k[5] != b[5] or iou(k, b) <= iou_thr for k in kept):
            kept.append(b)
    return kept

def evaluate(dets, truth, match_iou=0.5):
    used, tp = set(), 0
    for d in sorted(dets, key=lambda b: -b[4]):
        best = max(((iou(d, t), i) for i, t in enumerate(truth) if i not in used and t[5] == d[5]), default=(0, -1))
        if best[0] >= match_iou:
            used.add(best[1])
            tp += 1
    fp, fn = len(dets) - tp, len(truth) - tp
    return tp, fp, fn, tp / max(1, len(dets)), tp / max(1, len(truth))

def lock_ok(box, W=1280, H=720):
    # ${c('TEKNOFEST Avcı kuralı (varsayılan ölçüt): merkez ekranın ortadaki %50 x %80\'inde, genişlik ≥ %5', 'TEKNOFEST Hunter rule (default metric): centre inside the central 50% x 80% of the screen, width >= 5%')}
    cx, cy = box[0] + box[2] / 2, box[1] + box[3] / 2
    return 0.25 * W <= cx <= 0.75 * W and 0.1 * H <= cy <= 0.9 * H and box[2] / W >= 0.05

truth = [(100, 60, 40, 80, 1.0, "person"), (220, 120, 70, 40, 1.0, "car")]
dets = [(104, 62, 40, 78, 0.9, "person"), (98, 58, 44, 82, 0.6, "person"), (222, 118, 68, 42, 0.8, "car"), (10, 10, 30, 30, 0.3, "person")]
print(round(iou(dets[0], dets[1]), 2))           # ${c('aynı kişi için iki kutu: yüksek IoU', 'two boxes for the same person: high IoU')}
for thr in (0.2, 0.5):
    print(thr, evaluate(nms(dets, thr), truth))  # ${c('düşük eşik yanlış alarm (FP) getirir', 'a low threshold lets a false alarm (FP) in')}
print(lock_ok((600, 300, 90, 60)), lock_ok((10, 300, 90, 60)))`)

// ---------------------------------------------------------------- Ü21
export const lidarPy = (l: Lang) => block(l, 'Python: sanal lidar ve BendyRuler benzeri yön seçimi', 'Python: a virtual lidar and a BendyRuler-like heading choice', (c) => `import math

def cast(obstacles, ox, oy, ang, max_r=6.0):     # ${c('engeller: (cx, cy, r) daireleri', 'obstacles: (cx, cy, r) circles')}
    best, dx, dy = max_r, math.cos(ang), math.sin(ang)
    for cx, cy, r in obstacles:
        fx, fy = ox - cx, oy - cy
        b, c = fx * dx + fy * dy, fx * fx + fy * fy - r * r
        disc = b * b - c
        if disc >= 0 and -b - math.sqrt(disc) >= 0:
            best = min(best, -b - math.sqrt(disc))
    return best

def hits(obstacles, pos, n=72, max_r=6.0):       # ${c('72 ışın = 5° aralık', '72 rays = 5 degree spacing')}
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        d = cast(obstacles, pos[0], pos[1], a, max_r)
        if d < max_r:
            pts.append((pos[0] + d * math.cos(a), pos[1] + d * math.sin(a)))
    return pts

def margin(pts, pos, ang, look, radius):         # ${c('bu yönde engele yarıçaptan yaklaşmadan gidilebilen uzaklık', 'how far one can go this way without coming closer than the radius')}
    s = 0.1
    while s <= look:
        px, py = pos[0] + s * math.cos(ang), pos[1] + s * math.sin(ang)
        if any((q[0] - px) ** 2 + (q[1] - py) ** 2 < radius ** 2 for q in pts):
            return s - 0.1
        s += 0.1
    return look

def plan(pts, pos, goal, radius=0.35, look=2.5, w_margin=1.0, w_goal=1.3):
    bearing, best = math.atan2(goal[1] - pos[1], goal[0] - pos[0]), None
    for k in range(36):                          # ${c('36 aday yön, 10° aralık', '36 candidate headings, 10 degree spacing')}
        off = math.radians(10 * k)
        off -= 2 * math.pi if off > math.pi else 0
        m = margin(pts, pos, bearing + off, look, radius)
        if m < 0.5:
            continue                             # ${c('uygun değil', 'not feasible')}
        score = w_margin * m / look + w_goal * math.cos(off)
        if best is None or score > best[0]:
            best = (score, bearing + off)
    return None if best is None else best[1]     # ${c('None: sıkıştı', 'None: stuck')}

obstacles = [(4.0, 0.0, 0.8)]                    # ${c('(0,0)\'dan (8,0)\'a giden yolun üstünde bir engel', 'an obstacle on the way from (0,0) to (8,0)')}
pos, goal, steps, near = (0.0, 0.0), (8.0, 0.0), 0, 9.0
while math.hypot(goal[0] - pos[0], goal[1] - pos[1]) > 0.3 and steps < 400:
    h = plan(hits(obstacles, pos), pos, goal)
    if h is None:
        break
    pos = (pos[0] + 0.1 * math.cos(h), pos[1] + 0.1 * math.sin(h))   # ${c('1 m/s, 0,1 s adım', '1 m/s, 0.1 s step')}
    steps += 1
    near = min(near, math.hypot(pos[0] - 4.0, pos[1]))   # ${c('engel merkezine en yakın an', 'closest approach to the obstacle centre')}
print(steps, [round(v, 2) for v in pos], round(near, 2))   # ${c('near > 0,8 (engel yarıçapı): çarpmadı', 'near > 0.8 (obstacle radius): no collision')}`)

// ---------------------------------------------------------------- Ü22
export const orbMatchPy = (l: Lang) => block(l, 'Python: ikili tanımlayıcı eşleme (Hamming, oran testi)', 'Python: binary descriptor matching (Hamming, ratio test)', (c) => `def hamming(a, b):
    return bin(a ^ b).count("1")                 # ${c('farklı bit sayısı', 'number of differing bits')}

def match(map_descs, d, thr=8, margin=4):
    ds = sorted((hamming(m, d), i) for i, m in enumerate(map_descs))
    if not ds:
        return -1
    best = ds[0]
    second = ds[1][0] if len(ds) > 1 else 99
    # ${c('yeterince yakın VE ikinci en iyiden belirgin yakın değilse eşleşme sayma (aldatıcı benzerlik)', 'accept only if close enough AND clearly better than the runner-up (ambiguous look-alikes)')}
    return best[1] if best[0] <= thr and best[0] + margin <= second else -1

landmarks = [0b1011_0010_1110_0001_0101_1100_0011_1010, 0b0100_1101_0001_1110_1010_0011_1100_0101, 0xDEADBEEF]
seen = landmarks[0] ^ 0b101                      # ${c('aynı işaret, 2 bit bozuk', 'the same landmark with 2 flipped bits')}
print(match(landmarks, seen), match(landmarks, 0x12345678))   # ${c('0 ve -1', '0 and -1')}`)

export const loopClosurePy = (l: Lang) => block(l, 'Python: odometri kayması ve döngü kapatmayla düzeltme', 'Python: odometry drift and correction at loop closure', (c) => `import math, random

def square_steps(side=25, step=0.1):
    # ${c('4 kenarlı kare yol: 100 adım, her kenarın sonunda 90° dön, başladığı yere döner', 'a four-sided square path: 100 steps, turn 90 degrees at the end of each side, returns to the start')}
    return [(step, math.pi / 2 if i % side == side - 1 else 0.0) for i in range(4 * side)]

def measure(steps, scale_err, head_bias, noise, seed=5):
    rng = random.Random(seed)                    # ${c('odometri: ölçek hatası, yön sapması, gürültü', 'odometry: scale error, heading bias, noise')}
    return [(d * (1 + scale_err) + rng.gauss(0, noise), t + head_bias + rng.gauss(0, noise / 10)) for d, t in steps]

def integrate(odo):
    x = y = th = 0.0
    out = [(0.0, 0.0)]
    for d, t in odo:                             # ${c('ölü hesap: her adımı öncekinin üstüne ekle, hata birikir', 'dead reckoning: add each step on the previous one, so the error accumulates')}
        x += d * math.cos(th)
        y += d * math.sin(th)
        th += t
        out.append((x, y))
    return out, th

def close_loop(odo, expected_heading):
    n = len(odo)
    path, th = integrate(odo)
    fix = (th - expected_heading) / n            # ${c('başlangıç işaretleri yeniden görüldü: yön hatası adımlara eşit paylaştırılır', 'start landmarks were seen again: the heading error is shared equally among the steps')}
    path, _ = integrate([(d, t - fix) for d, t in odo])
    rx, ry = path[-1]                            # ${c('kalan konum artığı: son nokta (0,0) olmalı; yol boyunca doğrusal dağıt', 'remaining position residual: the end should be (0,0); spread it linearly along the path')}
    return [(x - rx * i / n, y - ry * i / n) for i, (x, y) in enumerate(path)]

truth, _ = integrate(square_steps())             # ${c('hatasız yol', 'the error-free path')}
odo = measure(square_steps(), scale_err=0.015, head_bias=0.003, noise=0.012)
dr, _ = integrate(odo)
fixed = close_loop(odo, expected_heading=2 * math.pi)
rms = lambda p: (sum((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 for a, b in zip(p, truth)) / len(p)) ** 0.5
print("end error", round(math.hypot(*dr[-1]), 2), "->", round(math.hypot(*fixed[-1]), 2), "m")
print("rms", round(rms(dr), 2), "->", round(rms(fixed), 2), "m")`)

// ---------------------------------------------------------------- Ü23
export const portPy = (l: Lang) => block(l, 'Python: sanal koddan gerçek koda taşıma katmanı (ENU ↔ NED)', 'Python: a layer for porting virtual code to real code (ENU to NED)', (c) => `import math

def enu_to_ned(x, y, z):
    return y, x, -z                              # ${c('kuzey = y, doğu = x, aşağı = -z', 'north = y, east = x, down = -z')}

def yaw_enu_to_ned_deg(yaw_rad):
    # ${c('ENU: x\'ten saat yönü tersine; NED: kuzeyden saat yönünde', 'ENU: counter-clockwise from x; NED: clockwise from north')}
    return (90.0 - math.degrees(yaw_rad)) % 360.0

class Vehicle:
    # ${c('görev kodu yalnız bu arayüzü bilir; sim ve gerçek araç aynı yöntemleri sunar', 'mission code only knows this interface; sim and real vehicle expose the same methods')}
    async def takeoff(self, h): ...
    async def goto(self, x, y, z): ...
    async def land(self): ...

class SimVehicle(Vehicle):
    # ${c('macx_drone (ENU) çağrılarına sarar; kod sayfasındaki betikler bununla çalışır', 'wraps macx_drone (ENU) calls; the scripts on the code page run with this')}
    async def goto(self, x, y, z):
        import macx_drone as drone
        drone.goto(x, y, z)

class MavsdkVehicle(Vehicle):
    def __init__(self, system):
        self.s = system
    async def goto(self, x, y, z):
        from mavsdk.offboard import PositionNedYaw
        n, e, d = enu_to_ned(x, y, z)            # ${c('çerçeve dönüşümü TEK yerde', 'the frame conversion lives in ONE place')}
        await self.s.offboard.set_position_ned(PositionNedYaw(n, e, d, 0.0))   # ${c('akışı ≥ 2 Hz yenile', 'refresh the stream at >= 2 Hz')}

print(enu_to_ned(2.0, 0.0, 1.0), yaw_enu_to_ned_deg(0.0))   # ${c('(0.0, 2.0, -1.0) ve 90.0', '(0.0, 2.0, -1.0) and 90.0')}`)

// ---------------------------------------------------------------- Ü24
export const acceptancePy = (l: Lang) => block(l, 'Python: bitirme görevlerinin kabul denetimi', 'Python: acceptance checks for the capstone tasks', (c) => `def check_search(scenes, min_p=0.9, min_r=0.9):
    # ${c('scenes: (tp, fp, fn) listesi; AYNI eşik ayarıyla her sahne için', 'scenes: list of (tp, fp, fn); the SAME threshold setting for every scene')}
    res = []
    for tp, fp, fn in scenes:
        p, r = tp / max(1, tp + fp), tp / max(1, tp + fn)
        res.append(p >= min_p and r >= min_r)
    return all(res), res

def check_course(laps, gates, hits, want_laps=10, want_gates=41, max_lap_s=5.0):
    ok = len(laps) == want_laps and gates == want_gates and hits == 0 and max(laps) <= max_lap_s
    return ok

def check_landing(runs, max_err_m=0.12, max_time_s=20.0):
    # ${c('runs: (son hata m, süre s)', 'runs: (final error m, time s)')}
    return all(e <= max_err_m and t <= max_time_s for e, t in runs)

print(check_search([(5, 0, 0), (5, 0, 0), (5, 1, 0)]))          # ${c('üçüncü sahne: kesinlik 0,83 → geçmez', 'third scene: precision 0.83 so it fails')}
print(check_course([3.4] * 10, gates=41, hits=0))
print(check_landing([(0.042, 8.1), (0.019, 12.8), (0.073, 9.4)]))`)
