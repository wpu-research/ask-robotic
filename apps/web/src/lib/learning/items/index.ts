// Madde etiketi kaydı (ders başına dosyalar buraya katılır; drone etiketleri items/drone.ts).
// Etiketi olmayan madde için ünite düzeyi kazanım varsayılır (tagOrDefault).
import { createItemTags, type ItemTag } from '../items'
import { outcomeRegistry } from '../outcomes/index'
import { droneUnitOutcomeId } from '../outcomes/drone'
import { DRONE_ITEM_TAGS } from './drone'

export const itemTags = createItemTags([...DRONE_ITEM_TAGS], (id) => !!outcomeRegistry.get(id))

/** Drone quiz maddesi: etiket varsa onu, yoksa ünite düzeyi kazanım varsayımını döner. */
export function droneTagOrDefault(itemId: string, unit: number): ItemTag {
  return itemTags.get(itemId) ?? { itemId, outcomeIds: [droneUnitOutcomeId(unit)] }
}
