import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'robot-gibi-dusun'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1
  ...tag(1, 'sira-onemli', {
    'm13h1d1-q1': { 1: d('su-sira-bozuk', 'Musluğu kapatıp sonra doldurabileceğini sanıyor.', 'Thinks you can close the tap and then fill the glass.', 'Önce bardak ele alınır, musluk açılır, dolunca kapatılır.', 'First take the glass, turn on the tap, and close it once full.') },
    'm13h1d1-q2': { 0: d('robota-kizmak', 'Robota kızmanın sorunu çözeceğini sanıyor.', 'Thinks getting angry with the robot solves it.', 'Robot yalnızca söyleneni yapar; eksik komutu biz tamamlarız.', 'A robot only does what it is told; we complete the missing commands.') },
    'm13h1d1-q3': { 1: d('algoritma-oyun', 'Algoritmayı bir bilgisayar oyunu sanıyor.', 'Thinks an algorithm is a computer game.', 'Algoritma adım adım sıralı talimatlardır.', 'An algorithm is a list of ordered steps.') },
  }),
  // Hafta 1, ders 2
  ...tag(1, 'oruntu-dedektifi', {
    'm13h1d2-q1': { 0: d('oruntu-ayni-renk', 'Aynı rengin hep devam edeceğini sanıyor.', 'Thinks the same colour just continues.', 'Kırmızıyla mavi sırayla gider; kırmızıdan sonra mavi gelir.', 'Red and blue alternate; after red comes blue.') },
    'm13h1d2-q2': { 1: d('birim-yanlis-kesim', 'Birimi yanlış yerden kesiyor.', 'Cuts the unit in the wrong place.', 'Birim üç şekilden oluşur: ▲ ● ●.', 'The unit has three shapes: ▲ ● ●.') },
    'm13h1d2-q3': { 1: d('tekrar-yavas', 'Tekrar komutunun işi yavaşlattığını sanıyor.', 'Thinks a repeat command slows the job.', 'Tekrar komutu yazmayı kısaltır ve düzenli kılar.', 'A repeat command makes writing shorter and tidier.') },
  }),
  // Hafta 1, ders 3
  ...tag(1, 'yon-komutlari', {
    'm13h1d3-q1': { 1: d('donus-ilerletir', 'Dönme komutunun da robotu ilerlettiğini sanıyor.', 'Thinks a turn command also moves the robot.', 'Sağa dön yalnızca yönü değiştirir; ilerletmez.', 'Turn right only changes direction; it does not move the robot.') },
    'm13h1d3-q2': { 0: d('bastan-yaz', 'Her şeyi silmenin tek çare olduğunu sanıyor.', 'Thinks deleting everything is the only fix.', 'Önce hatalı adım bulunur; fazla İleri çıkarılır.', 'First find the faulty step; remove the extra Forward.') },
    'm13h1d3-q3': { 0: d('donus-kayar', 'Dönmeyi yana kaymak sanıyor.', 'Thinks turning is sliding sideways.', 'Dönme robotu yerinde çevirir.', 'A turn rotates the robot on the spot.') },
  }),
  // Hafta 1, ders 4
  ...tag(1, 'makine-ogrenir', {
    'm13h1d4-q1': { 1: d('etiket-oyun', 'Etiketi bir oyun sanıyor.', 'Thinks a label is a game.', 'Etiket, bir örneğin doğru adıdır.', 'A label is the right name of an example.') },
    'm13h1d4-q2': { 0: d('az-ornek-yeter', 'Az örneğin makine için yettiğini sanıyor.', 'Thinks a few examples are enough for a machine.', 'Makine yalnızca gördüğü örneklere benzeyeni tanır; çeşitli örnek gerekir.', 'A machine only recognises what resembles its examples; varied examples are needed.') },
    'm13h1d4-q3': { 0: d('makine-karar', 'Makinenin son kararı vermesi gerektiğini sanıyor.', 'Thinks the machine should make the final decision.', 'Makine yanılabilir; son karar insandadır.', 'A machine can be wrong; the final decision is a person\'s.') },
  }),
]
