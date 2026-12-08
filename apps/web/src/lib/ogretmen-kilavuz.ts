// Öğretmen kılavuzu içeriği (SAF veri). Sayfa: app/ogretmen/kilavuz/page.tsx. Ekran görüntüsü yok; kısa adım listeleri.
// Yol adları panelin gerçek sayfalarına bağlanır. Sınıfta test edilmemiş bir şeyi vaat etmeyin: yeni özellik eklenince burayı güncelleyin.

export interface GuideLink { href: string; label: string }
export interface GuideSection { id: string; title: string; lead?: string; steps?: string[]; bullets?: string[]; links?: GuideLink[] }
export interface Faq { q: string; a: string }

/** Okul BT için izin listesi/ağ gereksinimleri belgesi (depo içi dosya, web adresi değil). */
export const OKUL_BT_DOC = 'docs/okul-bt.md'

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: 'ilk-15',
    title: 'İlk 15 dakika',
    lead: 'Amaç: aynı gün içinde sınıfın hazır olması ve ilk ödevin verilmesi.',
    steps: [
      'Okul hesabını açın: “Öğretmen paneli” sayfasında “Okul hesabı oluştur”. E-posta ve parolanızı not edin (parola kurtarma otomatik değildir, destek ekibi yardım eder).',
      'Sınıf ekleyin: panelde “Yeni sınıf”; sınıfın adını ve kademesini yazın (ör. 5-A, 5. sınıf).',
      'Öğrencileri ekleyin: sınıf sayfasında “Öğrenciler” sekmesi, toplu ekleme kutusuna ad listesini yapıştırın (her satıra bir öğrenci). Öğrenciden e-posta istenmez.',
      'QR kartları yazdırın: “QR kart sayfası” düğmesi; her öğrencinin kartını kesip verin. Öğrenci kartı okutarak girer, parola ya da e-posta gerekmez.',
      'İlk ödevi verin: “Ödevler” sekmesinde bir ders ya da ünite seçin, son tarih koyun. Bir dönem planı için “Ders planları” sayfasında kademenizi seçin.',
      'Kendiniz bir öğrenci kartıyla girip ödevi görün; sorun varsa en iyi bu aşamada fark edersiniz.',
    ],
    links: [
      { href: '/ogretmen/basla', label: 'Okul hesabı oluştur' },
      { href: '/ogretmen', label: 'Öğretmen paneli' },
      { href: '/ogretmen/ders-planlari', label: 'Ders planları (dönem çekirdeği)' },
    ],
  },
  {
    id: 'ders-kullanimi',
    title: 'Derste kullanım',
    lead: 'Standart ders: haftada 40 dk, bir ders. Dönem çekirdek planı bu süreye göre hazırlanmıştır.',
    steps: [
      '0-5 dk, ısınma: geçen dersi iki cümleyle hatırlatın; bugünün sorusunu tahtaya yazın.',
      '5-10 dk, anlatım: akıllı tahtada “Sunum” modunu açın (ders ya da ödev satırındaki “Sunum” bağlantısı). Cevaplar yalnız sizin ekranınızda kalır.',
      '10-30 dk, etkinlik: öğrenciler kartla girer, dersi kendi cihazında yapar. Siz dolaşın; “İlerleme” sekmesinde “kim takıldı?” listesine bakın.',
      '30-35 dk, değerlendirme: quiz ya da çıkış sorusu. Sonuçlar biçimlendiricidir, not yerine geçmez.',
      '35-40 dk, kapanış: bir şey öğrendim, bir şey merak ediyorum. Ev çalışmasını ödev olarak verin.',
    ],
    bullets: [
      'Cihaz sayısı yetmiyorsa ikili çalıştırın: biri kullanır, biri yönlendirir; ders sonunda yer değiştirin.',
      'Ders 40 dakikadan kısa kalırsa son etkinliği ödeve bırakın; plandaki “zenginleştirme” derslerini sınıfta yapmaya çalışmayın.',
    ],
  },
  {
    id: 'internet-zayif',
    title: 'İnternet zayıfsa',
    bullets: [
      'Dersten önce, öğretmen bilgisayarında dersi bir kez açın; Python ve devre etkinlikleri ilk açılışta daha uzun yüklenir.',
      'Öğrenci cihazlarını aynı anda açtırmayın: sırayla ya da gruplar hâlinde başlatın.',
      'Yükleme çok uzarsa etkinliği tahtadan birlikte yapın (sunum modu), öğrencilere bireysel kısmı ödev verin.',
      'Sürekli sorun varsa okul BT sorumlusuna izin listesi belgesini verin (aşağıda “Sık sorunlar”).',
    ],
  },
  {
    id: 'degerlendirme',
    title: 'Değerlendirme ve rapor',
    steps: [
      'Sınıf sayfası, “İlerleme” sekmesi: kim hangi üniteyi bitirdi, kim takıldı.',
      '“Kazanımlar” sekmesi: kazanım ısı haritası. Zayıf kalan en çok 3 kazanımı bir sonraki derste tekrar edin.',
      'Öğrenci adının yanındaki “Karne”: tek öğrencinin ilerlemesi ve kazanımları; yazdırılabilir.',
      'Dönem sonunda “Okul raporu”: tüm sınıfların özeti; yazdırın ya da PDF olarak kaydedin. MEB kodları “ilgili” kazanımlardır, “karşılar” anlamına gelmez; yıllık planınıza kendiniz işlersiniz.',
    ],
    links: [
      { href: '/ogretmen/kazanim', label: 'Kazanım matrisi ve MEB kodları' },
      { href: '/ogretmen/rapor', label: 'Okul raporu' },
    ],
  },
  {
    id: 'veli',
    title: 'Veli iletişimi',
    bullets: [
      'Dönem başında velilere kısa bir not verin: öğrenci ne yapacak, ev çalışması ne kadar sürer, hesap için hangi bilgi tutulur.',
      'Öğrenci için e-posta istenmez; giriş QR kart ya da sınıf koduyla yapılır. Reklam yoktur, öğrenciler arası mesajlaşma yoktur.',
      'Veli toplantısında öğrencinin “Karne” sayfasını yazdırıp gösterin; sayıdan çok “bu hafta neyi yaptı” kısmını anlatın.',
      'Veri sorumlusu okuldur; aydınlatma metni için okul yönetiminize “Okullar” sayfasındaki KVKK bölümünü gösterin.',
    ],
    links: [{ href: '/okullar#kvkk', label: 'Veri ve KVKK' }],
  },
  {
    id: 'sorunlar',
    title: 'Sık sorunlar',
    bullets: [
      'Giriş olmuyor: QR kartı yeniden okutun; olmazsa öğretmen panelinden o öğrenci için yeni kart üretin. Giriş denemeleri art arda başarısız olursa kısa süre bekleyin; sürerse bize yazın.',
      'Ses gelmiyor: tarayıcı sekmesinin sessizde olmadığını ve cihaz sesinin açık olduğunu kontrol edin; kulaklık öğrenci başına gerekmiyorsa sesi tahtadan verin.',
      `Python yüklenmiyor: ilk açılış yavaştır, 30-60 sn bekleyin. Sürekliyse okul ağı gerekli adresleri engelliyordur: BT sorumlusuna okul BT belgesini (${OKUL_BT_DOC}, izin listesi) verin.`,
      'Etkinlik boş kalıyor: sayfayı yenileyin; yine boşsa başka bir tarayıcı deneyin (güncel Chrome, Edge ya da Firefox).',
    ],
  },
]

