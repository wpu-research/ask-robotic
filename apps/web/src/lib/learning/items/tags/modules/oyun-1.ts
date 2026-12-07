import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'oyun-atolyesi'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1
  ...tag(1, 'sahne-koordinat', {
    'm11h1d1-q1': { 0: d('y-yukari-artar', 'y değeri büyüyünce sprite\'ın yukarı çıktığını sanıyor.', 'Thinks a bigger y moves the sprite up.', 'y yukarıdan uzaklıktır ve aşağı doğru artar; yukarı çıkmak için y küçülür.', 'y is the distance from the top and grows downward; to go up, y gets smaller.'), 1: d('x-y-karisimi', 'y değerinin sprite\'ı sağa götürdüğünü sanıyor.', 'Thinks y moves the sprite right.', 'Sağa gitmek x değerinin işidir, y aşağı yukarıyı belirler.', 'Going right is x\'s job; y sets up and down.') },
    'm11h1d1-q2': { 2: d('x-y-karisimi', 'Elmayı üstte sanıyor, x ile y\'yi karıştırıyor.', 'Thinks the apple is above, mixing up x and y.', 'Elma kedinin üstünde olsaydı x aynı, y farklı olurdu; burada y aynı, x farklı.', 'Above would mean the same x and a different y; here y is the same and x differs.') },
    'm11h1d1-q3': { 1: d('olusturma-sirasi', 'Sprite\'ların oluşturulma sırasının konumu belirlediğini sanıyor.', 'Thinks the order of creating sprites sets position.', 'Sorun sıra değil; satır 4\'teki bu sprite elmayı gösteriyor, kediyi değil.', 'The problem is not the order; "this sprite" on line 4 points to the apple, not the cat.') },
    'm11h1d1-q4': {},
    'm11h1d1-q5': { 1: d('tur-hiz-degistirir', 'Tür verince sprite\'ın daha hızlı hareket ettiğini sanıyor.', 'Thinks giving a type makes the sprite faster.', 'Tür yalnız rolü söyler; hız, renk ya da boyutla ilgisi yoktur.', 'A type only tells the role; it has nothing to do with speed, color or size.') },
  }),
  ...tag(1, 'tus-hareketi', {
    'm11h1d2-q1': { 0: d('dort-yone-her-yerde', 'Dört yönün her hareket için uygun olduğunu sanıyor.', 'Thinks four directions suits every movement.', 'Dört yöne seçilirse yukarı ve aşağı tuşları da sepeti oynatır.', 'With four directions, the up and down keys would move the basket too.') },
    'm11h1d2-q2': {},
    'm11h1d2-q3': { 1: d('yon-bicimi-yok-sayma', 'Sağa-sola biçiminde de yukarı tuşunun çalıştığını sanıyor.', 'Thinks the up key works in left-right style too.', 'Sağa-sola biçimi yalnız sol ve sağ tuşlarını dinler; yukarı tuşu hiçbir şey yapmaz.', 'Left-right style only listens to left and right keys; the up key does nothing.'), 3: d('hata-sanma', 'Beklenmeyen bir tuşa basınca oyunun hata verdiğini sanıyor.', 'Thinks pressing an unexpected key crashes the game.', 'Oyun hata vermez; o tuş bu biçimde sadece yok sayılır.', 'The game does not crash; that key is simply ignored in this style.') },
    'm11h1d2-q4': { 0: d('hiz-sorunu-sanma', 'Kedi kıpırdamıyorsa hızın fazla olduğunu sanıyor.', 'Thinks the cat is not moving because the speed is too high.', 'Hız sorun değil; hareket bloğu bir olaya bağlı olmadığı için hiç çalışmıyor.', 'Speed is not the problem; the move block is not attached to an event, so it never runs.') },
    'm11h1d2-q5': { 0: d('cikinca-silinir', 'Ekrandan çıkan sprite\'ın silindiğini sanıyor.', 'Thinks a sprite that leaves the screen is deleted.', 'Sprite silinmez, yalnız görünmez olur ve oyunda kalır.', 'The sprite is not deleted; it just becomes invisible and stays in the game.'), 1: d('kenardan-geri-gelir', 'Sprite\'ın öbür kenardan geri geldiğini sanıyor.', 'Thinks the sprite comes back from the other edge.', 'Kendiliğinden geri gelmez; sahnede tutmak için ekranda kalsın ayarı açılır.', 'It does not come back by itself; turn on stay-on-screen to keep it on stage.') },
  }),
  ...tag(1, 'olay-bloklari', {
    'm11h1d3-q1': { 1: d('basili-tutma-tekrar', 'Basılınca olayının düğme basılı kaldıkça tekrar ettiğini sanıyor.', 'Thinks the pressed event repeats while the button is held.', 'Olay yalnız düğmeye değdiğin an bir kez çalışır.', 'The event runs only once, the moment you press.'), 0: d('basili-tutma-tekrar', 'Basılı tutulan her saniye olayın bir kez çalıştığını sanıyor.', 'Thinks the event runs once per second held.', 'Basılı tutmak olayı tekrarlamaz; yalnız bir kez çalışır.', 'Holding does not repeat the event; it runs just once.') },
    'm11h1d3-q2': { 1: d('olay-sirasi-karisimi', 'Son basılan düğmeye göre resmi seçip sırayı karıştırıyor.', 'Picks the picture from the wrong press, mixing up the order.', 'Sıra Robot, Ninja, Robot; son basış A olduğu için resim Robot kalır.', 'The order is Robot, Ninja, Robot; the last press is A, so the picture stays Robot.'), 3: d('olaylar-birbirini-bozar', 'İki olayın birlikte çalışamayıp hata vereceğini sanıyor.', 'Thinks two events cannot work together and give an error.', 'Her olay ayrı ayrı bekler, birbirini bozmaz.', 'Each event waits on its own and does not break the other.') },
    'm11h1d3-q3': { 3: d('dogru-satiri-suclama', 'Sağ tuşunun satırını hatalı sanıyor.', 'Blames the right-key lines.', 'Satır 3 ve 4 doğru; hata sol tuşunun kediyi sağa baktırmasında.', 'Lines 3 and 4 are right; the bug is that the left key makes the cat face right.') },
    'm11h1d3-q4': {},
    'm11h1d3-q5': { 0: d('basili-tutma-tekrar', 'Basılınca olayının basılı tutunca tekrar ettiğini sanıyor.', 'Thinks the pressed event repeats while held.', 'Olay yalnız basıldığı anda bir kez çalışır; sürekli iş için tuşla hareket bloğu gerekir.', 'The event runs once on press; continuous work needs the key-movement block.'), 1: d('birakilinca-yuruyor', 'Bırakılınca olayının kediyi yürüttüğünü sanıyor.', 'Thinks the released event makes the cat walk.', 'Bırakılınca olayı yalnız bırakma anında çalışır.', 'The released event runs only at the moment of release.') },
  }),
  ...tag(1, 'hiz-ve-sekme', {
    'm11h1d4-q1': { 0: d('y-yukari-artar', 'Eksi y hızının aşağı götürdüğünü sanıyor.', 'Thinks a negative y speed goes down.', 'y aşağı doğru arttığı için eksi y hızı yukarı götürür.', 'Since y grows downward, a negative y speed goes up.') },
    'm11h1d4-q2': {},
    'm11h1d4-q3': { 0: d('sekme-ile-durma', 'Sekme açıkken topun kenarda durduğunu sanıyor.', 'Thinks a bouncing ball stops at the edge.', 'Durmak ekranda kalsın ayarının işidir; sekmede hız ters döner.', 'Stopping is the stay-on-screen setting\'s job; bouncing reverses the speed.') },
    'm11h1d4-q4': { 0: d('dogru-satiri-suclama', 'Sorunu olay bloğunda sanıyor.', 'Blames the event block.', 'Olay doğru; hata derece değerinde: 90 sağ demektir, yukarı 0\'dır.', 'The event is right; the bug is the degree: 90 means right, up is 0.') },
    'm11h1d4-q5': { 1: d('hiz-saklanmaz', 'Hız bloğunun yalnız bir adım attırdığını sanıyor.', 'Thinks the speed block moves only one step.', 'Hız sprite\'ta saklı kalır; topu durduran bir blok gelmedikçe gider.', 'The speed stays stored in the sprite; the ball keeps going until another block stops it.'), 2: d('hiz-saklanmaz', 'Hızın her karede sıfırlandığını sanıyor.', 'Thinks speed resets every frame.', 'Değer saklı kalır, her karede sıfırlanmaz.', 'The value stays stored and is not reset every frame.') },
  }),
  ...tag(1, 'proje-gezgin-kedi', {
    'm11h1d5-q1': { 0: d('sesler-art-arda', 'Ses bloklarının art arda çalıp süreleri topladığını sanıyor.', 'Thinks sound blocks play one after another and add up.', 'Ses blokları birbirinin bitmesini beklemez; aynı karede çalışınca notalar aynı anda duyulur.', 'Sound blocks do not wait for each other; in the same frame the notes play together.'), 3: d('melodi-sart', 'Ses için melodi bloğu gerektiğini sanıyor.', 'Thinks a melody block is needed for sound.', 'Nota blokları tek başına ses çıkarır.', 'Note blocks make sound on their own.') },
    'm11h1d5-q2': { 1: d('dogru-satiri-suclama', 'Sorunu patlama renginde sanıyor.', 'Blames the explosion color.', 'Renk sorun değil; patlama bloğu yanlış olayın içinde.', 'Color is not the issue; the explosion block sits in the wrong event.') },
    'm11h1d5-q3': {},
    'm11h1d5-q4': { 1: d('olay-tekil', 'Aynı düğmeye iki olay yazılınca yalnız birinin çalıştığını sanıyor.', 'Thinks only one of two events for the same button runs.', 'Her olay bloğu kendi başına bekler; ikisi de tetiklenir.', 'Each event block waits on its own; both are triggered.') },
    'm11h1d5-q5': { 0: d('hepsini-sonda-dene', 'Her şeyi kurup en sonda denemenin yeterli olduğunu sanıyor.', 'Thinks building everything and testing at the end is fine.', 'Hepsini birden kurmak hatayı bulmayı zorlaştırır; her adımdan sonra denemek en güvenlisidir.', 'Building all at once makes bugs hard to find; testing after each step is safest.'), 2: d('bastan-baslama', 'Hata çıkınca her şeyi silip baştan başlamanın iyi olduğunu sanıyor.', 'Thinks deleting everything after a bug is a good idea.', 'Baştan başlamak çalışan kısımları boşa harcar.', 'Starting over wastes the parts that already work.') },
  }),
  // Hafta 2
  ...tag(2, 'carpisma-turleri', {
    'm11h2d6-q1': { 0: d('ad-ile-carpisma', 'Çarpışmanın resim adlarına göre anlaşıldığını sanıyor.', 'Thinks collisions are detected by picture names.', 'Çarpışma sprite\'ların görünmez kutuları kesişince olur; ad belirleyici değil.', 'A collision happens when invisible boxes overlap; names do not matter.') },
    'm11h2d6-q2': { 0: d('bu-diger-sprite', 'Olayda "bu sprite"ın ikinci türü gösterdiğini sanıyor.', 'Thinks "this sprite" means the second type.', '"bu sprite" olayın ilk türüdür; burada Oyuncu, yani kedi silinir.', '"this sprite" is the first type of the event; here it is Player, so the cat is deleted.') },
    'm11h2d6-q3': { 0: d('bu-diger-sprite', '"diğer sprite"ın yanlış seçildiğini sanıyor.', 'Thinks "other sprite" was the wrong choice.', '"diğer sprite" doğru; hata olayın ikinci türünün Yiyecek olması.', '"other sprite" is right; the bug is that the event\'s second type is Food.') },
    'm11h2d6-q4': {},
    'm11h2d6-q5': { 0: d('her-sprite-icin-olay', 'Her elma için ayrı olay gerektiğini sanıyor.', 'Thinks every apple needs its own event.', 'Olaylar sprite\'ın adını değil türünü kullanır; tek olay hepsi için çalışır.', 'Events use the type, not the name; one event works for all of them.') },
  }),
  ...tag(2, 'skor-ve-kosul', {
    'm11h2d7-q1': { 0: d('yap-toplar', '"skoru yap" bloğunun eskisine ekleme yaptığını sanıyor.', 'Thinks "set score" adds to the old value.', '"yap" eskisini siler; sonra "değiştir" 1 ekler, bu yüzden skor toplanmaz.', '"set" wipes the old value; then "change" adds 1, so it does not accumulate.') },
    'm11h2d7-q2': {},
    'm11h2d7-q3': { 0: d('silme-skoru-bozar', 'Meyveyi silmenin skoru bozduğunu sanıyor.', 'Thinks deleting the fruit breaks the score.', 'Silme skora dokunmaz; sorun "yap" bloğunun skoru sabitlemesi.', 'Deleting does not touch the score; the problem is that "set" pins it.') },
    'm11h2d7-q4': { 0: d('esit-tam-tutar', 'Skorun ilerlerken tam 5\'e ulaşacağını sanıyor.', 'Thinks the score will land exactly on 5.', 'Skor 2, 4, 6 diye gider ve 5\'i atlar; "=" hiç evet demez.', 'The score goes 2, 4, 6 and skips 5; "=" never says yes.') },
    'm11h2d7-q5': { 2: d('eger-tersi', '"eğer" bloğunun koşul hayırsa çalıştığını sanıyor.', 'Thinks the if block runs when the condition is no.', 'İçindeki bloklar yalnız koşul evetse çalışır.', 'The blocks inside run only when the condition is yes.') },
  }),
  ...tag(2, 'yagan-meyveler', {
    'm11h2d8-q1': {},
    'm11h2d8-q2': {},
    'm11h2d8-q3': { 0: d('dogru-satiri-suclama', 'y = -8 konumunun hatalı olduğunu sanıyor.', 'Thinks y = -8 is a wrong position.', 'y = -8 ekranın hemen üstüdür ve doğrudur; hata hız bloğunda.', 'y = -8 is just above the screen and is fine; the bug is in the speed block.') },
    'm11h2d8-q4': { 0: d('cikinca-yok-olur', 'Ekrandan çıkan sprite\'ın kendiliğinden yok olduğunu sanıyor.', 'Thinks a sprite that leaves the screen vanishes by itself.', 'Görünmeyen sprite hâlâ vardır ve birikir; sayı 500\'ü geçince oyun durur.', 'An unseen sprite still exists and piles up; past 500 the game stops.') },
    'm11h2d8-q5': { 0: d('konum-rastgele-sanma', 'Konum sabit olduğu hâlde meyvelerin rastgele düşeceğini sanıyor.', 'Thinks fruits fall randomly even with a fixed position.', 'Konum hep (80, 60) ve hız yok; elmalar aynı yerde üst üste biner.', 'The position is always (80, 60) with no speed; apples stack in the same spot.'), 1: d('ust-uste-tek-elma', 'Üst üste binen elmaların tek elma olduğunu sanıyor.', 'Thinks stacked apples are just one apple.', 'Eski elmalar silinmediği için görünüşte tek durur ama sayısı artar.', 'Old apples are not deleted, so they look like one but their number grows.') },
  }),
  ...tag(2, 'can-sistemi', {
    'm11h2d9-q1': {},
    'm11h2d9-q2': { 0: d('can-bitti-otomatik', '"can bitince" bloğu yazılınca oyunun kendiliğinden bittiğini sanıyor.', 'Thinks writing "when lives run out" ends the game by itself.', 'Bu bloğu yazınca oyunu bitirmek sana kalır; "oyunu bitir" yoksa oyun sürer.', 'Once you write that block, ending the game is up to you; without "end game" it goes on.'), 3: d('can-eksiye-iner', 'Canın sıfırın altına inebileceğini sanıyor.', 'Thinks lives can go below zero.', 'Can eksiye inmez, 0\'da kalır.', 'Lives do not go negative; they stay at 0.') },
    'm11h2d9-q3': { 0: d('yap-degistir-karisimi', 'Canın "1 yap" ile azaltılacağını sanıyor.', 'Thinks lives are reduced with "set to 1".', 'Blokların kendisi doğru; sorun olayın ikinci türünün Yiyecek olması.', 'The blocks are right; the problem is the event\'s second type being Food.') },
    'm11h2d9-q4': { 1: d('bos-birakinca-hicbir-sey', 'Can bitince bloğu yoksa hiçbir şey olmadığını sanıyor.', 'Thinks nothing happens without a "lives run out" block.', 'Blok yoksa oyun varsayılan davranışla kendiliğinden biter.', 'Without the block, the game ends by default.') },
    'm11h2d9-q5': { 0: d('yap-degistir-karisimi', '"değiştir" bloğunun değeri doğrudan -1 yaptığını sanıyor.', 'Thinks "change" sets the value to -1.', '"değiştir" mevcut sayıya ekler; -1 eklemek 1 çıkarmaktır.', '"change" adds to the current number; adding -1 subtracts 1.') },
  }),
  ...tag(2, 'proje-meyve-avi', {
    'm11h2d10-q1': {},
    'm11h2d10-q2': { 1: d('bitince-sure-devam', 'Kazanınca bile oyunun süre dolana kadar sürdüğünü sanıyor.', 'Thinks the game goes on until time runs out even after winning.', '"oyunu bitir: kazandın" çalışınca oyun biter; süre olayı artık çalışmaz.', 'When "end game: won" runs, the game ends and the time event no longer runs.') },
    'm11h2d10-q3': { 2: d('dogru-satiri-suclama', 'Skorun sıfırlanmamasının sorun olduğunu sanıyor.', 'Thinks the score not being reset is the problem.', 'Skor sıfırlanıyor; sorun geri sayımı başlatan bloğun yanlış olayda olması.', 'The score is reset; the problem is the countdown start block being in the wrong event.') },
    'm11h2d10-q4': { 0: d('risk-amac-karisimi', 'Riskin amaçla aynı şey olduğunu sanıyor.', 'Thinks risk is the same as the goal.', 'Amaç 8 meyve toplamaktır; risk kaybettirebilecek şeylerdir (bomba, süre).', 'The goal is collecting 8 fruits; risks are what can make you lose (bombs, time).') },
    'm11h2d10-q5': { 0: d('kontrol-yeri', 'Kontrolü skorun değişmediği olaya koyabileceğini sanıyor.', 'Thinks the check can go in an event where the score does not change.', 'Skor meyve yakalanınca değişir; kontrol de orada yapılmalıdır.', 'The score changes when fruit is caught; the check belongs there.'), 3: d('olaysiz-blok', 'Olaysız duran bir bloğun çalışacağını sanıyor.', 'Thinks a block with no event will run.', 'Tek başına duran blok hiçbir olay tarafından çalıştırılmaz.', 'A block standing alone is not run by any event.') },
  }),
  // Hafta 3
  ...tag(3, 'harita-ve-duvar', {
    'm11h3d11-q1': {},
    'm11h3d11-q2': { 0: d('hiz-duvari-etkiler', 'Duvarın içinden geçmeyi hıza bağlıyor.', 'Blames speed for passing through the wall.', 'Hız duvarın çalışmasını etkilemez; sprite\'ı duvar kutusu durdurur.', 'Speed does not affect the wall; the wall box stops the sprite.'), 3: d('hareket-blogu-eksik', 'Hareket bloğu eksikliğinin kediyi duvardan geçirdiğini sanıyor.', 'Thinks a missing movement block lets the cat pass through.', 'Hareket bloğu eksik olsaydı kedi hiç yürümezdi.', 'With no movement block, the cat would not walk at all.') },
    'm11h3d11-q3': {},
    'm11h3d11-q4': { 1: d('dogru-satiri-suclama', 'Kedinin sütun ve satırının hatalı olduğunu sanıyor.', 'Thinks the cat\'s column and row are wrong.', 'Konum ve hareket doğru; harita yükleme bloğu olayın dışında kaldığı için çalışmıyor.', 'Position and movement are right; the load-map block is outside the event, so it never runs.') },
    'm11h3d11-q5': { 0: d('duvar-gecilir', 'Kedinin duvar karosundan geçeceğini sanıyor.', 'Thinks the cat will pass through the wall tile.', 'Duvar kutusu işaretli karo sprite\'ı durdurur.', 'A tile with the wall box marked stops the sprite.') },
  }),
  ...tag(3, 'labirent-cikisi', {
    'm11h3d12-q1': { 1: d('karo-olayi-surekli', 'Karo olayının üstünde durdukça sürekli çalıştığını sanıyor.', 'Thinks the tile event runs continuously while standing on it.', 'Karo olayı sprite karoya girdiği anda bir kez çalışır.', 'The tile event runs once, the moment the sprite enters the tile.') },
    'm11h3d12-q2': { 2: d('karo-olayi-surekli', 'Beklenen her saniye olayın tekrar ettiğini sanıyor.', 'Thinks the event repeats for each second of waiting.', 'Olay ilk değme anında bir kez çalışır; beklemek onu tekrarlamaz.', 'The event runs once on first touch; waiting does not repeat it.'), 3: d('karo-olayi-surekli', 'Olayın her karede çalıştığını sanıyor.', 'Thinks the event runs every frame.', 'Üstünde durmak tekrar tetiklemez.', 'Standing on it does not trigger it again.') },
    'm11h3d12-q3': { 0: d('dogru-satiri-suclama', 'Mesaj çıkarken sprite türünün yanlış olduğunu sanıyor.', 'Thinks the sprite type is wrong even though the message shows.', 'Mesaj ve melodi çalıştığına göre olay tetikleniyor; eksik olan oyunu bitir bloğu.', 'The message and melody play, so the event fires; the missing piece is the end-game block.') },
    'm11h3d12-q4': {},
    'm11h3d12-q5': { 0: d('sayarak-emin-olma', 'Duvar sayısını saymanın yolun açık olduğunu gösterdiğini sanıyor.', 'Thinks counting walls shows the path is open.', 'Duvar sayısı yolun açık olduğunu söylemez; labirenti yürüyerek denemek gerekir.', 'The wall count does not say the path is open; you have to walk the maze.'), 3: d('hiz-yolu-acar', 'Hızı artırmanın kapalı yolu açacağını sanıyor.', 'Thinks more speed opens a blocked path.', 'Hız kapalı bir yolu açmaz.', 'Speed does not open a blocked path.') },
  }),
  ...tag(3, 'elmas-ve-lav', {
    'm11h3d13-q1': { 0: d('sabit-karo', 'Sabit sütun ve satırın dokunulan karoyu sildiğini sanıyor.', 'Thinks fixed column and row delete the touched tile.', 'Sabit sayılar her dokunuşta aynı karoyu gösterir; dokunulan için olay karosu değerleri gerekir.', 'Fixed numbers point to the same tile each time; the event tile values are needed for the touched one.') },
    'm11h3d13-q2': { 1: d('dogru-satiri-suclama', 'Yanlış karo seçildiğini sanıyor.', 'Thinks the wrong tile was chosen.', 'Karo doğru, skor da artıyor; sorun kontrolün boşaltmadan önce yapılması.', 'The tile is right and the score rises; the problem is the check running before the emptying.') },
    'm11h3d13-q3': {},
    'm11h3d13-q4': { 1: d('karo-olayi-surekli', 'Lavda beklerken canın her saniye düştüğünü sanıyor.', 'Thinks lives drop every second while standing in lava.', 'Karo olayı ilk değmede bir kez çalışır; 5 - 2 = 3.', 'The tile event runs once on first touch; 5 - 2 = 3.'), 0: d('olay-calismaz-sanma', 'Lav olayının hiç çalışmayacağını sanıyor.', 'Thinks the lava event never runs.', 'Olay ilk değmede çalışır ve can düşer.', 'The event runs on first touch and lives drop.') },
    'm11h3d13-q5': { 1: d('sayma-birden-baslar', 'Karo saymanın 1\'den başladığını sanıyor.', 'Thinks tile counting starts at 1.', 'Sayma 0\'dan başlar: soldan 3. karo sütun 2, yukarıdan 2. karo satır 1.', 'Counting starts at 0: the 3rd tile from the left is column 2, the 2nd from the top is row 1.'), 2: d('sutun-satir-karisimi', 'Sütunla satırı yer değiştiriyor.', 'Swaps column and row.', 'Sütun soldan, satır yukarıdan sayılır; ikisini karıştırmak başka karoyu gösterir.', 'Columns count from the left, rows from the top; mixing them points to another tile.') },
  }),
  ...tag(3, 'kamera-ve-dunya', {
    'm11h3d14-q1': {},
    'm11h3d14-q2': { 1: d('kamera-siniri', 'Kameranın dünyanın dışını gösterebileceğini sanıyor.', 'Thinks the camera can show outside the world.', 'Kamera dünyanın sınırını aşmaz; en çok 480 - 160 = 320 olur.', 'The camera does not pass the world edge; at most 480 - 160 = 320.') },
    'm11h3d14-q3': { 1: d('dogru-satiri-suclama', 'Kamera satırında hata olduğunu sanıyor.', 'Thinks the camera line is wrong.', 'Kamera çalışıyor; elma karoları sprite\'a çevrilmediği için olay tetiklenmiyor.', 'The camera works; apple tiles are not turned into sprites, so the event never fires.') },
    'm11h3d14-q4': { 0: d('kamera-kendiliginden', 'Kameranın kediyi kendiliğinden izlediğini sanıyor.', 'Thinks the camera follows the cat on its own.', 'Takip bloğu olmadan kamera sabit kalır.', 'Without the follow block, the camera stays still.') },
    'm11h3d14-q5': { 1: d('kamera-sprite-gosterir', 'Kameranın yalnız sprite\'ları gösterdiğini sanıyor.', 'Thinks the camera only shows sprites.', 'Kamera karoları da gösterir; çevirme nedeni çarpışma, hareket ve silinebilmedir.', 'The camera shows tiles too; the reason to convert is collisions, movement and deletion.') },
  }),
  ...tag(3, 'proje-hazine-adasi', {
    'm11h3d15-q1': {},
    'm11h3d15-q2': { 1: d('dogru-satiri-suclama', 'Anahtar karosunu boşaltan satırın hatalı olduğunu sanıyor.', 'Thinks the line that empties the key tile is wrong.', 'Anahtar silindiğine göre satır 2 doğru; hata kapı karosundaki sütun-satır yer değişimi.', 'The key is removed, so line 2 is right; the bug is the swapped column and row for the door.') },
    'm11h3d15-q3': { 1: d('kapi-kendiliginden-acilir', 'Kapının kendiliğinden açıldığını sanıyor.', 'Thinks the door opens by itself.', 'Kapı duvar olarak çizilmiştir; ancak karo silinince yol açılır.', 'The door is drawn as a wall; the way opens only when the tile is removed.') },
    'm11h3d15-q4': {},
    'm11h3d15-q5': { 2: d('can-eksiye-iner', 'Canın eksiye inip oyunun devam ettiğini sanıyor.', 'Thinks lives go negative and the game goes on.', 'Can 0 olunca oyun kaybedilir; can eksiye inmez.', 'When lives hit 0 the game is lost; they do not go negative.'), 1: d('olay-calismaz-sanma', 'Canın hiç değişmeyeceğini sanıyor.', 'Thinks lives will not change.', 'Her lav canı 1 azaltır; üç lavda can 0 olur.', 'Each lava takes 1 life; after three, lives are 0.') },
  }),
]
