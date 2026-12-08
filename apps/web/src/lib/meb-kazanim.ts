// Ünite/kurs → MEB öğrenme çıktısı (kazanım) eşlemesi. SAF veri, DB yok.
// İki ayrı şey var ve ayrı işaretlenir:
//  1) KOD kaydı (MEB_KAZANIMLARI): kodun ve metninin resmi program belgesinde bulunduğu `dogrulandi` ile işaretlidir.
//     Kaynak URL'si her kayıtta durur. Metinler resmi ifadedir; "(özet)" ile başlayanlar kısaltmadır.
//  2) EŞLEME (KURS_ESLEME): hangi kursun hangi kazanımla ilgili olduğu bizim önerimizdir (durum: 'taslak').
//     Resmi onay değildir; okul öğretmeni kendi planında doğrular. "Karşılar" demeyiz, "ilgili" deriz.
// Doğrulanamayanlar `DOGRULANMADI` listesinde kodsuz durur; ekranda "doğrulanmadı" yazılır.
// Kontrol tarihi: 2026-12-08. BTY 7–8 resmi kaynakta yok (yalnız 5–6 yayımlı); FB 7 yalnız Elektriklenme (FB.7.6) alındı.

export type MebProgram = 'bty56' | 'fen' | 'bb'

export interface MebProgramInfo { id: MebProgram; ad: string; kademe: string; surum: string; kaynak: string }

export const MEB_PROGRAMLARI: Record<MebProgram, MebProgramInfo> = {
  bty56: {
    id: 'bty56', ad: 'Bilişim Teknolojileri ve Yazılım', kademe: '5–6. sınıf', surum: 'Türkiye Yüzyılı Maarif Modeli, 2025',
    kaynak: 'https://mufredat.meb.gov.tr/Dosyalar/202591115327350-bili%C5%9Fim%20d%C3%B6p.pdf',
  },
  fen: {
    id: 'fen', ad: 'Fen Bilimleri', kademe: '3–8. sınıf', surum: 'Türkiye Yüzyılı Maarif Modeli, 2024',
    kaynak: 'https://tymm.meb.gov.tr/ogretim-programlari/fen-bilimleri-dersi/8',
  },
  bb: {
    id: 'bb', ad: 'Bilgisayar Bilimi (ortaöğretim, seçmeli)', kademe: '9–12. sınıf', surum: '2018 programı (Kur 1 / Kur 2)',
    kaynak: 'https://mufredat.meb.gov.tr/Dosyalar/2018120203611364-BILGISAYAR%20BILIMI%20DERSI%20OGRETIM%20PROGRAMI.pdf',
  },
}

export type DogrulamaDurumu = 'dogrulandi' | 'dogrulanmadi'

export interface MebKazanim {
  kod: string
  program: MebProgram
  /** Tema/ünite adı (resmi). */
  tema: string
  metin: string
  durum: DogrulamaDurumu
  kaynak: string
}

const K = (program: MebProgram, kod: string, tema: string, metin: string, kaynak?: string): MebKazanim => ({
  kod, program, tema, metin, durum: 'dogrulandi', kaynak: kaynak ?? MEB_PROGRAMLARI[program].kaynak,
})
const fenUnite = (id: number) => `https://tymm.meb.gov.tr/fen-bilimleri-dersi/unite/${id}`

const BTY5_6 = '6. Tema: Yazılım Tasarımı ve Programlama'
const BTY_AI = '5. Tema: Yapay Zekâ'

