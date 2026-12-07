// Drone quiz maddelerinin kazanım ve çeldirici etiketleri (B3). Madde kimliği: droneItemId(ünite, sıra) = 'drone.uNN.qK' (K 1'den).
// İçerik (units-*.ts) değişmez; sıra/sayı değişirse items/drone.test.ts yakalar. Şık numaraları units-*.ts'teki sırayı izler (0 tabanlı).
// Her madde: konu kazanımı (1-2) + ünite düzeyi üst kazanım ('drone.uNN', otomatik eklenir: ünite ustalığı ve eski veri sürsün).
// Çeldirici notu yalnız öğretici yanlış anlamalar için yazıldı (bariz saçma şıklar etiketsiz: o zaman maddenin kendi 'why' metni gösterilir).
import type { DistractorTag, ItemTag } from '../items'
import { droneUnitOutcomeId } from '../outcomes/drone'

const d = (id: string, mTr: string, mEn: string, wTr: string, wEn: string): DistractorTag => ({ id, misconception: { tr: mTr, en: mEn }, why: { tr: wTr, en: wEn } })
type Dist = Record<number, DistractorTag>
const id = (u: number, i: number) => `drone.u${String(u).padStart(2, '0')}.q${i}`
const tag = (u: number, i: number, refs: string[], distractors: Dist): ItemTag => ({
  itemId: id(u, i),
  outcomeIds: [...refs.map((r) => `drone.${r}`), droneUnitOutcomeId(u)],
  distractors,
})

/** Ünite başına madde sayısı (içerikle eşitliği testte doğrulanır). */
export const DRONE_QUIZ_COUNTS: Record<number, number> = Object.fromEntries(Array.from({ length: 24 }, (_, k) => [k + 1, 4]))

