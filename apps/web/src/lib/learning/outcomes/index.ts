// Ders başına kazanım dosyalarını birleştiren varsayılan kayıt defteri. Yeni ders: dosyayı ekle, buraya katıl.
import { createRegistry } from '../outcomes'
import { DRONE_OUTCOMES } from './drone'
import { COURSE_UNIT_OUTCOMES } from './courses'

export const outcomeRegistry = createRegistry([...DRONE_OUTCOMES, ...COURSE_UNIT_OUTCOMES])
