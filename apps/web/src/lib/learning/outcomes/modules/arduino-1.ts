import type { ModWeeks } from '../course-modules'
export const COURSE = 'arduino-temelleri'
export const WEEKS: ModWeeks = {
  1: { tr: 'Arduino\'da LED\'leri doğru bağlayıp programlayarak çalışan bir trafik ışığı yapabilir.', en: 'Can wire and program LEDs on Arduino to build a working traffic light.', bloom: 'uygula', lessons: [
    ['mikrodenetleyici', 'Mikrodenetleyicinin ne olduğunu, setup() ile loop() farkını ve Uno\'nun dijital ve analog pinlerini ayırt edebilir.', 'Can explain what a microcontroller is, tell setup() from loop(), and tell Uno digital pins from analog pins.', 'anla'],
    ['ohm-yasasi', 'Ohm yasasıyla akımı ve direnci hesaplayıp LED\'e neden seri direnç gerektiğini söyleyebilir.', 'Can use Ohm\'s law to calculate current and resistance and say why an LED needs a series resistor.', 'uygula'],
    ['blink', 'Blink programını pinMode, digitalWrite ve delay ile yazıp LED devresini doğru bağlayabilir.', 'Can write the Blink program with pinMode, digitalWrite and delay and wire the LED circuit correctly.', 'uygula'],
    ['for-ve-diziler', 'for döngüsü ve dizilerle birden çok LED\'i sürebilir ve dizi sınırını aşan hatayı bulabilir.', 'Can drive several LEDs with a for loop and arrays and find an out-of-bounds array bug.', 'uygula'],
    ['trafik-isigi', 'Plan tablosundan yola çıkıp tur süresini hesaplayarak üç aşamalı trafik ışığı programı yazabilir.', 'Can write a three-stage traffic light program from a plan table and calculate the cycle time.', 'yarat'],
  ] },
  2: { tr: 'Buton ve seri haberleşmeyle girdi okuyup karar veren, basışları doğru sayan programlar yazabilir.', en: 'Can write programs that read input from buttons and serial, make decisions, and count presses correctly.', bloom: 'uygula', lessons: [
    ['buton-pullup', 'INPUT_PULLUP ile butonu okuyup basılı olmayan ve basılı durumları ayırt edebilir ve yüzen girişi açıklayabilir.', 'Can read a button with INPUT_PULLUP, tell pressed from not pressed, and explain a floating input.', 'uygula'],
    ['if-switch-mantik', 'if/else, switch ve mantık işleçlerini kullanarak koşulları yazıp == ile = hatasını bulabilir.', 'Can write conditions with if/else, switch and logic operators and spot the == versus = mistake.', 'coz-analiz'],
    ['debounce-kenar', 'Düşen kenar algılama ve debounce ile bir basışı tam bir kez sayabilir.', 'Can count one press exactly once using falling-edge detection and debounce.', 'uygula'],
    ['serial-monitor', 'Serial ile veri yazdırıp okuyabilir, print ile println farkını ve baud hızı uyumunu söyleyebilir.', 'Can print and read data with Serial and explain the print versus println difference and baud rate matching.', 'uygula'],
    ['kapi-zili', 'Global sayaç, sessiz mod ve debounce\'u birleştirerek kapı zili ve basış sayacı programı yazabilir.', 'Can combine a global counter, silent mode and debounce to write a doorbell and press counter program.', 'yarat'],
  ] },
  3: { tr: 'Analog sensörleri okuyup değerleri ölçekleyerek ve yumuşatarak akıllı bir gece lambası yapabilir.', en: 'Can read analog sensors, scale and smooth the values, and build a smart night lamp.', bloom: 'uygula', lessons: [
    ['analogread-adc', 'analogRead değerini volta çevirebilir ve tam sayı bölmesi ile 0-1023 / 0-255 aralığı hatalarını bulabilir.', 'Can convert an analogRead value to volts and find integer division and 0-1023 versus 0-255 range bugs.', 'uygula'],
    ['gerilim-bolucu-ldr', 'Gerilim bölücü hesabı yapıp LDR\'nin ışıkla ham değeri nasıl değiştirdiğini ve histerezisi açıklayabilir.', 'Can calculate a voltage divider and explain how an LDR changes the raw value with light and what hysteresis is.', 'coz-analiz'],
    ['ntc-sicaklik', 'NTC termistörün direncini ve sıcaklığı hesaplayıp ısınınca gerilimin nasıl değiştiğini söyleyebilir.', 'Can calculate NTC resistance and temperature and say how the voltage changes as it warms.', 'uygula'],
    ['map-kalibrasyon', 'map, constrain, kalibrasyon ve yumuşatma ile ham sensör değerini kararlı ve sınırlı bir değere çevirebilir.', 'Can turn a raw sensor value into a stable, limited value with map, constrain, calibration and smoothing.', 'uygula'],
    ['gece-lambasi', 'Ters map ve sıcaklık güvenlik koşuluyla ışığa göre parlaklığı değişen gece lambası programı yazabilir.', 'Can write a night lamp program whose brightness follows light using a reversed map and a temperature safety check.', 'yarat'],
  ] },
  4: { tr: 'PWM, RGB LED ve buzzer ile ışık ve ses üretip fonksiyonlarla düzenli bir müzik kutusu programı yazabilir.', en: 'Can produce light and sound with PWM, an RGB LED and a buzzer and write a tidy music box program with functions.', bloom: 'uygula', lessons: [
    ['pwm-analogwrite', 'analogWrite ile PWM\'in ortalama gerilimi ve parlaklığı nasıl ayarladığını açıklayıp uygun değerler yazabilir.', 'Can explain how PWM sets average voltage and brightness with analogWrite and write suitable values.', 'anla'],
    ['rgb-led', 'RGB LED\'i ortak katot ve ortak anot için doğru bağlayıp renkleri karıştırarak istenen rengi elde edebilir.', 'Can wire an RGB LED correctly for common cathode and common anode and mix colors to get a wanted color.', 'uygula'],
    ['buzzer-tone', 'tone() ile pasif buzzerda nota çalıp frekans, oktav ve periyot hesabı yapabilir.', 'Can play notes on a passive buzzer with tone() and calculate frequency, octave and period.', 'uygula'],
    ['fonksiyonlar', 'Parametre, return ve yerel ile global değişken kullanarak kendi fonksiyonlarını yazıp çıktısını tahmin edebilir.', 'Can write its own functions with parameters, return and local versus global variables and predict their output.', 'uygula'],
    ['muzik-kutusu', 'Durumlara bölerek renkli ışıkla melodi çalan müzik kutusu programı yazıp delay\'in bedelini söyleyebilir.', 'Can split a music box into states that plays a melody with colored light and say what delay costs.', 'yarat'],
  ] },
}
