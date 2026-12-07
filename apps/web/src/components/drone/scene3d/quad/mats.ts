// Drone modeli malzemeleri, dokuları ve ışık/ortam kurulumu ("look"). Dokular public/drone3d (CC0, bkz. NOTICE.txt).
// Malzemeler sahne başına bir kez üretilir ve parçalar arasında paylaşılır (userData.shared): parça atılınca bunlar serbest bırakılmaz.
import * as THREE from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mulberry } from './geo'

export type Quality = 'high' | 'low'
const BASE = '/drone3d'

/** ?dq=low|high ile zorlanır; yoksa donanım ipuçlarına bakar (yazılım GL, az çekirdek/bellek → low). */
export function detectQuality(gl?: WebGLRenderingContext | WebGL2RenderingContext): { q: Quality; forced: boolean } {
  try {
    const url = new URLSearchParams(window.location.search).get('dq')
    if (url === 'low' || url === 'high') return { q: url, forced: true }
    const saved = window.localStorage.getItem('macx-drone-q')
    if (saved === 'low' || saved === 'high') return { q: saved, forced: true }
  } catch { /* depolama kapalı */ }
  const nav = navigator as Navigator & { deviceMemory?: number }
  let renderer = ''
  try {
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    if (gl && ext) renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  } catch { /* yok say */ }
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(renderer)
  const weak = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2
  return { q: soft || weak ? 'low' : 'high', forced: false }
}

export class Mats {
  private memo = new Map<string, THREE.Material>()
  private texMemo = new Map<string, THREE.Texture>()
  private loader = new THREE.TextureLoader()
  aniso = 4
  constructor(public q: Quality) {}

