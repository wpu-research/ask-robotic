// Ders başına kazanım dosyalarını birleştiren varsayılan kayıt defteri. Yeni ders: dosyayı ekle, buraya katıl.
import { createRegistry } from '../outcomes'
import { DRONE_OUTCOMES } from './drone'
import { COURSE_UNIT_OUTCOMES } from './courses'
import { ML_UNIT_OUTCOMES } from './ml'
import { courseTopicOutcomes } from './course-topics'
import { ROBOT_KOLU_TOPICS } from './topics/robot-kolu'
import { LLM_TOPICS } from './topics/llm'
import { SENSOR_ML_TOPICS } from './topics/sensor-ml'
import { PYTORCH_TOPICS } from './topics/pytorch'
import { OPENCV_TOPICS } from './topics/opencv'
import { RASPBERRY_PI_TOPICS } from './topics/raspberry-pi'
import { ARM_STM32_TOPICS } from './topics/arm-stm32'
import { IOT_TOPICS } from './topics/iot'
import { MODULE_OUTCOMES } from './modules'

/** Drone dışı derslerin konu düzeyi kazanımları (ders kimliği → satırlar; kademe courses.ts ile aynı). */
export const COURSE_TOPIC_OUTCOMES = [
  ...courseTopicOutcomes('robot-kolu', 'lise', ROBOT_KOLU_TOPICS),
  ...courseTopicOutcomes('llm', 'lise', LLM_TOPICS),
  ...courseTopicOutcomes('sensor-ml', 'lise', SENSOR_ML_TOPICS),
  ...courseTopicOutcomes('pytorch', 'lise', PYTORCH_TOPICS),
  ...courseTopicOutcomes('opencv', 'ileri', OPENCV_TOPICS),
  ...courseTopicOutcomes('raspberry-pi', 'ileri', RASPBERRY_PI_TOPICS),
  ...courseTopicOutcomes('arm-stm32', 'ileri', ARM_STM32_TOPICS),
  ...courseTopicOutcomes('iot', 'ileri', IOT_TOPICS),
]

export const outcomeRegistry = createRegistry([...DRONE_OUTCOMES, ...COURSE_UNIT_OUTCOMES, ...ML_UNIT_OUTCOMES, ...COURSE_TOPIC_OUTCOMES, ...MODULE_OUTCOMES])
