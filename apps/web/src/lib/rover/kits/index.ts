// Robot kitleri kaydı.
import type { RobotId, RobotKit } from '../kit'
import { roverKit } from './rover'
import { kiskacKit } from './kiskac'
import { cizgiKit } from './cizgi'
import { kopekKit } from './kopek'

export const KITS: Record<RobotId, RobotKit> = { rover: roverKit, kiskac: kiskacKit, cizgi: cizgiKit, kopek: kopekKit }
export const kitOf = (id: unknown): RobotKit => KITS[(typeof id === 'string' && id in KITS ? id : 'rover') as RobotId]
