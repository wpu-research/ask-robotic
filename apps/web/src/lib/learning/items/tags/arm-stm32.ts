import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('arm-stm32')

export const ARM_STM32_ITEM_TAGS: ItemTag[] = [
  // Ü1 Cortex-M mimarisi ve bellek haritası
  tag(1, 1, ['u01.adres-haritasi'], {
    0: d('flash-sadece-sifir', 'Flash\'ın yalnız 0x0000_0000\'da olduğunu sanıyor.', 'Thinks Flash lives only at 0x0000_0000.', 'Flash 0x0800_0000\'dan başlar; açılışta 0x0000_0000\'a yalnızca ayna olarak eşlenir.', 'Flash starts at 0x0800_0000; it is only aliased to 0x0000_0000 at boot.'),
    2: d('flash-sram-karisimi', 'SRAM bölgesini Flash sanıyor.', 'Confuses the SRAM region with Flash.', '0x2000_0000 SRAM\'in başlangıcıdır; Flash 0x0800_0000\'dadır.', '0x2000_0000 is the start of SRAM; Flash is at 0x0800_0000.'),
    3: d('flash-cevre-karisimi', 'Çevre birimi bölgesini Flash sanıyor.', 'Confuses the peripheral region with Flash.', '0x4000_0000 çevre birimi yazmaçlarının bölgesidir; Flash 0x0800_0000\'dadır.', '0x4000_0000 is the peripheral register region; Flash is at 0x0800_0000.'),
  }),
  tag(1, 2, ['u01.yazmac-adresi'], {
    1: d('ofset-yanlis-basamak', 'Ofseti yanlış basamaklara ekliyor.', 'Adds the offset to the wrong digits.', '0x4002_0000 + 0x14 = 0x4002_0014; ofset en düşük basamaklara eklenir.', '0x4002_0000 + 0x14 = 0x4002_0014; the offset is added to the lowest digits.'),
    2: d('yazmac-flash-bolgesi', 'Yazmacın Flash bölgesinde olduğunu sanıyor.', 'Thinks the register is in the Flash region.', 'GPIOA tabanı 0x4002_0000 çevre birimi bölgesindedir; 0x0800_xxxx Flash\'tır.', 'The GPIOA base 0x4002_0000 is in the peripheral region; 0x0800_xxxx is Flash.'),
    3: d('yazmac-sram-bolgesi', 'Yazmacın SRAM bölgesinde olduğunu sanıyor.', 'Thinks the register is in the SRAM region.', 'Taban verilmiş: 0x4002_0000 + 0x14 = 0x4002_0014; 0x2000_xxxx SRAM\'dir.', 'The base is given: 0x4002_0000 + 0x14 = 0x4002_0014; 0x2000_xxxx is SRAM.'),
  }),
  tag(1, 3, ['u01.acilis-baslangic'], {
    0: d('reset-wifi', 'Reset_Handler\'ın ağ ya da çevre birimi başlattığını sanıyor.', 'Thinks Reset_Handler brings up networking or peripherals.', 'Reset_Handler çalışma zamanı ortamını hazırlar: .data kopyalanır, .bss sıfırlanır; çevre birimlerini main() kurar.', 'Reset_Handler prepares the runtime: .data is copied, .bss is zeroed; main() sets up peripherals.'),
    2: d('reset-isletim-sistemi', 'Mikrodenetleyicinin açılışta işletim sistemi yüklediğini sanıyor.', 'Thinks the MCU loads an operating system at boot.', 'Çıplak metal STM32\'de işletim sistemi yüklenmez; Reset_Handler C değişkenlerini hazırlayıp main()\'i çağırır.', 'A bare-metal STM32 loads no OS; Reset_Handler prepares C variables and calls main().'),
    3: d('reset-led', 'Açılışta LED\'in kendiliğinden yandığını sanıyor.', 'Thinks the LED turns on by itself at boot.', 'Pin ve LED davranışı yalnızca kullanıcı kodundadır; Reset_Handler\'ın işi .data ve .bss hazırlığıdır.', 'Pin and LED behavior exist only in user code; Reset_Handler only prepares .data and .bss.'),
  }),
  tag(1, 4, ['u01.cekirdek-aile'], {
    0: d('fpu-m0plus', 'M0+\'ın FPU içerdiğini sanıyor.', 'Thinks the M0+ has an FPU.', 'Cortex-M0+ FPU içermez; kayan nokta işlemleri yazılımla yapılır.', 'The Cortex-M0+ has no FPU; floating point is done in software.'),
    1: d('fpu-m3', 'M3\'ün FPU içerdiğini sanıyor.', 'Thinks the M3 has an FPU.', 'Cortex-M3\'te FPU yoktur; tek duyarlıklı FPU M4F ve M7\'dedir.', 'The Cortex-M3 has no FPU; single-precision FPU is in the M4F and M7.'),
    3: d('fpu-hicbirinde', 'Hiçbir Cortex-M çekirdeğinde FPU bulunmadığını sanıyor.', 'Thinks no Cortex-M core has an FPU.', 'M4F ve M7 tek duyarlıklı FPU içerir; F4 ailesi M4F kullanır.', 'The M4F and M7 include a single-precision FPU; the F4 family uses the M4F.'),
  }),

  // Ü2 Araç zinciri
  tag(2, 1, ['u02.baglayici-betigi'], {
    0: d('ld-bicimlendirme', 'Bağlayıcı betiğini kod biçimlendirici sanıyor.', 'Takes the linker script for a code formatter.', '.ld dosyası biçim değil yerleşim tanımlar: hangi bölüm Flash\'a, hangisi RAM\'e gider.', 'The .ld file defines placement, not formatting: which section goes to Flash and which to RAM.'),
    2: d('ld-yukleme', 'Bağlayıcı betiğinin kartı yüklediğini sanıyor.', 'Thinks the linker script flashes the board.', 'Yükleme ST-LINK ve yükleyici aracın işidir; .ld yalnızca bellek bölgelerini ve yerleşimi tanımlar.', 'Loading is done by ST-LINK and the flasher; .ld only defines memory regions and placement.'),
    3: d('ld-kesme', 'Kesmelerin bağlayıcı betiğiyle açıldığını sanıyor.', 'Thinks interrupts are enabled by the linker script.', 'Kesmeler NVIC ve çevre birimi yazmaçlarıyla açılır; .ld bellek yerleşimini tanımlar.', 'Interrupts are enabled via NVIC and peripheral registers; .ld defines memory placement.'),
  }),
  tag(2, 2, ['u02.data-bellek'], {
    0: d('data-sadece-ram', '.data\'nın yalnız RAM\'de durduğunu sanıyor.', 'Thinks .data lives only in RAM.', 'RAM açılışta boştur; ilk değerler Flash\'ta saklanır ve Reset_Handler bunları RAM\'e kopyalar.', 'RAM is blank at power-up; initial values are stored in Flash and Reset_Handler copies them to RAM.'),
    1: d('data-sadece-flash', '.data\'nın yalnız Flash\'ta durduğunu sanıyor.', 'Thinks .data lives only in Flash.', 'Değişken çalışırken değişir, Flash yazılamaz; bu yüzden çalışma kopyası RAM\'de de yer kaplar.', 'The variable changes at run time and Flash is not writable; so a working copy also takes RAM.'),
    3: d('data-yer-kaplamaz', 'Başlangıç değerli değişkenlerin bellek kaplamadığını sanıyor.', 'Thinks initialized variables take no memory.', 'Her başlangıç değerli küresel değişken hem Flash hem RAM bütçesinden pay alır.', 'Every initialized global takes a share of both the Flash and RAM budget.'),
  }),
  tag(2, 3, ['u02.cubemx-kullanici-kodu'], {
    0: d('cubemx-her-yer', 'Üretilen kodun her yerine yazılabileceğini sanıyor.', 'Thinks code can be written anywhere in generated files.', 'Yeniden üretimde blokların dışındaki her şey silinir; yalnız USER CODE blokları korunur.', 'On regeneration everything outside the blocks is overwritten; only USER CODE blocks survive.'),
    2: d('cubemx-main-h', 'Kodun yalnız main.h\'ye yazılması gerektiğini sanıyor.', 'Thinks code should go only in main.h.', 'Mantık main.c içindeki USER CODE bloklarına yazılır; korunan yer main.h ile sınırlı değildir.', 'Logic goes in the USER CODE blocks of main.c; the protected places are not limited to main.h.'),
    3: d('cubemx-ayri-proje', 'Kullanıcı kodu için ayrı proje gerektiğini sanıyor.', 'Thinks user code needs a separate project.', 'Aynı projede USER CODE blokları bu iş için ayrılmıştır; ayrı proje gerekmez.', 'USER CODE blocks in the same project exist for this; no separate project is needed.'),
  }),
  tag(2, 4, ['u02.swd-hata-ayiklama'], {
    0: d('stlink-i2c', 'ST-LINK\'in I²C ile konuştuğunu sanıyor.', 'Thinks ST-LINK talks over I²C.', 'I²C sensör hattıdır; ST-LINK hata ayıklamayı SWDIO ve SWCLK ile yapar.', 'I²C is a sensor bus; ST-LINK debugs over SWDIO and SWCLK.'),
    2: d('stlink-can', 'ST-LINK\'in CAN ile bağlandığını sanıyor.', 'Thinks ST-LINK connects over CAN.', 'CAN araç ağı veriyoludur; yükleme ve hata ayıklama iki telli SWD ile yapılır.', 'CAN is a vehicle network bus; loading and debugging use the two-wire SWD.'),
    3: d('stlink-usb-hid', 'ST-LINK\'in hedef çiple USB HID ile konuştuğunu sanıyor.', 'Thinks ST-LINK talks to the target over USB HID.', 'USB bilgisayar ile ST-LINK arasındadır; ST-LINK ile hedef çip arasındaki hat SWD\'dir.', 'USB links the PC to ST-LINK; the link between ST-LINK and the target chip is SWD.'),
  }),

  // Ü3 GPIO
  tag(3, 1, ['u03.moder-bitleri'], {
    0: d('moder-tek-bit', 'MODER\'de pin başına 1 bit olduğunu sanıyor.', 'Thinks MODER has 1 bit per pin.', 'MODER pin başına 2 bit kullanır; pin 5 bit 11:10\'dur.', 'MODER uses 2 bits per pin; pin 5 is bits 11:10.'),
    2: d('moder-alternatif', 'Alternatif işlev kodunu (10) çıkış kodu sanıyor.', 'Mistakes the alternate-function code (10) for output.', '10 alternatif işlev, 01 genel amaçlı çıkıştır.', '10 is alternate function; 01 is general-purpose output.'),
    3: d('moder-yanlis-bit-analog', 'Yanlış bit aralığını seçiyor ve 11\'in analog olduğunu gözden kaçırıyor.', 'Picks the wrong bit range and overlooks that 11 means analog.', 'Pin 5 bit 11:10\'dur, 5:4 değil (o pin 2); 11 analog kipidir, çıkış değil.', 'Pin 5 is bits 11:10, not 5:4 (that is pin 2); 11 is analog mode, not output.'),
  }),
  tag(3, 2, ['u03.bsrr-kullanimi'], {
    0: d('bsrr-ust-alan-set', 'Her 1 << n yazımını set sanıyor.', 'Thinks every 1 << n write is a set.', 'Bit 0-15 set, bit 16-31 reset alanıdır; 1 << 21 reset alanına düşer.', 'Bits 0-15 set and bits 16-31 reset; 1 << 21 lands in the reset field.'),
    2: d('bsrr-pin-21', 'Bit numarasını doğrudan pin numarası sanıyor.', 'Reads the bit number directly as the pin number.', 'Port 16 pinlidir (0-15); bit 21 pin 21 değil, 21 − 16 = 5. pini sıfırlar.', 'A port has 16 pins (0-15); bit 21 resets pin 21 − 16 = 5, not pin 21.'),
    3: d('bsrr-etkisiz', 'Üst alana yazılanın etkisiz olduğunu sanıyor.', 'Thinks writes to the upper field do nothing.', 'Üst 16 bit reset işlevidir; 1 yazılan bitin pini 0 olur.', 'The upper 16 bits perform reset; writing 1 drives that pin to 0.'),
  }),
  tag(3, 3, ['u03.atomik-yazma'], {
    0: d('bsrr-bellek-tasarrufu', 'BSRR\'ın bellek tasarrufu için kullanıldığını sanıyor.', 'Thinks BSRR is chosen to save memory.', 'Asıl neden bellek değil atomikliktir: tek yazmayla set/reset yapılır, okuma-değiştirme yoktur.', 'The reason is atomicity, not memory: set/reset in one write, with no read-modify step.'),
    2: d('bsrr-parlaklik', 'BSRR\'ın LED parlaklığını etkilediğini sanıyor.', 'Thinks BSRR affects LED brightness.', 'BSRR yalnız pin seviyesini yazma biçimidir; parlaklık PWM görev oranıyla değişir.', 'BSRR only changes how the pin level is written; brightness changes with PWM duty cycle.'),
    3: d('bsrr-hal-zorunlu', 'HAL\'in BSRR kullanımını zorunlu kıldığını sanıyor.', 'Thinks HAL forces BSRR use.', 'BSRR yazmaç düzeyinde bir tercihtir; ODR de kullanılabilir ama oku-değiştir-yaz yarışı riski taşır.', 'BSRR is a register-level choice; ODR works too but carries a read-modify-write race risk.'),
  }),
  tag(3, 4, ['u03.open-drain-cikis'], {
    0: d('od-33v', 'Open-drain\'e 1 yazınca pinin 3,3 V sürüldüğünü sanıyor.', 'Thinks writing 1 to open-drain drives 3.3 V.', 'Open-drain yalnız aşağı çeker; 1 yazılınca üst transistör yoktur, pin bırakılır.', 'Open-drain only pulls down; writing 1 has no high-side driver, so the pin is released.'),
    1: d('od-0v', 'Open-drain\'e 1 yazınca pinin 0 V olduğunu sanıyor.', 'Thinks writing 1 to open-drain gives 0 V.', '0 V için 0 yazılır; 1 yazılınca alt transistör kapanır ve pin yüzer.', 'Writing 0 gives 0 V; with 1 the low-side transistor turns off and the pin floats.'),
    3: d('od-5v', 'Open-drain\'in 5 V ürettiğini sanıyor.', 'Thinks open-drain produces 5 V.', 'Open-drain kendi başına gerilim üretmez; seviyeyi harici pull-up belirler.', 'Open-drain does not generate a voltage by itself; an external pull-up sets the level.'),
  }),

  // Ü4 RCC ve saat ağacı
  tag(4, 1, ['u04.pll-hesabi'], {
    0: d('pll-fazla-bolme', 'Bölme adımlarını fazladan uygulayıp 84 MHz buluyor.', 'Applies an extra division step and gets 84 MHz.', '8/8 = 1 MHz, × 336 = 336 MHz VCO, / 2 = 168 MHz; fazladan bölme yoktur.', '8/8 = 1 MHz, × 336 = 336 MHz VCO, / 2 = 168 MHz; there is no extra division.'),
    2: d('pll-p-unutma', 'P bölücüsünü unutup VCO frekansını SYSCLK sanıyor.', 'Forgets P and takes the VCO frequency as SYSCLK.', '336 MHz VCO çıkışıdır; SYSCLK için P = 2 ile bölünür: 168 MHz.', '336 MHz is the VCO output; dividing by P = 2 gives SYSCLK = 168 MHz.'),
    3: d('pll-yanlis-bolme', 'Gereksiz bir ek bölme uyguluyor.', 'Applies a needless extra division.', 'Zincir 8/8 × 336 / 2 = 168 MHz; 42 MHz bu zincirden çıkmaz.', 'The chain is 8/8 × 336 / 2 = 168 MHz; 42 MHz does not follow from it.'),
  }),
  tag(4, 2, ['u04.zamanlayici-saati'], {
    0: d('tim-saat-pclk', 'Zamanlayıcı saatinin her zaman PCLK ile aynı olduğunu sanıyor.', 'Thinks the timer clock always equals PCLK.', 'Bölücü 1 değilse zamanlayıcı 2 × PCLK1 = 84 MHz ile sayar.', 'When the prescaler is not 1, timers count at 2 × PCLK1 = 84 MHz.'),
    2: d('tim-saat-sysclk', 'Zamanlayıcının doğrudan SYSCLK ile saydığını sanıyor.', 'Thinks the timer counts at SYSCLK directly.', 'TIM2 APB1 üzerindedir ve 2 × 42 = 84 MHz alır; 168 MHz SYSCLK\'tir.', 'TIM2 is on APB1 and gets 2 × 42 = 84 MHz; 168 MHz is SYSCLK.'),
    3: d('tim-saat-bolme', 'Bölücüyü bir kez daha uyguluyor.', 'Applies the divider once more.', 'PCLK1 zaten bölünmüş (42 MHz); sonuç yarıya inmez, ×2 kuralıyla 84 MHz olur.', 'PCLK1 is already divided (42 MHz); the result does not halve, the ×2 rule gives 84 MHz.'),
  }),
  tag(4, 3, ['u04.usb-48mhz'], {
    0: d('usb-sysclk-48', 'USB için SYSCLK\'in 48 MHz olması gerektiğini sanıyor.', 'Thinks USB needs SYSCLK to be 48 MHz.', 'USB kendi 48 MHz saatini ister; bu VCO / Q ile üretilir, SYSCLK serbest kalır.', 'USB needs its own 48 MHz clock; it is made by VCO / Q, leaving SYSCLK free.'),
    2: d('usb-hsi', 'USB için HSI kullanmanın gerektiğini sanıyor.', 'Thinks USB requires HSI.', 'Koşul kaynak seçimi değil, Q bölücüsünün tam 48 MHz üretmesidir.', 'The condition is not the source choice but Q giving exactly 48 MHz.'),
    3: d('usb-apb2', 'USB saatinin APB2\'den geldiğini sanıyor.', 'Thinks the USB clock comes from APB2.', 'USB 48 MHz saati PLL\'in Q çıkışından gelir; APB2 başka bir hattır.', 'The USB 48 MHz clock comes from the PLL Q output; APB2 is a separate bus.'),
  }),
  tag(4, 4, ['u04.flash-bekleme'], {
    0: d('ws-gerekmez', 'Saat değişince başka bir ayara gerek olmadığını sanıyor.', 'Thinks nothing else must change with the clock.', 'Flash erişimi sınırlı hızdadır; 168 MHz için bekleme durumu artırılmazsa yanlış okur.', 'Flash access speed is limited; without more wait states, 168 MHz reads wrong data.'),
    2: d('ws-gpio-saat-kapatma', 'GPIO saatini kapatmanın saat değişimiyle ilgili olduğunu sanıyor.', 'Thinks turning off the GPIO clock relates to a clock change.', 'GPIO saatini kapatmak Flash zamanlamasını düzeltmez; gereken Flash bekleme durumudur.', 'Turning off the GPIO clock does not fix Flash timing; the Flash wait state is what is needed.'),
    3: d('ws-uart', 'Saat yükseltmenin UART başlatmayı gerektirdiğini sanıyor.', 'Thinks raising the clock requires UART init.', 'UART saat artışının önkoşulu değildir; Flash bekleme durumu önce ayarlanmalıdır.', 'UART is not a prerequisite for a clock increase; the Flash wait state must be set first.'),
  }),

  // Ü5 Zamanlayıcılar ve PWM
  tag(5, 1, ['u05.pwm-frekansi'], {
    0: d('pwm-bolmeyi-unutma', 'PSC ve ARR ile bölmeyi unutup saat frekansını PWM sanıyor.', 'Forgets the divisions and takes the clock as the PWM frequency.', 'f = 84e6 / (PSC+1) / (ARR+1) = 84e6 / 84 / 1000 = 1 kHz.', 'f = 84e6 / (PSC+1) / (ARR+1) = 84e6 / 84 / 1000 = 1 kHz.'),
    2: d('pwm-yanlis-bolme', 'PSC+1 ya da ARR+1 yerine yanlış değer kullanıyor.', 'Uses a wrong value instead of PSC+1 or ARR+1.', '84e6 / 84 = 1 MHz sayım; 1000 sayımda taşar: 1 kHz, 10 kHz değil.', '84e6 / 84 = 1 MHz count rate; it overflows every 1000 counts: 1 kHz, not 10 kHz.'),
    3: d('pwm-100hz', 'Fazladan bir ÷10 bölme uyguluyor.', 'Applies an extra ÷10 division.', '1 MHz / 1000 = 1 kHz; 100 Hz için ARR 9999 gerekirdi.', '1 MHz / 1000 = 1 kHz; 100 Hz would need ARR 9999.'),
  }),
  tag(5, 2, ['u05.gorev-orani-ccr'], {
    0: d('ccr-yuzde-dogrudan', 'Yüzdeyi doğrudan CCR sanıyor.', 'Takes the percentage directly as CCR.', 'CCR = oran × (ARR+1) = 0,25 × 1000 = 250; 25 yalnızca %2,5 verir.', 'CCR = ratio × (ARR+1) = 0.25 × 1000 = 250; 25 would give only 2.5%.'),
    2: d('ccr-ters-oran', 'Görev oranını tersine (%75) çeviriyor.', 'Inverts the duty cycle (75%).', '750 / 1000 = %75; %25 için CCR 250 olmalı.', '750 / 1000 = 75%; 25% needs CCR = 250.'),
    3: d('ccr-tam-arr', 'CCR = ARR olursa %25 sanıyor.', 'Thinks CCR = ARR gives 25%.', 'CCR = ARR yaklaşık %100 görev demektir; %25 için ARR\'ın dörtte biri gerekir.', 'CCR = ARR means about 100% duty; 25% needs a quarter of ARR.'),
  }),
  tag(5, 3, ['u05.cozunurluk-frekans'], {
    0: d('cozunurluk-artar', 'Frekans arttıkça çözünürlüğün de arttığını sanıyor.', 'Thinks resolution rises with frequency.', 'Sabit saatte frekansı artırmak ARR\'ı küçültür; adım sayısı azaldığı için çözünürlük düşer.', 'At a fixed clock, higher frequency shrinks ARR; fewer steps mean lower resolution.'),
    2: d('cozunurluk-degismez', 'Frekans ve çözünürlüğün birbirinden bağımsız olduğunu sanıyor.', 'Thinks frequency and resolution are independent.', 'f = f_TIM / (ARR+1): frekans ARR ile ters orantılıdır, çözünürlük ARR+1 adımdır; ikisi bağlıdır.', 'f = f_TIM / (ARR+1): frequency is inversely tied to ARR, resolution is ARR+1 steps; they are linked.'),
    3: d('cozunurluk-sonsuz', 'Çözünürlüğün sınırsız olduğunu sanıyor.', 'Thinks resolution is unlimited.', 'Çözünürlük en çok ARR+1 adımla sınırlıdır; frekans artınca bu sayı azalır.', 'Resolution is capped at ARR+1 steps and shrinks as frequency rises.'),
  }),
  tag(5, 4, ['u05.servo-ayari'], {
    0: d('servo-1khz', 'Bu ayarın 1 kHz PWM verdiğini sanıyor.', 'Thinks this setting gives 1 kHz PWM.', '84e6 / 84 / 20000 = 50 Hz; servo 50 Hz ister, 1 kHz değil.', '84e6 / 84 / 20000 = 50 Hz; a servo needs 50 Hz, not 1 kHz.'),
    2: d('servo-8-bit', 'ARR = 19999\'u 8 bit çözünürlük sanıyor.', 'Thinks ARR = 19999 means 8-bit resolution.', 'ARR = 19999, 20000 adım demektir (8 bit olsaydı 256 adım olurdu).', 'ARR = 19999 means 20000 steps (8-bit would be 256 steps).'),
    3: d('servo-hiz', 'Bu seçimin servoyu hızlandırdığını sanıyor.', 'Thinks this choice makes the servo move faster.', 'PSC ve ARR yalnız zaman ölçeğini ayarlar; servonun dönme hızı mekaniğine bağlıdır.', 'PSC and ARR only set the time scale; servo speed depends on its mechanics.'),
  }),

  // Ü6 Kesmeler, EXTI ve NVIC
  tag(6, 1, ['u06.exti-hat-paylasimi'], {
    0: d('exti-her-zaman', 'Her pinin kendi EXTI hattı olduğunu sanıyor.', 'Thinks every pin has its own EXTI line.', 'EXTI hattı pin numarasıdır; PA3 ve PB3 ikisi de EXTI3\'tür ve yalnız biri bağlanır.', 'An EXTI line is the pin number; PA3 and PB3 both map to EXTI3 and only one can connect.'),
    2: d('exti-sadece-hal', 'Bunun yalnız HAL ile mümkün olduğunu sanıyor.', 'Thinks this only works with HAL.', 'Kısıt donanımdadır (EXTICR tek port seçer); HAL ya da yazmaç fark etmez.', 'The limit is in hardware (EXTICR picks one port); HAL or registers make no difference.'),
    3: d('exti-kenar', 'Kenar türünün hat çakışmasını çözdüğünü sanıyor.', 'Thinks the edge type resolves line conflicts.', 'Düşen ya da yükselen kenar hattı paylaşmayı değiştirmez; hat yine tek porta bağlıdır.', 'Falling or rising edge does not change sharing; the line still maps to one port.'),
  }),
  tag(6, 2, ['u06.nvic-oncelik'], {
    0: d('preempt-esit-araya-girer', 'Eşit preempt önceliğinin araya girebileceğini sanıyor.', 'Thinks equal preempt priority can preempt.', 'Araya girmek için preempt önceliği kesin küçük (daha yüksek) olmalıdır; eşitse bekler.', 'To preempt, the preempt priority must be strictly lower (more urgent); if equal it waits.'),
    2: d('kesme-kaybolur', 'Bekleyen kesmenin kaybolduğunu sanıyor.', 'Thinks the pending interrupt is lost.', 'Kesme bekleme (pending) durumuna alınır ve ilk işleyici bitince çalışır.', 'The interrupt stays pending and runs once the first handler finishes.'),
    3: d('kesme-sifirlama', 'Çakışmanın sistemi sıfırladığını sanıyor.', 'Thinks a clash resets the system.', 'Eşit öncelikte kesme yalnız sıraya girer; sıfırlama olmaz.', 'An equal-priority interrupt just queues; no reset occurs.'),
  }),
  tag(6, 3, ['u06.kuyruk-zincirleme'], {
    0: d('zincir-kayip', 'Kuyruk zincirlemeyi kesme kaybı sanıyor.', 'Mistakes tail-chaining for lost interrupts.', 'Kuyruk zincirleme bir optimizasyondur; hiçbir kesme kaybolmaz.', 'Tail-chaining is an optimization; no interrupt is lost.'),
    2: d('zincir-yigin-tasmasi', 'Kuyruk zincirlemeyi yığın taşması sanıyor.', 'Mistakes tail-chaining for stack overflow.', 'Kuyruk zincirleme ana koda dönüş ve yeniden kaydı atlayan bir geçiştir; taşma değildir.', 'Tail-chaining is a transition that skips returning to main code and re-stacking; it is not an overflow.'),
    3: d('zincir-dma', 'Kuyruk zincirlemeyi bir DMA kipi sanıyor.', 'Thinks tail-chaining is a DMA mode.', 'Kuyruk zincirleme NVIC\'in kesmeden kesmeye geçiş mekanizmasıdır; DMA ile ilgisi yoktur.', 'Tail-chaining is the NVIC mechanism for going from one interrupt to the next; unrelated to DMA.'),
  }),
  tag(6, 4, ['u06.isr-volatile'], {
    0: d('isr-const', 'const\'un paylaşılan değişken için uygun olduğunu sanıyor.', 'Thinks const suits a shared variable.', 'const değişmezliği belirtir; ISR değişkeni değiştireceğinden uygun değil. Her erişimde bellekten okumayı volatile sağlar.', 'const means unchanging; the ISR modifies the variable, so it does not fit. volatile forces a memory read on each access.'),
    2: d('isr-static-inline', 'static inline\'ın görünürlük sağladığını sanıyor.', 'Thinks static inline gives visibility.', 'static inline bir fonksiyon özelliğidir; derleyicinin okumayı atlamasını volatile engeller.', 'static inline is a function attribute; volatile stops the compiler from skipping reads.'),
    3: d('isr-register', 'register\'ın paylaşım için yeterli olduğunu sanıyor.', 'Thinks register is enough for sharing.', 'register değişkeni yazmaçta tutmaya çalışır; ISR\'nin yaptığı güncellemeyi ana döngü hiç görmeyebilir.', 'register tries to keep the variable in a CPU register; the main loop may never see the ISR update.'),
  }),

  // Ü7 UART
  tag(7, 1, ['u07.uart-cerceve'], {
    0: d('uart-sadece-veri-biti', 'Çerçevede yalnız veri bitlerinin saydığını sanıyor.', 'Counts only the data bits in the frame.', '1 start + 8 veri + 1 stop = 10 bit; başlangıç ve bitiş de süre alır.', '1 start + 8 data + 1 stop = 10 bits; start and stop take time too.'),
    1: d('uart-parite-varsayimi', 'Parite biti olduğunu varsayıyor.', 'Assumes a parity bit exists.', '"N" parite yok demektir; 8N1\'de parite biti yoktur, toplam 10 bit.', '"N" means no parity; 8N1 has no parity bit, total 10 bits.'),
    3: d('uart-11-bit', 'İki stop biti ya da parite eklediğini sanıyor.', 'Assumes two stop bits or parity.', '8N1: 1 stop, parite yok; toplam 10 bit, 11 değil.', '8N1: 1 stop bit, no parity; total 10 bits, not 11.'),
  }),
  tag(7, 2, ['u07.uart-cerceve'], {
    0: d('uart-msb-once', 'Bit sırasının MSB önce olduğunu sanıyor.', 'Thinks the MSB goes first.', 'UART\'ta LSB önce gider; 0x41\'in en düşük biti 1\'dir, en yüksek biti 0.', 'UART sends the LSB first; the lowest bit of 0x41 is 1 and the highest is 0.'),
    2: d('uart-parite-ilk', 'Start\'tan sonra pariteyi sanıyor.', 'Thinks parity follows start.', 'Parite veriden sonra gelir ve 8N1\'de hiç yoktur; ilk bit veri LSB\'sidir.', 'Parity comes after the data and does not exist in 8N1; the first bit is the data LSB.'),
    3: d('uart-stop-ilk', 'Start\'tan sonra stop gelir sanıyor.', 'Thinks stop follows start.', 'Stop biti çerçevenin sonundadır; start\'tan sonra 8 veri biti gelir.', 'The stop bit ends the frame; 8 data bits follow start.'),
  }),
  tag(7, 3, ['u07.baud-hata-teshisi'], {
    0: d('fe-parite', 'FE\'nin parite ayarından geldiğini sanıyor.', 'Thinks FE comes from parity settings.', 'Parite uyuşmazlığı PE bayrağı verir; FE stop biti beklenen yerde gelmeyince oluşur.', 'A parity mismatch raises PE; FE occurs when the stop bit is not where expected.'),
    2: d('fe-tampon', 'FE\'nin tampon boyutundan geldiğini sanıyor.', 'Thinks FE comes from buffer size.', 'Tampon taşması ORE ya da veri kaybı verir; çerçeve hatası hat zamanlamasıdır.', 'Buffer overflow gives ORE or lost data; a framing error is a line timing issue.'),
    3: d('fe-led', 'FE\'nin LED ile ilgili olduğunu sanıyor.', 'Thinks FE relates to the LED.', 'LED seri hattın zamanlamasını etkilemez; baud uyuşmazlığı kontrol edilir.', 'An LED does not affect serial timing; check for a baud mismatch.'),
  }),
  tag(7, 4, ['u07.usartdiv-hesabi'], {
    0: d('usartdiv-yanlis-bolen', 'Bölenden fazladan bir 2 çarpanı uyguluyor.', 'Applies an extra factor of 2 in the divisor.', '84e6 / (16 × 115200) ≈ 45,57; 22,8 yanlış bir ek bölmeden gelir.', '84e6 / (16 × 115200) ≈ 45.57; 22.8 comes from a wrong extra division.'),
    2: d('usartdiv-16-yok-sayma', 'Formüldeki 16\'yı unutuyor.', 'Forgets the 16 in the formula.', '16 kat aşırı örnekleme vardır: 84e6 / (16 × 115200) ≈ 45,57; 16\'sız ~729 çıkar.', 'There is 16× oversampling: 84e6 / (16 × 115200) ≈ 45.57; without the 16 you get about 729.'),
    3: d('usartdiv-16-bolmeme', 'Yalnız 84e6 / 115200 hesaplıyor.', 'Computes only 84e6 / 115200.', '84e6 / 115200 ≈ 729; bunu 16\'ya bölmek gerekir: ≈ 45,57.', '84e6 / 115200 ≈ 729; this must be divided by 16 to get ≈ 45.57.'),
  }),

  // Ü8 ADC ve DMA
  tag(8, 1, ['u08.adc-kodu'], {
    0: d('adc-1024', '10 bit ADC (1024 adım) ile hesaplıyor.', 'Calculates as if it were a 10-bit ADC.', '12 bit 4096 adım verir: 1,65 / 3,3 × 4096 = 2048.', '12 bits give 4096 steps: 1.65 / 3.3 × 4096 = 2048.'),
    2: d('adc-tam-olcek', '4095\'i yarım voltta da tam ölçek sanıyor.', 'Thinks 4095 occurs at half voltage.', '4095 tam ölçektir (3,3 V); yarısı 1,65 V ≈ 2048.', '4095 is full scale (3.3 V); half of that, 1.65 V, is about 2048.'),
    3: d('adc-mv-kod', 'Milivolt değerini ADC kodu sanıyor.', 'Takes the millivolt value as the ADC code.', 'ADC kodu 1650 mV değil, orandan çıkar: 1,65 / 3,3 × 4096 = 2048.', 'The ADC code is not 1650 mV; it follows the ratio: 1.65 / 3.3 × 4096 = 2048.'),
  }),
  tag(8, 2, ['u08.dairesel-dma-yarim'], {
    0: d('ht-ikinci-yari', 'HT\'de ikinci yarının hazır olduğunu sanıyor.', 'Thinks the second half is ready at HT.', 'HT ilk yarının dolduğunu bildirir; ikinci yarıya DMA hâlâ yazıyor, ilk yarı işlenir.', 'HT signals the first half is full; DMA is still writing the second, so process the first.'),
    2: d('ht-dma-durdurma', 'HT\'de DMA\'yı durdurmak gerektiğini sanıyor.', 'Thinks DMA must be stopped at HT.', 'Dairesel kipin amacı kesintisiz akıştır; DMA durdurulmaz, yarı tampon işlenir.', 'Circular mode is for uninterrupted streaming; DMA is not stopped, the half buffer is processed.'),
    3: d('ht-ihmal', 'HT kesmesinin bir şey gerektirmediğini sanıyor.', 'Thinks the HT interrupt needs no action.', 'Yarı veriyi işlemezsen DMA aynı yarıyı üzerine yazar ve veri kaybolur.', 'If you do not process the half, DMA overwrites it and data is lost.'),
  }),
  tag(8, 3, ['u08.isleme-suresi-butcesi'], {
    0: d('islem-uzun-olabilir', 'İşlemin tampon doluş süresinden uzun olabileceğini sanıyor.', 'Thinks processing may exceed the fill time.', 'İşlem 80 µs\'den uzun sürerse DMA öbür yarıyı doldurup üzerine yazar; süre < 80 µs olmalı.', 'If processing takes over 80 µs, DMA fills and overwrites; it must be < 80 µs.'),
    2: d('islem-tam-esit', 'Tam eşitliğin gerektiğini sanıyor.', 'Thinks exact equality is required.', 'Gereken üst sınırdır: işlem süresi 80 µs\'den kısa olmalı, tam eşit olmak zorunda değil.', 'It is an upper bound: processing must be under 80 µs, not exactly equal.'),
    3: d('islem-fark-etmez', 'İşleme süresinin önemsiz olduğunu sanıyor.', 'Thinks processing time does not matter.', 'Gerçek zamanlı akışta işleme süresi doldurma süresiyle yarışır; aşılırsa veri bozulur.', 'In real-time streaming processing races the fill time; exceeding it corrupts data.'),
  }),
  tag(8, 4, ['u08.dma-tampon-omru'], {
    0: d('tampon-yavas', 'Yerel değişkenin yavaş olduğunu sanıyor.', 'Thinks a local variable is slow.', 'Sorun hız değil ömürdür: fonksiyon bitince yığın alanı yeniden kullanılır.', 'The issue is lifetime, not speed: when the function returns the stack space is reused.'),
    2: d('tampon-derleyici', 'Derleyicinin yerel DMA tamponuna izin vermediğini sanıyor.', 'Thinks the compiler forbids a local DMA buffer.', 'Derleyici izin verir; hata çalışma zamanında ortaya çıkar, bu yüzden tehlikelidir.', 'The compiler allows it; the bug appears at run time, which makes it dangerous.'),
    3: d('tampon-flash', 'Yerel değişkenin daha çok Flash kullandığını sanıyor.', 'Thinks a local variable uses more Flash.', 'Yerel değişken Flash değil yığın kullanır; sorun yığının geri alınmasıdır.', 'A local uses the stack, not Flash; the problem is the stack being reclaimed.'),
  }),

  // Ü9 I²C ve SPI
  tag(9, 1, ['u09.i2c-start-ack'], {
    0: d('i2c-sda-veri', 'SCL yüksekken SDA düşüşünü veri biti sanıyor.', 'Takes SDA falling while SCL is high for a data bit.', 'Veri SCL düşükken değişir; SCL yüksekken SDA düşmesi START\'tır.', 'Data changes while SCL is low; SDA falling while SCL is high is START.'),
    2: d('i2c-stop-start', 'START ile STOP\'u karıştırıyor.', 'Confuses START with STOP.', 'STOP, SCL yüksekken SDA\'nın yükselmesidir; düşmesi START\'tır.', 'STOP is SDA rising while SCL is high; falling is START.'),
    3: d('i2c-ack', 'Bu kenarı ACK sanıyor.', 'Takes this edge for an ACK.', 'ACK dokuzuncu saatte alıcının SDA\'yı düşük tutmasıdır; START ise saat yüksekken düşüştür.', 'ACK is the receiver holding SDA low on the ninth clock; START is a fall while the clock is high.'),
  }),
  tag(9, 2, ['u09.i2c-start-ack'], {
    0: d('nack-ack-karisim', 'SDA yüksek kalmasını ACK sanıyor.', 'Takes SDA staying high for an ACK.', 'ACK için köle SDA\'yı düşük çeker; yüksek kalan SDA NACK demektir.', 'For ACK the slave pulls SDA low; SDA staying high means NACK.'),
    2: d('nack-stop', 'Dokuzuncu saatteki durumu STOP sanıyor.', 'Takes the ninth-clock state for STOP.', 'STOP ayrı bir koşuldur (SCL yüksekken SDA yükselir); dokuzuncu saat ACK/NACK içindir.', 'STOP is a separate condition (SDA rises while SCL is high); the ninth clock is for ACK/NACK.'),
    3: d('nack-veri-hazir', 'SDA\'nın yüksek kalmasını "veri hazır" sanıyor.', 'Takes SDA high for "data ready".', 'Yüksek kalan SDA cihazın yanıt vermediğini gösterir; veri hazır sinyali değildir.', 'SDA staying high shows the device did not respond; it is not a data-ready signal.'),
  }),
  tag(9, 3, ['u09.spi-kipleri'], {
    0: d('spi-kip-0-0', '3. kipi CPOL/CPHA 0/0 sanıyor.', 'Maps mode 3 to 0/0.', '0/0 kip 0\'dır; kip = CPOL × 2 + CPHA, 3 için 1/1.', '0/0 is mode 0; mode = CPOL × 2 + CPHA, so mode 3 is 1/1.'),
    1: d('spi-kip-0-1', '3. kipi 0/1 sanıyor.', 'Maps mode 3 to 0/1.', '0/1 kip 1\'dir (0×2+1); 3. kip 1/1\'dir.', '0/1 is mode 1 (0×2+1); mode 3 is 1/1.'),
    2: d('spi-kip-1-0', '3. kipi 1/0 sanıyor.', 'Maps mode 3 to 1/0.', '1/0 kip 2\'dir (1×2+0); 3. kip 1/1\'dir.', '1/0 is mode 2 (1×2+0); mode 3 is 1/1.'),
  }),
  tag(9, 4, ['u09.hal-i2c-adres'], {
    0: d('hal-7bit-adres', '7 bitlik adresi doğrudan verdiğini sanıyor.', 'Passes the 7-bit address directly.', 'HAL 8 bitlik biçim ister; 0x76 << 1 = 0xEC verilir.', 'HAL expects the 8-bit form; pass 0x76 << 1 = 0xEC.'),
    2: d('hal-yanlis-yon-kaydirma', 'Adresi sola değil sağa kaydırıyor.', 'Shifts the address right instead of left.', '0x3B, 0x76\'nın bir bit sağa kaydırılmış halidir; doğrusu sola kaydırmak: 0xEC.', '0x3B is 0x76 shifted right by one; the correct shift is left, giving 0xEC.'),
    3: d('hal-chip-id-yazmaci', 'Çip kimlik yazmacı adresini cihaz adresi sanıyor.', 'Takes the chip-ID register address for the device address.', '0xD0 BME280\'in kimlik yazmacıdır, I²C adresi değildir; adres 0x76 << 1 = 0xEC.', '0xD0 is the BME280 ID register, not an I²C address; the address is 0x76 << 1 = 0xEC.'),
  }),

  // Ü10 Düşük güç
  tag(10, 1, ['u10.kip-ayirt-etme'], {
    0: d('standby-ram', 'Standby\'ın RAM\'i koruduğunu sanıyor.', 'Thinks Standby keeps RAM.', 'Standby\'da RAM silinir; RAM\'i koruyan ve EXTI ile uyandıran kip Stop\'tur.', 'Standby erases RAM; the mode that keeps RAM and wakes on EXTI is Stop.'),
    2: d('kapali-kip', '"Kapalı"yı bir düşük güç kipi sanıyor.', 'Treats "off" as a low-power mode.', 'Kapalı bir STM32 kipi değildir; kapalıyken RAM korunmaz ve uyanma olmaz.', 'Off is not an STM32 mode; when off RAM is not kept and nothing wakes up.'),
    3: d('hicbir-kip', 'Böyle bir kipin bulunmadığını sanıyor.', 'Thinks no such mode exists.', 'Stop tam olarak bu özelliğe sahiptir: RAM korunur, EXTI ile uyanılır.', 'Stop has exactly this property: RAM is kept and EXTI wakes it.'),
  }),
  tag(10, 2, ['u10.standby-uyanis'], {
    0: d('standby-wfi-sonrasi', 'Uyanınca WFI\'nin sonraki satırından devam edildiğini sanıyor.', 'Thinks execution continues after the WFI line.', 'Bu davranış Sleep ve Stop içindir; Standby\'da çekirdek durumu kaybolur ve program baştan başlar.', 'That is Sleep and Stop behavior; in Standby core state is lost and the program restarts.'),
    2: d('standby-son-kesme', 'Son kesmeden devam edildiğini sanıyor.', 'Thinks it resumes from the last interrupt.', 'Standby\'da yığın ve yazmaçlar saklanmaz; uyanış sıfırlama gibidir.', 'Standby keeps no stack or registers; waking is like a reset.'),
    3: d('standby-uyanamaz', 'Standby\'dan uyanılamadığını sanıyor.', 'Thinks Standby cannot be exited.', 'WKUP pini, RTC alarmı gibi kaynaklarla uyanılır; yalnız program baştan çalışır.', 'It wakes via sources such as the WKUP pin or RTC alarm; only the program starts afresh.'),
  }),
  tag(10, 3, ['u10.ortalama-akim'], {
    0: d('akim-cok-dusuk', 'Çalışma payını eksik sayıp çok düşük bir değer buluyor.', 'Undercounts the run share and gets a too-low value.', 'Çalışma payı 20 × 0,01 = 0,2 mA, Stop payı 0,297 mA; toplam ≈ 0,5 mA.', 'The run share is 20 × 0.01 = 0.2 mA, the Stop share 0.297 mA; total ≈ 0.5 mA.'),
    2: d('akim-fazla', 'Süre ağırlıklarını yanlış uygulayıp yüksek değer buluyor.', 'Misapplies time weights and gets a high value.', 'Run yalnız %1 süre; 2 mA bu ağırlıkla çıkmaz: ≈ 0,5 mA.', 'Run is only 1% of the time; 2 mA does not result from that weighting: ≈ 0.5 mA.'),
    3: d('akim-run-akimi', 'Ortalamayı Run akımı sanıyor.', 'Takes the average to be the Run current.', 'Düğüm çoğunlukla Stop\'ta olduğundan ortalama 20 mA değil ≈ 0,5 mA\'dır.', 'The node is mostly in Stop, so the average is about 0.5 mA, not 20 mA.'),
  }),
  tag(10, 4, ['u10.stop-saat-kurma'], {
    0: d('stop-hicbir-sey', 'Uyanınca ek bir şey gerekmediğini sanıyor.', 'Thinks nothing is needed after waking.', 'Stop\'tan sonra çekirdek HSI ile döner; PLL kapalıdır, SystemClock_Config yeniden çağrılmalıdır.', 'After Stop the core resumes on HSI with the PLL off; SystemClock_Config must be called again.'),
    2: d('stop-flash-silme', 'Uyanınca Flash silmek gerektiğini sanıyor.', 'Thinks Flash must be erased on wake.', 'Flash içeriği Stop\'ta bozulmaz; saat ağacı yeniden kurulur.', 'Flash content is unaffected by Stop; the clock tree is reconfigured.'),
    3: d('stop-ram-sifirlama', 'RAM\'i sıfırlamak gerektiğini sanıyor.', 'Thinks RAM must be cleared.', 'Stop RAM\'i korur; sıfırlamak verileri gereksiz yere siler.', 'Stop keeps RAM; clearing it needlessly erases data.'),
  }),

  // Ü11 FreeRTOS
  tag(11, 1, ['u11.gorev-onceligi'], {
    0: d('rtos-kucuk-sayi-yuksek', 'Küçük sayının yüksek öncelik olduğunu sanıyor (NVIC gibi).', 'Thinks a lower number means higher priority (like NVIC).', 'FreeRTOS\'ta büyük sayı yüksek önceliktir; 3 numaralı görev çalışır.', 'In FreeRTOS a larger number is higher priority; the priority-3 task runs.'),
    2: d('rtos-sirayla', 'Hazır görevlerin sırayla çalıştığını sanıyor.', 'Thinks ready tasks simply alternate.', 'Zamanlayıcı her zaman en yüksek öncelikli hazır görevi seçer; sıra dönüşü yalnız eşit önceliklerde olur.', 'The scheduler always picks the highest-priority ready task; round-robin applies only among equals.'),
    3: d('rtos-hicbiri', 'İkisinin de çalışmayacağını sanıyor.', 'Thinks neither runs.', 'Hazır görev varsa çalışır; yüksek olan (3) önce çalışır.', 'If a task is ready it runs; the higher one (3) goes first.'),
  }),
  tag(11, 2, ['u11.delay-until'], {
    0: d('delayuntil-bellek', 'Tercih nedenini bellek tasarrufu sanıyor.', 'Thinks the reason is memory saving.', 'Fark bellek değil zamanlamadır: DelayUntil uyanış anına göre bekler, kayma olmaz.', 'The difference is timing, not memory: DelayUntil waits relative to the wake time, so no drift.'),
    2: d('delayuntil-oncelik', 'vTaskDelayUntil\'in öncelik yükselttiğini sanıyor.', 'Thinks vTaskDelayUntil raises priority.', 'Görev önceliğini değiştirmez; yalnız bekleme referansı sabit uyanış anıdır.', 'It does not change task priority; its reference is a fixed wake time.'),
    3: d('delayuntil-isr', 'vTaskDelayUntil\'in ISR\'den çağrılabileceğini sanıyor.', 'Thinks vTaskDelayUntil may be called from an ISR.', 'Görev bekletme çağrıları ISR\'de kullanılamaz; ISR yalnız FromISR\'li API\'leri çağırır.', 'Blocking delay calls cannot be used in an ISR; ISRs may only call FromISR APIs.'),
  }),
  tag(11, 3, ['u11.oncelik-tersine-donme'], {
    0: d('inversion-hizli-islemci', 'Sorunun işlemci hızıyla çözüldüğünü sanıyor.', 'Thinks a faster CPU fixes it.', 'Sorun zamanlama mantığıdır; hız artışı yüksek görevin düşük görevi beklemesini ortadan kaldırmaz.', 'The problem is scheduling logic; more speed does not remove the high task waiting on the low one.'),
    2: d('inversion-ayni-oncelik', 'Tüm görevleri aynı önceliğe almanın çözüm olduğunu sanıyor.', 'Thinks equal priorities solve it.', 'Bu, önceliklendirmeyi yok eder ve gerçek zamanlı garantiyi kaybettirir; çözüm mutex öncelik kalıtımıdır.', 'This removes prioritization and loses real-time guarantees; the fix is mutex priority inheritance.'),
    3: d('inversion-kuyruk', 'Kuyruğu büyütmenin çözdüğünü sanıyor.', 'Thinks a larger queue solves it.', 'Kuyruk boyutu kilit bekleme sorununu etkilemez; tersine dönme kaynağı paylaşımından doğar.', 'Queue size does not affect lock waiting; inversion arises from resource sharing.'),
  }),
  tag(11, 4, ['u11.cpu-kullanimi'], {
    0: d('kullanim-eksik-toplam', 'Üç görevden birini atlıyor.', 'Skips one of the three tasks.', '1/5 + 3/10 + 4/20 = 0,2 + 0,3 + 0,2 = 0,7; üçü de sayılmalı.', '1/5 + 3/10 + 4/20 = 0.2 + 0.3 + 0.2 = 0.7; all three must be counted.'),
    2: d('kullanim-yanlis-oran', 'Süre/periyot yerine yanlış oran kullanıyor.', 'Uses a wrong ratio instead of exec/period.', 'Her görevin payı süre/periyottur: 0,2 + 0,3 + 0,2 = 0,7, 0,9 değil.', 'Each task share is exec/period: 0.2 + 0.3 + 0.2 = 0.7, not 0.9.'),
    3: d('kullanim-ustu-bir', 'Kullanımın 1\'i aşabileceğini sanıyor.', 'Thinks utilization can exceed 1.', 'Toplam 0,7\'dir; 1,2 süreleri periyotlara bölmeden toplayınca çıkan yanlış bir değerdir.', 'The total is 0.7; 1.2 would come from wrongly summing without dividing by periods.'),
  }),
]
