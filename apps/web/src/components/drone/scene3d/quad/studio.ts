// Garaj "stüdyo" zemini: kenarları sönen açık zemin + temas gölgesi (gerçek gölge kapalıyken de görünür).
import * as THREE from 'three'

export function makeStudioFloor(radius: number): { group: THREE.Group; setY(y: number): void; setRadius(r: number): void; dispose(): void } {
  const group = new THREE.Group(); group.name = 'studio-floor'
  const mk = (stops: Array<[number, string]>) => {
    const c = document.createElement('canvas'); c.width = c.height = 256
    const x = c.getContext('2d')!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (const [t, col] of stops) g.addColorStop(t, col)
    x.fillStyle = g; x.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }
  const fade = mk([[0, '#fff'], [0.55, '#fff'], [1, '#000']])
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf3f6fa, roughness: 0.92, metalness: 0, alphaMap: fade, transparent: true })
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48), floorMat)
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'floor'
  const blobTex = mk([[0, 'rgba(15,23,42,0.42)'], [0.35, 'rgba(15,23,42,0.2)'], [1, 'rgba(15,23,42,0)']])
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMat)
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.0004; blob.name = 'contact-shadow'
  group.add(floor, blob)
  const setRadius = (r: number) => { floor.scale.setScalar(r * 3); blob.scale.setScalar(r * 1.15) }
  setRadius(radius)
  return {
    group, setRadius, setY: (y) => { group.position.y = y },
    dispose() { fade.dispose(); blobTex.dispose(); floorMat.dispose(); blobMat.dispose(); floor.geometry.dispose(); blob.geometry.dispose() },
  }
}
