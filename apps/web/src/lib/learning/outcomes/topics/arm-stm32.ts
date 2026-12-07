import type { TopicRows } from '../course-topics'

export const ARM_STM32_TOPICS: TopicRows = {
  1: [
    ['cekirdek-aile', 'Cortex-M çekirdeklerini ve FPU bulunan çekirdeği ayırt eder', 'Distinguishes Cortex-M cores and the one that has an FPU', 'anla', []],
    ['adres-haritasi', 'Flash, SRAM ve çevre birimi bölgelerinin adres aralıklarını bulur', 'Locates the Flash, SRAM and peripheral address regions', 'hatirla', []],
    ['yazmac-adresi', 'Çevre birimi yazmaç adresini taban + ofsetten hesaplar', 'Computes a peripheral register address from base plus offset', 'uygula', ['u01.adres-haritasi']],
    ['acilis-baslangic', 'Reset_Handler\'ın main()\'den önce yaptığı işleri açıklar', 'Explains what Reset_Handler does before main()', 'anla', []],
  ],
  2: [
    ['baglayici-betigi', 'Bağlayıcı betiğinin bölümleri Flash ve RAM\'e yerleştirdiğini açıklar', 'Explains that the linker script places sections in Flash and RAM', 'anla', []],
    ['data-bellek', '.data bölümünün Flash ve RAM\'de nasıl yer kapladığını açıklar', 'Explains how the .data section occupies Flash and RAM', 'anla', ['u02.baglayici-betigi']],
    ['cubemx-kullanici-kodu', 'CubeMX\'te kendi kodunu USER CODE bloklarına yazar', 'Writes own code in CubeMX USER CODE blocks', 'uygula', []],
    ['swd-hata-ayiklama', 'ST-LINK\'in SWD hatlarıyla yükleme ve hata ayıklama yaptığını belirtir', 'States that ST-LINK uses SWD lines for loading and debugging', 'hatirla', []],
  ],
  3: [
    ['moder-bitleri', 'MODER bitlerini pini çıkış yapacak şekilde hesaplar', 'Computes the MODER bits that make a pin an output', 'uygula', []],
    ['bsrr-kullanimi', 'BSRR yazmacıyla pini kurar ve sıfırlar', 'Sets and resets a pin with the BSRR register', 'uygula', ['u03.moder-bitleri']],
    ['atomik-yazma', 'BSRR\'ın oku-değiştir-yaz yarışını neden önlediğini açıklar', 'Explains why BSRR avoids the read-modify-write race', 'anla', []],
    ['open-drain-cikis', 'Open-drain çıkışın 1 yazıldığındaki durumunu açıklar', 'Explains the state of an open-drain output when 1 is written', 'anla', []],
  ],
  4: [
    ['pll-hesabi', 'PLL M, N, P değerlerinden SYSCLK frekansını hesaplar', 'Computes SYSCLK from the PLL M, N and P values', 'uygula', []],
    ['zamanlayici-saati', 'APB bölücüsüne göre zamanlayıcı saatini hesaplar', 'Computes the timer clock from the APB prescaler', 'uygula', []],
    ['usb-48mhz', 'USB için VCO/Q = 48 MHz koşulunu açıklar', 'Explains the VCO/Q = 48 MHz condition for USB', 'anla', ['u04.pll-hesabi']],
    ['flash-bekleme', 'Saat yükselirken Flash bekleme durumunun önce artırılması gerektiğini açıklar', 'Explains that Flash wait states must be raised before the clock is raised', 'anla', []],
  ],
  5: [
    ['pwm-frekansi', 'PSC ve ARR değerlerinden PWM frekansını hesaplar', 'Computes the PWM frequency from PSC and ARR', 'uygula', []],
    ['gorev-orani-ccr', 'İstenen görev oranı için CCR değerini hesaplar', 'Computes CCR for a desired duty cycle', 'uygula', []],
    ['cozunurluk-frekans', 'PWM frekansı ile çözünürlük arasındaki ödünleşimi açıklar', 'Explains the trade-off between PWM frequency and resolution', 'anla', ['u05.pwm-frekansi']],
    ['servo-ayari', 'Servo için PSC ve ARR ile mikrosaniye çözünürlüklü ayar kurar', 'Sets up microsecond-resolution timing for a servo with PSC and ARR', 'uygula', ['u05.pwm-frekansi']],
  ],
  6: [
    ['exti-hat-paylasimi', 'EXTI hat paylaşımı kuralını aynı numaralı pinlere uygular', 'Applies the EXTI line sharing rule to same-numbered pins', 'uygula', []],
    ['nvic-oncelik', 'NVIC preempt önceliğine göre iç içe kesme davranışını belirler', 'Determines nested interrupt behavior from NVIC preempt priority', 'coz-analiz', []],
    ['kuyruk-zincirleme', 'Kuyruk zincirlemenin ne olduğunu açıklar', 'Explains what tail-chaining is', 'anla', ['u06.nvic-oncelik']],
    ['isr-volatile', 'ISR ile ana döngünün paylaştığı değişkeni volatile tanımlar', 'Declares a variable shared by an ISR and the main loop as volatile', 'uygula', []],
  ],
  7: [
    ['uart-cerceve', 'UART 8N1 çerçevesinin bit sayısını ve bit sırasını belirler', 'Determines the bit count and bit order of a UART 8N1 frame', 'uygula', []],
    ['baud-hata-teshisi', 'Çerçeve hatasının baud uyuşmazlığından geldiğini ayırt eder', 'Identifies that a framing error comes from a baud mismatch', 'coz-analiz', ['u07.uart-cerceve']],
    ['usartdiv-hesabi', 'Saat frekansından USARTDIV değerini hesaplar', 'Computes USARTDIV from the clock frequency', 'uygula', []],
  ],
  8: [
    ['adc-kodu', 'Gerilimi 12 bitlik ADC koduna çevirir', 'Converts a voltage to a 12-bit ADC code', 'uygula', []],
    ['dairesel-dma-yarim', 'Yarım aktarım kesmesinde hangi tampon yarısının işleneceğini belirler', 'Determines which buffer half to process on a half-transfer interrupt', 'coz-analiz', []],
    ['isleme-suresi-butcesi', 'Yarım tamponun dolma süresinden işleme süresi sınırını çıkarır', 'Derives the processing-time limit from the half-buffer fill time', 'coz-analiz', ['u08.dairesel-dma-yarim']],
    ['dma-tampon-omru', 'DMA tamponunun neden kalıcı bellekte tutulması gerektiğini açıklar', 'Explains why a DMA buffer must live in persistent memory', 'anla', []],
  ],
  9: [
    ['i2c-start-ack', 'I²C START koşulunu ve NACK durumunu yorumlar', 'Interprets the I²C START condition and a NACK', 'anla', []],
    ['spi-kipleri', 'SPI kipini CPOL ve CPHA değerlerine çevirir', 'Maps an SPI mode to its CPOL and CPHA values', 'uygula', []],
    ['hal-i2c-adres', 'HAL için 7 bitlik I²C adresini 8 bitlik biçime çevirir', 'Converts a 7-bit I²C address to the 8-bit form HAL expects', 'uygula', ['u09.i2c-start-ack']],
  ],
  10: [
    ['kip-ayirt-etme', 'Stop ve Standby kiplerini RAM korunumuna göre ayırt eder', 'Distinguishes Stop and Standby by RAM retention', 'anla', []],
    ['standby-uyanis', 'Standby\'dan uyanışın sıfırlama gibi olduğunu açıklar', 'Explains that waking from Standby behaves like a reset', 'anla', ['u10.kip-ayirt-etme']],
    ['ortalama-akim', 'Görev döngüsünden ortalama akımı hesaplar', 'Computes average current from a duty cycle', 'uygula', []],
    ['stop-saat-kurma', 'Stop\'tan uyanınca saat ağacını yeniden kurar', 'Reconfigures the clock tree after waking from Stop', 'uygula', ['u10.kip-ayirt-etme']],
  ],
  11: [
    ['gorev-onceligi', 'FreeRTOS\'ta hazır görevler arasından yüksek öncelikliyi belirler', 'Determines the highest-priority task among ready tasks in FreeRTOS', 'uygula', []],
    ['delay-until', 'vTaskDelayUntil ile kaymasız periyodun neden sağlandığını açıklar', 'Explains why vTaskDelayUntil gives a drift-free period', 'anla', []],
    ['oncelik-tersine-donme', 'Öncelik tersine dönmesini mutex öncelik kalıtımıyla çözer', 'Resolves priority inversion with mutex priority inheritance', 'anla', ['u11.gorev-onceligi']],
    ['cpu-kullanimi', 'Görevlerin süre/periyot oranlarından toplam CPU kullanımını hesaplar', 'Computes total CPU utilization from task execution/period ratios', 'uygula', []],
  ],
}