export const DRONE_ITEM_TAGS: ItemTag[] = [
  // Ü1 güvenlik ve mevzuat
  tag(1, 1, ['u01.risk-matrisi'], {
    0: d('risk-esik-yok-sayma', 'Skoru eşiğe bakmadan "kabul edilebilir" sayıyor.', 'Treats the score as acceptable without checking the threshold.', 'Risk = 4 × 5 = 20 ve eşik 15; eşik aşıldığı için kalkış yapılmaz.', 'Risk = 4 × 5 = 20 and the threshold is 15; above it, no takeoff.'),
    3: d('risk-toplama', 'Olasılık ile şiddeti çarpmak yerine başka bir işlem yapıyor.', 'Uses another operation instead of multiplying likelihood by severity.', 'Skor olasılık × şiddettir: 4 × 5 = 20, 9 değil.', 'Score is likelihood × severity: 4 × 5 = 20, not 9.'),
  }),
  tag(1, 2, ['u01.mevzuat-dogrulama'], {
    0: d('mevzuat-degismez', 'Kuralların hiç değişmediğini sanıyor.', 'Believes the rules never change.', 'Sivil drone kuralları SHGM tarafından belirlenir ve zamanla güncellenir.', 'Civil drone rules are set by SHGM and updated over time.'),
    2: d('mevzuat-uretici-kilavuz', 'Üretici kılavuzunu yasal kaynak sanıyor.', 'Takes the manufacturer manual for the legal source.', 'Kılavuz ürünü anlatır; yasal kural için güncel SHGM kaynağına bakılır.', 'The manual describes the product; for legal rules check the current SHGM source.'),
  }),
  tag(1, 3, ['u01.guvenlik-kontrol'], {
    0: d('pil-omru-karisimi', 'Pervanesiz testi pil ömrüyle ilişkilendiriyor.', 'Links propeller-free testing to battery life.', 'Pervane çıkarılır çünkü istemeden gelen bir komut dönen pervaneyi yaralayıcı yapar.', 'Props are removed because an unintended command makes a spinning prop dangerous.'),
    3: d('pervane-takili-donmez', 'Pervane takılıyken motorun dönmeyeceğini sanıyor.', 'Thinks the motor will not spin with props fitted.', 'Motor pervaneyle de döner; tehlike tam bu yüzden vardır.', 'The motor spins with props on; that is exactly the hazard.'),
  }),
  tag(1, 4, ['u01.risk-matrisi'], {
    0: d('enerji-hiz-dogrusal', 'Enerjiyi hızla doğrusal sanıyor.', 'Thinks energy scales linearly with speed.', 'E = ½ m v²: hız karesiyle girer; 20 m/s için 130 J.', 'E = ½ m v²: speed is squared; 130 J at 20 m/s.'),
    2: d('enerji-yarim-carpani', 'Formüldeki ½ çarpanını ya da karesini yanlış uyguluyor.', 'Misapplies the ½ factor or the square.', '0,5 × 0,65 × 20² = 130 J.', '0.5 × 0.65 × 20² = 130 J.'),
  }),
  // Ü2 kuvvetler ve karıştırıcı
  tag(2, 1, ['u02.kuvvet-dengesi'], {
    0: d('itki-bolme-hatasi', 'Kütleyi kgf yerine yanlış bölüyor (10\'a bölüyor).', 'Divides the mass wrongly (by 10).', 'Toplam itki ağırlığa (1500 gf) eşittir ve dört motora bölünür: 375 gf.', 'Total thrust equals weight (1500 gf), split over four motors: 375 gf.'),
    3: d('itki-bolmeyi-unutma', 'Toplam itkiyi motor başına itki sanıyor.', 'Mistakes total thrust for per-motor thrust.', '1500 gf toplamdır; dört motorun her biri 375 gf verir.', '1500 gf is the total; each of four motors gives 375 gf.'),
  }),
  tag(2, 2, ['u02.komut-karistirma'], {
    0: d('yaw-yon-ters', 'CW pervanelerin hızlanınca CW döndürdüğünü sanıyor.', 'Thinks speeding up the CW props turns the body CW.', 'Reaksiyon torku pervane yönünün tersidir: CCW çift hızlanınca gövde CW döner.', 'Reaction torque opposes prop spin: speeding the CCW pair turns the body CW.'),
    1: d('yaw-yuvarlanma-karisimi', 'Yaw\'ı ön-arka motor farkıyla karıştırıyor.', 'Confuses yaw with a front-rear motor difference.', 'Ön motorlar yunuslamayı verir; yaw çapraz (aynı yönlü) çiftlerden gelir.', 'Front motors give pitch; yaw comes from the diagonal (same-direction) pairs.'),
  }),
  tag(2, 3, ['u02.eksik-eyleyici'], {
    1: d('eksik-eyleyici-yon', 'Eksik eyleyiciliği motorun dönme yönüne bağlıyor.', 'Ties underactuation to motor spin direction.', 'Neden: altı serbestlik derecesine karşı yalnız dört giriş vardır.', 'Reason: four inputs against six degrees of freedom.'),
    3: d('sabit-hatve-kalkamaz', 'Sabit hatveli pervanenin kalkışı engellediğini sanıyor.', 'Thinks fixed-pitch props prevent takeoff.', 'Quadrotorlar sabit hatvelidir ve uçar; sorun giriş sayısıdır.', 'Quadrotors are fixed-pitch and fly; the issue is the number of inputs.'),
  }),
  tag(2, 4, ['u02.komut-karistirma'], {
    0: d('roll-pitch-karisimi', 'Yuvarlanmayı ön motor farkıyla karıştırıyor (yunuslama).', 'Confuses roll with a front-motor difference (pitch).', 'Ön-arka fark yunuslamadır; yuvarlanma sol-sağ farkıdır.', 'Front-rear difference is pitch; roll is a left-right difference.'),
    1: d('roll-yon-ters', 'Sağa yatmak için sağ tarafın hızlanması gerektiğini sanıyor.', 'Thinks the right side must speed up to roll right.', 'Sağ taraf hızlanırsa sağ kalkar, drone sola yatar; sağa yatmak için sol hızlanır.', 'Speeding the right side lifts it and rolls left; to roll right the left speeds up.'),
  }),
  // Ü3 kumanda ve modlar
  tag(3, 1, ['u03.kumanda-mode2'], {
    0: d('mode2-sag-sol-karisimi', 'Sağ çubuğun işlevlerini sol çubuğa atıyor.', 'Assigns the right stick\'s functions to the left stick.', 'Mode 2\'de sol çubuk gaz ve sapma, sağ çubuk yunuslama ve yuvarlanmadır.', 'In Mode 2 the left stick is throttle and yaw, the right is pitch and roll.'),
    2: d('mode1-karisimi', 'Gazı yunuslamayla eşleştiriyor (Mode 1 benzeri).', 'Pairs throttle with pitch (Mode 1 style).', 'Gaz sapmayla aynı çubuktadır; yunuslama sağ çubuktadır.', 'Throttle shares a stick with yaw; pitch is on the right stick.'),
  }),
  tag(3, 2, ['u03.ucus-modlari'], {
    0: d('angle-acro-karisimi', 'Angle modunu Acro gibi, açıyı tutan mod sanıyor.', 'Treats Angle mode like Acro, which holds the attitude.', 'Angle\'da çubuk eğim açısıdır; bırakınca hedef 0° olur ve drone düzelir.', 'In Angle the stick is a tilt angle; released, the target is 0° and the drone levels.'),
    3: d('angle-sapma', 'Çubuğu bırakmanın sapma yaratacağını sanıyor.', 'Thinks releasing the stick causes yaw.', 'Sapma sol çubuktadır; sağ çubuğu bırakmak yalnız eğimi sıfırlar.', 'Yaw is on the left stick; releasing the right stick just zeroes the tilt.'),
  }),
  tag(3, 3, ['u03.oran-egrisi'], {
    0: d('oran-tavan-dogrudan', 'Yarım çubukta bile tavan hızı sanıyor.', 'Expects full rate at half stick.', 'Expo eğriyi büker: x = 0,5\'te çıkış 0,331 olur, tavanın yalnız üçte biri.', 'Expo bends the curve: at x = 0.5 the output is 0.331, only a third of the ceiling.'),
    1: d('oran-expo-yok', 'Expoyu yok sayıp çubuk oranını doğrusal uyguluyor.', 'Ignores expo and applies a linear stick ratio.', 'Doğrusal olsaydı 325 °/s olurdu; expo 0,45 ile 0,331 × 650 ≈ 215 °/s.', 'Linear would give 325 °/s; with expo 0.45 it is 0.331 × 650 ≈ 215 °/s.'),
  }),
  tag(3, 4, ['u03.ucus-modlari'], {
    0: d('horizon-angle-sanma', 'Horizon\'u Angle ile aynı sanıyor.', 'Thinks Horizon equals Angle.', 'Horizon çubuk uçlarında Acro gibi döner; yalnız merkezde düzelir.', 'Horizon rotates like Acro at the stick ends; it levels only near centre.'),
    1: d('horizon-acro-sanma', 'Horizon\'un hiç düzeltmediğini sanıyor.', 'Thinks Horizon never self-levels.', 'Merkezde kendini düzeltir; hiç düzeltmeyen Acro\'dur.', 'It self-levels near centre; the mode that never levels is Acro.'),
  }),
  // Ü4 parkur
  tag(4, 1, ['u04.parkur-kurallari'], {
    0: d('kapi-gecis-carpma', 'Sıradaki kapıdan geçmeyi çarpma sanıyor.', 'Counts passing the next gate as a collision.', 'Sıradaki kapıdan ileri geçmek doğru geçiştir; çerçeveye değmek çarpmadır.', 'Passing the next gate forward is correct; touching a frame is a collision.'),
    2: d('inis-carpma', 'Yumuşak inip kalkmayı çarpma sanıyor.', 'Thinks a soft landing and re-takeoff is a collision.', 'Yumuşak iniş çarpma değildir ve turu sıfırlamaz.', 'A soft landing is not a collision and does not reset the lap.'),
  }),
  tag(4, 2, ['u04.parkur-kurallari'], {
    0: d('sure-tus', 'Süreyi R tuşuyla ya da sayfa açılışıyla başlatıyor.', 'Starts the timer on a key press or page load.', 'Süre ilk kalkışla (irtifa 5 cm üstü) başlar, son kapıda biter.', 'The timer starts at first takeoff (above 5 cm) and ends at the last gate.'),
    3: d('sure-ilk-kapi', 'Süreyi ilk kapıdan geçince başlatıyor.', 'Starts timing at the first gate.', 'Süre kalkışta başlar; ilk kapıya kadarki uçuş da sayılır.', 'Timing starts at takeoff; the flight to the first gate counts too.'),
  }),
  tag(4, 3, ['u04.yumusak-inis'], {
    1: d('inis-dikey-hiz-gevsek', 'Dikey hız sınırını çok gevşek sanıyor (10 m/s).', 'Thinks the vertical speed limit is very loose (10 m/s).', 'Dikey hız 3,5 m/s\'yi aşarsa sert iniştir.', 'Above 3.5 m/s vertical speed is a hard landing.'),
    2: d('inis-pad-yeter', 'Pad\'e inmenin yumuşak iniş için yeterli olduğunu sanıyor.', 'Thinks landing on the pad is enough for a soft landing.', 'Ölçüt hız ve eğimdir; pad\'e iniş ayrıca sayılmaz.', 'The criteria are speed and tilt; landing on the pad is counted separately.'),
  }),
  tag(4, 4, ['u04.puanlama-formulu'], {
    1: d('puan-ceza-ihmal', 'Çarpma cezasını eksik uyguluyor (yalnız tabanı hesaplıyor).', 'Applies the collision penalty incompletely.', 'base = 100 + (60 − 52) = 108; 1 çarpma için −10: 98.', 'base = 100 + (60 − 52) = 108; one collision costs −10: 98.'),
    2: d('puan-ceza-unutma', 'Cezayı hiç düşmeden taban puanı veriyor.', 'Reports the base score without the penalty.', '108 çarpma öncesidir; ceza sonrası 98 olur.', '108 is before the penalty; after it, 98.'),
  }),
  // Ü5 parçalar
  tag(5, 1, ['u05.motor-kv'], {
    0: d('kv-gerilim-hatasi', 'KV × gerilim yerine KV / 22 gibi başka bir işlem yapıyor.', 'Uses another operation instead of KV × voltage.', 'Yüksüz devir = KV × gerilim = 1950 × 22,2 ≈ 43 000 rpm.', 'No-load rpm = KV × voltage = 1950 × 22.2 ≈ 43,000 rpm.'),
    3: d('kv-iki-kat', 'Hesabı iki katına çıkarıyor.', 'Doubles the result.', 'KV volt başına devirdir; çarpım 43 300 rpm verir, 86 000 değil.', 'KV is rpm per volt; the product is 43,300 rpm, not 86,000.'),
  }),
  tag(5, 2, ['u05.itki-askida-gaz'], {
    1: d('gaz-itki-karesi', 'Gaz–itki ilişkisini ters/karesel sanıyor (%25).', 'Treats throttle-thrust as inverse/quadratic (25%).', 'Doğrusal modelde gaz itkiyle orantılıdır: itki/ağırlık 2 ise 1/2 = %50.', 'In the linear model throttle is proportional to thrust: T/W = 2 gives 1/2 = 50%.'),
    2: d('gaz-karekok', 'Karekök modelini (%71) doğrusal modele uyguluyor.', 'Applies a square-root model (71%) to a linear one.', 'THR_MDL_FAC = 0 doğrusal demektir; %71 karesel modelin sonucudur.', 'THR_MDL_FAC = 0 means linear; 71% is the quadratic model result.'),
  }),
  tag(5, 3, ['u05.lipo-akim'], {
    0: d('c-orani-yanlis-carpim', 'C değerini hesaba katmadan kapasiteyi kullanıyor (13 A).', 'Drops the C rating from the calculation (13 A).', 'Sürekli akım = C × Ah = 100 × 1,3 = 130 A.', 'Continuous current = C × Ah = 100 × 1.3 = 130 A.'),
    1: d('c-orani-akim-sanma', 'C değerinin kendisini amper sanıyor (100 A).', 'Reads the C rating itself as amps (100 A).', 'C bir çarpandır; amper için kapasiteyle (Ah) çarpılır.', 'C is a multiplier; multiply by capacity (Ah) to get amps.'),
  }),
  tag(5, 4, ['u05.ucus-suresi'], {
    1: d('sure-kapasite-yuzde-hatasi', 'Kullanılabilir kapasiteyi %100 alıyor.', 'Uses the full capacity.', 'Yalnız %80 kullanılır: 4 Ah / 12 A = 20 dk; %100 ile 25 dk çıkardı.', 'Only 80% is used: 4 Ah / 12 A = 20 min; 100% would give 25.'),
    2: d('sure-mah-ah-karisimi', 'Birimleri karıştırıp yanlış bölüyor.', 'Mixes units and divides wrongly.', 'Önce mAh→Ah: 0,8 × 5 Ah = 4 Ah; 4/12 saat = 20 dakika.', 'Convert mAh→Ah first: 0.8 × 5 Ah = 4 Ah; 4/12 h = 20 min.'),
  }),
  // Ü6 sanal montaj
  tag(6, 1, ['u06.uyumluluk-kurallari'], {
    0: d('uyumluluk-uyari-sanma', 'Fiziksel uyuşmazlığı yalnız uyarı sanıyor.', 'Treats a physical mismatch as just a warning.', 'Stack deliği uyuşmazlığı vidalamayı engeller; kural bunu hata olarak işaretler.', 'A stack-hole mismatch blocks mounting; the rule flags it as an error.'),
    2: d('uyumluluk-sessiz', 'Garajın uyuşmazlığı denetlemediğini sanıyor.', 'Thinks the garage does not check mismatches.', 'Garaj uyumluluk panelinde hata verir.', 'The garage reports an error in the compatibility panel.'),
  }),
  tag(6, 2, ['u06.akim-siniri'], {
    1: d('akim-motor-basi', 'Tek motorun akımını toplam sanıyor (42 A).', 'Takes one motor\'s current for the total (42 A).', 'Dört motor toplam çeker: 4 × 42 = 168 A; sınır 130 A.', 'Four motors draw 4 × 42 = 168 A against a 130 A limit.'),
    2: d('akim-sinir-mah', 'Sınırı mAh değeriyle karıştırıyor (1300 A).', 'Confuses the limit with the mAh figure (1300 A).', 'Sınır C × Ah = 130 A; 1300 mAh = 1,3 Ah.', 'The limit is C × Ah = 130 A; 1300 mAh = 1.3 Ah.'),
  }),
  tag(6, 3, ['u06.uart-sayimi'], {
    0: d('uart-sayma-atlama', 'UART gereksinimlerini saymıyor.', 'Does not count the UART needs.', 'Alıcı + VTX + ESC telemetrisi = 3 UART; kartta 2 var.', 'Receiver + VTX + ESC telemetry = 3 UARTs; the board has 2.'),
    1: d('uart-uyari-sanma', 'Eksik UART\'ı uyarı sanıyor.', 'Thinks missing UARTs are only a warning.', '3 > 2 olduğu için kural hata verir.', 'Since 3 > 2 the rule gives an error.'),
  }),
  tag(6, 4, ['u06.uyumluluk-kurallari'], {
    1: d('hazir-uyari-yok', 'Hiç uyarı olmaması gerektiğini sanıyor.', 'Thinks there must be no warnings at all.', 'Yapı, sekiz yuva doluysa ve hata yoksa hazırdır; uyarı uçmayı engellemez.', 'A build is ready with eight filled slots and no errors; warnings do not block flight.'),
    0: d('hazir-twr-esik', 'Hazır olmayı TWR eşiğine bağlıyor.', 'Ties readiness to a TWR threshold.', 'Hazır olma kuralı TWR değil yuva doluluğu ve hatasızlıktır.', 'Readiness depends on filled slots and no errors, not on TWR.'),
  }),
  // Ü7 TWR
  tag(7, 1, ['u07.twr-hesabi'], {
    0: d('twr-azaltma-unutma', '%15 düşürmeyi atlıyor.', 'Skips the 15% derating.', '4 × 1000 × 0,85 / 400 = 8,5; düşürmeden 10 çıkardı.', '4 × 1000 × 0.85 / 400 = 8.5; without derating it would be 10.'),
    3: d('twr-itki-agirlik-ters', 'Oranı ters (AUW / itki) ya da yanlış hesaplıyor.', 'Inverts the ratio or miscalculates.', 'TWR = 4 × 850 gf / 400 g = 8,5; toplam itki dört motorun toplamıdır.', 'TWR = 4 × 850 gf / 400 g = 8.5; total thrust sums four motors.'),
  }),
  tag(7, 2, ['u07.parca-degisimi'], {
    0: d('guc-kutle-dogrusal', 'Gücün kütleyle doğrusal arttığını sanıyor (%15).', 'Thinks power grows linearly with mass (15%).', 'P ∝ m^1,5: 1,15^1,5 ≈ 1,23, yani yaklaşık %23.', 'P ∝ m^1.5: 1.15^1.5 ≈ 1.23, about +23%.'),
    2: d('guc-us-hatasi', 'Üssü yanlış uyguluyor (%32).', 'Applies the exponent wrongly (32%).', '1,15^1,5 ≈ 1,23; 1,15² ≈ 1,32 olurdu.', '1.15^1.5 ≈ 1.23; 1.15² would be 1.32.'),
  }),
  tag(7, 3, ['u07.askida-gaz-guc'], {
    1: d('gaz-karekok-modeli', 'Karekök gaz modelini doğrusala uyguluyor (%31).', 'Applies a square-root throttle model (31%).', 'f = 0 doğrusaldır: gaz = 1/TWR = %10.', 'f = 0 is linear: throttle = 1/TWR = 10%.'),
    2: d('gaz-yari', 'Askıda gazın hep %50 olduğunu sanıyor.', 'Thinks hover throttle is always 50%.', 'Askıda gaz TWR\'ye bağlıdır; TWR = 10 ise %10.', 'Hover throttle depends on TWR; at TWR = 10 it is 10%.'),
  }),
  tag(7, 4, ['u07.twr-hesabi'], {
    0: d('azaltma-batarya', 'Düşüşü batarya kütlesine bağlıyor.', 'Attributes the derating to battery mass.', 'Batarya kütlesi AUW\'ye girer; %15 gerçek pervane, ısınma ve gerilim düşümü payıdır.', 'Battery mass is part of AUW; the 15% covers real prop, heating and voltage sag.'),
    2: d('azaltma-gaz-egrisi', 'Düşüşü gaz eğrisiyle karıştırıyor.', 'Confuses the derating with the throttle curve.', 'Gaz eğrisi başka bir ayardır; %15 ideal tablo ile gerçek arasındaki farktır.', 'The throttle curve is a separate setting; the 15% is the table-to-reality gap.'),
  }),
  // Ü8 konfigürasyon
  tag(8, 1, ['u08.motor-yonu'], {
    0: d('ayni-yon-daha-itki', 'Hepsi aynı yönde dönünce daha çok itki oluşacağını sanıyor.', 'Thinks all motors spinning the same way gives more thrust.', 'Reaksiyon torkları toplanır ve gövde döner; itki artmaz.', 'Reaction torques add up and the body spins; thrust does not increase.'),
    2: d('ayni-yon-sorun-yok', 'Dönüş yönünün önemsiz olduğunu sanıyor.', 'Thinks spin direction does not matter.', 'Dengesiz yaw torku gövdeyi çevirir; çapraz çiftler ters dönmelidir.', 'Unbalanced yaw torque spins the body; diagonal pairs must spin oppositely.'),
  }),
  tag(8, 2, ['u08.motor-yonu'], {
    0: d('yon-batarya', 'Motor yönünü bataryayı çevirerek değiştireceğini sanıyor.', 'Thinks flipping the battery reverses the motor.', 'Faz sırası yönü belirler: üç fazdan ikisinin yeri değişir.', 'Phase order sets direction: swap two of the three phases.'),
    3: d('yon-pervane-capi', 'Yönü pervane çapıyla ilişkilendiriyor.', 'Links direction to propeller diameter.', 'Çap itkiyi etkiler, yönü değil.', 'Diameter affects thrust, not direction.'),
  }),
  tag(8, 3, ['u08.esc-dshot'], {
    0: d('dshot-8bit', 'DShot\'u 8 bitlik basit değer sanıyor.', 'Thinks DShot is an 8-bit value.', 'DShot 16 bitlik pakettir: 11 bit değer, 1 bit telemetri, 4 bit CRC.', 'DShot is a 16-bit packet: 11 value, 1 telemetry, 4 CRC bits.'),
    2: d('dshot-tamami-deger', 'CRC ve telemetri bitlerini unutuyor.', 'Forgets the CRC and telemetry bits.', 'Paketin tamamı değer değildir; CRC bozulmuş paketi yakalar.', 'The whole packet is not value; the CRC catches corrupted packets.'),
  }),
  tag(8, 4, ['u08.alici-failsafe'], {
    0: d('garaj-konfig-yazilim', 'Garajda Betaflight benzeri konfigürasyon ekranı olduğunu sanıyor.', 'Thinks the garage has a Betaflight-like config screen.', 'Garajda parça seçimi, uyumluluk ve kablo şeması vardır; konfigürasyon yazılımı yoktur.', 'The garage has part choice, compatibility and wiring only; no config software.'),
    2: d('garaj-failsafe-ekrani', 'Failsafe ayar ekranı olduğunu sanıyor.', 'Thinks there is a failsafe settings screen.', 'Failsafe burada kavram olarak anlatılır; garajda ayar ekranı yoktur.', 'Failsafe is taught as a concept; the garage has no settings screen.'),
  }),
  // Ü9 garajdan uçuşa
  tag(9, 1, ['u09.garajdan-ucusa'], {
    0: d('buton-her-zaman', 'Düğmenin hep göründüğünü sanıyor.', 'Thinks the button is always shown.', 'Düğme yalnız hatasız ve fiziği hesaplanabilen yapıda görünür.', 'The button shows only for an error-free build with computable physics.'),
    2: d('buton-twr-esigi', 'Düğmeyi TWR eşiğine bağlıyor.', 'Ties the button to a TWR threshold.', 'Koşul uyumluluk hatası olmaması ve itki hesabının yapılabilmesidir.', 'The condition is no compatibility errors and a computable thrust.'),
  }),
  tag(9, 2, ['u09.garajdan-ucusa'], {
    1: d('tasima-tum-metrik', 'Bütün metriklerin taşındığını sanıyor.', 'Thinks all metrics are carried over.', 'Yalnız parça kimlikleri taşınır; uçuş sayfası yapıyı katalogdan yeniden hesaplar.', 'Only part ids are carried; the flight page recomputes from the catalogue.'),
    3: d('tasima-yeniden-hesap-yok', 'Sayfanın yeniden hesap yapmadığını sanıyor.', 'Thinks the page does not recompute.', 'Yeniden hesaplanır, bu yüzden kimlik yeterlidir.', 'It recomputes, which is why ids are enough.'),
  }),
  tag(9, 3, ['u09.fizik-parametreleri'], {
    0: d('itki-dusum-unutma', 'Tablo itkisini %15 düşürmeden N\'a çeviriyor (18,1 N).', 'Converts table thrust to N without the 15% derating (18.1 N).', 'Modelde tablo itkisi %15 düşürülür: 1850 × 0,85 ≈ 1572 gf ≈ 15,4 N.', 'The model derates table thrust by 15%: 1850 × 0.85 ≈ 1572 gf ≈ 15.4 N.'),
    3: d('itki-birim-hatasi', 'gf ile N birimini karıştırıyor (1,85 N).', 'Mixes gf and N (1.85 N).', 'Gram-kuvveti N\'a çevirmek için kgf × 9,81 gerekir: ≈ 15,4 N.', 'Converting gram-force to N needs kgf × 9.81: ≈ 15.4 N.'),
  }),
  tag(9, 4, ['u09.ucus-hissi'], {
    0: d('his-pervane-hizi', 'Ağır hissi pervane hızına bağlıyor.', 'Attributes the heavy feel to prop speed.', 'Neden büyük kütle/atalet ve düşük TWR\'dir (τ = I α).', 'The cause is large mass/inertia and low TWR (τ = I α).'),
    3: d('his-batarya-dolu-degil', 'Bataryanın dolu olmadığını sanıyor.', 'Thinks the battery is not full.', 'Batarya doluluğu bu farkı açıklamaz; kütle, atalet ve TWR açıklar.', 'Battery level does not explain it; mass, inertia and TWR do.'),
  }),
  // Ü10 Python
  tag(10, 1, ['u10.python-drone-api'], {
    1: d('takeoff-konum', 'takeoff\'un konum aldığını sanıyor.', 'Thinks takeoff takes a position.', 'takeoff yalnız irtifa alır; noktaya gitmek için goto kullanılır.', 'takeoff only takes altitude; goto flies to a point.'),
    3: d('position-komut', 'position\'ı gitme komutu sanıyor.', 'Thinks position is a move command.', 'position konumu okur; goto(x, y, z) noktaya gider.', 'position reads the position; goto(x, y, z) flies to it.'),
  }),
  tag(10, 2, ['u10.dongu-geometri'], {
    0: d('dis-aci-ic-aci', 'İç açıyı (60°) dönüş açısı sanıyor.', 'Takes the interior angle (60°) as the turn.', 'Dönüş açısı dış açıdır: 360° / 3 = 120°.', 'The turn is the exterior angle: 360° / 3 = 120°.'),
    1: d('kare-ucgen-karisimi', 'Kare köşesindeki 90°\'yi üçgene uyguluyor.', 'Applies the square\'s 90° to the triangle.', '360° / n kuralı: n = 3 için 120°.', 'Rule 360° / n: 120° for n = 3.'),
  }),
  tag(10, 3, ['u10.enu-koordinat'], {
    0: d('z-dogu', 'z eksenini doğu sanıyor.', 'Thinks z is east.', 'ENU\'da x doğu, y kuzey, z yukarıdır.', 'In ENU x is east, y north, z up.'),
    2: d('z-asagi-ned-karisimi', 'z\'yi aşağı sanıyor (NED ile karıştırıyor).', 'Thinks z is down (mixing in NED).', 'macx_drone ENU kullanır: z yukarı (irtifa). NED\'de z aşağıdır.', 'macx_drone uses ENU: z is up. In NED z is down.'),
  }),
  tag(10, 4, ['u10.varis-toleransi'], {
    0: d('python-esitlik-yasak', 'Python\'un eşitliği yasakladığını sanıyor.', 'Thinks Python forbids ==.', 'Python izin verir; sorun gerçek sayıların hedefe tam oturmamasıdır.', 'Python allows it; the problem is floats never land exactly on the target.'),
    2: d('mesafe-hiz-nedeni', 'Mesafe hesabının yalnız hız için seçildiğini sanıyor.', 'Thinks distance is used only for speed.', 'Neden hız değil, kayan nokta ve benzetim toleransıdır (bu görevde 25 cm).', 'The reason is float and simulation tolerance, not speed (25 cm here).'),
  }),
  // Ü11 FC ve füzyon
  tag(11, 1, ['u11.tamamlayici-suzgec'], {
    0: d('suzgec-fazla-kucuk', 'Hatayı b·τ\'dan çok küçük (b/8) buluyor.', 'Underestimates the error well below b·τ.', 'Kalıcı hata ≈ b · τ = 2 × 0,5 = 1°.', 'Steady error ≈ b · τ = 2 × 0.5 = 1°.'),
    3: d('suzgec-sapmayi-giderir', 'Süzgecin sapmayı tamamen gidereceğini sanıyor.', 'Thinks the filter fully removes drift.', 'Tamamlayıcı süzgeç sapmayı sınırlar ama sıfırlamaz: hata kalır.', 'The complementary filter bounds drift but does not zero it.'),
  }),
  tag(11, 2, ['u11.tamamlayici-suzgec'], {
    0: d('alfa-yarim', 'α\'yı 0,5 gibi küçük bir değer sanıyor.', 'Expects α to be small like 0.5.', 'α = τ / (τ + dt) = 0,5 / 0,504 ≈ 0,992.', 'α = τ / (τ + dt) = 0.5 / 0.504 ≈ 0.992.'),
    1: d('alfa-yuvarlama', 'dt\'yi yanlış ölçekliyor (0,92).', 'Scales dt wrongly (0.92).', 'dt = 4 ms = 0,004 s olduğundan α ≈ 0,992.', 'dt = 4 ms = 0.004 s, so α ≈ 0.992.'),
  }),
  tag(11, 3, ['u11.fc-imu-baglanti'], {
    0: d('spi-pin-sayisi', 'SPI seçiminin pin sayısından geldiğini sanıyor.', 'Thinks SPI is chosen for pin count.', 'Neden hızdır: döngü 1-8 kHz örnek ister, I²C yetmez.', 'The reason is speed: the loop needs 1-8 kHz samples; I²C falls short.'),
    2: d('i2c-gerilim', 'I²C\'nin 3,3 V\'ta çalışmadığını sanıyor.', 'Thinks I²C does not work at 3.3 V.', 'I²C 3,3 V\'ta çalışır; sorun hızdır.', 'I²C works at 3.3 V; the issue is speed.'),
  }),
  tag(11, 4, ['u11.sensor-fuzyonu'], {
    0: d('ivme-yercekimi-olcmez', 'İvmeölçerin yerçekimini ölçemediğini sanıyor.', 'Thinks an accelerometer cannot sense gravity.', 'Yerçekimini ölçer; fakat hızlanma ve titreşim bunu maskeler.', 'It senses gravity, but acceleration and vibration mask it.'),
    2: d('ivme-tek-eksen', 'İvmeölçerin yalnız z eksenini ölçtüğünü sanıyor.', 'Thinks it measures only z.', 'Üç eksen ölçer; sorun manevra ve titreşimdir.', 'It measures three axes; the issue is manoeuvre and vibration.'),
  }),
  // Ü12 PID I
  tag(12, 1, ['u12.pid-terimleri'], {
    0: d('kalici-hata-kucuk', 'Yalnız P ile kalıcı hatanın ihmal edilebilir olduğunu sanıyor.', 'Thinks P-only steady error is negligible.', 'Dengede Kp · e = Δm g: e ≈ 0,49 m kalır.', 'At balance Kp · e = Δm g: about 0.49 m remains.'),
    3: d('p-kalici-hata-yok', 'P teriminin kalıcı hatayı sıfırladığını sanıyor.', 'Thinks P removes steady-state error.', 'Kalıcı hatayı kapatan I terimidir; yalnız P hata bırakır.', 'The I term removes steady error; P alone leaves it.'),
  }),
  tag(12, 2, ['u12.turev-olcumden'], {
    1: d('turev-olcum-gurultu', 'Ölçümün daha az gürültülü olduğunu gerekçe sanıyor.', 'Thinks measurement is less noisy.', 'Neden türev tekmesidir: hedef basamak değişince hata türevi sonsuz büyür.', 'The reason is derivative kick: a setpoint step makes the error derivative blow up.'),
    2: d('turev-farkli-sonuc', 'Matematiksel olarak farklı olduğunu sanıyor.', 'Thinks they differ mathematically.', 'Sabit hedefte ikisi aynıdır; fark yalnız hedef sıçradığında oluşur.', 'With a fixed target they are equal; they differ only when the target jumps.'),
  }),
  tag(12, 3, ['u12.anti-windup'], {
    0: d('windup-sogutma', 'Anti-windup\'ı donanım soğutması sanıyor.', 'Thinks anti-windup is hardware cooling.', 'Yazılımda doyumda integralin büyümesini durdurur.', 'In software it stops the integral growing under saturation.'),
    3: d('windup-turev-suzme', 'Anti-windup\'ı türev süzmeyle karıştırıyor.', 'Confuses anti-windup with derivative filtering.', 'Anti-windup integral ile ilgilidir, türevle değil.', 'Anti-windup concerns the integral, not the derivative.'),
  }),
  tag(12, 4, ['u12.pid-terimleri'], {
    0: d('kd-asim-artar', 'D artınca aşımın da arttığını sanıyor.', 'Thinks more D means more overshoot.', 'D sönümdür; hıza karşı koyarak aşımı azaltır.', 'D is damping; it opposes velocity and reduces overshoot.'),
    2: d('kd-kalici-hata', 'D\'nin kalıcı hata yarattığını sanıyor.', 'Thinks D creates steady error.', 'Kalıcı hata I ile giderilir; D yalnız sönümü etkiler.', 'I removes steady error; D only affects damping.'),
  }),
  // Ü13 PID II
  tag(13, 1, ['u13.kaskad-yapi'], {
    1: d('kaskad-ayni-hiz', 'İç ve dış döngünün aynı hızda olabileceğini sanıyor.', 'Thinks inner and outer loops can run at the same speed.', 'Dış döngü iç döngüyü anında izlenmiş varsayar; iç döngü çok daha hızlı olmalıdır.', 'The outer loop assumes the inner follows instantly; the inner must be much faster.'),
    2: d('kaskad-ic-yavas', 'İç döngüyü yavaş sanıyor.', 'Thinks the inner loop is slower.', 'Hız (iç) döngüsü açı (dış) döngüsünden hızlıdır.', 'The rate (inner) loop is faster than the angle (outer) loop.'),
  }),
  tag(13, 2, ['u13.gurultu-yayilimi'], {
    0: d('gurultu-p-sanma', 'Gürültünün P üzerinden taşındığını sanıyor.', 'Thinks noise passes mainly through P.', 'Gürültüyü en çok türev büyütür; I ise ortalayarak bastırır.', 'The derivative amplifies noise most; I averages it out.'),
    1: d('gurultu-i-sanma', 'I terimini gürültü kaynağı sanıyor.', 'Thinks I is the noise source.', 'I gürültüyü ortalayarak bastırır; asıl kaynak D\'dir.', 'I smooths noise; D is the main path.'),
  }),
  tag(13, 3, ['u13.kaskad-yapi'], {
    0: d('mc-roll-p-tork', 'MC_ROLL_P\'yi tork–PWM çevirimi sanıyor.', 'Thinks MC_ROLL_P converts torque to PWM.', 'Dış (açı) döngü P kazancıdır: açı hatasını açısal hız hedefine çevirir.', 'It is the outer (angle) loop P gain: angle error to rate target.'),
    2: d('mc-roll-p-gyro', 'Jiroskop verisini açıya çevirdiğini sanıyor.', 'Thinks it turns gyro data into angle.', 'Bu iş kestirimcinin; MC_ROLL_P bir denetim kazancıdır.', 'That is the estimator\'s job; MC_ROLL_P is a control gain.'),
  }),
  tag(13, 4, ['u13.devir-suzgeci'], {
    0: d('rpm-baro', 'RPM süzgecinin barometre kullandığını sanıyor.', 'Thinks the RPM filter uses the barometer.', 'Motor devrini çift yönlü DShot telemetrisinden alır.', 'It gets motor rpm from bidirectional DShot telemetry.'),
    3: d('rpm-kumanda', 'Devri kumandadan aldığını sanıyor.', 'Thinks rpm comes from the transmitter.', 'Kumanda yalnız komut verir; devir ESC telemetrisinden gelir.', 'The transmitter only commands; rpm comes from ESC telemetry.'),
  }),
  // Ü14 Betaflight
  tag(14, 1, ['u14.betaflight-suzgec'], {
    0: d('tau-ms-hatasi', 'Zaman sabitini 10 kat küçük hesaplıyor (0,53 ms).', 'Computes the time constant 10× too small.', 'τ = 1 / (2π · 30) ≈ 5,3 ms.', 'τ = 1 / (2π · 30) ≈ 5.3 ms.'),
    2: d('tau-kesim-dogrudan', 'Kesim frekansını doğrudan zaman sabiti sanıyor (33 ms).', 'Takes 1/f_c as the time constant.', 'τ = 1/(2π f_c), 2π çarpanı unutulmamalı.', 'τ = 1/(2π f_c); do not drop the 2π.'),
  }),
  tag(14, 2, ['u14.betaflight-suzgec'], {
    1: d('kesim-dusur-gurultu-artar', 'Kesimi düşürmenin gürültüyü artıracağını sanıyor.', 'Thinks lowering cutoff raises noise.', 'Düşük kesim gürültüyü azaltır ama faz gecikmesi getirir.', 'A lower cutoff reduces noise but adds phase lag.'),
    3: d('kesim-etkisiz', 'Kesim ayarının etkisiz olduğunu sanıyor.', 'Thinks the cutoff has no effect.', 'Kesim, gürültü ve gecikme arasındaki takası belirler.', 'The cutoff sets the noise-versus-delay trade-off.'),
  }),
  tag(14, 3, ['u14.ff-tpa'], {
    0: d('ff-gurultu', 'FF\'nin gyro gürültüsüne tepki verdiğini sanıyor.', 'Thinks FF reacts to gyro noise.', 'FF setpoint\'in değişim hızına tepki verir.', 'FF reacts to the rate of change of the setpoint.'),
    2: d('ff-batarya', 'FF\'yi batarya gerilimine bağlıyor.', 'Ties FF to battery voltage.', 'FF hedefin türeviyle orantılı ek komuttur; gerilimle ilgisi yoktur.', 'FF adds a command proportional to the setpoint derivative; not voltage.'),
  }),
  tag(14, 4, ['u14.ff-tpa'], {
    0: d('tpa-gaz-artirir', 'TPA\'nın gazı artırdığını sanıyor.', 'Thinks TPA raises throttle.', 'TPA yüksek gazda P ve D kazancını azaltır.', 'TPA lowers P and D gain at high throttle.'),
    2: d('tpa-pusula', 'TPA\'yı kalibrasyon aracı sanıyor.', 'Thinks TPA calibrates the compass.', 'TPA gaz kaynaklı titremeyi önleyen kazanç azaltmasıdır.', 'TPA is a gain reduction that prevents throttle-induced oscillation.'),
  }),
  // Ü15 Kalman
  tag(15, 1, ['u15.kalman-kazanc'], {
    1: d('k-model-guven', 'Yüksek K\'yi modele güven sanıyor.', 'Reads high K as trusting the model.', 'K yeniliğin tahmine eklenen payıdır; 0,9 ölçüme güvenmek demektir.', 'K is the share of innovation added; 0.9 means trusting the measurement.'),
    2: d('k-olcum-yok', 'K = 0,9\'u ölçümü yok saymak sanıyor.', 'Reads K = 0.9 as ignoring the measurement.', 'Ölçümü yok sayan K ≈ 0\'dır.', 'Ignoring the measurement means K ≈ 0.'),
  }),
  tag(15, 2, ['u15.imu-sapma-hatasi'], {
    0: d('sapma-dogrusal', 'Hatanın doğrusal büyüdüğünü sanıyor (0,8 m).', 'Thinks error grows linearly (0.8 m).', 'Konum hatası ½ b t²: zamanın karesiyle büyür, 4 m.', 'Position error is ½ b t²: grows with t², 4 m.'),
    2: d('sapma-yarim-carpani', 'Hatayı ½ çarpanı olmadan hesaplıyor (8 m).', 'Omits the ½ factor (8 m).', '½ · 0,08 · 100 = 4 m.', '½ · 0.08 · 100 = 4 m.'),
  }),
  tag(15, 3, ['u15.belirsizlik-gps-kaybi'], {
    0: d('p-sifirlanir', 'GPS kesilince belirsizliğin sıfırlandığını sanıyor.', 'Thinks uncertainty resets when GPS drops.', 'Yalnız tahmin çalışır; her adımda P\'ye Q·dt eklenir, belirsizlik büyür.', 'Only prediction runs; Q·dt is added to P each step, so it grows.'),
    1: d('p-sabit', 'Belirsizliğin sabit kaldığını sanıyor.', 'Thinks uncertainty stays constant.', 'Ölçüm güncellemesi olmadan P sürekli büyür.', 'Without measurement updates P keeps growing.'),
  }),
  tag(15, 4, ['u15.kalman-kazanc'], {
    0: d('q-kucuk-k-artar', 'Q azalınca K\'nin arttığını sanıyor.', 'Thinks K rises when Q drops.', 'Modele güven artar: P⁻ ve K küçülür.', 'Trust in the model rises: P⁻ and K shrink.'),
    3: d('q-kucuk-kararsiz', 'Q\'yu küçültmenin kararsızlık yaptığını sanıyor.', 'Thinks lowering Q destabilises.', 'Süzgeç pürüzsüzleşir ama basamakta geç kalır; kararsızlık beklenmez.', 'The filter gets smoother but lags on steps; no instability expected.'),
  }),
  // Ü16 görev, geofence, RTL
  tag(16, 1, ['u16.yatay-ivme'], {
    0: d('ivme-aci-dogrudan', 'İvmeyi açıyla orantılı sanıyor (2,5).', 'Thinks acceleration is proportional to angle.', 'a = g tan θ = 9,81 × 0,466 ≈ 4,6 m/s².', 'a = g tan θ = 9.81 × 0.466 ≈ 4.6 m/s².'),
    2: d('ivme-g-sanma', 'Azami ivmeyi g\'ye eşit sanıyor.', 'Thinks max acceleration equals g.', '25° ile a = g tan 25° ≈ 4,6; g ancak 45°\'de olur.', 'At 25° a = g tan 25° ≈ 4.6; g needs 45°.'),
  }),
  tag(16, 2, ['u16.failsafe-onceligi'], {
    0: d('failsafe-rtl-aliskanligi', 'Her durumda eve dönmenin doğru olduğunu sanıyor.', 'Thinks RTL is right in every case.', 'Pil kritikse eve dönecek enerji kalmamıştır; en yüksek öncelik iniştir.', 'With a critical battery there is no energy to return; landing takes priority.'),
    3: d('failsafe-havada-bekle', 'Havada beklemenin güvenli olduğunu sanıyor.', 'Thinks hovering is safe.', 'Pil kritikken beklemek enerjiyi tüketir; güvenli yerde inmek gerekir.', 'Hovering with critical battery burns energy; land at a safe spot.'),
  }),
  tag(16, 3, ['u16.geofence-isin'], {
    1: d('isin-en-kisa-yol', 'Işın atmayı yol bulma yöntemi sanıyor.', 'Thinks ray casting is path finding.', 'Işın atma bir noktanın çokgenin içinde olup olmadığını bulur.', 'Ray casting tests whether a point lies inside a polygon.'),
    3: d('isin-pil-suresi', 'Işın atmayı pil tahminiyle karıştırıyor.', 'Confuses ray casting with battery estimation.', 'Kenar kesişim sayısının tek/çift olmasıyla içeride/dışarıda karar verilir.', 'Odd or even edge crossings decide inside or outside.'),
  }),
  tag(16, 4, ['u16.eve-donus-maliyeti'], {
    0: d('rtl-maliyet-kucuk', 'Süreyi hesaba katmadan çok küçük maliyet buluyor.', 'Finds a tiny cost by skipping the time step.', '120 / 8 = 15 s; 15 × 0,296 ≈ %4,4.', '120 / 8 = 15 s; 15 × 0.296 ≈ 4.4%.'),
    2: d('rtl-maliyet-iki-kat', 'Gidiş-dönüşü ya da süreyi iki kez sayıyor.', 'Counts the trip twice.', 'Yalnız eve dönüş (120 m) hesaplanır: %4,4.', 'Only the return leg (120 m) counts: 4.4%.'),
  }),
  // Ü17 haberleşme
  tag(17, 1, ['u17.crsf-cerceve'], {
    0: d('crsf-16-bayt', 'Kanal sayısını bayt sanıyor (16).', 'Takes channel count as bytes (16).', '16 × 11 bit = 176 bit = 22 bayt.', '16 × 11 bits = 176 bits = 22 bytes.'),
    2: d('crsf-uzunluk-alani', 'Uzunluk alanındaki 24\'ü yük sanıyor.', 'Takes the length field (24) as payload.', 'Uzunluk tip ve CRC dahil 24 sayar; yük 22 bayttır.', 'Length counts type and CRC too (24); payload is 22.'),
  }),
  tag(17, 2, ['u17.crsf-cerceve'], {
    0: d('crc-tum-cerceve', 'CRC\'nin tüm çerçeveyi kapsadığını sanıyor.', 'Thinks the CRC covers the whole frame.', 'CRC tip ve yükü kapsar; adres ve uzunluk dışındadır.', 'The CRC covers type and payload, not address and length.'),
    1: d('crc-yalniz-yuk', 'CRC\'nin yalnız yükü kapsadığını sanıyor.', 'Thinks the CRC covers payload only.', 'Tip baytı da CRC\'ye dahildir.', 'The type byte is included in the CRC too.'),
  }),
  tag(17, 3, ['u17.yol-kaybi'], {
    0: d('db-3', 'İki katı mesafede 3 dB (güç yarısı) sanıyor.', 'Thinks doubling distance is 3 dB.', 'Serbest uzayda 20·log₁₀(2) ≈ 6 dB; 3 dB gücün yarısıdır.', 'Free-space 20·log₁₀(2) ≈ 6 dB; 3 dB is power halving.'),
    3: d('db-20', 'İki kat için 10 kat değerini (20 dB) veriyor.', 'Uses the 10× value (20 dB) for 2×.', '20 dB mesafenin 10 katı içindir.', '20 dB belongs to a 10× distance.'),
  }),
  tag(17, 4, ['u17.menzil-hiz-dengesi'], {
    1: d('hiz-dusur-menzil-azalir', 'Paket hızını düşürmenin menzili kısalttığını sanıyor.', 'Thinks lowering packet rate shortens range.', 'Düşük hız duyarlılığı artırır; menzil uzar, gecikme artar.', 'A lower rate improves sensitivity: range grows, latency grows.'),
    3: d('db-12-kat', '12 dB\'yi 12 kat menzil sanıyor.', 'Reads 12 dB as 12× range.', '12 dB = 2 × 6 dB = 4 kat mesafe.', '12 dB = 2 × 6 dB = 4× distance.'),
  }),
  // Ü18 PX4/ArduPilot
  tag(18, 1, ['u18.offboard-kurallari'], {
    0: d('offboard-cok-yavas', 'Gereken hızı çok düşük sanıyor (0,2 Hz).', 'Thinks the required rate is very low (0.2 Hz).', 'Akış en az 2 Hz olmalı; kesilirse PX4 failsafe\'e geçer.', 'The stream must be at least 2 Hz; if it stops PX4 fails safe.'),
    3: d('offboard-hiz-sarti-yok', 'Hız şartı olmadığını sanıyor.', 'Thinks there is no rate requirement.', 'Setpoint akışı ve ≥ 2 Hz zorunludur.', 'A setpoint stream at ≥ 2 Hz is mandatory.'),
  }),
  tag(18, 2, ['u18.kip-gereksinimleri'], {
    0: d('stabilize-offboard', 'Stabilize\'ı dışarıdan komut alan kip sanıyor.', 'Thinks Stabilize accepts external commands.', 'Dışarıdan MAVLink komutu alan kip Guided\'dır.', 'The mode taking external MAVLink commands is Guided.'),
    3: d('rtl-offboard', 'RTL\'i offboard karşılığı sanıyor.', 'Thinks RTL maps to offboard.', 'RTL eve dönüş kipidir.', 'RTL is the return-home mode.'),
  }),
  tag(18, 3, ['u18.kip-gereksinimleri'], {
    0: d('gps-kaybi-stabilized', 'GPS kaybında Stabilized ve Acro\'nun kullanılamayacağını sanıyor.', 'Thinks Stabilized and Acro fail without GPS.', 'Onlar yalnız jiroskop ve ivmeölçerle çalışır; konum isteyen kipler kullanılamaz.', 'They need only gyro and accelerometer; position-based modes fail.'),
    3: d('gps-kaybi-hicbiri', 'GPS kaybının hiçbir kipi etkilemediğini sanıyor.', 'Thinks GPS loss affects no mode.', 'Position, Mission ve Return konum kestirimi ister.', 'Position, Mission and Return need a position estimate.'),
  }),
  tag(18, 4, ['u18.uorb-mimari'], {
    1: d('uorb-global-degisken', 'Modüllerin global değişkenle haberleştiğini sanıyor.', 'Thinks modules share global variables.', 'Modüller uORB konularına yayın yapar ve abone olur.', 'Modules publish and subscribe to uORB topics.'),
    3: d('uorb-dogrudan-cagri', 'Modüllerin birbirini doğrudan çağırdığını sanıyor.', 'Thinks modules call each other directly.', 'Bağlaşım uORB ile gevşektir; doğrudan çağrı yoktur.', 'Coupling is loose via uORB; no direct calls.'),
  }),
  // Ü19 görüntü işleme
  tag(19, 1, ['u19.piksel-metre'], {
    0: d('piksel-formul-ters', 'Formülü ters ya da eksik uyguluyor (0,125 m).', 'Applies the formula inversely or partially (0.125 m).', 'e = e_px · z / f = 10 · 2 / 80 = 0,25 m.', 'e = e_px · z / f = 10 · 2 / 80 = 0.25 m.'),
    3: d('piksel-yukseklik-carpimi', 'Piksel hatasını yükseklikle doğrudan çarpıyor (2,5 m).', 'Multiplies pixels by height directly (2.5 m).', 'Odak uzaklığına bölmeyi unutuyor: e = 10 · 2 / 80.', 'Forgets to divide by focal length: e = 10 · 2 / 80.'),
  }),
  tag(19, 2, ['u19.hsv-renk'], {
    1: d('hsv-bellek', 'HSV\'nin bellek avantajı için seçildiğini sanıyor.', 'Thinks HSV is chosen for memory.', 'Neden ton ile parlaklığın ayrı olması, ışığa duyarsızlıktır.', 'The reason is separate hue and brightness, so less light sensitivity.'),
    2: d('rgb-ayiramaz', 'RGB\'nin renkleri ayıramadığını sanıyor.', 'Thinks RGB cannot separate colours.', 'RGB ayırır ama ışık değişince üç kanal birlikte değişir.', 'RGB can; but all three channels move together as light changes.'),
  }),
  tag(19, 3, ['u19.piksel-metre'], {
    0: d('yukseklik-etkisiz-az', 'Yükseklik arttıkça piksel başına mesafenin azaldığını sanıyor.', 'Thinks ground distance per pixel shrinks with height.', 'e = e_px · z / f: z büyüdükçe e büyür.', 'e = e_px · z / f: e grows with z.'),
    1: d('yukseklik-etkisiz', 'Yüksekliğin ölçeği değiştirmediğini sanıyor.', 'Thinks height does not change the scale.', 'Yükseklik ölçeği doğrudan değiştirir.', 'Height changes the scale directly.'),
  }),
  tag(19, 4, ['u19.aruco-pose'], {
    0: d('aruco-gps', 'Konum için GPS gerektiğini sanıyor.', 'Thinks GPS is needed for the pose.', 'solvePnP kamera matrisi ve işaretin gerçek boyutuyla çalışır; GPS gerekmez.', 'solvePnP works from the camera matrix and real marker size; no GPS.'),
    2: d('aruco-pusula', 'Pusulanın gerekli olduğunu sanıyor.', 'Thinks a compass is needed.', 'Pose görüntüden hesaplanır; yön sensörü gerekmez.', 'The pose comes from the image; no heading sensor is needed.'),
  }),
  // Ü20 nesne tanıma
  tag(20, 1, ['u20.iou-nms'], {
    1: d('iou-kaydirma-azligi', 'Küçük kaymada IoU\'nun yüksek (0,8) kalacağını sanıyor.', 'Thinks a small shift keeps IoU high (0.8).', 'Kesişim 67×80, birleşim 133×80: IoU ≈ 0,50.', 'Intersection 67×80, union 133×80: IoU ≈ 0.50.'),
    3: d('iou-kayma-orani', 'IoU\'yu kayma oranıyla karıştırıyor (0,33).', 'Mistakes the shift ratio for IoU (0.33).', 'IoU = kesişim / birleşim; kayma tek başına yetmez.', 'IoU = intersection / union; shift alone is not enough.'),
  }),
  tag(20, 2, ['u20.iou-nms'], {
    0: d('nms-dusuk-cift-kutu', 'Düşük eşikte çift kutu kalacağını sanıyor.', 'Thinks a low threshold leaves duplicate boxes.', 'Düşük eşik çok kolay bastırır: yan yana gerçek nesneler elenir.', 'A low threshold suppresses easily: neighbouring true objects are removed.'),
    3: d('nms-kesinlik-bir', 'Kesinliğin hep 1 olacağını sanıyor.', 'Thinks precision always becomes 1.', 'Bastırma anmayı düşürür; kesinlik garanti değildir.', 'Suppression hurts recall; precision is not guaranteed.'),
  }),
  tag(20, 3, ['u20.guven-esigi'], {
    1: d('guven-yanlis-alarm-artar', 'Eşik yükselince yanlış alarmın arttığını sanıyor.', 'Thinks a higher threshold raises false alarms.', 'Yüksek eşik düşük skorlu kutuları atar: yanlış alarm azalır.', 'A higher threshold drops low-score boxes: false alarms fall.'),
    2: d('guven-anma-artar', 'Anmanın her zaman arttığını sanıyor.', 'Thinks recall always rises.', 'Eşik yükselince kaçan nesne artabilir; anma düşer.', 'A higher threshold can miss objects; recall falls.'),
  }),
  tag(20, 4, ['u20.kesinlik-anma'], {
    0: d('kesinlik-anma-karisimi', 'Kesinliği anma formülüyle karıştırıyor.', 'Confuses precision with the recall formula.', 'TP / (TP + FN) anmadır; kesinlik TP / (TP + FP).', 'TP / (TP + FN) is recall; precision is TP / (TP + FP).'),
    1: d('kesinlik-ters', 'FP\'yi payda değil pay alıyor.', 'Puts FP in the numerator.', 'Pay doğru tespitlerdir (TP).', 'The numerator is true positives (TP).'),
  }),
  // Ü21 lidar
  tag(21, 1, ['u21.lidar-tarama'], {
    0: d('lidar-aci-1', '360 ışının varsayımıyla 1° buluyor.', 'Assumes 360 beams and gets 1°.', '360° / 72 = 5°.', '360° / 72 = 5°.'),
    3: d('lidar-aci-isin-sayisi', 'Işın sayısını açı sanıyor (72°).', 'Takes beam count as the angle (72°).', 'Açı = 360° / ışın sayısı.', 'Angle = 360° / number of beams.'),
  }),
  tag(21, 2, ['u21.yerel-planlayici'], {
    0: d('uygun-yon-yok-yaklas', 'Uygun yön yoksa en yakın engele ilerleneceğini sanıyor.', 'Thinks it heads for the nearest obstacle.', 'Hiç uygun yön kalmazsa güvenli tek eylem durmaktır.', 'With no valid direction, stopping is the only safe action.'),
    1: d('uygun-yon-yok-hizlan', 'Hızlanmayı çözüm sanıyor.', 'Thinks speeding up helps.', 'Boşluk yoksa hızlanmak çarpma riskini artırır.', 'Without clearance, speeding up raises collision risk.'),
  }),
  tag(21, 3, ['u21.durma-mesafesi'], {
    0: d('vmax-dusuk', 'Hızı çok küçük hesaplıyor (1,5 m/s).', 'Underestimates (1.5 m/s).', 'v = √(2 a d) = √(2 · 3 · 5,65) ≈ 5,8 m/s.', 'v = √(2 a d) = √(2 · 3 · 5.65) ≈ 5.8 m/s.'),
    2: d('vmax-karekok-unutma', 'Karekök almayı unutuyor (18 m/s).', 'Forgets the square root (18 m/s).', 'v² = 2 a d olduğundan karekök alınır.', 'Since v² = 2 a d, take the square root.'),
  }),
  tag(21, 4, ['u21.yerel-planlayici'], {
    1: d('yerel-isin-sayamaz', 'Zayıflığı ışın sayamamak sanıyor.', 'Thinks the weakness is counting beams.', 'Zayıflık küresel plan olmamasıdır: U biçimli çıkmazlarda takılır.', 'The weakness is having no global plan: it gets stuck in U-shaped dead ends.'),
    2: d('yerel-gps-gerek', 'Planlayıcının GPS gerektirdiğini sanıyor.', 'Thinks the planner needs GPS.', 'Yerel planlayıcı lidar ve hedef yönünü kullanır; sorun çıkmazdır.', 'A local planner uses lidar and goal bearing; the issue is dead ends.'),
  }),
  // Ü22 SLAM
  tag(22, 1, ['u22.odometri-birikimi'], {
    0: d('odometri-dogrusal', 'Hatanın doğrusal büyüdüğünü sanıyor.', 'Thinks error grows linearly.', 'Yön sapması her adımda birikir: konum hatası yaklaşık n² ile büyür.', 'Heading drift accumulates each step: position error grows about n².'),
    1: d('odometri-sabit', 'Hatanın sabit kaldığını sanıyor.', 'Thinks error stays constant.', 'Ölü hesapta hata birikir.', 'In dead reckoning error accumulates.'),
  }),
  tag(22, 2, ['u22.loop-closure'], {
    1: d('loop-closure-motor', 'Loop closure\'ı motor dönüşüyle karıştırıyor.', 'Confuses loop closure with motor spin.', 'Daha önce görülen yerin yeniden tanınmasıdır.', 'It is recognising a previously seen place.'),
    2: d('loop-closure-pid', 'PID döngüsüyle karıştırıyor.', 'Confuses it with a PID loop.', 'Burada "döngü" yolun kapanmasıdır, denetim döngüsü değil.', 'Here "loop" means the path closing, not a control loop.'),
  }),
  tag(22, 3, ['u22.ozellik-esleme'], {
    0: d('orb-oklid', 'İkili tanımlayıcıyı Öklid uzaklığıyla karşılaştırıyor.', 'Compares binary descriptors by Euclidean distance.', 'İkili tanımlayıcılar XOR ile, farklı bit sayısı (Hamming) ile karşılaştırılır.', 'Binary descriptors are compared by XOR bit differences (Hamming).'),
    1: d('orb-iou', 'IoU\'yu tanımlayıcı ölçüsü sanıyor.', 'Thinks IoU compares descriptors.', 'IoU kutu örtüşmesi içindir.', 'IoU is for box overlap.'),
  }),
  tag(22, 4, ['u22.ozellik-esleme'], {
    0: d('oran-kamera-hizi', 'Oran testini kamera hızıyla ilişkilendiriyor.', 'Links the ratio test to camera speed.', 'Amacı yanlış eşleşmeyi önlemektir.', 'Its purpose is to reject false matches.'),
    3: d('oran-isik', 'Oran testinin ışığı ayarladığını sanıyor.', 'Thinks it adjusts exposure.', 'En iyi eşleşme ikinciden belirgin iyi değilse reddedilir.', 'A match is rejected if it is not clearly better than the runner-up.'),
  }),
  // Ü23 ROS 2 + PX4
  tag(23, 1, ['u23.uxrce-dds'], {
    1: d('mavros-zorunlu', 'MAVROS\'u zorunlu sanıyor.', 'Thinks MAVROS is mandatory.', 'PX4 v1.14+ ROS 2 ile uXRCE-DDS kullanır.', 'PX4 v1.14+ uses uXRCE-DDS with ROS 2.'),
    2: d('rest-koprusu', 'HTTP REST ile bağlandığını sanıyor.', 'Thinks it connects over HTTP REST.', 'Köprü DDS tabanlıdır.', 'The bridge is DDS-based.'),
  }),
  tag(23, 2, ['u23.offboard-gecis'], {
    0: d('offboard-gps-kapat', 'GPS\'i kapatmak gerektiğini sanıyor.', 'Thinks GPS must be disabled.', 'Gereken, OffboardControlMode ve hedeflerin ≥ 2 Hz akmasıdır.', 'What is required is OffboardControlMode and setpoints at ≥ 2 Hz.'),
    3: d('offboard-batarya', 'Pilin tam dolu olması gerektiğini sanıyor.', 'Thinks a full battery is required.', 'Koşul veri akışıdır, pil doluluğu değil.', 'The condition is a data stream, not battery level.'),
  }),
  tag(23, 3, ['u23.enu-ned-donusum'], {
    0: d('ned-z-yukari', 'NED\'de z\'yi yukarı sanıyor (z = 5).', 'Thinks z is up in NED (z = 5).', 'NED\'de z aşağı pozitiftir: 5 m yukarı z = −5.', 'In NED z is positive down: 5 m up is z = −5.'),
    3: d('ned-olcek', 'Metreyi başka bir ölçeğe çeviriyor (z = 50).', 'Applies a wrong scale (z = 50).', 'Dönüşüm ölçek değil işaret/eksen değişimidir.', 'The conversion changes sign and axes, not scale.'),
  }),
  tag(23, 4, ['u23.enu-ned-donusum'], {
    0: d('enu-ned-ayni', 'ENU ile NED\'i aynı sanıyor.', 'Thinks ENU and NED are the same.', 'Kuzey = y, doğu = x, aşağı = −z: (0, 2, −1).', 'North = y, east = x, down = −z: (0, 2, −1).'),
    3: d('enu-ned-eksen-degis-yok', 'Eksen sırasını değiştirmeden yalnız z\'nin işaretini çeviriyor.', 'Flips only the sign of z without swapping x and y.', 'x ile y yer değiştirir (kuzey, doğu), z işareti çevrilir.', 'x and y swap (north, east) and z flips sign.'),
  }),
  // Ü24 güvenlik ve bitirme
  tag(24, 1, ['u24.mevzuat-dogrulama'], {
    0: d('mevzuat-eski-yazi', 'Eski bir yazıdaki kurala güveniyor.', 'Trusts a rule from an old post.', 'Kurallar zamanla değişir; güncel SHGM kaynağı doğrulanmalı.', 'Rules change over time; verify the current SHGM source.'),
    3: d('mevzuat-yalniz-kilavuz', 'Yalnız üretici kılavuzuna bakıyor.', 'Relies on the manufacturer manual alone.', 'Kılavuz yasal kaynak değildir.', 'The manual is not a legal source.'),
  }),
  tag(24, 2, ['u24.failsafe-parametre'], {
    0: d('rcl-dll-karisimi', 'NAV_RCL_ACT\'i telemetri kaybı sanıyor.', 'Thinks NAV_RCL_ACT is the telemetry-loss action.', 'NAV_RCL_ACT kumanda (RC), NAV_DLL_ACT veri bağı kaybı içindir.', 'NAV_RCL_ACT is for RC loss, NAV_DLL_ACT for data-link loss.'),
    1: d('mc-roll-p-failsafe', 'Denetim kazancını failsafe parametresi sanıyor.', 'Thinks a control gain is a failsafe parameter.', 'MC_ROLL_P açı döngüsünün kazancıdır.', 'MC_ROLL_P is the angle-loop gain.'),
  }),
  tag(24, 3, ['u24.test-piramidi'], {
    1: d('piramit-ucus-cok', 'En çok gerçek uçuş testi gerektiğini sanıyor.', 'Thinks most tests should be real flights.', 'Gerçek uçuş en pahalı ve risklidir; tabanda birim testleri bulunur.', 'Real flight is costliest and riskiest; unit tests form the base.'),
    2: d('piramit-hil', 'Döngüde donanımı taban sanıyor.', 'Thinks hardware-in-the-loop is the base.', 'HIL birimden pahalıdır, piramidin ortasındadır.', 'HIL is costlier than unit tests and sits mid-pyramid.'),
  }),
  tag(24, 4, ['u24.failsafe-parametre'], {
    0: d('cit-pervane-korumasi', 'Çiti fiziksel pervane koruması sanıyor.', 'Thinks a fence is physical prop protection.', 'Sanal çit yazılımsal uçuş sınırıdır; aşılınca failsafe tetiklenir.', 'A geofence is a software flight limit that triggers a failsafe.'),
    2: d('cit-batarya', 'Çiti şarj sınırıyla karıştırıyor.', 'Confuses it with a charge limit.', 'GF_MAX_HOR_DIST / GF_MAX_VER_DIST mesafe sınırlarıdır.', 'GF_MAX_HOR_DIST / GF_MAX_VER_DIST are distance limits.'),
  }),
]