export const GUIDE_FAQ: readonly Faq[] = [
  { q: 'Öğrencilerin e-postası gerekli mi?', a: 'Hayır. Giriş QR kart ya da sınıf koduyla yapılır.' },
  { q: 'Bir kart kayboldu, ne yapmalıyım?', a: 'Sınıf sayfasından o öğrenci için yeni kart üretin; eski kart geçersiz olur.' },
  { q: 'Hangi sınıf seviyesine hangi dersi vermeliyim?', a: '“Ders planları” sayfasında kademenizi seçin; dönem çekirdeği hazırdır.' },
  { q: 'Haftada yalnız 40 dakikam var, bütün üniteleri yetiştirebilir miyim?', a: 'Hayır, gerek de yok. Çekirdek plan 14 haftaya göre seçilmiş derslerdir; kalanı zenginleştirmedir.' },
  { q: 'Ödev vermeden sınıf içinde mi çalıştırsam?', a: 'Çekirdek derslerin hepsi sınıfta yapılacak şekilde seçilmiştir; ödev yalnızca pekiştirme içindir.' },
  { q: 'Öğrenci takılırsa ne yapmalıyım?', a: '“İlerleme” sekmesindeki “kim takıldı?” listesine bakın; ipucunu platform verir, siz yönlendirin.' },
  { q: 'Quiz puanı karne notu mudur?', a: 'Hayır. Sonuçlar biçimlendiricidir, not yerine geçmez.' },
  { q: 'MEB kazanımlarını karşılıyor mu?', a: 'İlgili kazanımlar gösterilir, ama eşleme taslaktır; yıllık planınızı sizin onaylamanız gerekir.' },
  { q: 'Akıllı tahtada nasıl gösteririm?', a: 'Ders ya da ödev satırındaki “Sunum” bağlantısını açın. Cevaplar yalnız öğretmen hesabında görünür.' },
  { q: 'İnternet gidince öğrencinin çalışması kaybolur mu?', a: 'Cevaplar platforma gönderildiğinde kaydedilir. Bağlantı koptuysa sayfayı yenileyip kaldığı yerden devam ettirin; kayıp görürseniz bize bildirin.' },
  { q: 'Sınıfı nasıl kapatırım ya da arşivlerim?', a: 'Sınıf sayfasından arşivleyebilirsiniz; arşivlenen sınıf panelde soluk görünür.' },
  { q: 'Başka öğretmen de sınıfı görebilir mi?', a: 'Okul yöneticisi öğretmen ekleyebilir; öğretmenler yalnız yetkili oldukları okulun sınıflarını görür.' },
  { q: 'Parolamı unuttum.', a: 'Otomatik kurtarma yoktur; destek ekibimize yazın, kimliğinizi doğrulayıp yardım ederiz.' },
  { q: 'Öğrencilerin verisi nerede, kim sorumlu?', a: 'Veri sorumlusu okuldur; biz veri işleyeniz. Ayrıntı “Okullar” sayfasındaki KVKK bölümündedir.' },
  { q: 'Öğretmen eğitimi var mı?', a: 'Pilot okullarda bir dönem boyunca öğretmen eğitimi yapılır; bu kılavuz o eğitimin kısa özetidir. Görüşme için “Okullar” sayfasındaki formu kullanın.' },
]
