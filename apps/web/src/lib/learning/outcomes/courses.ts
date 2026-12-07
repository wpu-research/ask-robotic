// Kod içi derslerin (drone dışı) ÜNİTE DÜZEYİ kazanımları: 'ders.uNN'. Konu düzeyi kazanım ve çeldirici etiketi sonraki iş.
// Başlıklar lib/<ders>/course.ts'ten alınıp buraya yazıldı: ünite metinlerini (units-*.ts, yüzlerce KB) istemci paketine
// almamak için import edilmez. Ünite sayısı/başlık eşitliği outcomes/courses.test.ts ile doğrulanır (course-targets kaynak).
import type { Outcome } from '../outcomes'

export type Row = readonly [number, string, string]
export const unitOutcomes = (course: string, stage: 'lise' | 'ileri', rows: readonly Row[]): Outcome[] =>
  rows.map(([n, tr, en]): Outcome => ({
    id: `${course}.u${String(n).padStart(2, '0')}`, course, level: 1, order: n, unit: n,
    title: { tr, en }, bloom: 'anla', stage, prereqs: [],
  }))

const ROBOT_KOLU_UNITS: readonly Row[] = [
  [1, "Robot kolu hücresi: eksenler, uzuvlar ve çalışma alanı", "The robot arm cell: axes, links and workspace"],
  [2, "İleri kinematik: eklem açılarından TCP'ye", "Forward kinematics: from joint angles to the TCP"],
  [3, "Ters kinematik: hedeften eklem açılarına", "Inverse kinematics: from a target to joint angles"],
  [4, "Eklem uzayı ve kartezyen hareket: PTP ve LIN", "Joint-space and Cartesian motion: PTP and LIN"],
  [5, "Tutucu ve al-bırak", "The gripper and pick-and-place"],
  [6, "ArmScript I: kolu programlamanın temelleri", "ArmScript I: the basics of programming the arm"],
  [7, "ArmScript II: yordam, sensör, hata ayıklama ve yalıtım", "ArmScript II: procedures, sensors, debugging and isolation"],
  [8, "Çarpışmasız yörünge: çarpışma denetimi ve RRT ile planlama", "Collision-free trajectories: collision checking and planning with RRT"],
  [9, "Basit hücre güvenliği: bölgeler, hız sınırı, insan yakınlığı, acil durdurma", "Simple cell safety: zones, speed limits, human proximity, emergency stop"],
  [10, "Bitirme hazırlığı: paletleme hücresi", "Capstone preparation: a palletising cell"],
]
const LLM_UNITS: readonly Row[] = [
  [1, "Tokenlar, bağlam penceresi ve maliyet", "Tokens, the context window and cost"],
  [2, "Gömmeler ve anlamsal benzerlik", "Embeddings and semantic similarity"],
  [3, "Prompt kalıpları: görevi açıkça tarif etmek", "Prompting patterns: describing the task clearly"],
  [4, "Yapılandırılmış çıktı: JSON şeması ve onarım döngüsü", "Structured output: JSON schema and the repair loop"],
  [5, "RAG uçtan uca: belgeden kaynaklı cevap", "RAG end to end: answers with sources from documents"],
  [6, "Araç kullanımı ve ajan döngüsü", "Tool use and the agent loop"],
  [7, "Değerlendirme: ölçüt, rubrik, hakem ve uydurma kontrolü", "Evaluation: metrics, rubric, judge and hallucination checks"],
  [8, "Güvenlik ve gizlilik: kişisel veri, prompt enjeksiyonu, KVKK", "Safety and privacy: personal data, prompt injection, KVKK"],
  [9, "Servis ve maliyet: token bütçesi, önbellek, gecikme", "Serving and cost: token budget, caching, latency"],
  [10, "Akışlı web sohbet arayüzü (JavaScript)", "A streaming web chat front-end (JavaScript)"],
]
const SENSOR_ML_UNITS: readonly Row[] = [
  [1, "Sensörden zaman serisine: seradan veri toplamak", "From sensor to time series: collecting greenhouse data"],
  [2, "Temizleme: aykırı değer, eksik veri ve yumuşatma", "Cleaning: outliers, missing data and smoothing"],
  [3, "Kalman süzgecine giriş: modele mi ölçüme mi güvenmeli", "Introduction to the Kalman filter: trust the model or the measurement"],
  [4, "Gömülü veri analizi ve görselleştirme", "Embedded data analysis and visualisation"],
  [5, "Özellik mühendisliği: zaman serisinden tablo", "Feature engineering: from a time series to a table"],
  [6, "Eğit ve değerlendir: ridge, karar kütüğü ve dürüst doğrulama", "Train and evaluate: ridge, a decision stump and honest validation"],
  [7, "Modeli mikrodenetleyiciye taşı: ağırlıklardan C koduna", "Move the model to a microcontroller: from weights to C code"],
  [8, "Sıcaklık tahmini ve anomali uyarısı: bitirme projesine hazırlık", "Temperature forecast and anomaly alert: preparing the capstone"],
]
const PYTORCH_UNITS: readonly Row[] = [
  [1, "Tensörler: şekil, veri tipi, yayınlama ve cihaz", "Tensors: shape, dtype, broadcasting and device"],
  [2, "Autograd: hesaplama grafiği ve geri yayılım", "Autograd: the computational graph and backpropagation"],
  [3, "nn.Module: katmanlar, parametreler ve model yazmak", "nn.Module: layers, parameters and writing models"],
  [4, "Kayıp fonksiyonları ve optimize ediciler", "Loss functions and optimisers"],
  [5, "Eğitim döngüsü ve doğrulama", "The training loop and validation"],
  [6, "Dataset ve DataLoader: veriyi yığınlar hâlinde beslemek", "Dataset and DataLoader: feeding data in batches"],
  [7, "Evrişimli sinir ağları (CNN)", "Convolutional neural networks (CNNs)"],
  [8, "Aşırı öğrenme ve düzenlileştirme", "Overfitting and regularisation"],
  [9, "Diziler: RNN, LSTM ve dikkat", "Sequences: RNN, LSTM and attention"],
  [10, "Aktarım öğrenmesi ve dağıtım", "Transfer learning and deployment"],
]
const OPENCV_UNITS: readonly Row[] = [
  [1, "Görüntü bir sayı dizisidir: pikseller, kanallar, renk uzayları", "An image is an array of numbers: pixels, channels, colour spaces"],
  [2, "Nokta işlemleri ve histogram: parlaklık, karşıtlık, gama, eşitleme", "Point operations and histograms: brightness, contrast, gamma, equalisation"],
  [3, "Eşikleme: sabit eşik, Otsu ve uyarlamalı eşik", "Thresholding: fixed, Otsu and adaptive"],
  [4, "Evrişim ve filtreler: bulanıklaştırma, keskinleştirme, gürültü", "Convolution and filters: blurring, sharpening, noise"],
  [5, "Kenar algılama: gradyan, Sobel ve Canny", "Edge detection: gradients, Sobel and Canny"],
  [6, "Morfolojik işlemler: aşındırma, genişletme, açma, kapama", "Morphological operations: erosion, dilation, opening, closing"],
  [7, "Konturlar ve şekil öznitelikleri: say, ölç, sınıflandır", "Contours and shape features: count, measure, classify"],
  [8, "Renk segmentasyonu ve takip: HSV maskesi, leke, iz", "Colour segmentation and tracking: HSV masks, blobs, trails"],
  [9, "Geometrik ve perspektif dönüşümler: döndür, ölçekle, düzle", "Geometric and perspective transforms: rotate, scale, flatten"],
  [10, "Öznitelik algılama ve eşleştirme: Harris, ORB, RANSAC", "Feature detection and matching: Harris, ORB, RANSAC"],
  [11, "Yüz ve insan algılama: Haar kademesi, HOG ve modern algılayıcılar", "Face and person detection: Haar cascades, HOG and modern detectors"],
  [12, "Video ve arka plan çıkarma: hareket, leke, iz ve sayım", "Video and background subtraction: motion, blobs, tracks and counting"],
]
const RASPBERRY_PI_UNITS: readonly Row[] = [
  [1, "Tek kartlı bilgisayar ve mikrodenetleyici", "Single-board computer versus microcontroller"],
  [2, "Raspberry Pi OS ve Linux komut satırı", "Raspberry Pi OS and the Linux command line"],
  [3, "Pi üzerinde Python: betikten bakımı kolay programa", "Python on the Pi: from a script to a maintainable program"],
  [4, "GPIO: LED, buton, buzzer ve servo", "GPIO: LED, button, buzzer and servo"],
  [5, "Sensörler ve veri yolları: 1-Wire, I²C, SPI", "Sensors and buses: 1-Wire, I²C, SPI"],
  [6, "Kamera ve OpenCV: renkli hedef bulma", "Camera and OpenCV: finding a coloured target"],
  [7, "Motorlar: L298N, enkoder ve hız denetimi", "Motors: L298N, encoders and speed control"],
  [8, "Diferansiyel sürüşlü robot ve odometri", "Differential-drive robot and odometry"],
  [9, "Flask ile web kontrol paneli", "A web control panel with Flask"],
  [10, "ROS 2 temelleri ve systemd ile otomatik başlatma", "ROS 2 basics and auto-start with systemd"],
]
const ARM_STM32_UNITS: readonly Row[] = [
  [1, "Cortex-M mimarisi ve bellek haritası", "Cortex-M architecture and the memory map"],
  [2, "Araç zinciri: derleme, bağlama, yükleme, hata ayıklama", "The toolchain: compile, link, flash, debug"],
  [3, "GPIO: yazmaçlarla ve HAL ile", "GPIO: with registers and with HAL"],
  [4, "RCC ve saat ağacı", "RCC and the clock tree"],
  [5, "Zamanlayıcılar ve PWM", "Timers and PWM"],
  [6, "Kesmeler, EXTI ve NVIC", "Interrupts, EXTI and NVIC"],
  [7, "UART: seri iletişim ve komut satırı", "UART: serial communication and a command line"],
  [8, "ADC ve DMA", "ADC and DMA"],
  [9, "I²C ve SPI: zamanlama diyagramları", "I²C and SPI: timing diagrams"],
  [10, "Düşük güç: Sleep, Stop ve Standby", "Low power: Sleep, Stop and Standby"],
  [11, "FreeRTOS: görevler, zamanlayıcı ve senkronizasyon", "FreeRTOS: tasks, the scheduler and synchronisation"],
]
const IOT_UNITS: readonly Row[] = [
  [1, "ESP32'ye giriş: Uno'dan bağlı karta", "Getting started with the ESP32: from the Uno to a connected board"],
  [2, "Wi-Fi: bağlanmak, kopmak, yeniden bağlanmak", "Wi-Fi: connecting, dropping, reconnecting"],
  [3, "HTTP, REST ve JSON: ESP32 bir web sunucusu", "HTTP, REST and JSON: the ESP32 as a web server"],
  [4, "MQTT temelleri: broker, konular ve jokerler", "MQTT basics: broker, topics and wildcards"],
  [5, "MQTT güvenilirliği: QoS, kalıcı mesaj, son vasiyet", "MQTT reliability: QoS, retained messages, last will"],
  [6, "Sensörden buluta: okuma, yük biçimi ve trafik", "Sensor to cloud: reading, payload format and traffic"],
  [7, "Uzaktan eyleyiciler ve canlı pano", "Remote actuators and a live dashboard"],
  [8, "Güç, derin uyku ve kablosuz güncelleme (OTA)", "Power, deep sleep and over-the-air updates (OTA)"],
  [9, "IoT güvenliği ve Bluetooth Low Energy", "IoT security and Bluetooth Low Energy"],
  [10, "Akıllı ev ve akıllı sera: kural motoru ve sistem mimarisi", "Smart home and smart greenhouse: rules engine and system architecture"],
]

