import type { ModWeeks } from '../course-modules'
export const COURSE = 'oyun-atolyesi'
export const WEEKS: ModWeeks = {
  1: { tr: 'Sprite\'ları sahneye koyup tuşla, olayla ve hızla hareket ettiren ilk oyununu kurabilir.', en: 'Can build a first game by placing sprites on the stage and moving them with keys, events and speed.', bloom: 'uygula', lessons: [
    ['sahne-koordinat', 'Bir sprite\'ı x ve y değerleriyle sahnede istediği yere koyabilir ve ona tür verebilir.', 'Can place a sprite on the stage with x and y values and give it a type.', 'uygula'],
    ['tus-hareketi', 'Hareket biçimini, hızı ve ekranda kalsın ayarını seçerek kediyi ok tuşlarıyla yürütebilir.', 'Can walk the cat with arrow keys by choosing the movement style, speed and stay-on-screen setting.', 'uygula'],
    ['olay-bloklari', 'Basılınca olayıyla sürekli hareket arasındaki farkı söyleyip resim, yön ve konuşma değişimini yazabilir.', 'Can tell the difference between a pressed event and continuous movement and write picture, direction and speech changes.', 'anla'],
    ['hiz-ve-sekme', 'x ve y hızıyla yön derecesini kullanarak topun nereye gideceğini ve sekeceğini söyleyebilir.', 'Can use x and y speed and direction degrees to say where a ball will go and bounce.', 'uygula'],
    ['proje-gezgin-kedi', 'Hedefleri tek tek deneyerek sesli ve efektli küçük bir projeyi tamamlayabilir.', 'Can finish a small project with sound and effects by testing each goal one at a time.', 'yarat'],
  ] },
  2: { tr: 'Çarpışma, skor, can ve süre kurallarıyla kazanılıp kaybedilen bir oyun yazabilir.', en: 'Can write a game that can be won or lost using collision, score, life and time rules.', bloom: 'uygula', lessons: [
    ['carpisma-turleri', 'Çarpışma olayında sprite türlerini doğru seçip hangi sprite\'ın sileceğini belirleyebilir.', 'Can pick sprite types correctly in a collision event and decide which sprite gets removed.', 'uygula'],
    ['skor-ve-kosul', '"yap" ile "değiştir" farkını ve eğer bloğunu kullanarak skor ve kazanma koşulu yazabilir.', 'Can write a score and a win condition using the difference between "set" and "change" and the if block.', 'uygula'],
    ['yagan-meyveler', 'Zamanlı olayla rastgele konumlu, hızlı meyveler doğurup ekrandan çıkanları sildirebilir.', 'Can spawn fruits at random positions on a timer and delete them when they leave the screen.', 'uygula'],
    ['can-sistemi', 'Canı değiştirip can bitince ne olacağını belirleyebilir.', 'Can change lives and decide what happens when lives run out.', 'uygula'],
    ['proje-meyve-avi', 'Amaç, risk, geri sayım ve kazanma kontrolünü doğru olaylara yerleştirerek oyunu dengeleyebilir.', 'Can balance a game by putting goal, risk, countdown and win check into the right events.', 'yarat'],
  ] },
  3: { tr: 'Karo haritası, karo olayları ve kamerayla duvarlı, anahtarlı, büyük bir dünya kurabilir.', en: 'Can build a big world with walls and keys using tile maps, tile events and a camera.', bloom: 'yarat', lessons: [
    ['harita-ve-duvar', 'Karo ızgarasında sütun ve satırdan piksel konumunu hesaplayıp duvar kutusuyla duvar yapabilir.', 'Can work out pixel positions from columns and rows and make walls with wall boxes.', 'uygula'],
    ['labirent-cikisi', 'Karoya dokununca olayını kullanıp çıkışa ulaşınca oyunu bitirebilir.', 'Can use the touch-tile event to end the game when the exit is reached.', 'uygula'],
    ['elmas-ve-lav', 'Olay karosunu boşaltıp karo sayacıyla kazanmayı, lavla can kaybını yazabilir.', 'Can empty the event tile and use a tile counter to win, and use lava to lose lives.', 'uygula'],
    ['kamera-ve-dunya', 'Kamera takibi ve sınırını hesaplayıp karoları sprite\'a çevirerek büyük dünyada oynatabilir.', 'Can work out camera follow and limits and turn tiles into sprites to play in a big world.', 'coz-analiz'],
    ['proje-hazine-adasi', 'Anahtar-kapı, elmas ve lav kurallarını birleştirip Hazine adası oyununu tamamlayabilir.', 'Can combine key-door, diamond and lava rules to finish the Treasure Island game.', 'yarat'],
  ] },
}
