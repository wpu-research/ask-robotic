// Garaj 3B önizlemesi: seçilen parçalardan prosedürel (fotogerçekçiye yakın) bir quad kurar. Birim: metre, y yukarı, burun +x.
// Asıl model scene3d/quad/ altında (çerçeve, motor, pervane, yığın, batarya, kamera/VTX, alıcı, kablolar). Yalnız istemcide yüklenir.
import * as THREE from 'three'
import type { Selection } from '@/lib/drone/garaj'
import { Mats } from './quad/mats'
import { buildQuad, type QuadModel } from './quad/quad'

let fallback: Mats | null = null

/** Seçime göre yeni bir grup kurar. Eski grubu çağıran kaldırır ve disposeGroup ile serbest bırakır.
 *  mats verilmezse (testler) ortaksız, ortam ışığı olmayan basit bir malzeme kümesi kullanılır. */
export function buildGarajGroup(sel: Selection, mats?: Mats): { group: THREE.Group; radius: number; bottomY: number; tris: number; model: QuadModel } {
  const m = mats ?? (fallback ??= new Mats('low'))
  const model = buildQuad(sel, m)
  return { group: model.group, radius: model.radius, bottomY: model.bottomY, tris: model.tris, model }
}

/** Geometrileri serbest bırakır; paylaşılan (userData.shared) malzemelere dokunmaz. */
export function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const x of mats) if (!x.userData?.shared) x.dispose()
  })
}