  private tex(name: string, srgb: boolean, rx = 1, ry = rx): THREE.Texture {
    const key = `${name}|${rx}|${ry}`
    let t = this.texMemo.get(key)
    if (!t) {
      t = this.loader.load(`${BASE}/tex/${name}.jpg`)
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(rx, ry)
      t.anisotropy = this.aniso
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
      this.texMemo.set(key, t)
    }
    return t
  }
  private canvas(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
    let t = this.texMemo.get(key) as THREE.CanvasTexture | undefined
    if (!t) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h
      draw(cv.getContext('2d')!)
      t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = this.aniso
      if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
      this.texMemo.set(key, t)
    }
    return t as THREE.CanvasTexture
  }
  private reg<T extends THREE.Material>(key: string, make: () => T): T {
    let m = this.memo.get(key) as T | undefined
    if (!m) { m = make(); m.userData.shared = true; this.memo.set(key, m) }
    return m
  }

  /** Karbon fiber (dokuma doku UV metre cinsinden: 3 cm'de bir tekrar), cila. */
  carbon() {
    return this.reg('carbon', () => new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: this.tex('carbon_c', true, 36), normalMap: this.tex('carbon_n', false, 36), normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: this.tex('carbon_r', false, 36), roughness: 0.55, metalness: 0.15, clearcoat: this.q === 'high' ? 1 : 0, clearcoatRoughness: 0.14,
    }))
  }
  /** Anodize alüminyum (fırçalı doku). */
  alu(hex: number, metal = 0.9) {
    return this.reg(`alu${hex}`, () => new THREE.MeshPhysicalMaterial({
      color: hex, map: this.tex('alu_c', true, 2, 1), normalMap: this.tex('alu_n', false, 2, 1), roughnessMap: this.tex('alu_r', false, 2, 1),
      roughness: 0.75, metalness: metal, clearcoat: 0.3, clearcoatRoughness: 0.3,
    }))
  }
  steel(tint = 0xffffff) {
    return this.reg(`steel${tint}`, () => new THREE.MeshPhysicalMaterial({
      color: tint, map: this.tex('steel_c', true, 1), normalMap: this.tex('steel_n', false, 1), roughnessMap: this.tex('steel_r', false, 1), roughness: 0.7, metalness: 1,
    }))
  }
  /** TPU / mat plastik (renkli). */
  tpu(hex: number) {
    return this.reg(`tpu${hex}`, () => new THREE.MeshPhysicalMaterial({
      color: hex, map: this.tex('plastic_c', true, 1), normalMap: this.tex('plastic_n', false, 3), normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: this.tex('plastic_r', false, 1), roughness: 0.62, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4,
    }))
  }
  /** Silikon / kauçuk (kayış, grometler). */
  rubber(hex: number) {
    return this.reg(`rubber${hex}`, () => new THREE.MeshStandardMaterial({
      color: hex, map: this.tex('rubber_c', true, 2), normalMap: this.tex('rubber_n', false, 3), normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.82, metalness: 0,
    }))
  }
  /** Emaye bakır sargı: yatay tel dokusu. */
  copper() {
    return this.reg('copper', () => {
      const map = this.canvas('copperTex', 128, 128, (c) => {
        c.fillStyle = '#b8652c'; c.fillRect(0, 0, 128, 128)
        for (let y = 0; y < 128; y += 4) { c.fillStyle = y % 8 ? '#e08a45' : '#8a4a1e'; c.fillRect(0, y, 128, 2) }
      }, true)
      map.repeat.set(2, 2)
      return new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, metalness: 0.85, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 })
    })
  }
  std(hex: number, o: THREE.MeshPhysicalMaterialParameters = {}, key = '') {
    return this.reg(`std${hex}${key}`, () => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.55, metalness: 0, ...o }))
  }
  /** Silikon kablo yalıtımı. */
  wire(hex: number) { return this.reg(`wire${hex}`, () => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.42, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.35 })) }
  ic() { return this.std(0x16181c, { roughness: 0.38, metalness: 0.15, clearcoat: 0.4 }, 'ic') }
  gold() { return this.std(0xd9a441, { metalness: 1, roughness: 0.3 }, 'gold') }
  solder() { return this.std(0xc7ccd1, { metalness: 1, roughness: 0.22 }, 'solder') }
  white() { return this.std(0xe9ebe6, { roughness: 0.5 }, 'white') }
  glass() { return this.std(0x06080d, { metalness: 0.9, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: this.q === 'high' ? 0.6 : 0 }, 'glass') }
  /** Yarı saydam renkli polikarbonat pervane. */
  poly(hex: number) {
    return this.reg(`poly${hex}`, () => new THREE.MeshPhysicalMaterial({
      color: hex, roughness: 0.18, metalness: 0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.08, specularIntensity: 1, depthWrite: true,
    }))
  }
  /** Hızlı dönen pervane diski (bulanıklık). */
  blur(hex: number) {
    return this.reg(`blur${hex}`, () => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, map: this.canvas('blurTex', 64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(0.8, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(0, 0, 64, 64)
    }) }))
  }
  /** Lehim maskeli PCB. kind: kart türü; mask: maske rengi; size: kenar (m); hole: montaj deliği aralığı (m). */
  pcb(kind: string, mask: string, size: number, holeSpan: number, label: string) {
    return this.reg(`pcb${kind}${mask}${size}${label}`, () => {
      const map = this.canvas(`pcbTex${kind}${mask}${size}${label}`, 512, 512, (c) => drawPcb(c, kind, mask, size, holeSpan, label))
      return new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, roughness: 0.42, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.3 })
    })
  }
  /** Batarya üst etiketi. */
  batteryLabel(text: string, sub: string, accent: string, dark = true) {
    return this.reg(`bl${text}${sub}${accent}`, () => {
      const map = this.canvas(`blTex${text}${sub}${accent}`, 512, 256, (c) => {
        const g = c.createLinearGradient(0, 0, 512, 256)
        g.addColorStop(0, dark ? '#101319' : '#2b3340'); g.addColorStop(1, dark ? '#1b212c' : '#3d4756')
        c.fillStyle = g; c.fillRect(0, 0, 512, 256)
        c.fillStyle = accent; c.fillRect(0, 0, 512, 22); c.fillRect(0, 234, 512, 22)
        c.fillStyle = '#fff'; c.font = 'bold 46px system-ui, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'
        c.fillText(text, 256, 120)
        c.font = '600 24px system-ui, Arial'; c.fillStyle = '#cbd5e1'; c.fillText(sub, 256, 168)
        c.font = 'bold 22px system-ui, Arial'; c.fillStyle = accent; c.textAlign = 'left'; c.fillText('MacademiaX', 22, 60)
        c.fillStyle = '#fbbf24'; c.beginPath(); c.moveTo(470, 40); c.lineTo(498, 90); c.lineTo(442, 90); c.closePath(); c.fill()
        c.fillStyle = '#111'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('!', 470, 76)
      })
      return new THREE.MeshPhysicalMaterial({ map, roughness: 0.4, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 })
    })
  }
  dispose() {
    for (const m of this.memo.values()) m.dispose()
    for (const t of this.texMemo.values()) t.dispose()
    this.memo.clear(); this.texMemo.clear()
  }
}

