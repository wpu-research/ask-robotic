// Kitlerin three.js model kayıtları (yalnız istemci). Saf 3B verisi `kit.three`dedir; kurucular burada durur ki kit
// modülleri sunucuda three.js yüklemesin. Yeni kit: parça kurucuları/kutuları ve kurulu arena modeli buraya eklenir.
import type * as THREE from 'three'
import type { RobotId } from '@/lib/rover/kit'
import type { KitModelId } from '@/lib/rover/kit3d'
import type { MobileModel } from '../three/models'
import { PART_BOX, buildPart, type MechKind } from './parts3d'
import { makeRoverKit, type RoverKitModel, type RoverKitOptions } from './rover-model3d'

/** Montaj tezgâhının mekanik parçaları (anahtar: `BenchSeat.kind`). */
export interface PartModels {
  build(kind: string): THREE.Group
  box: Record<string, { min: [number, number, number]; max: [number, number, number] }>
}

// Parça türleri bütün kitlerde ortak kayıttan gelir (parts3d); kit yalnız kendi `partKinds` listesini kullanır.
const PARTS: PartModels = { build: (kind) => buildPart(kind as MechKind), box: PART_BOX }

export const PART_MODELS: Partial<Record<RobotId, PartModels>> = { rover: PARTS, cizgi: PARTS, kiskac: PARTS, kopek: PARTS }

/** Arenadaki kurulu robot; ek tutamaçlar (arka teker, ışın başlangıcı) isteğe bağlı. */
export type ArenaKitModel = MobileModel & Partial<Pick<RoverKitModel, 'rearL' | 'rearR' | 'spin' | 'rayX'>>

export const ARENA_MODELS: Partial<Record<KitModelId, (o: RoverKitOptions) => ArenaKitModel>> = {
  'rover-kit': (o) => makeRoverKit(o),
}
