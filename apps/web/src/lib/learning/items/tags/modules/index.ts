// DB modüllerinin quiz maddesi etiketleri (outcomes/modules/*.ts ile aynı dosya adları).
import type { ItemTag } from '../../../items'
import * as SCRATCHJR_1 from './scratchjr-1'
import * as SCRATCH_1 from './scratch-1'
import * as ARDUINO_1 from './arduino-1'
import * as ARDUINO_2 from './arduino-2'
import * as SENSORLER_1 from './sensorler-1'
import * as SENSORLER_2 from './sensorler-2'
import * as ROBOTIK_1 from './robotik-1'
import * as ROBOTIK_2 from './robotik-2'
import * as AI_1 from './ai-1'
import * as AI_2 from './ai-2'
import * as MIKRO_1 from './mikro-1'
import * as MIKRO_2 from './mikro-2'
import * as OYUN_1 from './oyun-1'
import * as OYUN_2 from './oyun-2'
import * as YZ_1 from './yz-1'
import * as RG_1 from './rg-1'

export const MODULE_ITEM_TAGS: ItemTag[] = [
  ...SCRATCHJR_1.ITEM_TAGS,
  ...SCRATCH_1.ITEM_TAGS,
  ...ARDUINO_1.ITEM_TAGS,
  ...ARDUINO_2.ITEM_TAGS,
  ...SENSORLER_1.ITEM_TAGS,
  ...SENSORLER_2.ITEM_TAGS,
  ...ROBOTIK_1.ITEM_TAGS,
  ...ROBOTIK_2.ITEM_TAGS,
  ...AI_1.ITEM_TAGS,
  ...AI_2.ITEM_TAGS,
  ...MIKRO_1.ITEM_TAGS,
  ...MIKRO_2.ITEM_TAGS,
  ...OYUN_1.ITEM_TAGS,
  ...OYUN_2.ITEM_TAGS,
  ...YZ_1.ITEM_TAGS,
  ...RG_1.ITEM_TAGS,
]
