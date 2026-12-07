// Robot kolu dersi quiz maddelerinin kazanım ve çeldirici etiketleri. Madde kimliği: 'robot-kolu.uNN.qK'. Şık indeksleri 0 tabanlıdır.
import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('robot-kolu')

export const ROBOT_KOLU_ITEM_TAGS: ItemTag[] = [
  // Ü1 eksenler, uzuvlar, çalışma alanı
  tag(1, 1, ['u01.serbestlik-derecesi'], {
    1: d('yalniz-konum', 'Yönelimin ayrıca serbestlik gerektirmediğini sanıyor.', 'Thinks orientation needs no extra degrees of freedom.', 'Konum üç (x, y, z) serbestlik ister; yönelim için üç daha gerekir, toplam 6.', 'Position needs three (x, y, z); orientation needs three more, total 6.'),
    2: d('dort-boyutlu-uzay', 'Eklem sayısını uzayın boyutundan türetiyor.', 'Derives joint count from the dimension of space.', 'Uzay üç boyutludur; ama konum (3) ve yönelim (3) birlikte 6 serbestlik eder.', 'Space is 3D, but pose = position (3) + orientation (3) = 6 degrees of freedom.'),
    3: d('eksen-basina-iki', 'Her eksen için iki eklem gerektiğini sanıyor.', 'Thinks each axis needs two joints.', 'Her serbestlik derecesi bir eklemle sağlanır; 6 serbestlik için 6 eklem yeter, 12 değil.', 'Each degree of freedom takes one joint; 6 DOF needs 6 joints, not 12.'),
  }),
  tag(1, 2, ['u01.bilek-merkezi-tcp'], {
    0: d('flans-yuzeyi', 'Bilek merkezini flanşın yüzeyi sanıyor.', 'Takes the wrist center for the flange face.', 'Bilek merkezi q4, q5 ve q6 eksenlerinin kesiştiği noktadır; flanş yüzeyi değildir.', 'The wrist center is where the q4, q5 and q6 axes intersect, not the flange face.'),
    1: d('taban-noktasi', 'Bilek merkezini tabanın orta noktası sanıyor.', 'Takes the wrist center for the base midpoint.', 'Taban ilk eklem tarafındadır; bilek merkezi kolun ucundaki üç eksenin kesişimidir.', 'The base is at the first joint; the wrist center is the intersection of the three wrist axes at the arm end.'),
    3: d('parmak-ucu', 'Bilek merkezini tutucunun parmak ucu sanıyor.', 'Takes the wrist center for the fingertip.', 'Parmak ucu/TCP araç ekseni boyunca 0,22 m ileridedir; bilek merkezi eksenlerin kesişimidir.', 'The TCP lies 0.22 m further along the tool axis; the wrist center is the axis intersection.'),
  }),
  tag(1, 3, ['u01.yatay-erisim'], {
    0: d('erisim-yaridan-az', 'Erişimi uzuv uzunluğunun kabaca yarısı sanıyor.', 'Thinks reach is roughly half the link length.', 'r = √(0,9² − (0,03+0,22−0,4)²) ≈ 0,887 m; 0,45 m bunun çok altındadır.', 'r = √(0.9² − (0.03+0.22−0.4)²) ≈ 0.887 m; 0.45 m is far below that.'),
    2: d('erisim-uzuv-toplami', 'Yüksekliği hesaba katmadan büyük bir değeri erişim sanıyor.', 'Picks a large value as reach, ignoring height.', 'Bilek merkezi omuzdan en çok 0,9 m uzakta olabilir; 1,2 m bu sınırı aşar.', 'The wrist center can be at most 0.9 m from the shoulder; 1.2 m exceeds that.'),
    3: d('erisim-yukseklik-isareti', 'Yükseklik farkını yanlış işaretle ekleyip erişimi büyütüyor.', 'Adds the height offset with the wrong sign, inflating reach.', 'Erişim 0,9 m yarıçaplı küreyle sınırlıdır; 1,12 m yatay erişim bilek merkezini bu küreden dışarı iter.', 'Reach is bounded by a 0.9 m sphere; 1.12 m horizontal would push the wrist center outside it.'),
  }),
  tag(1, 4, ['u01.bilek-merkezi-tcp'], {
    0: d('tcp-sicaklik', 'TCP\'yi bir sensör ya da durum göstergesi sanıyor.', 'Takes the TCP for a sensor or status indicator.', 'TCP sıcaklık göstermez; programdaki hedef konumların bağlandığı noktadır.', 'The TCP shows no temperature; it is the point target positions refer to.'),
    1: d('tcp-taban-donusu', 'TCP\'yi taban dönüşünü ölçen nokta sanıyor.', 'Thinks the TCP measures base rotation.', 'Taban dönüşü q1 eklem açısıdır; TCP araç ucuna bağlı bir referans noktasıdır.', 'Base rotation is the joint angle q1; the TCP is a reference point at the tool tip.'),
    2: d('tcp-eklem-siniri', 'TCP\'nin eklem sınırlarını belirlediğini sanıyor.', 'Thinks the TCP sets joint limits.', 'Eklem sınırları kol tanımındadır; TCP araca göre değişir ve hedefin eklem açılarını etkiler.', 'Joint limits belong to the arm definition; the TCP changes with the tool and shifts the joint solution.'),
  }),
  // Ü2 ileri kinematik
  tag(2, 1, ['u02.sifir-durusu'], {
    0: d('sifir-yatay', 'Sıfır duruşunda kolun yatay uzandığını sanıyor.', 'Thinks the arm extends horizontally at zero pose.', 'Sıfır duruşunda kol dikey yukarıdır: konum (0; 0; 1,52), yatay bileşen yok.', 'At zero pose the arm is vertical: position (0; 0; 1.52), no horizontal part.'),
    2: d('sifir-karisik-durus', 'Sıfır duruşunu bükülü bir duruşla karıştırıyor.', 'Confuses the zero pose with a bent pose.', 'Eklemler 0 iken uzuvlar tek doğruda dikey durur; x = 0 olur.', 'With all joints 0 the links stand in one vertical line; x = 0.'),
    3: d('sifir-yalniz-taban', 'Yalnız taban yüksekliğini hesaba katıyor.', 'Counts only the base height.', 'Yükseklik 0,4 + 0,45 + 0,45 + 0,22 = 1,52 m; yalnız 0,4 m değildir.', 'Height is 0.4 + 0.45 + 0.45 + 0.22 = 1.52 m, not just 0.4 m.'),
  }),
  tag(2, 2, ['u02.donus-zinciri'], {
    0: d('matris-degismeli', 'Matris çarpımını değişmeli sanıyor.', 'Thinks matrix multiplication is commutative.', 'Dönüşler değişmeli değildir; sırayı değiştirmek farklı bir duruş verir.', 'Rotations do not commute; changing the order gives a different pose.'),
    1: d('sira-hiz-icin', 'Çarpım sırasının yalnız hızı etkilediğini sanıyor.', 'Thinks multiplication order only affects speed.', 'Sıra sonucu değiştirir; her eklem kendinden öncekilerin çerçevesinde döner.', 'Order changes the result; each joint rotates in the frame of those before it.'),
    2: d('bilgisayar-okuma-sirasi', 'Sırayı yazılımın okuma yönüne bağlıyor.', 'Attributes the order to how software reads.', 'Sıranın nedeni matematikseldir: çerçeveler zincir hâlinde birbirine bağlıdır.', 'The reason is mathematical: frames are chained one after another.'),
  }),
  tag(2, 3, ['u02.bilek-yonelimi'], {
    0: d('q6-kilitli', 'Eklemin arka planda kilitlendiğini sanıyor.', 'Thinks the joint is locked in the background.', 'q6 serbesttir ve aracı kendi ekseni etrafında döndürür; yalnız konumu değiştirmez.', 'q6 is free and spins the tool about its own axis; it just does not move the position.'),
    2: d('tcp-tabanda', 'TCP\'nin her zaman tabanda tutulduğunu sanıyor.', 'Thinks the TCP is always held at the base.', 'TCP araç ucundadır; q6 değişince konumu sabit kalır çünkü araç ekseni üzerindedir.', 'The TCP is at the tool tip; it stays put under q6 because it lies on the tool axis.'),
    3: d('yazilim-yok-sayar', 'Yazılımın q6\'yı yok saydığını sanıyor.', 'Thinks software ignores q6.', 'q6 yönelimi (R6\'yı) değiştirir; yalnız TCP konumuna etkisi yoktur.', 'q6 does change orientation (R6); it just has no effect on TCP position.'),
  }),
  tag(2, 4, ['u02.bilek-yonelimi'], {
    0: d('q1-asagi-bakma', 'Taban dönüşünün tutucunun eğimini belirlediğini sanıyor.', 'Thinks base rotation sets gripper tilt.', 'q1 dikey eksen etrafında döner; eğimi q2 + q3 + q5 toplamı belirler.', 'q1 turns about the vertical; tilt comes from q2 + q3 + q5.'),
    1: d('q4-q6-sifir', 'q4 ve q6 sıfırlığının tek başına aşağı baktırdığını sanıyor.', 'Thinks q4 = q6 = 0 alone points the tool down.', 'q4 = q6 = 0 yalnız formülü sadeleştirir; araç ekseni θ = q2 + q3 + q5 = 180° ile −Z olur.', 'q4 = q6 = 0 only simplifies the formula; θ = q2 + q3 + q5 = 180° gives −Z.'),
    3: d('hep-asagi', 'Tutucunun duruştan bağımsız her zaman aşağı baktığını sanıyor.', 'Thinks the gripper always points down.', 'Yön eklem açılarına bağlıdır; sıfır duruşunda araç yukarı bakar.', 'Direction depends on the joint angles; at the zero pose the tool points up.'),
  }),
  // Ü3 ters kinematik
  tag(3, 1, ['u03.konum-yonelim-ayrimi'], {
    0: d('motor-gucu', 'Bilek yapısının motor gücünü etkilediğini sanıyor.', 'Thinks the wrist design affects motor power.', 'Fark güçte değil geometridedir: eksenler kesiştiği için problem ikiye ayrılır.', 'The difference is geometry, not power: axes intersect so the problem splits in two.'),
    2: d('sonsuz-cozum', 'Küresel bileğin sonsuz çözüm ürettiğini sanıyor.', 'Thinks a spherical wrist yields infinite solutions.', 'Genel duruş için çözüm sayısı sonludur (en çok 8); yalnız tekillikte sonsuz çözüm olur.', 'A generic pose has a finite count (at most 8); only singularities give infinitely many.'),
    3: d('sinirlari-kaldirma', 'Bileğin eklem sınırlarını ortadan kaldırdığını sanıyor.', 'Thinks the wrist removes joint limits.', 'Eklem sınırları aynen geçerlidir; küresel bilek yalnız çözümü kolaylaştırır.', 'Joint limits still apply; the spherical wrist merely simplifies the solution.'),
  }),
  tag(3, 2, ['u03.erisim-siniri'], {
    0: d('cos-dirsek-ters', 'Aralık dışı değeri dirsek yönü seçimi sanıyor.', 'Reads an out-of-range value as an elbow-direction choice.', 'Dirsek yönü ± işaretiyle seçilir; cos q3 > 1 gerçek bir açıya karşılık gelmez, hedef erişim dışıdır.', 'Elbow direction is a ± choice; cos q3 > 1 matches no real angle, so the target is out of reach.'),
    2: d('cos-tekillik', 'Erişim dışı durumu tekillikle karıştırıyor.', 'Confuses unreachable targets with singularities.', 'Tekillik q5 ≈ 0 gibi durumlarda oluşur; cos q3 > 1 ise uzuvların yetmediğini gösterir.', 'Singularities occur at cases like q5 ≈ 0; cos q3 > 1 means the links cannot reach.'),
    3: d('cos-bilek-cevir', 'Çözümü bileği ters çevirerek bulabileceğini sanıyor.', 'Thinks flipping the wrist fixes it.', 'Bilek çevirmek yönelimi etkiler; bilek merkezinin uzaklığını değiştirmez.', 'Flipping the wrist changes orientation, not the wrist center distance.'),
  }),
  tag(3, 3, ['u03.coklu-cozum'], {
    0: d('yalniz-dirsek', 'Çoklu çözümü yalnız dirsek seçimine bağlıyor.', 'Attributes multiple solutions to the elbow only.', 'Omuz önde/arkada, dirsek yukarı/aşağı ve bilek normal/ters: 2 × 2 × 2 = 8.', 'Shoulder front/back, elbow up/down, wrist normal/flipped: 2 × 2 × 2 = 8.'),
    1: d('omuz-dirsek-dort', 'Bileğin çözüm çoğaltmadığını sanıyor.', 'Thinks the wrist adds no solutions.', 'Bilek normal ya da ters olabilir; çarpana 2 daha eklenir: 4 değil 8.', 'The wrist can be normal or flipped, adding a factor of 2: 8, not 4.'),
    3: d('her-eklem-iki', 'Her eklem için bağımsız iki seçenek olduğunu sanıyor.', 'Thinks each joint has two independent options.', 'İkili seçim yalnız üç yerde vardır (omuz, dirsek, bilek): 2³ = 8, 16 değil.', 'Binary choices occur in three places only (shoulder, elbow, wrist): 2³ = 8, not 16.'),
  }),
  tag(3, 4, ['u03.bilek-tekilligi'], {
    1: d('tekillik-tutucu-acilir', 'Tekilliğin tutucu durumuyla ilgili olduğunu sanıyor.', 'Thinks the singularity concerns the gripper state.', 'Tekillik geometriktir: q4 ve q6 aynı ekseni döndürür, tutucuyla ilgisi yoktur.', 'The singularity is geometric: q4 and q6 spin the same axis; the gripper is unrelated.'),
    2: d('tekillik-cozum-ikiye', 'Tekillikte çözüm sayısının yalnız ikiye katlandığını sanıyor.', 'Thinks solutions merely double at a singularity.', 'Tekillikte yalnız q4 + q6 belirlidir; çözüm sayısı ikiye katlanmaz, q4 ayrı belirlenemez ve kod q4\'ü önceki değerden alır.', 'Only q4 + q6 is determined; the count does not simply double, q4 cannot be fixed alone and the code keeps the previous q4.'),
    3: d('tekillik-kol-durur', 'Tekillikte kolun durması gerektiğini sanıyor.', 'Thinks the arm must stop at a singularity.', 'Kol durmaz; yalnız q4 ayrı belirlenemez ve q4 + q6 toplamı korunur.', 'The arm does not stop; only q4 cannot be set alone and the sum q4 + q6 is preserved.'),
  }),
  // Ü4 PTP ve LIN
  tag(4, 1, ['u04.ptp-egri-iz'], {
    0: d('ptp-motor-duzgun-degil', 'Eğriliği motor kusuruna bağlıyor.', 'Blames curvature on motor imperfection.', 'Eğrilik geometriktir: açılar doğrusal değişir, TCP konumu açıların doğrusal olmayan işlevidir.', 'Curvature is geometric: angles change linearly but TCP position is a nonlinear function of them.'),
    1: d('ptp-hiz-siniri', 'Eğriliği hız sınırından kaynaklı sanıyor.', 'Attributes the curve to the speed limit.', 'Hız ne kadar düşük olsa da iz aynı eğri kalır; neden ileri kinematiğin doğrusal olmamasıdır.', 'The path stays curved at any speed; the cause is nonlinear forward kinematics.'),
    3: d('ptp-yazilim-hatasi', 'Eğriyi yazılım hatası sanıyor.', 'Takes the curve for a software bug.', 'PTP tasarım gereği eklemleri doğrusal ilerletir ve TCP izi eğri olur.', 'By design PTP moves joints linearly, so the TCP path is curved.'),
  }),
  tag(4, 2, ['u04.yamuk-profil-suresi'], {
    0: d('sure-d-bolu-v', 'İvmelenme ve yavaşlama süresini hesaba katmıyor.', 'Ignores acceleration and deceleration time.', 'T = d/v + v/a = 2 + 0,25 = 2,25 s; yalnız d/v = 2 s eksik kalır.', 'T = d/v + v/a = 2 + 0.25 = 2.25 s; d/v = 2 s alone falls short.'),
    2: d('sure-fazla-ivme', 'İvme terini fazla büyük ekliyor.', 'Adds an oversized acceleration term.', 'v/a = 1/4 = 0,25 s eklenir; toplam 2,25 s, 3 s değil.', 'v/a = 1/4 = 0.25 s is added; total 2.25 s, not 3 s.'),
    3: d('sure-kisaltma', 'Süreyi d/v değerinden de kısa sanıyor.', 'Thinks the time is shorter than d/v.', 'd ≥ v²/a olduğundan tam hıza ulaşılır; süre d/v = 2 s\'den uzundur, 1,5 s olamaz.', 'Since d ≥ v²/a full speed is reached; time exceeds d/v = 2 s, so 1.5 s is impossible.'),
  }),
  tag(4, 3, ['u04.lin-basarisizlik'], {
    0: d('lin-hiz-yuzde', 'LIN\'in yüksek hızda başarısız olduğunu sanıyor.', 'Thinks LIN fails at high speed percent.', 'Hız süreyi etkiler, uygulanabilirliği değil; başarısızlık çizgide çözüm olmamasından gelir.', 'Speed affects duration, not feasibility; failure comes from no solution along the line.'),
    1: d('lin-parca-tutma', 'Parça tutmanın LIN\'i bozduğunu sanıyor.', 'Thinks holding a part breaks LIN.', 'Parça tutmak ters kinematiği değiştirmez; sorun çizginin erişim dışına çıkmasıdır.', 'Holding a part does not change inverse kinematics; the issue is the line leaving the workspace.'),
    2: d('lin-yakin-hedef', 'Çok yakın hedefin LIN\'i başarısız kıldığını sanıyor.', 'Thinks a very close target makes LIN fail.', 'Kısa çizgi genellikle çözülür; başarısızlık erişim dışı ya da yapılandırma değişimiyle olur.', 'A short line normally solves; failure comes from being out of reach or a configuration change.'),
  }),
  tag(4, 4, ['u04.ptp-lin-secimi'], {
    1: d('ptp-her-zaman-iyi', 'PTP\'nin her durumda daha iyi olduğunu sanıyor.', 'Thinks PTP is always better.', 'PTP hızlıdır ama iz eğridir; dikey inişte yan sapma olmamalı, bu yüzden LIN seçilir.', 'PTP is quick but curves; a vertical descent must not drift sideways, so LIN is chosen.'),
    2: d('wait-hareket', 'wait komutunu hareket komutu sanıyor.', 'Takes wait for a motion command.', 'wait yalnız bekletir; kolu hareket ettirmez.', 'wait only pauses; it does not move the arm.'),
    3: d('speed-hareket', 'speed komutunu hareket komutu sanıyor.', 'Takes speed for a motion command.', 'speed hızı ayarlar; hareketin yolunu belirlemez.', 'speed sets speed; it does not define the motion path.'),
  }),
  // Ü5 tutucu
  tag(5, 1, ['u05.tutma-denetimi'], {
    0: d('bos-kapanma-hata', 'Yorumlayıcının boş kapanmada hata vereceğini sanıyor.', 'Thinks the interpreter errors on empty close.', 'Hata yoktur; holding() false döner ve denetim programa düşer.', 'There is no error; holding() returns false and checking is the program\'s job.'),
    1: d('bos-kapanma-durur', 'Kolun boş kapanınca durduğunu sanıyor.', 'Thinks the arm halts on empty close.', 'Kol çalışmaya devam eder; yalnız tutucu parçayı tutmaz.', 'The arm keeps running; the gripper simply holds nothing.'),
    3: d('bos-kapanma-parca-olusur', 'Bir parçanın otomatik oluştuğunu sanıyor.', 'Thinks a part appears automatically.', 'Parça oluşmaz; holding() false kalır.', 'No part appears; holding() stays false.'),
  }),
  tag(5, 2, ['u05.dikey-yaklasma-yukseklik'], {
    0: d('yukseklik-tek-parca', 'Üst üste dizilimde tek parça merkezini (30 mm) alıyor.', 'Uses a single part center (30 mm).', 'Üç parçada merkezler 30, 90, 150 mm; üstteki 150 mm\'dir.', 'For three parts the centers are 30, 90, 150 mm; the top one is 150 mm.'),
    1: d('yukseklik-ikinci-parca', 'Üçüncü yerine ikinci parçanın merkezini alıyor.', 'Takes the second part center instead of the third.', '90 mm ikinci parçanın merkezidir; üçüncü 150 mm\'dedir.', '90 mm is the second part\'s center; the third is at 150 mm.'),
    2: d('yukseklik-parca-toplam', 'Yanlış bir toplamı merkez yüksekliği sanıyor.', 'Mistakes a wrong sum for the center height.', '120 mm doğru değildir; merkez 30 + 2 × 60 = 150 mm\'dir.', '120 mm is incorrect; the center is 30 + 2 × 60 = 150 mm.'),
  }),
  tag(5, 3, ['u05.dikey-yaklasma-yukseklik'], {
    0: d('dikey-hiz', 'Dikey inişin hız için seçildiğini sanıyor.', 'Thinks vertical descent is chosen for speed.', 'Amaç hız değil; tutucunun yandan çarpıp parçayı itmesini önlemektir.', 'The aim is not speed; it is to stop the gripper hitting the part sideways and pushing it.'),
    2: d('dikey-eklem-siniri', 'Dikey inişi eklem sınırlarına bağlıyor.', 'Attributes vertical descent to joint limits.', 'Eklem sınırları gerekçe değildir; neden çarpmayı ve itmeyi önlemektir.', 'Joint limits are not the reason; the reason is avoiding collision and pushing.'),
    3: d('tutucu-yalniz-asagi', 'Tutucunun yalnız aşağı bakabildiğini sanıyor.', 'Thinks the gripper can only point down.', 'Tutucu 25° eğim sınırına kadar yönelebilir; dikey iniş bir yaklaşma stratejisidir.', 'The gripper can tilt up to its 25° limit; vertical descent is an approach strategy.'),
  }),
  tag(5, 4, ['u05.tutucu-modeli'], {
    0: d('tutucu-005-tutar', '0,05 m\'lik parçanın tutulamayacağını sanıyor.', 'Thinks a 0.05 m part cannot be gripped.', '0,05 m açıklık olan 0,08 m\'den küçüktür; tutulur.', '0.05 m is within the 0.08 m opening; it can be gripped.'),
    1: d('tutucu-006-tutar', '0,06 m\'lik parçanın tutulamayacağını sanıyor.', 'Thinks a 0.06 m part cannot be gripped.', '0,06 m açıklık sınırı 0,08 m\'nin altındadır; tutulur.', '0.06 m is below the 0.08 m opening; it can be gripped.'),
    3: d('tutucu-masadaki', 'Masadaki parçaların tutulamadığını sanıyor.', 'Thinks parts on the table cannot be gripped.', 'Masadaki parçalar tutulabilir; koşullar açıklık, yarıçap ve eğimdir.', 'Parts on the table can be gripped; the conditions are opening, radius and tilt.'),
  }),
  // Ü6 ArmScript I
  tag(6, 1, ['u06.hedef-bicimleri'], {
    0: d('joints-radyan', 'Açıların radyan girildiğini sanıyor.', 'Thinks angles are given in radians.', 'joints() derece alır; içeride radyana çevrilir.', 'joints() takes degrees; it converts to radians internally.'),
    2: d('joints-metre', 'Eklem hedefini konum (metre) sanıyor.', 'Takes a joint target for a position in meters.', 'Eklem hedefi açıdır; metre pose() konumlarında kullanılır.', 'A joint target is an angle; meters apply to pose() positions.'),
    3: d('joints-yuzde', 'Açıları yüzde sanıyor.', 'Thinks the values are percentages.', 'Yüzde hız için kullanılır; joints() derece alır.', 'Percent is for speed; joints() takes degrees.'),
  }),
  tag(6, 2, ['u06.hedef-bicimleri'], {
    0: d('pose-yatay', 'pose() ile tutucunun yatay yöneldiğini sanıyor.', 'Thinks pose() gives a horizontal gripper.', 'pose() her zaman aşağı bakan bir tutucu tanımlar.', 'pose() always defines a downward-facing gripper.'),
    1: d('pose-yukari', 'Tutucunun yukarı baktığını sanıyor.', 'Thinks the gripper points up.', 'Araç ekseni −Z yönündedir; yani aşağı.', 'The tool axis is along −Z, i.e. down.'),
    3: d('pose-rastgele', 'Yönelimin belirsiz olduğunu sanıyor.', 'Thinks the orientation is undefined.', 'Yönelim belirlidir: aşağı bakar, dördüncü sayı yaw\'dır.', 'The orientation is defined: down, with the fourth number as yaw.'),
  }),
  tag(6, 3, ['u06.degisken-tanimi'], {
    1: d('otomatik-tanim', 'Atamanın değişkeni kendiliğinden tanımladığını sanıyor.', 'Thinks assignment defines the variable automatically.', 'Atama yalnız tanımlı değişkene yapılır; "x tanımlı değil" hatası verilir.', 'Assignment works only on a declared variable; an "x is not defined" error results.'),
    2: d('sessiz-durma', 'Hatanın sessiz kalacağını sanıyor.', 'Thinks the failure is silent.', 'Hata satır numarasıyla bildirilir.', 'The error is reported with a line number.'),
    3: d('x-sifir-olur', 'Tanımsız değişkenin sıfır sayıldığını sanıyor.', 'Thinks an undefined variable counts as zero.', 'Varsayılan sıfır yoktur; atama hata verir.', 'There is no zero default; assignment raises an error.'),
  }),
  tag(6, 4, ['u06.kosul-turu'], {
    0: d('while-sonsuz-dongu', 'Hatanın sonsuz döngüden geldiğini sanıyor.', 'Thinks the error comes from an infinite loop.', 'Sorun döngünün sonsuzluğu değil; koşulun sayı olmasıdır (tür hatası).', 'The issue is not infinity but that the condition is a number (a type error).'),
    1: d('while-yasak', 'while\'ın yasak olduğunu sanıyor.', 'Thinks while is forbidden.', 'while kullanılabilir; koşulu doğru/yanlış olmalıdır.', 'while is allowed; its condition must be true/false.'),
    2: d('sayi-yeter', 'Sayının koşul olarak yeterli olduğunu sanıyor.', 'Thinks a number suffices as a condition.', 'Sayı sessizce doğru sayılmaz; tür hatası verilir.', 'A number is not silently truthy; a type error is raised.'),
  }),
  // Ü7 ArmScript II
  tag(7, 1, ['u07.yerel-kapsam'], {
    0: d('var-global', 'var ile tanımlananın her yerde göründüğünü sanıyor.', 'Thinks a var is visible everywhere.', 'Yordam içindeki var yereldir; yordam bitince yok olur.', 'A var inside a procedure is local and disappears when it ends.'),
    2: d('var-sonraki-yordam', 'Değişkenin sonraki yordamlara taşındığını sanıyor.', 'Thinks the variable carries into later procedures.', 'Yerel değişken başka yordamlarda görünmez.', 'A local variable is not visible in other procedures.'),
    3: d('var-hic-gorunmez', 'Yordam içinde bile kullanılamayacağını sanıyor.', 'Thinks it cannot be used even inside.', 'Yordamın içinde görünür; yalnız dışına taşmaz.', 'It is visible inside the procedure; it only does not leak outside.'),
  }),
  tag(7, 2, ['u07.sensor-okuma'], {
    1: d('item-x-x-ekseni-degeri', 'item_x\'i x ekseninin ikinci değeri sanıyor.', 'Reads item_x as the second value of the x axis.', 'Parametre parça numarasıdır; item_x(2) ikinci parçanın x konumudur.', 'The argument is a part number; item_x(2) is the second part\'s x.'),
    2: d('item-x-eklem', 'Parça numarasını eklem numarası sanıyor.', 'Mistakes a part number for a joint number.', 'item_x parçaları okur, eklemleri değil.', 'item_x reads parts, not joints.'),
    3: d('item-x-uzaklik', 'item_x\'in iki parça arası uzaklık verdiğini sanıyor.', 'Thinks item_x gives the distance between parts.', 'Tek bir parçanın x konumunu verir; uzaklık değil.', 'It returns one part\'s x position, not a distance.'),
  }),
  tag(7, 3, ['u07.yalitim-adim-siniri'], {
    0: d('sunucu-yavas', 'Gerekçeyi sunucunun yavaşlığı sanıyor.', 'Thinks the reason is slow servers.', 'Neden başarım değil, güvenliktir: yabancı kod sunucuda risktir.', 'The reason is security, not performance: foreign code on a server is risky.'),
    1: d('tarayici-hizli', 'Gerekçeyi tarayıcının hızlı olması sanıyor.', 'Thinks the browser is faster.', 'Tarayıcıda çalışmanın nedeni hız değil, riski kullanıcı sekmesine hapsetmektir.', 'Running in the browser is for isolating risk in the user\'s tab, not for speed.'),
    2: d('javascript-yasak', 'JavaScript\'in yasak olduğunu sanıyor.', 'Thinks JavaScript is banned.', 'Sorun JavaScript değil; kullanıcı kodunun sunucuda çalıştırılmasıdır.', 'The issue is not JavaScript but running user code on the server.'),
  }),
  tag(7, 4, ['u07.yalitim-adim-siniri'], {
    0: d('adim-hiz-siniri', 'Sınırın çalışmayı yavaşlatmak için olduğunu sanıyor.', 'Thinks the limit slows execution on purpose.', 'Amaç sonsuz döngünün 20000 adımda hata ile kesilmesidir.', 'Its aim is to stop an infinite loop with an error after 20000 steps.'),
    1: d('adim-hata-mesaji', 'Sınırın hata mesajını kısaltmak için olduğunu sanıyor.', 'Thinks it keeps the error message short.', 'Hata iletisiyle ilgisi yok; tarayıcının kilitlenmesini önler.', 'It is unrelated to message length; it prevents the browser from freezing.'),
    3: d('adim-parca-sayisi', 'Sınırın parça sayısını kısıtladığını sanıyor.', 'Thinks it limits the number of parts.', 'Sınır yürütülen adım sayısıdır, parça sayısı değil.', 'It limits executed steps, not the part count.'),
  }),
  // Ü8 çarpışmasız yörünge
  tag(8, 1, ['u08.kapsul-modeli'], {
    1: d('kure-agi', 'Uzuvların küre ağı olduğunu sanıyor.', 'Thinks links are sphere meshes.', 'Uzuv bir doğru parçası artı yarıçaptır; yani kapsül.', 'A link is a segment plus a radius: a capsule.'),
    2: d('ucgen-agi', 'Uzuvların üçgen ağı olduğunu sanıyor.', 'Thinks links are triangle meshes.', 'Ders modeli basittir: uzuv kapsül, engel kutudur.', 'The course model is simple: link = capsule, obstacle = box.'),
    3: d('tek-nokta', 'Uzuvları tek noktayla temsil ettiğini sanıyor.', 'Thinks a link is a single point.', 'Nokta kalınlık taşımaz; kapsül doğru parçası ve yarıçap içerir.', 'A point has no thickness; a capsule has a segment and a radius.'),
  }),
  tag(8, 2, ['u08.yol-boyu-carpisma'], {
    0: d('ptp-motor-hatasi', 'Çarpışmayı motor hatası sanıyor.', 'Blames a motor fault.', 'Neden geometridir: eklem uzayındaki doğru yol yasak bölgeden geçebilir.', 'The cause is geometry: the straight joint-space path can cross a forbidden region.'),
    1: d('ptp-hiz-carpisma', 'Çarpışmayı yüksek hıza bağlıyor.', 'Blames high speed.', 'Hız düşük de olsa yol aynıdır; denetim yolun her noktasında yapılmalıdır.', 'The path is the same at low speed; checking must cover every point on it.'),
    2: d('ptp-tutucu-acik', 'Tutucunun açık olmasını neden sanıyor.', 'Blames the open gripper.', 'Tutucu durumu yolu değiştirmez; yol yasak bölgeden geçer.', 'Gripper state does not change the path; the path crosses a forbidden region.'),
  }),
  tag(8, 3, ['u08.rrt-connect'], {
    0: d('rrt-bellek', 'İki ağacın bellek harcamak için olduğunu sanıyor.', 'Thinks two trees are for using more memory.', 'Amaç hız: iki ağaç ortada buluşarak genellikle daha çabuk yol bulur.', 'The aim is speed: two trees meeting in the middle usually find a path sooner.'),
    1: d('rrt-iki-robot', 'İki ağacın iki robot için olduğunu sanıyor.', 'Thinks the trees are for two robots.', 'İki ağaç aynı robotun başlangıç ve hedef tarafıdır.', 'Both trees belong to one robot: one from the start, one from the goal.'),
    3: d('rrt-engel-iki-kez', 'Engellerin iki kez sayıldığını sanıyor.', 'Thinks obstacles are counted twice.', 'Engeller bir kez denetlenir; ağaçlar arama süresini kısaltır.', 'Obstacles are checked once; the trees shorten the search.'),
  }),
  tag(8, 4, ['u08.plan-basarisizligi'], {
    0: d('plan-kol-bozuk', 'İletiyi donanım arızası sanıyor.', 'Reads it as a hardware fault.', 'İleti kolun bozulduğunu değil, bütçe içinde yol bulunamadığını söyler.', 'It does not mean the arm is broken; it means no path was found within budget.'),
    1: d('plan-duvar-kesin', 'Yolun kesin olarak olmadığını sanıyor.', 'Thinks it proves no path exists.', 'RRT olasılıksal tamdır; bütçe artınca ya da tohum değişince yol bulunabilir.', 'RRT is probabilistically complete; more budget or another seed may find a path.'),
    2: d('plan-erisilemez', 'İletiyi hedefin erişilemediği sanıyor.', 'Reads it as the target being unreachable.', 'Hedef erişilebilir de olsa planlayıcı bütçeyi doldurup başarısız olabilir.', 'Even if reachable, the planner can run out of budget and fail.'),
  }),
  // Ü9 hücre güvenliği
  tag(9, 1, ['u09.hiz-mesafe-izleme'], {
    0: d('hiz-tam', 'İnsan yakınken hızın değişmediğini sanıyor.', 'Thinks speed is unchanged near a human.', '0,6 m yavaşlama bölgesindedir (0,4 < d ≤ 0,8); ölçek 0,25.', '0.6 m is in the slow zone (0.4 < d ≤ 0.8); scale 0.25.'),
    1: d('hiz-yarim', 'Yavaşlama ölçeğini yanlış (0,5) alıyor.', 'Uses the wrong slow-down scale (0.5).', 'Bu bölgenin ölçeği 0,25\'tir; 0,5 değil.', 'This zone\'s scale is 0.25, not 0.5.'),
    2: d('hiz-durdur', '0,6 m\'de durulması gerektiğini sanıyor.', 'Thinks it must stop at 0.6 m.', 'Durdurma eşiği 0,4 m\'dir; 0,6 m\'de durmaz, 0,25 ölçekle yavaşlar.', 'The stop threshold is 0.4 m; at 0.6 m it slows to 0.25, not stops.'),
  }),
  tag(9, 2, ['u09.hiz-mesafe-izleme'], {
    0: d('yakin-normal', 'İnsan çok yakınken normal çalışılabileceğini sanıyor.', 'Thinks normal operation is fine near a human.', '0,3 m durdurma eşiği olan 0,4 m\'nin altındadır; ölçek 0.', '0.3 m is below the 0.4 m stop threshold; scale 0.'),
    1: d('yakin-yavaslar', 'Eşik altında yalnız yavaşlama olduğunu sanıyor.', 'Thinks only slowing applies below the threshold.', 'Yavaşlama 0,4–0,8 m aralığındadır; 0,3 m\'de kol durur.', 'Slowing applies between 0.4 and 0.8 m; at 0.3 m the arm stops.'),
    3: d('yakin-tutucu-acilir', 'Tutucunun açılacağını sanıyor.', 'Thinks the gripper opens.', 'Kural hız ölçeğini sıfırlar; tutucuyla ilgisi yoktur.', 'The rule sets speed scale to 0; it is unrelated to the gripper.'),
  }),
  tag(9, 3, ['u09.mandalli-acil-durdurma'], {
    1: d('mandal-hiz', 'Mandallı olmanın daha hızlı olduğunu sanıyor.', 'Thinks latching is for speed.', 'Neden hız değil, güvenlik: bırakmak kolu yeniden başlatmamalıdır.', 'The reason is safety, not speed: releasing must not restart the arm.'),
    2: d('mandal-pil', 'Mandalın pil tasarrufu için olduğunu sanıyor.', 'Thinks latching saves battery.', 'Pille ilgisi yoktur; amaç istemsiz yeniden başlamayı önlemektir.', 'It has nothing to do with battery; it prevents unintended restart.'),
    3: d('mandal-yazilim-kolayligi', 'Mandalın yalnız yazılım kolaylığı olduğunu sanıyor.', 'Thinks latching is just software convenience.', 'Güvenlik gerekçesi vardır: sıfırlama bilinçli yapılmalıdır.', 'It has a safety rationale: the reset must be deliberate.'),
  }),
  tag(9, 4, ['u09.model-siniri'], {
    0: d('yazilim-yavas', 'Gerekçeyi yazılımın yavaşlığı sanıyor.', 'Thinks software is just slow.', 'Mesele hız değil bağımsızlıktır: uygulama hatası güvenliği de çökertmemeli.', 'It is about independence, not speed: an app bug must not take safety down too.'),
    1: d('kod-yasak', 'Kodun yasak olduğunu sanıyor.', 'Thinks code is forbidden.', 'Kod yasak değildir; güvenlik işlevi ayrıca onaylı donanımda olmalıdır.', 'Code is not forbidden; the safety function must also live in certified hardware.'),
    2: d('tarayici-guvenlik', 'Gerekçeyi tarayıcıda çalışmak sanıyor.', 'Blames running in the browser.', 'Gerçek hücrede de uygulama yazılımı tek başına yetmez; bağımsız onaylı donanım gerekir.', 'Even in a real cell, application software alone is not enough; independent certified hardware is needed.'),
  }),
  // Ü10 bitirme
  tag(10, 1, ['u10.plan-ve-lin-kullanimi'], {
    0: d('plan-her-zaman-hizli', 'plan\'ın her zaman daha hızlı olduğunu sanıyor.', 'Thinks plan is always faster.', 'plan hız için değil, duvarlı hücrede çarpışmasız yol için kullanılır.', 'plan is for a collision-free path around walls, not for speed.'),
    2: d('plan-tutucu', 'plan\'ın tutucuyu kapattığını sanıyor.', 'Thinks plan closes the gripper.', 'Tutucuyu close komutu kapatır; plan hareket yolu üretir.', 'close shuts the gripper; plan produces a motion path.'),
    3: d('plan-hiz-yuzde', 'plan\'ın hız yüzdesini ayarladığını sanıyor.', 'Thinks plan sets the speed percentage.', 'Hızı speed ayarlar; plan yol bulur.', 'speed sets speed; plan finds a path.'),
  }),
  tag(10, 2, ['u10.plan-ve-lin-kullanimi'], {
    0: d('dikey-ptp', 'Dikey harekette ptp\'nin yeterli olduğunu sanıyor.', 'Thinks ptp suffices for vertical moves.', 'PTP izi eğridir ve yana sapabilir; dikey çizgi için lin gerekir.', 'PTP curves and may drift sideways; vertical lines need lin.'),
    1: d('dikey-plan', 'Dikey inişte plan\'ın seçileceğini sanıyor.', 'Thinks plan is chosen for vertical descent.', 'plan serbest uçuş içindir; kısa dikey çizgide lin yan sapmayı önler.', 'plan is for free flight; on a short vertical line lin prevents sideways drift.'),
    3: d('dikey-wait', 'wait\'i hareket komutu sanıyor.', 'Takes wait for a motion command.', 'wait yalnız bekletir.', 'wait only pauses.'),
  }),
  tag(10, 3, ['u10.sayisal-dogrulama'], {
    1: d('sayi-bir-parca', 'Yalnız bir parçanın taşındığını sanıyor.', 'Thinks only one part is moved.', 'Üç parça taşınır; 3 × 2 = 6 plan komutu vardır.', 'Three parts are moved; 3 × 2 = 6 plan commands.'),
    2: d('sayi-dusurme', 'Başarılı bir programda düşürme olabileceğini sanıyor.', 'Thinks a good run may drop parts.', 'Beklenen düşürme sayısı 0\'dır, 12 değil.', 'The expected drop count is 0, not 12.'),
    3: d('sayi-sifir', 'Hiç parça taşınmadığını sanıyor.', 'Thinks no parts are moved.', 'Program çalışınca 3 parça taşınır; 0 parça başarısız çalışmadır.', 'A working program moves 3 parts; 0 parts means failure.'),
  }),
  tag(10, 4, ['u10.rapor-sinirlari'], {
    0: d('rapor-yalniz-basari', 'Yalnızca olumlu sonucun yazılması gerektiğini sanıyor.', 'Thinks only successes belong in the report.', 'Dürüst rapor sınırları da söyler: çarpışma yaklaşıktır, güvenlik öğretim modelidir.', 'An honest report states limits too: collisions are approximate, safety is a teaching model.'),
    1: d('rapor-uzunluk', 'Program uzunluğunun zorunlu olduğunu sanıyor.', 'Thinks program length is mandatory.', 'Uzunluk değerlendirmeye bir şey katmaz; modelin sınırları zorunludur.', 'Length adds nothing; the model\'s limits are mandatory.'),
    2: d('rapor-renkler', 'Kullanılan renklerin önemli olduğunu sanıyor.', 'Thinks the colors used matter.', 'Renkler teknik sonuç değildir; sınırlar belirtilmelidir.', 'Colors are not a technical result; limits must be stated.'),
  }),
]
