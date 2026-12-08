import type { ModWeeks } from '../course-modules'
export const COURSE = 'yapay-zeka-tanis'
export const WEEKS: ModWeeks = {
  1: { tr: 'Yapay zekânın örneklerden öğrendiğini, verinin kalitesine bağlı olduğunu ve sorumlu kullanılması gerektiğini açıklayabilir.', en: 'Can explain that AI learns from examples, depends on data quality and must be used responsibly.', bloom: 'anla', lessons: [
    ['kural-mi-ornek-mi', 'Bir işin kuralla mı, örneklerden öğrenerek mi yapıldığını ayırt edebilir ve etiketin ne olduğunu söyleyebilir.', 'Can tell whether a task is done with rules or by learning from examples, and say what a label is.', 'anla'],
    ['en-yakin-komsu', 'Yeni bir örneğin en yakın komşularının oyuyla sınıflandığını gösterebilir ve k sayısının etkisini yorumlayabilir.', 'Can show a new example is classified by the vote of its nearest neighbours and interpret the effect of k.', 'uygula'],
    ['veri-kalitesi-esik', 'Eksik ya da yanlış etiketli verinin modeli yanıltacağını ve eşiğin iki hata türünü değiştirdiğini açıklayabilir.', 'Can explain that missing or wrongly labelled data misleads a model and that the threshold changes the two kinds of error.', 'coz-analiz'],
    ['proje-sorumlu-kullanim', 'Kendi küçük sınıflandırıcısını kurup yapay zekâ çıktısını sorgulayan bir sorumlu kullanım listesi yazabilir.', 'Can build a small classifier of their own and write a responsible-use checklist that questions AI output.', 'uygula'],
  ] },
}
