// Garaj 3B önizlemesi: seçilen parçalardan bir quad grubu kurar. Birim: metre, y yukarı, burun +x. Yalnız istemcide yüklenir.
import * as THREE from 'three'
import { partById, type Selection } from '@/lib/drone/garaj'
import { std } from './kit'

const MM = 0.001, INCH = 0.0254

function box(w: number, h: number, d: number, color: number, pos: [number, number, number], o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color, o))
  m.position.set(...pos)
  return m
}
function cyl(r: number, h: number, color: number, pos: [number, number, number], seg = 24, o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), std(color, o))
  m.position.set(...pos)
  return m
}

/** Seçime göre yeni bir grup kurar. Eski grubu çağıran kaldırır ve disposeGroup ile serbest bırakır. */
export function buildGarajGroup(sel: Selection): { group: THREE.Group; radius: number } {
  const g = new THREE.Group()
  const frame = partById('frame', sel.frame), motor = partById('motor', sel.motor), esc = partById('esc', sel.esc)
  const prop = partById('prop', sel.prop), bat = partById('battery', sel.battery), fc = partById('fc', sel.fc)
  const rx = partById('rx', sel.rx), vtx = partById('vtx', sel.vtx)
  const wb = (frame?.wheelbaseMm ?? 225) * MM
  const arm = wb / 2, l = arm / Math.SQRT2
  const stackMm = fc?.stack ?? esc?.stack ?? 30.5
  const plate = Math.max(0.05, (stackMm + 12) * MM)
  const spots: Array<[number, number]> = [[l, -l], [l, l], [-l, -l], [-l, l]] // x ileri, z sağ

  if (frame) {
    g.add(box(plate * 1.9, 0.004, plate, 0x1f2937, [0, 0, 0]))
    g.add(box(plate * 1.9, 0.004, plate, 0x1f2937, [0, 0.032, 0]))
    const armW = Math.max(0.008, wb * 0.045)
    for (const [x, z] of spots) {
      const len = arm, ang = Math.atan2(z, x)
      const a = box(len, 0.005, armW, 0x111827, [x / 2, 0, z / 2])
      a.rotation.y = -ang
      g.add(a)
    }
  }
  if (esc) g.add(box(esc.stack * MM + 0.006, 0.004, esc.stack * MM + 0.006, 0xb45309, [0, 0.008, 0]))
  if (fc) g.add(box(fc.stack * MM + 0.006, 0.004, fc.stack * MM + 0.006, 0x15803d, [0, 0.018, 0]))
  if (motor && frame) {
    const r = motor.statorDiaMm * MM * 0.6, h = Math.max(0.012, motor.statorHeightMm * MM + 0.008)
    for (const [x, z] of spots) {
      g.add(cyl(r, h, 0x94a3b8, [x, 0.012, z], 24, { metalness: 0.6, roughness: 0.35 }))
      if (prop) {
        const pr = prop.diameterInch * INCH / 2
        const disc = new THREE.Mesh(new THREE.CircleGeometry(pr, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide }))
        disc.rotation.x = -Math.PI / 2
        disc.position.set(x, 0.03, z)
        g.add(disc)
        for (let b = 0; b < prop.blades; b++) {
          const blade = box(pr, 0.0015, Math.max(0.006, pr * 0.12), 0x0ea5e9, [0, 0.031, 0])
          const pivot = new THREE.Group()
          blade.position.x = pr / 2
          pivot.add(blade)
          pivot.rotation.y = b * Math.PI * 2 / prop.blades + 0.3
          pivot.position.set(x, 0, z)
          g.add(pivot)
        }
      }
    }
  } else if (prop && frame) {
    const pr = prop.diameterInch * INCH / 2
    for (const [x, z] of spots) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(pr, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide }))
      disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.03, z); g.add(disc)
    }
  }
  if (bat) {
    const [L, W, H] = bat.dimsMm
    g.add(box(L * MM, H * MM, W * MM, bat.chem === 'Li-ion' ? 0x6b7280 : 0xdc2626, [-0.005, 0.034 + H * MM / 2, 0]))
  }
  if (rx) {
    g.add(box(0.012, 0.003, 0.008, 0x7c3aed, [-plate * 0.55, 0.012, plate * 0.3]))
    const ant = cyl(0.0008, 0.05, 0x111827, [-plate * 0.55 - 0.02, 0.02, plate * 0.3])
    ant.rotation.z = Math.PI / 2.4
    g.add(ant)
  }
  if (vtx) {
    const big = vtx.system === 'dji' || vtx.system === 'walksnail'
    g.add(box(0.026, 0.02, 0.026, 0x0f172a, [plate * 0.95, 0.025, 0]))
    const lens = cyl(0.008, 0.01, 0x38bdf8, [plate * 0.95 + 0.017, 0.025, 0], 16)
    lens.rotation.z = Math.PI / 2
    g.add(lens)
    if (big || vtx.uartsUsed > 0) g.add(box(0.022, 0.006, 0.022, 0xf59e0b, [-plate * 0.6, 0.02, -plate * 0.3]))
  }
  const radius = Math.max(0.12, arm + (prop ? prop.diameterInch * INCH / 2 : 0.06))
  return { group: g, radius }
}

export function disposeGroup(g: THREE.Group) {
  g.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const x of mats) x.dispose()
  })
}
