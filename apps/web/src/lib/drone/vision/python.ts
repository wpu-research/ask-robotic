// Renk takibi için "Python görevi": mevcut whoop Pyodide worker'ı yeniden kullanılır (lib/drone/whoop/py-client.ts).
// Worker, kullanıcı kodunun control(obs) işlevini JSON gözlemle çağırır ve {"ax","ay","az","yaw"} anahtarlı sözlük bekler.
// Buradaki sözleşme: obs = {w, h, rgb: düz RGB listesi}; dönüş ax = hedef x (px), ay = hedef y (px), az = piksel sayısı.
import type { Img } from './image'

/** Görüntüyü step kat küçültüp (örnekleyerek) JSON gözlemine çevirir. 160×120 / 4 = 40×30 → 3600 sayı. */
export function pyColorObs(img: Img, step = 4): { w: number; h: number; rgb: number[]; step: number } {
  const w = Math.floor(img.w / step), h = Math.floor(img.h / step), rgb: number[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((y * step + (step >> 1)) * img.w + (x * step + (step >> 1))) * 4
    rgb.push(img.data[i], img.data[i + 1], img.data[i + 2])
  }
  return { w, h, rgb, step }
}

/** Worker yanıtı → hedef (tam çözünürlük pikselinde). Hedef yoksa null. */
export function parsePyColor(out: string, step = 4): { cx: number; cy: number; count: number } | null {
  if (out === 'null') return null
  const r = JSON.parse(out) as { ax?: number; ay?: number; az?: number }
  if (!r.az || r.az <= 0 || r.ax === undefined || r.ay === undefined) return null
  return { cx: (r.ax + 0.5) * step, cy: (r.ay + 0.5) * step, count: r.az }
}

export const VISION_PY_EXAMPLE_TR = `# Python ile renk takibi: aşağı bakan kameranın küçültülmüş karesi gelir, KIRMIZI hedefin merkezini bul.
# obs["w"], obs["h"]: kare boyutu (40x30)   obs["rgb"]: piksel başına R, G, B (0-255), satır satır düz liste
# Dönüş: {"ax": hedef x, "ay": hedef y (piksel), "az": hedef piksel sayısı}. Hedef yoksa az = 0.
import colorsys

H_MIN, H_MAX = 340, 20   # kırmızı ton aralığı (derece, 0'ı sarar)
S_MIN, V_MIN = 0.5, 0.35

def control(obs):
    w, h, px = obs["w"], obs["h"], obs["rgb"]
    n, sx, sy = 0, 0.0, 0.0
    for i in range(w * h):
        hue, s, v = colorsys.rgb_to_hsv(px[3 * i] / 255, px[3 * i + 1] / 255, px[3 * i + 2] / 255)
        hue *= 360
        if (hue >= H_MIN or hue <= H_MAX) and s >= S_MIN and v >= V_MIN:
            n += 1
            sx += i % w
            sy += i // w
    if n == 0:
        return {"ax": 0, "ay": 0, "az": 0}
    return {"ax": sx / n, "ay": sy / n, "az": n}
`

export const VISION_PY_EXAMPLE_EN = `# Colour tracking in Python: you get a downsized frame from the downward camera; find the centre of the RED target.
# obs["w"], obs["h"]: frame size (40x30)   obs["rgb"]: R, G, B per pixel (0-255), flat list, row by row
# Return: {"ax": target x, "ay": target y (pixels), "az": number of target pixels}. If there is no target, az = 0.
import colorsys

H_MIN, H_MAX = 340, 20   # red hue range (degrees, wraps through 0)
S_MIN, V_MIN = 0.5, 0.35

def control(obs):
    w, h, px = obs["w"], obs["h"], obs["rgb"]
    n, sx, sy = 0, 0.0, 0.0
    for i in range(w * h):
        hue, s, v = colorsys.rgb_to_hsv(px[3 * i] / 255, px[3 * i + 1] / 255, px[3 * i + 2] / 255)
        hue *= 360
        if (hue >= H_MIN or hue <= H_MAX) and s >= S_MIN and v >= V_MIN:
            n += 1
            sx += i % w
            sy += i // w
    if n == 0:
        return {"ax": 0, "ay": 0, "az": 0}
    return {"ax": sx / n, "ay": sy / n, "az": n}
`
