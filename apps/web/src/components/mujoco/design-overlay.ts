// Tasarım sahnesinde ana görünüm, sağdaki "Robotunu tasarla" önizlemesiyle aynı görünsün:
// LEGO tarzı tasarım modeli fizik gövdesine (`govde`) yapıştırılır, o gövdenin düz kutuları gizlenir.
// Tekerler ayrı fizik gövdeleridir; onları MuJoCo çizmeye devam eder (dönerler).
// Ayrıca şasi üstünde görünmez bir seçim düzlemi verir: ana sahnede hücreye tıklayıp parça yerleştirilir.
import * as THREE from 'three'
import { cellHighlight, makeDesignModel } from '@/components/three/design-model'
import { CHASSIS, PARTS, PITCH, type RobotDesign } from '@/lib/mikro/tasarim'
import type { Sim } from '@/lib/mujoco/engine'

export interface DesignOverlay {
  /** Her karede gövdenin duruşunu izler. */
  sync(sim: Sim): void
  /** Ekrandaki ışından şasi hücresi (yoksa null). */
  cellAt(ray: THREE.Raycaster): [number, number] | null
  /** Hücre vurgusu: null gizler. */
  highlight(cell: [number, number] | null, ok: boolean): void
  dispose(): void
}

const BODY = 1 // mjOBJ_BODY

export function createDesignOverlay(sim: Sim, design: RobotDesign, parent: THREE.Group): DesignOverlay | null {
  const { mj, model } = sim
  const bodyId = mj.mj_name2id(model, BODY, 'govde')
  if (bodyId < 0) return null
  const custom = !!design.govde
  // Gövdeye bağlı düz geom'lar gizlenir; serbest çizilmiş gövde blokları (govde_N) kalır.
  for (let i = 0; i < sim.meshes.length; i++) {
    if (model.geom_bodyid[i] !== bodyId) continue
    const name: string = mj.mj_id2name(model, 5, i) || ''
    if (custom && /^govde_\d+$/.test(name)) continue
    sim.meshes[i].visible = false
  }

  const dm = makeDesignModel(design, { origin: 'chassis', cones: true })
  // Tekerleri fizik çiziyor
  for (const p of design.parts) if (PARTS[p.type].wheel) { const o = dm.byId.get(p.id); if (o) o.visible = false }
  const root = dm.group.children[0]
  if (custom && root) {
    // Kendi gövdesini çizen öğrencinin levhası ve çıkıntıları gösterilmez
    for (const c of root.children) {
      const g = (c as THREE.Mesh).geometry
      if (g instanceof THREE.BoxGeometry && c === root.children[0]) c.visible = false
      if (g instanceof THREE.CylinderGeometry && g.parameters.radiusTop === 0.0035) c.visible = false
    }
  }
  const ch = CHASSIS[design.chassis]
  const pick = new THREE.Mesh(new THREE.PlaneGeometry(ch.cols * PITCH, ch.rows * PITCH), new THREE.MeshBasicMaterial({ visible: false }))
  pick.rotation.x = -Math.PI / 2
  pick.position.y = dm.plateTop
  dm.group.add(pick)
  const hl = cellHighlight()
  hl.visible = false
  dm.group.add(hl)

  // Model Y-yukarı, MuJoCo Z-yukarı: X ekseninde +90°. Gövde orijini levha ortasıdır.
  dm.group.rotation.x = Math.PI / 2
  dm.group.position.z = -(dm.plateTop - 0.003)
  const holder = new THREE.Group()
  holder.add(dm.group)
  parent.add(holder)

  const local = new THREE.Vector3()
  return {
    sync({ data }) {
      const p = data.xpos, q = data.xquat
      holder.position.set(p[3 * bodyId], p[3 * bodyId + 1], p[3 * bodyId + 2])
      holder.quaternion.set(q[4 * bodyId + 1], q[4 * bodyId + 2], q[4 * bodyId + 3], q[4 * bodyId])
    },
    cellAt(ray) {
      const hit = ray.intersectObject(pick)[0]
      if (!hit) return null
      dm.group.worldToLocal(local.copy(hit.point))
      const c = Math.floor(local.x / PITCH + ch.cols / 2)
      const r = Math.floor(local.z / PITCH + ch.rows / 2)
      return c >= 0 && c < ch.cols && r >= 0 && r < ch.rows ? [c, r] : null
    },
    highlight(cell, ok) {
      hl.visible = !!cell
      if (!cell) return
      hl.position.set((cell[0] - (ch.cols - 1) / 2) * PITCH, dm.plateTop + 0.002, (cell[1] - (ch.rows - 1) / 2) * PITCH)
      ;(hl.material as THREE.MeshBasicMaterial).color.set(ok ? 0x22c55e : 0xef4444)
    },
    dispose() {
      parent.remove(holder)
      holder.traverse((x) => {
        const m = x as THREE.Mesh
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) mat.dispose()
      })
    },
  }
}
