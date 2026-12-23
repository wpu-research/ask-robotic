// Görev doğrulama (istemci ve sunucu). DB içermez.
import { isRobotId, type KitTask } from './kit'
import { kitOf } from './kits'

/** Görev geçerli mi (robot kitine göre). `robot` yoksa rover. */
export function isKitTask(v: unknown): v is KitTask {
  const t = v as KitTask
  if (!t || typeof t !== 'object' || !Number.isInteger(t.seed) || (t.level !== 'orta' && t.level !== 'lise')) return false
  if (t.robot !== undefined && !isRobotId(t.robot)) return false
  return kitOf(t.robot).taskKinds.includes(t.kind)
}