export const MEB_KAZANIMLARI: readonly MebKazanim[] = [
  // BTY 5–6 (resmi PDF, 2025)
  K('bty56', 'BTY.5.1.4', '1. Tema: Bilişim Teknolojilerinin Hayatımızdaki Yeri', 'Yapay zekâ ile ilgili temel kavramları ve özellikleri sorgulayabilme'),
  K('bty56', 'BTY.5.5.1', BTY_AI + ' (5. sınıf)', 'Yapay zekâ uygulamalarını sınıflandırabilme'),
  K('bty56', 'BTY.5.5.2', BTY_AI + ' (5. sınıf)', 'Yapay zekâya ilişkin etik ve güvenlik/gizlilik önlemlerini yönetebilme'),
  K('bty56', 'BTY.5.6.1', BTY5_6 + ' (5. sınıf)', 'Problem çözümü için algoritmik düşünebilme'),
  K('bty56', 'BTY.5.6.2', BTY5_6 + ' (5. sınıf)', 'Algoritma oluşturmada test edebilme-hata ayıklayabilme'),
  K('bty56', 'BTY.5.6.3', BTY5_6 + ' (5. sınıf)', 'Yazılım geliştirme sürecinde kullanılan bileşenlerden yararlanabilme'),
  K('bty56', 'BTY.5.6.4', BTY5_6 + ' (5. sınıf)', 'Blok tabanlı ortamda yazılım geliştirme sürecini yönetebilme'),
  K('bty56', 'BTY.6.5.1', BTY_AI + ' (6. sınıf)', 'Yapay zekâ girdileri hakkında bilgi toplayabilme'),
  K('bty56', 'BTY.6.5.2', BTY_AI + ' (6. sınıf)', 'Yapay zekâ araç ve teknolojileri ile çalışabilme'),
  K('bty56', 'BTY.6.5.3', BTY_AI + ' (6. sınıf)', 'Yapay zekâ araç ve teknolojileri ile model geliştirebilme'),
  K('bty56', 'BTY.6.6.1', BTY5_6 + ' (6. sınıf)', 'Blok tabanlı ortamda yazılım geliştirme sürecinde kullanılan bileşenlerden yararlanabilme'),
  K('bty56', 'BTY.6.6.2', BTY5_6 + ' (6. sınıf)', 'Blok tabanlı ortamda yazılım geliştirme sürecini yönetebilme'),

  // Fen Bilimleri (tymm.meb.gov.tr ünite sayfaları)
  K('fen', 'FB.5.6.1', '5. sınıf 6. Ünite: Yaşamımızdaki Elektrik', 'Bir elektrik devresindeki elemanları sembollerinin olup olmamasına göre sınıflandırabilme', fenUnite(407)),
  K('fen', 'FB.5.6.2', '5. sınıf 6. Ünite: Yaşamımızdaki Elektrik', 'Şemasını çizdiği elektrik devresine uygun deney yapabilme', fenUnite(407)),
  K('fen', 'FB.5.6.3', '5. sınıf 6. Ünite: Yaşamımızdaki Elektrik', 'Bir elektrik devresindeki ampul parlaklığını etkileyen değişkenlerin neler olduğuna ilişkin hipotez oluşturabilme', fenUnite(407)),
  K('fen', 'FB.6.6.1', '6. sınıf 6. Ünite: Elektriğin İletimi ve Direnç', 'Maddelerin elektriği iletme durumlarını gösteren bir deney yapabilme', fenUnite(414)),
  K('fen', 'FB.6.6.2', '6. sınıf 6. Ünite: Elektriğin İletimi ve Direnç', 'Bir elektrik devresindeki ampulün parlaklığını etkileyen değişkenleri belirlemeye yönelik deney yapabilme', fenUnite(414)),
  K('fen', 'FB.6.6.3', '6. sınıf 6. Ünite: Elektriğin İletimi ve Direnç', 'Ayarlanabilir direncin ampulün parlaklığına etkisi hakkında bilimsel çıkarım yapabilme', fenUnite(414)),
  K('fen', 'FB.8.6.1', '8. sınıf 6. Ünite: Elektriğin Yolculuğu', '(özet) Ampullerin farklı bağlanma biçimlerinin parlaklığa etkisine yönelik deney tasarlama, veri toplama ve analiz', fenUnite(440)),
  K('fen', 'FB.8.6.2', '8. sınıf 6. Ünite: Elektriğin Yolculuğu', '(özet) Elektrik akımını işlemsel olarak tanımlama, ampermetreyle ölçme, amper birimi', fenUnite(440)),
  K('fen', 'FB.8.6.3', '8. sınıf 6. Ünite: Elektriğin Yolculuğu', '(özet) Potansiyel farkı (gerilimi) işlemsel olarak tanımlama, voltmetreyle ölçme, volt birimi', fenUnite(440)),
  K('fen', 'FB.8.6.4', '8. sınıf 6. Ünite: Elektriğin Yolculuğu', '(özet) Devre elemanında gerilim ile akım arasındaki örüntüyü bulma ve genelleme', fenUnite(440)),

  // Fen Bilimleri 7. sınıf: devre/akım/gerilim ünitesi yoktur; elektrikle ilgili tek ünite Elektriklenme (kontrol: 2026-12-08)
  K('fen', 'FB.7.6.1', '7. sınıf 6. Ünite: Elektriklenme', 'Elektriklenme ile ilgili bilgi toplayabilme', fenUnite(433)),
  K('fen', 'FB.7.6.2', '7. sınıf 6. Ünite: Elektriklenme', 'Elektriklenme çeşitlerini belirlemeye yönelik deney yapabilme', fenUnite(433)),
  K('fen', 'FB.7.6.3', '7. sınıf 6. Ünite: Elektriklenme', 'Cisimlerin elektrik yüklerini sınıflandırabilme', fenUnite(433)),

  // Bilgisayar Bilimi (2018, Kur 1 / Kur 2)
  K('bb', '1.2.3.3', 'Kur 1 · 1.2.3 Problem Çözme Yaklaşımları', 'Verilen problemi çözmek üzere farklı algoritmalar tasarlar.'),
  K('bb', '1.2.3.5', 'Kur 1 · 1.2.3 Problem Çözme Yaklaşımları', 'Algoritmanın hatalarını giderir.'),
  K('bb', '1.3.1.1', 'Kur 1 · 1.3.1 Programlamanın Temelleri', 'Geliştirdiği algoritmayı metin tabanlı programlama aracını kullanarak hatasız bir programa dönüştürür (başlangıçta Python önerilir).'),
  K('bb', '1.3.2.2', 'Kur 1 · 1.3.2 Program Kontrolü', 'Tekrarlı yapıları kullanarak programlar geliştirir.'),
  K('bb', '1.3.3.7', 'Kur 1 · 1.3.3 Veri Yapıları', 'Farklı veri yapılarını (listeler, sözlükler vb.) kullanarak programlar geliştirir.'),
  K('bb', '2.1.4.4', 'Kur 2 · 2.1.4 Eğitsel Robotta Elektromekanik Bileşenler', 'DC motorların görevlerini açıklar.'),
  K('bb', '2.1.4.5', 'Kur 2 · 2.1.4 Eğitsel Robotta Elektromekanik Bileşenler', 'Servo motorların görevlerini açıklar.'),
  K('bb', '2.1.5.4', 'Kur 2 · 2.1.5 Eğitsel Robotta Elektronik Bileşenler', 'Sensör çeşitlerini listeler.'),
  K('bb', '2.1.5.5', 'Kur 2 · 2.1.5 Eğitsel Robotta Elektronik Bileşenler', 'Sensör çeşitlerinin görevlerini açıklar.'),
  K('bb', '2.1.6.13', 'Kur 2 · 2.1.6 Blok Tabanlı Robot Programlama', 'Blok tabanlı yazılım ve ortamlarda program geliştirir.'),
  K('bb', '2.1.7.4', 'Kur 2 · 2.1.7 Metin Tabanlı Robot Programlama', 'Kullanılan geliştirme kartları ile elektronik bileşenleri uygun yöntemlerle birbirine bağlar.'),
  K('bb', '2.1.7.14', 'Kur 2 · 2.1.7 Metin Tabanlı Robot Programlama', 'Metin tabanlı geliştirme ortamında program geliştirir.'),
  K('bb', '2.1.8.1', 'Kur 2 · 2.1.8 Robot Tabanlı Proje Geliştirme', 'Bireysel veya toplumsal soruna çözüm üreten özgün bir proje geliştirir.'),
]