/** Ders kimliği → ünite başlıkları (test ve kayıt defteri için). */
export const COURSE_UNIT_ROWS: Record<string, readonly Row[]> = {
  'robot-kolu': ROBOT_KOLU_UNITS,
  'llm': LLM_UNITS,
  'sensor-ml': SENSOR_ML_UNITS,
  'pytorch': PYTORCH_UNITS,
  'opencv': OPENCV_UNITS,
  'raspberry-pi': RASPBERRY_PI_UNITS,
  'arm-stm32': ARM_STM32_UNITS,
  'iot': IOT_UNITS,
}

export const COURSE_UNIT_OUTCOMES: Outcome[] = [
  ...unitOutcomes('robot-kolu', 'lise', ROBOT_KOLU_UNITS),
  ...unitOutcomes('llm', 'lise', LLM_UNITS),
  ...unitOutcomes('sensor-ml', 'lise', SENSOR_ML_UNITS),
  ...unitOutcomes('pytorch', 'lise', PYTORCH_UNITS),
  ...unitOutcomes('opencv', 'ileri', OPENCV_UNITS),
  ...unitOutcomes('raspberry-pi', 'ileri', RASPBERRY_PI_UNITS),
  ...unitOutcomes('arm-stm32', 'ileri', ARM_STM32_UNITS),
  ...unitOutcomes('iot', 'ileri', IOT_UNITS),
]
