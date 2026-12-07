import type { ModWeeks } from '../course-modules'
export const COURSE = 'scratchjr'
export const WEEKS: ModWeeks = {
  1: { tr: 'Robota komutları doğru sırayla verip hareketini söyleyebilir.', en: 'Can give a robot commands in the right order and tell how it moves.', bloom: 'anla', lessons: [
    ['robot-komut-sirasi', 'Robotun komutları sırayla yaptığını söyleyebilir ve sağa dönünce hangi yöne yürüdüğünü gösterebilir.', 'Can say the robot does commands in order and show which way it walks after turning right.', 'anla'],
    ['yesil-bayrak-adim', 'Betiğin Yeşil bayrakla başladığını söyleyebilir ve İleri ile Geri adımlarını sayabilir.', 'Can say a script starts with the green flag and count Forward and Back steps.', 'uygula'],
  ] },
  2: { tr: 'Tekrarla ve Sonsuza kadar bloklarıyla bir işi tekrar ettirebilir.', en: 'Can repeat an action with the Repeat and Forever blocks.', bloom: 'uygula', lessons: [
    ['tekrarla-blogu', 'Tekrarla bloğunun içindeki blokların kaç kez çalışacağını söyleyebilir.', 'Can say how many times the blocks inside Repeat will run.', 'uygula'],
    ['sonsuza-kadar', 'Sonsuza kadar bloğunun hiç bitmediğini ve Dur düğmesiyle durduğunu söyleyebilir.', 'Can say Forever never ends and is stopped with the Stop button.', 'anla'],
  ] },
  3: { tr: 'Dokununca bloğuyla karakterlerin olaya göre konuşmasını ve hareket etmesini sağlayabilir.', en: 'Can make characters talk and move when something happens, using the Touch block.', bloom: 'uygula', lessons: [
    ['olay-dokununca', 'Dokununca bloğunun karaktere dokununca betiği başlattığını söyleyebilir.', 'Can say the Touch block starts the script when the character is touched.', 'anla'],
    ['konusan-hayvan', 'Betiğin seçili karaktere yazıldığını bilip Söyle ve Bekle bloklarının sırasını söyleyebilir.', 'Can say a script belongs to the selected character and tell the order of Say and Wait blocks.', 'uygula'],
  ] },
  4: { tr: 'Hikâyeyi başı, ortası ve sonu olan sahnelere ve sayfalara ayırabilir.', en: 'Can split a story into scenes and pages with a beginning, middle and end.', bloom: 'uygula', lessons: [
    ['hikaye-sirasi', 'Hikâyenin başı, ortası ve sonunu sıraya koyabilir ve sayfa ekleyip arka planı seçebilir.', 'Can order the beginning, middle and end of a story, add pages and pick a background.', 'uygula'],
    ['iki-sayfali-hikaye', 'Sayfaya git bloğuyla hikâyeyi bir sayfadan diğerine geçirebilir.', 'Can use the Go to page block to move a story from one page to another.', 'uygula'],
  ] },
  5: { tr: 'Betikteki hataları bulup düzeltebilir ve kendi hikâyesini planlayabilir.', en: 'Can find and fix mistakes in a script and plan their own story.', bloom: 'coz-analiz', lessons: [
    ['hata-avi', 'Betikteki yön, sayı ve başlatma bloğu hatalarını bulabilir.', 'Can find direction, number and start-block mistakes in a script.', 'coz-analiz'],
    ['benim-hikayem', 'Hikâyesi için plan yapıp çalışmayan betikte önce başlatma bloğuna bakabilir.', 'Can plan a story and first check the start block when a script does not work.', 'uygula'],
  ] },
}