const BY_KOD = new Map(MEB_KAZANIMLARI.map((k) => [k.kod, k]))
export const mebKazanim = (kod: string): MebKazanim | undefined => BY_KOD.get(kod)

export interface KursEsleme {
  /** Katalog modül/kurs kimliği (learning-paths courses) ya da 'drone'. */
  kurs: string
  ad: string
  /** Eşleme bizim önerimizdir: okul onayı gerekir. */
  durum: 'taslak'
  kodlar: readonly string[]
  not?: string
}

export const KURS_ESLEME: readonly KursEsleme[] = [
  { kurs: 'scratchjr', ad: 'ScratchJr (okul öncesi – 2. sınıf)', durum: 'taslak', kodlar: [], not: 'MEB Bilişim Teknolojileri ve Yazılım programı 5–6. sınıftır; bu yaş için eşleme yapılmadı.' },
  { kurs: 'scratch', ad: 'Scratch ile kodlama', durum: 'taslak', kodlar: ['BTY.5.6.1', 'BTY.5.6.2', 'BTY.5.6.3', 'BTY.5.6.4', 'BTY.6.6.1', 'BTY.6.6.2'] },
  { kurs: 'oyun-atolyesi', ad: 'Oyun Atölyesi', durum: 'taslak', kodlar: ['BTY.5.6.1', 'BTY.5.6.2', 'BTY.5.6.4', 'BTY.6.6.1', 'BTY.6.6.2'] },
  { kurs: 'mikro-kart', ad: 'Mikro Kart', durum: 'taslak', kodlar: ['BTY.5.6.1', 'BTY.5.6.2', 'FB.5.6.1', 'FB.5.6.2', 'FB.5.6.3'] },
  { kurs: 'arduino-temelleri', ad: 'Arduino Temelleri', durum: 'taslak', kodlar: ['FB.5.6.2', 'FB.6.6.2', 'FB.6.6.3', 'FB.8.6.1', 'FB.8.6.2', 'FB.8.6.3', 'FB.8.6.4'], not: '7. sınıf Fen programında devre, akım ya da gerilim ünitesi yoktur (yalnız FB.7.6 Elektriklenme, yük kavramı); bu yüzden 7. sınıf için eşleme yapılmadı. 7–8. sınıf BTY kazanımları doğrulanmadı.' },
  { kurs: 'sensorler-ve-projeler', ad: 'Sensörler ve Projeler', durum: 'taslak', kodlar: ['FB.8.6.2', 'FB.8.6.3', '2.1.5.4', '2.1.5.5', '2.1.7.4', '2.1.7.14', '2.1.8.1'] },
  { kurs: 'robotik', ad: 'Robotik', durum: 'taslak', kodlar: ['2.1.4.4', '2.1.4.5', '2.1.5.4', '2.1.5.5', '2.1.6.13', '2.1.7.4', '2.1.7.14', '2.1.8.1'], not: 'Kodlar lise (Bilgisayar Bilimi Kur 2) içindir; 7–8. sınıf için doğrulanmış kod yok.' },
  { kurs: 'ai-muhendisligi', ad: 'Yapay Zekâ Mühendisliği', durum: 'taslak', kodlar: ['BTY.5.1.4', 'BTY.5.5.1', 'BTY.5.5.2', 'BTY.6.5.1', 'BTY.6.5.2', 'BTY.6.5.3', '1.3.3.7'], not: 'BTY kodları 5–6. sınıf yapay zekâ temasıdır; lise düzeyi için resmi yapay zekâ programı doğrulanmadı.' },
  { kurs: 'drone', ad: 'Drone Akademisi', durum: 'taslak', kodlar: ['1.2.3.3', '1.2.3.5', '1.3.1.1', '1.3.2.2', '2.1.5.4', '2.1.8.1'] },
]

