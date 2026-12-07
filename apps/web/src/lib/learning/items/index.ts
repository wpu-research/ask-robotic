// Madde etiketi kaydı (ders başına dosyalar buraya katılır; drone etiketleri items/drone.ts, diğer dersler items/tags/*.ts).
// Etiketi olmayan madde için ünite düzeyi kazanım varsayılır (tagOrDefault).
import { createItemTags, type ItemTag } from '../items'
import { outcomeRegistry } from '../outcomes/index'
import { droneUnitOutcomeId } from '../outcomes/drone'
import { DRONE_ITEM_TAGS } from './drone'
import { ROBOT_KOLU_ITEM_TAGS } from './tags/robot-kolu'
import { LLM_ITEM_TAGS } from './tags/llm'
import { SENSOR_ML_ITEM_TAGS } from './tags/sensor-ml'
import { PYTORCH_ITEM_TAGS } from './tags/pytorch'
import { OPENCV_ITEM_TAGS } from './tags/opencv'
import { RASPBERRY_PI_ITEM_TAGS } from './tags/raspberry-pi'
import { ARM_STM32_ITEM_TAGS } from './tags/arm-stm32'
import { IOT_ITEM_TAGS } from './tags/iot'
import { MODULE_ITEM_TAGS } from './tags/modules'

/** Drone dışı derslerin madde etiketleri. */
export const COURSE_ITEM_TAGS: ItemTag[] = [
  ...ROBOT_KOLU_ITEM_TAGS, ...LLM_ITEM_TAGS, ...SENSOR_ML_ITEM_TAGS, ...PYTORCH_ITEM_TAGS,
  ...OPENCV_ITEM_TAGS, ...RASPBERRY_PI_ITEM_TAGS, ...ARM_STM32_ITEM_TAGS, ...IOT_ITEM_TAGS,
]

export const itemTags = createItemTags([...DRONE_ITEM_TAGS, ...COURSE_ITEM_TAGS, ...MODULE_ITEM_TAGS], (id) => !!outcomeRegistry.get(id))

/** Drone quiz maddesi: etiket varsa onu, yoksa ünite düzeyi kazanım varsayımını döner. */
export function droneTagOrDefault(itemId: string, unit: number): ItemTag {
  return itemTags.get(itemId) ?? { itemId, outcomeIds: [droneUnitOutcomeId(unit)] }
}

/** Kod içi ders quiz maddesi (ders kimliği, ünite, 0 tabanlı sıra): etiket varsa onu, yoksa ünite düzeyi kazanımı döner. */
export function courseTagOrDefault(slug: string, unit: number, index: number): ItemTag {
  const itemId = `${slug}.u${String(unit).padStart(2, '0')}.q${index + 1}`
  return itemTags.get(itemId) ?? { itemId, outcomeIds: [`${slug}.u${String(unit).padStart(2, '0')}`] }
}
