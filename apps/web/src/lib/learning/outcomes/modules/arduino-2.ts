import type { ModWeeks } from '../course-modules'
export const COURSE = 'arduino-temelleri'
export const WEEKS: ModWeeks = {
  5: { tr: 'Servo, transistör, L293D ve röle ile motor ve yükleri doğru bağlayıp kodla yönetebilir.', en: 'Can connect and control servos, transistor-driven motors, L293D motors and relays correctly in code.', bloom: 'uygula', lessons: [
    ['servo-aci', 'Servonun SIG telinin açıyı darbe genişliğiyle belirlediğini söyleyebilir, attach, write ve map ile servoyu istenen açıya götürebilir.', 'Can explain that the SIG wire sets the angle by pulse width, and move a servo to a given angle with attach, write and map.', 'uygula'],
    ['transistor-dc-motor', 'Motoru neden transistör üzerinden sürdüğünü açıklayabilir, baz akımını ve analogWrite ile motor hızını hesaplayıp flyback diyotu doğru bağlayabilir.', 'Can explain why a motor is driven through a transistor, calculate base current and PWM speed, and wire a flyback diode correctly.', 'uygula'],
    ['l293d-yon-hiz', 'L293D ile IN1/IN2 ile yönü, EN12 ile hızı ayarlayabilir ve motor gücünü VCC2\'ye bağlayabilir.', 'Can set direction with IN1/IN2 and speed with EN12 on an L293D, and connect motor power to VCC2.', 'uygula'],
    ['role-guvenlik', 'Röleyi COM, NO ve NC uçlarıyla bağlayıp aktif-LOW sürebilir ve histerezisle röle titremesini önleyebilir.', 'Can wire a relay with COM, NO and NC, drive it active-LOW, and prevent chatter with hysteresis.', 'uygula'],
    ['fan-servo-projesi', 'Sıcaklığa bağlı fan ve servo tarayıcı projesini histerezis, map ile hız ve PWM pin seçimiyle kurup hata ayıklayabilir.', 'Can build and debug the temperature-controlled fan and servo scanner using hysteresis, map-based speed and correct PWM pins.', 'coz-analiz'],
  ] },
  6: { tr: 'delay yerine millis, durum makineleri ve kesmelerle birden çok işi bloklamadan yürütebilir.', en: 'Can run several tasks without blocking using millis, state machines and interrupts instead of delay.', bloom: 'uygula', lessons: [
    ['delay-tuzagi', 'delay\'in programı bloklayıp basışları kaçırmasını izleyip kaçırma olasılığını hesaplayabilir.', 'Can trace how delay blocks the program and misses button presses, and estimate the chance of missing one.', 'coz-analiz'],
    ['millis-bloklamayan', 'millis ile "süre doldu mu" kalıbını unsigned long ve çıkarma yöntemiyle taşmaya dayanıklı yazabilir.', 'Can write the "time elapsed" pattern with millis using unsigned long and subtraction so it survives rollover.', 'uygula'],
    ['durum-makinesi', 'enum, switch/case ve break ile durum makinesi yazıp durum geçişlerini ve süreleri izleyebilir.', 'Can write a state machine with enum, switch/case and break and trace its transitions and timings.', 'uygula'],
    ['kesme-timer', 'Uno\'da dış kesme pinlerini söyleyebilir, kısa bir ISR ve volatile değişkenle kesme kurup timer aralığını hesaplayabilir.', 'Can name the Uno external interrupt pins, set up an interrupt with a short ISR and volatile variable, and calculate a timer interval.', 'uygula'],
    ['coklu-gorev-paneli', 'ISR ile bayrak, bekletmeyen döngü ve zaman aşımı kullanarak çoklu görev panelini kurup hatalarını bulabilir.', 'Can build the multitasking panel with ISR flags, a non-blocking loop and timeouts, and find its bugs.', 'coz-analiz'],
  ] },
  7: { tr: 'Ekran, I2C, EEPROM ve histerezisli kontrolü birleştirerek kalıcı ayarlı bir termostat kurabilir.', en: 'Can combine displays, I2C, EEPROM and hysteresis control to build a thermostat with persistent settings.', bloom: 'yarat', lessons: [
    ['yedi-segment-74hc595', '74HC595 ile 7-segment ekran için bayt deseni hesaplayıp shiftOut ve mandal ile gönderebilir.', 'Can compute a byte pattern for a 7-segment display and send it with shiftOut and the latch on a 74HC595.', 'uygula'],
    ['lcd-16x2', 'LiquidCrystal ile 16x2 LCD\'yi başlatıp setCursor ile yazı yerleştirebilir ve boş ekran sorunlarını giderebilir.', 'Can start a 16x2 LCD with LiquidCrystal, place text with setCursor, and fix blank-screen problems.', 'uygula'],
    ['i2c-adres-tarama', 'I2C hattının pinlerini söyleyebilir, adres taraması yapıp bulunan onaltılık adresi koda doğru yazabilir.', 'Can name the I2C pins, run an address scan, and put the found hexadecimal address correctly in code.', 'uygula'],
    ['eeprom-sram', 'Flash, SRAM ve EEPROM farkını söyleyebilir, ayarı yazma ömrünü gözeterek EEPROM\'a kaydedebilir.', 'Can tell Flash, SRAM and EEPROM apart and save a setting to EEPROM while respecting write endurance.', 'uygula'],
    ['termostat-projesi', 'NTC okumasından sıcaklık hesaplayıp histerezisli durum makinesi ve geciktirilmiş EEPROM kaydıyla termostatı kurabilir.', 'Can build the thermostat by computing temperature from an NTC reading, with a hysteresis state machine and delayed EEPROM saving.', 'yarat'],
  ] },
}
