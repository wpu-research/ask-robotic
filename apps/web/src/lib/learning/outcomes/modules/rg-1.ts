import type { ModWeeks } from '../course-modules'
export const COURSE = 'robot-gibi-dusun'
export const WEEKS: ModWeeks = {
  1: { tr: 'Bir işi sıralı adımlara bölüp örüntüleri ve yön komutlarını kullanabilir; makinenin örneklerden öğrendiğini söyleyebilir.', en: 'Can split a job into ordered steps, use patterns and direction commands, and say that a machine learns from examples.', bloom: 'uygula', lessons: [
    ['sira-onemli', 'Bir işi sıralı adımlara (algoritmaya) bölebilir ve sırayı değiştirince sonucun değiştiğini gösterebilir.', 'Can split a job into ordered steps (an algorithm) and show that changing the order changes the result.', 'anla'],
    ['oruntu-dedektifi', 'Bir örüntüde tekrar eden birimi bulabilir ve sıradaki ögeyi tahmin edebilir.', 'Can find the repeating unit of a pattern and guess the next item.', 'uygula'],
    ['yon-komutlari', 'İleri, Sağa dön ve Sola dön komutlarıyla robotu ızgarada yürütebilir ve hatalı adımı bulabilir.', 'Can walk a robot on a grid with Forward, Turn right and Turn left and find a faulty step.', 'uygula'],
    ['makine-ogrenir', 'Makinenin etiketli örneklere bakarak öğrendiğini, az ya da yanlış örneğin onu yanıltacağını söyleyebilir.', 'Can say a machine learns from labelled examples and that few or wrong examples mislead it.', 'anla'],
  ] },
}