function drawPcb(c: CanvasRenderingContext2D, kind: string, mask: string, size: number, holeSpan: number, label: string) {
  const W = 512, k = W / size, rnd = mulberry(kind.length * 977 + label.length * 131 + Math.round(size * 9000))
  c.fillStyle = mask; c.fillRect(0, 0, W, W)
  // iz örgüsü: maskeden biraz açık, 45° kırılmalı Manhattan hatları
  const lighten = c.createLinearGradient(0, 0, W, W)
  lighten.addColorStop(0, 'rgba(255,255,255,0.10)'); lighten.addColorStop(1, 'rgba(255,255,255,0.03)')
  c.strokeStyle = lighten; c.lineWidth = 2.2; c.lineCap = 'round'
  for (let i = 0; i < 70; i++) {
    let x = rnd() * W, y = rnd() * W
    c.beginPath(); c.moveTo(x, y)
    for (let s = 0; s < 4; s++) { const d = rnd() < 0.5 ? 0 : 1, l = 20 + rnd() * 60; if (d) y += (rnd() < 0.5 ? -l : l); else x += (rnd() < 0.5 ? -l : l); c.lineTo(x, y) }
    c.stroke()
  }
  // via'lar
  for (let i = 0; i < 90; i++) { const x = rnd() * W, y = rnd() * W; c.fillStyle = 'rgba(214,170,70,0.55)'; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.arc(x, y, 1, 0, 7); c.fill() }
  // montaj delikleri: altın halka
  const h = holeSpan / 2
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = W / 2 + sx * h * k, y = W / 2 + sy * h * k
    c.fillStyle = '#d9a441'; c.beginPath(); c.arc(x, y, 0.0035 * k, 0, 7); c.fill()
  }
  // yüzey lehim pedleri
  c.fillStyle = '#d6aa46'
  const pad = (x: number, y: number, w: number, hh: number) => { c.fillRect(x, y, w, hh) }
  if (kind === 'esc') {
    for (let i = 0; i < 4; i++) pad(W * 0.1 + i * W * 0.2, 6, 34, 26), pad(W * 0.1 + i * W * 0.2, W - 32, 34, 26)
    pad(W / 2 - 40, W * 0.34, 80, 30); pad(W / 2 - 40, W * 0.62, 80, 30)
  } else {
    for (let i = 0; i < 8; i++) pad(8, W * 0.14 + i * 24, 18, 14), pad(W - 26, W * 0.14 + i * 24, 18, 14)
    for (let i = 0; i < 5; i++) pad(W * 0.2 + i * 40, 8, 20, 14)
  }
  // serigrafi
  c.fillStyle = 'rgba(245,245,240,0.92)'; c.strokeStyle = 'rgba(245,245,240,0.8)'; c.lineWidth = 1.6
  c.font = `bold ${Math.round(W * 0.075)}px system-ui, Arial`; c.textAlign = 'center'; c.fillText(label, W / 2, W * 0.5)
  c.font = `${Math.round(W * 0.035)}px system-ui, Arial`; c.fillText(kind === 'esc' ? 'BAT+  BAT-  M1  M2  M3  M4' : 'RX  TX  SDA  SCL  5V  G', W / 2, W * 0.56)
  for (let i = 0; i < 14; i++) { const x = rnd() * W * 0.8 + W * 0.1, y = rnd() * W * 0.8 + W * 0.1; c.strokeRect(x, y, 14 + rnd() * 18, 7 + rnd() * 9) }
  c.beginPath(); c.arc(W * 0.14, W * 0.14, 9, 0, 7); c.stroke()
  c.font = `${Math.round(W * 0.03)}px system-ui, Arial`; c.textAlign = 'left'; c.fillText('R1 C3 U2 Q4 D1', W * 0.12, W * 0.9)
}

