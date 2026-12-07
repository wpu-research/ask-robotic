import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'oyun-atolyesi'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 4, ders 1 'devriye'
  ...tag(4, 'devriye', {
    'm11h4d16-q1': {},
    'm11h4d16-q2': {
      1: d('tur-donmeyi-engeller', 'Düşman türündeki bir sprite\'ın dönemeyeceğini sanıyor.', 'Thinks a sprite of the Enemy type cannot turn around.', 'Tür dönmeyi engellemez. Sorun, hızın işaretini değiştiren bir blok olmamasıdır.', 'The type does not stop turning. The problem is that no block changes the sign of the speed.'),
      2: d('hiz-zamanlayicida-calismaz', 'Hız bloklarının zamanlayıcının içinde çalışmadığını sanıyor.', 'Thinks speed blocks do not work inside a timer.', 'Hız bloğu zamanlayıcı içinde de çalışır. Ama hızı hep aynı değere ayarladığı için yarasa dönmez.', 'Speed blocks do work inside a timer. But they set the same value every time, so the bat does not turn.'),
    },
    'm11h4d16-q3': {
      2: d('ters-cevirme-sayma', 'Ters çevirmeleri yanlış sayıp yarasanın hâlâ sağa gittiğini sanıyor.', 'Thinks the bat still goes right after miscounting the flips.', 'Üçüncü saniyede üçüncü ters çevirme olur ve yarasa sola döner.', 'The third flip happens at second 3 and the bat turns left.'),
    },
    'm11h4d16-q4': {
      1: d('sure-hatasi-sanma', 'Dönmemenin sebebinin zamanlayıcı süresi olduğunu sanıyor.', 'Thinks the timer time is why the bat does not turn.', '1500 ms sorun değildir; zamanlayıcı çalışıyor. Hata, ters çevirmenin dikey hıza uygulanmasıdır.', '1500 ms is fine; the timer works. The mistake is that the flip is applied to the vertical speed.'),
    },
    'm11h4d16-q5': {},
  }),
  // Hafta 4, ders 2 'takip'
  ...tag(4, 'takip', {
    'm11h4d17-q1': {},
    'm11h4d17-q2': {},
    'm11h4d17-q3': {
      0: d('birakinca-durur', 'Takibi bırakınca hayaletin kendiliğinden durduğunu sanıyor.', 'Thinks the ghost stops by itself when it stops chasing.', 'Takibi bırakmak yalnız takip bağını koparır. Hız olduğu gibi kalır ve hayalet kaymaya devam eder.', 'Stopping the chase only cuts the chase link. The speed stays and the ghost keeps drifting.'),
    },
    'm11h4d17-q4': {
      1: d('olay-secimi-sorunu', 'Her karede olayının takip için kullanılamadığını sanıyor.', 'Thinks the every-frame event cannot be used for chasing.', 'Her karede olayı takip için uygundur. Hata, hayaletin hedef olarak kendini seçmesidir.', 'The every-frame event is fine for chasing. The mistake is that the ghost picked itself as the target.'),
    },
    'm11h4d17-q5': {
      1: d('olay-bloku-desteklemez', 'Oyun başlayınca olayının mesafe bloğunu kullanamadığını sanıyor.', 'Thinks the game-start event cannot use the distance block.', 'Oyun başlayınca da mesafe bloğunu kullanabilir. Sorun yalnız bir kez çalışması, yani zamanlamadır.', 'The game-start event can use the distance block too. The problem is that it runs only once, which is timing.'),
    },
  }),
  // Hafta 4, ders 3 'rastgele-hareket'
  ...tag(4, 'rastgele-hareket', {
    'm11h4d18-q1': {
      0: d('derece-yon-karisikligi', 'Yön derecesinde 0 derecenin sağ olduğunu sanıyor.', 'Thinks 0 degrees means right.', 'Bu bloklarda 0 yukarı, 90 sağ, 180 aşağı, 270 sol demektir. 180 derece aşağı iner.', 'In these blocks 0 is up, 90 is right, 180 is down, 270 is left. 180 degrees goes down.'),
    },
    'm11h4d18-q2': {},
    'm11h4d18-q3': {
      1: d('hiz-yonu-belirler', 'Hızı artırınca yarasanın sola da gideceğini sanıyor.', 'Thinks a higher speed will also send the bat left.', 'Hız yönü değiştirmez. Sola gidebilmek için rastgele yön aralığı 0-359 olmalıdır.', 'Speed does not change direction. The random direction range must be 0-359 to go left.'),
    },
    'm11h4d18-q4': {
      1: d('rastgele-hep-farkli', 'Rastgele sayıların mutlaka her seferinde farklı çıktığını sanıyor.', 'Thinks random numbers always come out different each time.', 'Rastgele sayılar bir formülden çıkar. Aynı tohumla başlarsan aynı sayı dizisini alırsın.', 'Random numbers come from a formula. With the same seed you get the same sequence.'),
    },
    'm11h4d18-q5': {},
  }),
  // Hafta 4, ders 4 'ates-etme'
  ...tag(4, 'ates-etme', {
    'm11h4d19-q1': {},
    'm11h4d19-q2': {
      0: d('carpinca-lazer-silinir', 'Lazerin uzaylıyı vurunca kendiliğinden silineceğini sanıyor.', 'Thinks the laser deletes itself when it hits the alien.', 'Olayda lazeri silen bir blok yoksa lazer silinmez. Yoluna devam eder ve ekrandan çıkınca silinir.', 'Without a block that deletes the laser, it stays. It keeps going and is deleted when it leaves the screen.'),
    },
    'm11h4d19-q3': {
      3: d('olay-birlikte-kullanilmaz', 'A düğmesi olayının çarpışma olayıyla birlikte kullanılamayacağını sanıyor.', 'Thinks the A button event cannot be used with a collision event.', 'Olaylar bağımsızdır ve bir arada kullanılabilir. Sorun lazerin türünün Mermi olmamasıdır.', 'Events are independent and can be used together. The problem is that the laser is not of the Bullet type.'),
    },
    'm11h4d19-q4': {
      0: d('bu-sprite-ikinci-tur', 'Bu sprite\'ın olayda ikinci yazılan tür olduğunu sanıyor.', 'Thinks this sprite is the second type written in the event.', 'Bu sprite ilk yazılan türdür: Mermi. Diğer sprite ikinci türdür: Düşman.', 'This sprite is the first type written: Bullet. The other sprite is the second type: Enemy.'),
    },
    'm11h4d19-q5': {},
  }),
  // Hafta 4, ders 5 'hayalet-avcisi-projesi'
  ...tag(4, 'hayalet-avcisi-projesi', {
    'm11h4d20-q1': {},
    'm11h4d20-q2': {
      0: d('ayni-resim-ayni-kural', 'Kuralın resim aynı olduğu için işlediğini sanıyor.', 'Thinks the rule works because the pictures are the same.', 'Resimler farklı olsa da sonuç değişmez. Kural resme değil türe bakar.', 'Even with different pictures the result is the same. The rule looks at the type, not the picture.'),
      2: d('kural-butun-spritelara', 'Çarpışma kuralının bütün sprite\'lara uygulandığını sanıyor.', 'Thinks the collision rule applies to all sprites.', 'Kural türe bakar. Yalnız Düşman türündeki sprite\'lara uygulanır.', 'The rule looks at the type. It applies only to sprites of the Enemy type.'),
    },
    'm11h4d20-q3': {},
    'm11h4d20-q4': {
      1: d('sayi-sorunu-sanma', 'Skor sayısını artırmanın kazanmayı tetikleyeceğini sanıyor.', 'Thinks changing the score amount will trigger the win.', 'Skor zaten 5\'e ulaşıyor. Asıl sorun denetimin hiçbir olayın içinde olmamasıdır.', 'The score already reaches 5. The real problem is that the check is not inside any event.'),
    },
    'm11h4d20-q5': {},
  }),
  // Hafta 5, ders 1 'yercekimi'
  ...tag(5, 'yercekimi', {
    'm11h5d21-q1': {
      0: d('ivme-konumu-kaydirir', 'İvmenin konumu doğrudan kaydırdığını sanıyor.', 'Thinks acceleration moves the position directly.', 'İvme hızı değiştirir. Aşağı hız her saniye artar, konum kendiliğinden kaymaz.', 'Acceleration changes speed. The downward speed grows each second; the position does not jump.'),
      2: d('ivme-hizi-sabitler', 'İvmenin hızı sabit bir değere ayarladığını sanıyor.', 'Thinks acceleration fixes the speed at a set value.', 'Hızı sabitlemek hız bloğunun işidir. İvme hızı her saniye biraz daha artırır.', 'Fixing the speed is the speed block\'s job. Acceleration keeps adding to the speed each second.'),
    },
    'm11h5d21-q2': {},
    'm11h5d21-q3': {
      0: d('dort-yon-yercekimi', 'Dört yön seçilince yerçekiminin yine de kahramanı düşüreceğini sanıyor.', 'Thinks gravity still pulls the hero down with four-way movement.', 'Dört yönde motor y hızını her karede tuşlara göre yeniden yazar. Bu yüzden yerçekimi işlemez.', 'With four directions the engine rewrites the y speed each frame from the keys, so gravity does not work.'),
    },
    'm11h5d21-q4': {
      3: d('hareket-secimi-yanlis', 'Sağa-sola hareket seçilmesinin kahramanı havada tuttuğunu sanıyor.', 'Thinks choosing left-right movement holds the hero in the air.', 'Sağa-sola hareket yerçekimini engellemez. Sorun ivmenin x ve y değerlerinin ters yazılmasıdır.', 'Left-right movement does not stop gravity. The problem is that the x and y acceleration values are swapped.'),
    },
    'm11h5d21-q5': {},
  }),
  // Hafta 5, ders 2 'ziplama'
  ...tag(5, 'ziplama', {
    'm11h5d22-q1': {
      3: d('yercekimi-eksi-sayi', 'Yerçekiminin eksi sayıyla çalıştığını sanıyor.', 'Thinks gravity works with a negative number.', 'Yerçekimi aşağı yöndür ve pozitiftir. Zıplamada eksi sayı yazılmasının sebebi y\'nin aşağı doğru artmasıdır.', 'Gravity points down and is positive. The negative number for jumping is because y grows downward.'),
    },
    'm11h5d22-q2': {},
    'm11h5d22-q3': {
      0: d('havada-basis-islemez', 'Havadayken basışların kendiliğinden işe yaramayacağını sanıyor.', 'Thinks presses do nothing in the air on their own.', 'Blokta zemin koşulu yoksa her basışta hız yeniden verilir. Kahraman havada da zıplar.', 'Without a ground condition the speed is set again on every press. The hero jumps in the air too.'),
    },
    'm11h5d22-q4': {},
    'm11h5d22-q5': {
      0: d('x-hizi-sifir', 'Zıplarken x hızına 0 yazmanın yürüyüşü koruyacağını sanıyor.', 'Thinks putting 0 in the x speed keeps the walking.', '0 yazılırsa kahraman dik çıkıp iner. Yürüyüşü korumak için kahramanın kendi x hızı konmalıdır.', 'With 0 the hero goes straight up and down. Use the hero\'s own x speed to keep walking.'),
      2: d('sabit-x-hizi', 'Sabit bir sayı yazmanın yürüyüşü koruyacağını sanıyor.', 'Thinks a fixed number keeps the walking.', '70 yazılırsa kahraman duruyorken bile sağa fırlar. Hızı korumak için kendi x hızı gerekir.', 'With 70 the hero shoots right even when standing. Keeping the speed needs the hero\'s own x speed.'),
    },
  }),
  // Hafta 5, ders 3 'karo-olaylari'
  ...tag(5, 'karo-olaylari', {
    'm11h5d23-q1': {
      0: d('duvar-cizilemez', 'Duvar olursa altının çizilemeyeceğini sanıyor.', 'Thinks gold cannot be drawn if it is a wall.', 'Duvar da çizilir. Asıl sorun, duvarın kahramanı durdurup dokunma olayını tetiklememesidir.', 'A wall can be drawn. The real problem is that a wall stops the hero and the touch event never fires.'),
    },
    'm11h5d23-q2': {
      0: d('altin-bir-kez-puan', 'Altına iki kez girince yine de 1 puan geleceğini sanıyor.', 'Thinks entering the gold twice still gives only 1 point.', 'Karo boşaltılmadıysa her giriş yeni bir tetikleme sayılır ve ayrı puan verir.', 'If the tile is not cleared, each entry counts as a new trigger and gives points.'),
    },
    'm11h5d23-q3': {
      3: d('altin-kendiliginden-kaybolur', 'Altının skor artınca kendiliğinden kaybolacağını sanıyor.', 'Thinks the gold disappears by itself when the score goes up.', 'Karo kendiliğinden boşalmaz. Altını kaldırmak için olay karosunu boşaltan blok gerekir.', 'The tile does not clear by itself. A block that clears the event tile is needed to remove the gold.'),
    },
    'm11h5d23-q4': {},
    'm11h5d23-q5': {
      0: d('hiz-konumla-sifirlanir', 'Konum değişince hızın da kendiliğinden sıfırlandığını sanıyor.', 'Thinks the speed resets by itself when the position changes.', 'Konum değişse de hız aynı kalır. Başa koyarken hızı da 0, 0 yapmak gerekir.', 'Even if the position changes, the speed stays. Set the speed to 0, 0 when moving back to the start.'),
    },
  }),
  // Hafta 5, ders 4 'dusmani-ezme'
  ...tag(5, 'dusmani-ezme', {
    'm11h5d24-q1': {
      1: d('dusman-hizi-karsilastirma', 'Balçığın hızının ezme koşulunu belirlediğini sanıyor.', 'Thinks the slime\'s speed decides the stomp condition.', 'Koşulda kahramanın y hızına bakılır. Yerde yürürken bu hız 0 olduğu için koşul yanlış çıkar.', 'The condition looks at the hero\'s y speed. On the ground it is 0, so the condition is false.'),
      2: d('yan-carpisma-olay-yok', 'Yan çarpışmanın hiç olay tetiklemediğini sanıyor.', 'Thinks a side collision never fires an event.', 'Yan çarpışma da olayı tetikler. Koşul yanlış çıktığı için değilse kolu çalışır.', 'A side collision fires the event too. The condition is false, so the else branch runs.'),
    },
    'm11h5d24-q2': {
      0: d('tek-olcut-yeter', 'İlk ölçüt doğru diye ezmenin sayılacağını sanıyor.', 'Thinks the stomp counts because the first criterion is true.', '"ve" iki tarafın da doğru olmasını ister. Konum ölçütü yanlış olduğu için değilse kolu çalışır.', '"and" needs both sides to be true. The position criterion is false, so the else branch runs.'),
    },
    'm11h5d24-q3': {
      1: d('skor-sayisi-hata', 'Skor sayısının kahramanın yok olmasına yol açtığını sanıyor.', 'Thinks the score number makes the hero disappear.', 'Skor satırı doğrudur. Kahramanı yok eden, bu sprite\'ın patlatılmasıdır.', 'The score line is fine. What removes the hero is blowing up this sprite.'),
    },
    'm11h5d24-q4': {},
    'm11h5d24-q5': {
      1: d('motor-tek-kosul', 'Motorun tek koşulu kabul etmediğini sanıyor.', 'Thinks the engine does not accept a single condition.', 'Tek koşul da çalışır. Ama tek koşul yanlış durumları da ezme sayar; bu yüzden iki ölçüt birlikte kullanılır.', 'A single condition works too. But it also counts wrong cases as stomps, so two criteria are used together.'),
    },
  }),
  // Hafta 5, ders 5 'platform-projesi'
  ...tag(5, 'platform-projesi', {
    'm11h5d25-q1': {},
    'm11h5d25-q2': {
      0: d('puan-acigi-yok', 'Skor kuralının hiç açığı olmadığını sanıyor.', 'Thinks the score rule has no loopholes.', 'İki ayrı kaynaktan puan geldiği için oyuncu altınları toplamadan eşiğe ulaşabilir.', 'Points come from two sources, so the player can reach the limit without collecting all the gold.'),
    },
    'm11h5d25-q3': {
      1: d('kazanma-kolu-sorun', 'Kazanma satırının hatalı olduğunu sanıyor.', 'Thinks the winning line is the faulty one.', 'Kazanma satırı doğrudur. Hata, değilse kolunda oyunun bitirilmesidir.', 'The winning line is right. The mistake is ending the game in the else branch.'),
    },
    'm11h5d25-q4': {},
    'm11h5d25-q5': {
      0: d('can-cok-denge', 'Canı çok artırmanın seviyeyi dengeleyeceğini sanıyor.', 'Thinks adding lots of lives will balance the level.', 'Çok can sorunu gizler ama çözmez. Denge için zorluk yavaş yavaş artmalıdır.', 'Many lives hide the problem but do not fix it. For balance, difficulty should rise slowly.'),
    },
  }),
  // Hafta 6, ders 1 'oyun-iskeleti'
  ...tag(6, 'oyun-iskeleti', {
    'm11h6d26-q1': {},
    'm11h6d26-q2': {
      1: d('kaybetme-kurali-sart', 'Kaybetme kuralı yazılmazsa oyunun sonsuza kadar süreceğini sanıyor.', 'Thinks the game goes on forever without a lose rule.', 'Can 0 olunca, can bitince olayı yazılmamışsa oyun kendiliğinden kaybedilir.', 'When lives reach 0 and no lives-out event is written, the game is lost automatically.'),
    },
    'm11h6d26-q3': {},
    'm11h6d26-q4': {
      0: d('esit-kosulu-yeter', 'Skorun 5\'e denk geleceğini ve kazanmanın tetikleneceğini sanıyor.', 'Thinks the score will land on 5 and trigger the win.', 'Skor 2, 4, 6, 8 gider ve 5\'e hiç denk gelmez. = yerine ≥ yazmak gerekir.', 'The score goes 2, 4, 6, 8 and never hits 5. Write ≥ instead of =.'),
      3: d('blok-hatasi-sanma', 'Derleme hatası olacağını sanıyor.', 'Thinks a compile error will happen.', 'Bloklar geçerlidir. Sorun, = koşulunun hiç doğru olmamasıdır.', 'The blocks are valid. The problem is that the = condition is never true.'),
    },
    'm11h6d26-q5': {
      2: d('esit-kucuk-karisikligi', 'Kazanma için ≥ yerine ≤ gerektiğini sanıyor.', 'Thinks ≤ is needed instead of ≥ to win.', '≥ doğrudur. ≤ yazılsaydı başlangıçta bile kazanılırdı. Hata, kontrolün yalnız bir kez sorulmasıdır.', '≥ is right. With ≤ you would win at the start. The mistake is that the check is asked only once.'),
    },
  }),
  // Hafta 6, ders 2 'uzay-savunmasi'
  ...tag(6, 'uzay-savunmasi', {
    'm11h6d27-q1': {
      2: d('sure-bitince-bir-sey-olmaz', 'Süre bitince olayı yoksa oyunun sürdüğünü sanıyor.', 'Thinks the game goes on if there is no time-up event.', 'Süre bitince olayı yoksa oyun otomatik biter ve kaybedilir.', 'Without a time-up event the game ends automatically and is lost.'),
    },
    'm11h6d27-q2': {},
    'm11h6d27-q3': {
      1: d('artis-sayisi-karisikligi', '9. saniyede hız değişkeninin yalnız bir kez arttığını sanıyor.', 'Thinks the speed variable has grown only once by second 9.', '4. ve 8. saniyede iki artış olur. 9. saniyede değişken 10 olur.', 'Two increases happen, at seconds 4 and 8. At second 9 the variable is 10.'),
      3: d('ucuncu-artis-erken', 'Üçüncü artışın 9. saniyede geldiğini sanıyor.', 'Thinks the third increase has already come by second 9.', 'Üçüncü artış 12. saniyede gelir. 9. saniyede henüz gelmemiştir.', 'The third increase comes at second 12. It has not come yet at second 9.'),
    },
    'm11h6d27-q4': {
      0: d('baslangic-sifir-hata', 'Başlangıçta değişkeni 0 yapmanın hata olduğunu sanıyor.', 'Thinks setting the variable to 0 at the start is the mistake.', 'Başlangıçta 0 yapmak doğrudur. Hata, artışta "yap" kullanılmasıdır.', 'Setting it to 0 at the start is right. The mistake is using "set" in the increase.'),
      2: d('uretim-suresi-hata', 'Üretim zamanlayıcısının hızın artmamasına yol açtığını sanıyor.', 'Thinks the spawn timer is why speed does not increase.', '800 ms\'lik üretim hatalı değildir. Hız artmıyor çünkü değer 5\'e sabitleniyor.', 'The 800 ms spawn is fine. Speed does not grow because the value is set to 5.'),
    },
    'm11h6d27-q5': {
      2: d('uretim-vurma-olayinda', 'Uzaylı üretiminin vurma olayına bağlı olduğunu sanıyor.', 'Thinks alien spawning depends on the hit event.', 'Her kural kendi olayında yaşar. Vurma olayı silinince üretim sürer.', 'Each rule lives in its own event. Spawning continues when the hit event is deleted.'),
    },
  }),
  // Hafta 6, ders 3 'labirent-kacisi'
  ...tag(6, 'labirent-kacisi', {
    'm11h6d28-q1': {
      3: d('skor-bayrak', 'Skor gibi çok değerli bir şeyin bayrak olabileceğini sanıyor.', 'Thinks something with many values like score can be a flag.', 'Bayrak yalnız evet ya da hayır tutar. Skor çok sayıda değer alır.', 'A flag holds only yes or no. Score takes many values.'),
    },
    'm11h6d28-q2': {},
    'm11h6d28-q3': {
      0: d('anahtar-baslangicta', 'Anahtarı almadan da kapıdan geçilebileceğini sanıyor.', 'Thinks you can pass the door without the key.', 'Başta anahtarVar 0\'dır. Anahtar alınmadan kapı "Kilitli!" der.', 'At the start anahtarVar is 0. Without the key the door says "Kilitli!".'),
    },
    'm11h6d28-q4': {
      1: d('kosul-sifir-olmali', 'Kapı koşulunun 0\'ı araması gerektiğini sanıyor.', 'Thinks the door condition should look for 0.', 'B satırı doğrudur; kapı bayrak 1 ise açılır. Hata, anahtar olayında bayrağın 0 kalmasıdır.', 'Line B is right; the door opens if the flag is 1. The mistake is the flag staying 0 in the key event.'),
    },
    'm11h6d28-q5': {},
  }),
  // Hafta 6, ders 4 'hata-ayiklama'
  ...tag(6, 'hata-ayiklama', {
    'm11h6d29-q1': {
      0: d('bastan-yazma', 'Hata görünce her şeyi silip baştan yazmanın en iyi yol olduğunu sanıyor.', 'Thinks deleting everything and starting over is the best fix.', 'Önce belirtiyi görmek gerekir. Her şeyi silmek hatayı çözmez, yenilerini ekleyebilir.', 'You first need to see the symptom. Deleting everything does not fix the bug and can add new ones.'),
      1: d('rastgele-deneme', 'Rastgele bir sayıyı değiştirince hatanın düzeleceğini sanıyor.', 'Thinks changing a random number will fix the bug.', 'Rastgele değiştirmek hatayı bulmaz. Önce neyin yanlış davrandığını görürsün.', 'Changing things at random does not find the bug. First you see what behaves wrongly.'),
    },
    'm11h6d29-q2': {},
    'm11h6d29-q3': {
      0: d('carpisma-her-karede', 'Çarpışma olayının değdikleri her karede çalıştığını sanıyor.', 'Thinks the collision event runs on every frame they touch.', 'Çarpışma olayı değmeye başlandığı anda bir kez çalışır.', 'The collision event runs once when they start touching.'),
    },
    'm11h6d29-q4': {},
    'm11h6d29-q5': {
      1: d('can-blogu-fazla', 'Can azaltan bloğun fazla olduğunu sanıyor.', 'Thinks the block that lowers lives is unnecessary.', 'Can bloğu doğrudur. Sorun meyvenin silinmemesidir.', 'The life block is right. The problem is that the fruit is not deleted.'),
      2: d('yon-isareti-sanma', 'Eşitsizliğin yönünün hata olduğunu sanıyor.', 'Thinks the direction of the inequality is the mistake.', 'y > 116 kaçan meyveyi doğru yakalar. Hata, meyvenin silinmeyip her karede yeniden sayılmasıdır.', 'y > 116 catches the missed fruit correctly. The mistake is that the fruit is not deleted and is counted every frame.'),
    },
  }),
  // Hafta 6, ders 5 'final-oyunum'
  ...tag(6, 'final-oyunum', {
    'm11h6d30-q1': {
      1: d('resim-boyutu-skor', 'Resmin küçük olmasının skoru etkilediğini sanıyor.', 'Thinks a small picture affects the score.', 'Skor, çarpışma olayının çalışıp çalışmamasına bağlıdır; resmin boyutuna değil.', 'Score depends on whether the collision event runs, not on the picture size.'),
      3: d('hiz-skor-sorunu', 'Oyuncunun hızının skoru etkilediğini sanıyor.', 'Thinks the player\'s speed affects the score.', 'Hız olayın tetiklenmesini belirlemez. Sprite türü olayın beklediğiyle eşleşmelidir.', 'Speed does not decide whether the event fires. The sprite type must match what the event expects.'),
    },
    'm11h6d30-q2': {},
    'm11h6d30-q3': {
      1: d('bir-carpmada-kaybedilir', 'Bir çarpışmada oyunun hemen kaybedileceğini sanıyor.', 'Thinks one collision loses the game right away.', 'Can 3\'ten 2\'ye iner. Oyun can 0 olunca biter.', 'Lives go from 3 to 2. The game ends when lives reach 0.'),
      3: d('bu-sprite-hayalet', 'Bu sprite\'ın hayalet olduğunu sanıyor.', 'Thinks this sprite is the ghost.', 'Bu sprite, olayda ilk yazılan tür olan Oyuncu\'dur; yani kedi.', 'This sprite is Player, the first type in the event, which is the cat.'),
    },
    'm11h6d30-q4': {
      0: d('sahne-dugmesi-siler', 'Sahnedeki ↺ düğmesinin blokları sildiğini sanıyor.', 'Thinks the ↺ button on the stage deletes the blocks.', 'Sahnedeki ↺ yalnız oyunu baştan başlatır. Blokları silen, etkinlikteki Başa dön düğmesidir.', 'The ↺ on the stage only restarts the game. The Reset button in the activity is what deletes the blocks.'),
    },
    'm11h6d30-q5': {},
  }),
]