export interface DogrulanmayanKalem { ad: string; neden: string; /** Kontrol edilen resmi sayfa (varsa). */ kaynak?: string }
export const DOGRULANMADI: readonly DogrulanmayanKalem[] = [
  { ad: 'Bilişim Teknolojileri ve Yazılım, 7–8. sınıf (BTY.7.x, BTY.8.x)', neden: 'Doğrulanmadı: 2026-12-08 kontrolünde resmi Maarif Modeli sayfası ve program PDF\'i yalnızca 5–6. sınıf kodlarını (BTY.5.x, BTY.6.x) içeriyor; 7. sınıf sayfası "Kayıt Bulunamadı" veriyor. Eski 2018 programı karıştırmamak için eklenmedi. 7–8. sınıf yayımlanınca eklenecek.', kaynak: 'https://tymm.meb.gov.tr/ogretim-programlari/bilisim-teknolojileri-ve-yazilim-dersi' },
  { ad: 'Robotik Kodlama ve Yapay Zekâ Uygulamaları (ortaokul seçmeli)', neden: 'Kazanım kodları resmi belgeden okunmadı.' },
  { ad: 'Teknoloji ve Tasarım (7–8. sınıf)', neden: 'Kazanım kodları resmi belgeden okunmadı.' },
  { ad: 'Ortaöğretim Bilgisayar Bilimi, Maarif Modeli sürümü', neden: 'Yalnızca 2018 programı okundu; yeni sürüm varsa kodlar değişebilir.' },
]

export interface KursKazanimlari { kurs: KursEsleme; kazanimlar: MebKazanim[] }
export function mebForCourse(kurs: string): KursKazanimlari | null {
  const e = KURS_ESLEME.find((x) => x.kurs === kurs)
  if (!e) return null
  return { kurs: e, kazanimlar: e.kodlar.map((k) => BY_KOD.get(k)).filter((k): k is MebKazanim => !!k) }
}