/** Ortam: HDRI (yüksek) ya da küçük oda ortamı (düşük / yükleme sürerken). Gölge: güneş ışığı. */
export interface Look {
  mats: Mats
  quality: Quality
  /** Sahnedeki ana ışığı sürükler (uçuşta drone'u izler). */
  followShadow(pos: THREE.Vector3): void
  setQuality(q: Quality): void
  dispose(): void
}

export function applyLook(opts: {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; quality?: Quality
  /** Gölge çerçevesi yarıçapı (m). */ shadowRadius?: number; shadows?: boolean; adaptive?: boolean; envIntensity?: number; ground?: THREE.Object3D[]
}): Look {
  const { renderer, scene } = opts
  const det = opts.quality ? { q: opts.quality, forced: true } : detectQuality(renderer.getContext())
  let quality: Quality = det.q
  const mats = new Mats(quality)
  mats.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const hostDpr = window.devicePixelRatio || 1
  const applyDpr = () => renderer.setPixelRatio(quality === 'high' ? Math.min(2, hostDpr) : Math.min(1, hostDpr))
  applyDpr()

  const sun = scene.children.find((c) => (c as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight | undefined
  const hemi = scene.children.find((c) => (c as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight | undefined
  const R = opts.shadowRadius ?? 0.35
  const wantShadows = opts.shadows !== false
  const applyShadows = () => {
    const on = wantShadows && quality === 'high'
    renderer.shadowMap.enabled = on
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    if (sun) {
      sun.castShadow = on
      if (on) {
        sun.shadow.mapSize.set(2048, 2048)
        const c = sun.shadow.camera; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 0.05; c.far = R * 14
        sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.0006; sun.shadow.radius = 3
        c.updateProjectionMatrix()
      }
    }
    for (const g of opts.ground ?? []) g.traverse((o) => { (o as THREE.Mesh).receiveShadow = on })
  }
  const sunDir = new THREE.Vector3(0.45, 1, 0.3).normalize()
  if (sun) { sun.position.copy(sunDir).multiplyScalar(R * 6); sun.intensity = 2.4; sun.target.position.set(0, 0, 0); scene.add(sun.target) }
  if (hemi) hemi.intensity = 0.25
  applyShadows()

  const pm = new THREE.PMREMGenerator(renderer)
  let envTex: THREE.Texture | null = null, room: THREE.Texture | null = null, disposed = false
  const setEnv = (t: THREE.Texture) => { scene.environment = t; scene.environmentIntensity = opts.envIntensity ?? 1 }
  const loadRoom = () => { const rt = pm.fromScene(new RoomEnvironment(), 0.04); room = rt.texture; setEnv(room) }
  loadRoom()
  const loadHdri = () => {
    new RGBELoader().load(`${BASE}/hdri/studio_small_09_1k.hdr`, (hdr) => {
      if (disposed) { hdr.dispose(); return }
      hdr.mapping = THREE.EquirectangularReflectionMapping
      const rt = pm.fromEquirectangular(hdr)
      hdr.dispose()
      envTex = rt.texture
      if (quality === 'high') setEnv(envTex)
    })
  }
  if (quality === 'high') loadHdri()

  // yavaş cihazlarda (kullanıcı kalitesini zorlamadıysa) ilk ~100 karede ölçüp yedeğe geçer
  let raf = 0
  if (opts.adaptive !== false && !det.forced && quality === 'high') {
    let n = 0, last = 0, sum = 0
    const tick = (t: number) => {
      if (disposed) return
      if (last && document.visibilityState === 'visible') { sum += Math.min(200, t - last); n++ }
      last = t
      if (n >= 90) { if (sum / n > 38) look.setQuality('low'); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }

  const tmp = new THREE.Vector3()
  const look: Look = {
    mats,
    get quality() { return quality },
    followShadow(pos) {
      if (!sun) return
      sun.target.position.copy(pos)
      sun.position.copy(tmp.copy(sunDir).multiplyScalar(R * 6).add(pos))
    },
    setQuality(q) {
      if (q === quality) return
      quality = q
      mats.q = q
      applyDpr(); applyShadows()
      if (q === 'low') { if (room) setEnv(room) } else if (envTex) setEnv(envTex); else loadHdri()
      renderer.setSize(renderer.domElement.clientWidth, renderer.domElement.clientHeight, false)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      envTex?.dispose(); room?.dispose(); pm.dispose(); mats.dispose()
      scene.environment = null
    },
  } as Look
  return look
}
