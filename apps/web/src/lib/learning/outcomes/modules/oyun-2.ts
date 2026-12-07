import type { ModWeeks } from '../course-modules'
export const COURSE = 'oyun-atolyesi'
export const WEEKS: ModWeeks = {
  4: { tr: 'Düşmanları gidip gelen, kovalayan, rastgele uçan ve ateş eden bloklarla kurup Hayalet avcısı oyununu yapabilir.', en: 'Can build enemies that patrol, chase, fly randomly and shoot, and make the Ghost Hunter game.', bloom: 'yarat', lessons: [
    ['devriye', 'Zamanlayıcı ve ters çevir bloğuyla yarasayı gidip gelir yapabilir ve bir yönde aldığı yolu hesaplayabilir.', 'Can make the bat patrol back and forth with a timer and the flip block, and work out the distance it covers one way.', 'uygula'],
    ['takip', 'Mesafe bloğuyla hayaletin kediyi ne zaman takip edeceğini kurabilir ve takibi her karede denetleyebilir.', 'Can use the distance block to set when the ghost chases the cat and check it every frame.', 'uygula'],
    ['rastgele-hareket', 'Derece yönünü ve rastgele sayı aralığını kullanarak yarasanın hareket yönünü söyleyebilir ve kurabilir.', 'Can tell and set the bat\'s direction using degrees and a random number range.', 'uygula'],
    ['ates-etme', 'Mermi türünde lazer yaratıp çarpışma olayında bu sprite ve diğer sprite\'ı doğru kullanabilir.', 'Can create a laser of the Bullet type and use this sprite and the other sprite correctly in a collision event.', 'uygula'],
    ['hayalet-avcisi-projesi', 'Düşman türünü paylaşan hayaletlerle can, skor ve kazanma kuralını kurup Hayalet avcısı projesini tamamlayabilir.', 'Can finish the Ghost Hunter project using ghosts that share the Enemy type with lives, score and a win rule.', 'yarat'],
  ] },
  5: { tr: 'Yerçekimi, zıplama, karo olayları ve düşman ezme kurallarıyla bir platform oyunu kurabilir.', en: 'Can build a platform game with gravity, jumping, tile events and stomping enemies.', bloom: 'yarat', lessons: [
    ['yercekimi', 'İvme bloğunun hızı nasıl değiştirdiğini söyleyebilir ve kahramanı yere indirecek yerçekimi ayarını kurabilir.', 'Can tell how the acceleration block changes speed and set the gravity that brings the hero down.', 'uygula'],
    ['ziplama', 'Yukarı için eksi y hızı verip zıplamayı yalnızca yerdeyken çalışacak biçimde kurabilir.', 'Can give a negative y speed for going up and make jumping work only on the ground.', 'uygula'],
    ['karo-olaylari', 'Altın ve diken karolarına dokunma olaylarını kurup altını boşaltabilir ve bir karonun merkez konumunu hesaplayabilir.', 'Can set up touch events for gold and spike tiles, clear the gold, and work out the centre position of a tile.', 'uygula'],
    ['dusmani-ezme', 'Düşüş hızı ve konum ölçütünü birlikte kullanarak düşmanın üstüne zıplayınca ezme kuralını kurabilir.', 'Can use fall speed and position together to build a rule for stomping an enemy from above.', 'coz-analiz'],
    ['platform-projesi', 'Kapı, skor ve can kurallarıyla Platform atlayıcı oyununu tamamlayıp seviyenin dengesini değerlendirebilir.', 'Can finish the Platform Jumper game with door, score and life rules and judge how balanced the level is.', 'yarat'],
  ] },
  6: { tr: 'Kazanma ve kaybetme kuralları olan tam oyunlar kurup hatalarını ayıklayarak kendi final oyununu yapabilir.', en: 'Can build full games with win and lose rules, debug them, and make their own final game.', bloom: 'yarat', lessons: [
    ['oyun-iskeleti', 'Ölçülebilir bir kazanma kuralı yazabilir ve skor eşiğini ≥ ile doğru kurabilir.', 'Can write a measurable win rule and set a score threshold correctly with ≥.', 'uygula'],
    ['uzay-savunmasi', 'Değişken, zamanlı olay ve süre bitince olayıyla zorluğu zamanla artan bir oyun kurabilir.', 'Can build a game that gets harder over time with a variable, timed events and the time-up event.', 'uygula'],
    ['labirent-kacisi', 'Bayrak değişkeniyle anahtar ve kapı kuralını kurup karo koordinatından konumu hesaplayabilir.', 'Can build a key and door rule with a flag variable and work out a position from a tile coordinate.', 'uygula'],
    ['hata-ayiklama', 'Dedektif yöntemiyle belirtiyi görüp hatalı olayı ve bloğu bularak bozuk oyunu onarabilir.', 'Can use the detective method to spot the symptom, find the faulty event and block, and fix a broken game.', 'coz-analiz'],
    ['final-oyunum', 'Dört turda kendi oyununu tasarlayıp kurabilir ve tür, can ve hedef ayarlarını denetleyebilir.', 'Can design and build their own game in four rounds and check the type, lives and goal settings.', 'yarat'],
  ] },
}
