// Madde etiketi kaydı (ders başına dosyalar buraya katılır; B3 drone etiketlerini items/drone.ts olarak ekler).
// Etiketi olmayan madde için ünite düzeyi kazanım varsayılır (tagOrDefault).
import { createItemTags, type ItemTag } from '../items'
import { outcomeRegistry } from '../outcomes/index'
import { droneUnitOutcomeId } from '../outcomes/drone'

export const itemTags = createItemTags([], (id) => !!outcomeRegistry.get(id))

/** Drone quiz maddesi: etiket varsa onu, yoksa ünite düzeyi kazanım varsayımını döner. */
export function droneTagOrDefault(itemId: string, unit: number): ItemTag {
  return itemTags.get(itemId) ?? { itemId, outcomeIds: [droneUnitOutcomeId(unit)] }
}
