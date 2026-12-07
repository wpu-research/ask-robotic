import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('pytorch')

export const PYTORCH_ITEM_TAGS: ItemTag[] = [
  // Ü1 tensörler
  tag(1, 1, ['u01.yayinlama-sekil'], {
    0: d('yayin-hata-sanma', 'Şekiller farklı olduğu için işlemin hata vereceğini sanıyor.', 'Thinks different shapes always raise an error.', 'Boyutlar sağdan hizalanınca 4-4, 1-3 (1 yayınlanır) ve 5-yok uyumludur; hata çıkmaz.', 'Aligned from the right, 4-4, 1-3 (1 broadcasts) and 5-none are compatible; no error.'),
    2: d('yayin-ilk-sekil', 'Sonucun ilk tensörün şeklini koruduğunu sanıyor.', 'Thinks the result keeps the first tensor shape.', 'Ortadaki 1 boyutu 3’e yayınlanır; sonuç (5, 3, 4) olur, (5, 1, 4) değil.', 'The middle 1 broadcasts to 3, so the result is (5, 3, 4), not (5, 1, 4).'),
    3: d('yayin-boyut-birlestirme', 'Yayınlamanın boyutları birleştirip düzleştirdiğini sanıyor.', 'Thinks broadcasting merges and flattens dimensions.', 'Yayınlama boyut sayısını korur, birleştirmez; sonuç (5, 3, 4) olur, (15, 4) değil.', 'Broadcasting does not merge dimensions; the result is (5, 3, 4), not (15, 4).'),
  }),
  tag(1, 2, ['u01.matmul-sekil'], {
    1: d('matmul-ic-boyut-kalir', 'İç boyutun sonuçta kaldığını sanıyor.', 'Thinks the inner dimension stays in the result.', 'İç boyut (100) toplanıp yok olur; dış boyutlar (32, 10) kalır.', 'The inner dimension (100) is summed away; the outer ones (32, 10) remain.'),
    2: d('matmul-ters-sira', 'Dış boyutların sırasını ters yazıyor.', 'Writes the outer dimensions in reverse order.', 'Satırlar soldaki, sütunlar sağdaki matristen gelir: (32, 10), (10, 32) değil.', 'Rows come from the left operand, columns from the right: (32, 10), not (10, 32).'),
    3: d('matmul-hata-sanma', 'Şekiller farklı diye işlemin hata vereceğini sanıyor.', 'Thinks differing shapes raise an error.', 'Şart yalnız iç boyutların eşit olmasıdır; 100 = 100 olduğu için işlem geçerlidir.', 'The only rule is equal inner dimensions; 100 = 100, so the product is valid.'),
  }),
  tag(1, 3, ['u01.view-bitisik'], {
    0: d('view-eksi-bir-gecersiz', '-1 değerinin view için geçersiz olduğunu sanıyor.', 'Thinks -1 is invalid for view.', '-1, o boyutun otomatik çıkarılması demektir ve geçerlidir; sorun devrik tensörün bitişik olmamasıdır.', '-1 means infer that dimension and is valid; the issue is the transposed tensor not being contiguous.'),
    2: d('view-eleman-sayisi', 'view(-1) ile eleman sayısının değiştiğini sanıyor.', 'Thinks view(-1) changes the element count.', 'view(-1) eleman sayısını korur (düzleştirir); hata stride uyumsuzluğundan gelir.', 'view(-1) preserves the element count (flattens); the error comes from stride incompatibility.'),
    3: d('view-gpu-gerek', 'Hatanın cihazla ilgili olduğunu sanıyor.', 'Thinks the error relates to the device.', 'view CPU’da da çalışır; bitişik olmayan bellekte hata verir, cihazdan bağımsızdır.', 'view works on CPU too; it fails on non-contiguous memory regardless of device.'),
  }),
  tag(1, 4, ['u01.yayinlama-sekil'], {
    0: d('yayin-pred-sekil-koru', 'Sonucun (64,) kalacağını sanıyor.', 'Thinks the result stays (64,).', '(64,) önce (1, 64) olur, (64, 1) ile yayınlanınca (64, 64) çıkar.', '(64,) becomes (1, 64) and broadcasting with (64, 1) gives (64, 64).'),
    1: d('yayin-hedef-sekil-koru', 'Sonucun hedefin şeklini aldığını sanıyor.', 'Thinks the result takes the target shape.', 'İki tensör de yayınlanır; 64 × 64 tüm çiftler oluşur, (64, 1) kalmaz.', 'Both tensors broadcast, forming all 64 × 64 pairs, so (64, 1) does not remain.'),
    3: d('yayin-hata-bekleme', 'Şekil uyuşmazlığı için hata bekliyor.', 'Expects an error for the shape mismatch.', 'Yayınlama kuralı bu şekilleri uyumlu sayar; hata çıkmaz, bu yüzden hata sessizdir.', 'Broadcasting treats these shapes as compatible; no error, which is why the bug is silent.'),
  }),
  // Ü2 autograd
  tag(2, 1, ['u02.zincir-kurali'], {
    0: d('zincir-tanh-turevi-unutma', 'Yalnız dış fonksiyonun türevini alıp tanh halkasını unutuyor.', 'Takes only the outer derivative and forgets the tanh link.', '∂L/∂y = 2(y − t) yalnız ilk halkadır; ∂y/∂z = 1 − y² ile çarpılması gerekir.', '∂L/∂y = 2(y − t) is only the first link; it must be multiplied by ∂y/∂z = 1 − y².'),
    2: d('zincir-dis-turev-unutma', 'Yalnız tanh türevini alıp kayıp türevini unutuyor.', 'Takes only the tanh derivative and forgets the loss derivative.', '1 − y² yalnız ikinci halkadır; 2(y − t) ile çarpılmalıdır.', '1 − y² is only the second link; it must be multiplied by 2(y − t).'),
    3: d('zincir-turev-yerine-hata', 'Kayıbın türevi yerine hata terimini yazıyor.', 'Writes the error term instead of the loss derivative.', 'tanh(z) − t bir türev değildir; zincir çarpımı 2(y − t)(1 − y²) olur.', 'tanh(z) − t is not a derivative; the chain product is 2(y − t)(1 − y²).'),
  }),
  tag(2, 2, ['u02.gradyan-birikimi'], {
    0: d('grad-uzerine-yazma', '.grad’ın her backward’da üzerine yazıldığını sanıyor.', 'Thinks .grad is overwritten on every backward.', 'PyTorch .grad’a ekler (+=); zero_grad çağrılmazsa değerler toplanır.', 'PyTorch adds into .grad (+=); without zero_grad the values sum.'),
    1: d('grad-otomatik-sifir', 'Gradyanın her backward sonrası kendiliğinden sıfırlandığını sanıyor.', 'Thinks the gradient resets itself after backward.', 'Sıfırlama otomatik değildir; zero_grad elle çağrılmalıdır.', 'Resetting is not automatic; zero_grad must be called by hand.'),
    3: d('grad-ikinci-backward-hata', 'İkinci backward’ın hata vereceğini sanıyor.', 'Thinks a second backward raises an error.', 'Her çağrıdan önce ileri geçiş yapılmışsa hata çıkmaz; gradyanlar toplanır.', 'When a forward pass precedes each call there is no error; gradients just add up.'),
  }),
  tag(2, 3, ['u02.no-grad'], {
    0: d('nograd-egitim-kipi', 'no_grad’ı eğitim kipi anahtarı sanıyor.', 'Mistakes no_grad for a train-mode switch.', 'Kip değişimi model.train()/eval() işidir; no_grad yalnız grafik kaydını durdurur.', 'Mode switching is model.train()/eval(); no_grad only stops graph recording.'),
    2: d('nograd-grad-sifirlar', 'no_grad’ın gradyanları sıfırladığını sanıyor.', 'Thinks no_grad zeroes the gradients.', 'Gradyanları sıfırlayan optimizer.zero_grad()’dır; no_grad kaydı kapatır.', 'optimizer.zero_grad() zeroes gradients; no_grad switches recording off.'),
    3: d('nograd-gpu-kapat', 'no_grad’ın GPU ile ilgili olduğunu sanıyor.', 'Thinks no_grad relates to the GPU.', 'Cihazla ilgisi yoktur; yalnız autograd grafiğinin kurulmasını önler.', 'It has nothing to do with the device; it only prevents autograd graph building.'),
  }),
  tag(2, 4, ['u02.zincir-kurali'], {
    0: d('mul-turev-kendisi', 'w·x ifadesinde w’ye göre türevin w olduğunu sanıyor.', 'Thinks the derivative of w·x with respect to w is w.', 'w’ye göre türev x’tir; w ancak x’e göre türev olarak gelir.', 'The derivative with respect to w is x; w is the derivative with respect to x.'),
    2: d('mul-turev-bir', 'Çarpmayı toplama gibi görüp türevi 1 sanıyor.', 'Treats multiplication like addition, derivative 1.', 'Yerel türevin 1 olması toplama düğümüne özgüdür; çarpmada öbür girdi gelir.', 'A local derivative of 1 is specific to addition nodes; for multiplication it is the other input.'),
    3: d('mul-turev-cikti', 'Türevin çıktının kendisi olduğunu sanıyor.', 'Thinks the derivative equals the output.', 'w·x çıktıdır, türev değildir; ∂z/∂w = x.', 'w·x is the output, not a derivative; ∂z/∂w = x.'),
  }),
  // Ü3 nn.Module
  tag(3, 1, ['u03.parametre-sayisi'], {
    0: d('linear-bias-unutma', 'Bias parametrelerini saymayı unutuyor.', 'Forgets to count bias parameters.', '128·10 = 1280 yalnız ağırlıktır; 10 bias eklenince 1290 olur.', '128·10 = 1280 is only the weights; adding 10 biases gives 1290.'),
    2: d('linear-boyut-toplama', 'Girdi ve çıktı boyunu toplayıp 138 buluyor.', 'Adds input and output sizes to get 138.', 'Parametre sayısı girdi × çıktı + çıktı ile bulunur, boyutların toplamıyla değil.', 'Parameters are in × out + out, not a sum of sizes.'),
    3: d('linear-yalniz-bias', 'Yalnız bias sayısını parametre sayıyor.', 'Counts only the biases as parameters.', '10 yalnız bias sayısıdır; 1280 ağırlık da parametredir.', '10 is only the bias count; the 1280 weights are parameters too.'),
  }),
  tag(3, 2, ['u03.parametre-sayisi'], {
    0: d('conv-giris-kanali-unutma', 'Giriş kanalı çarpanını unutuyor (16·3·3).', 'Forgets the input-channel factor (16·3·3).', '144 tek kanalı sayar; 3 giriş kanalı için 16·3·3·3 = 432 ağırlık gerekir.', '144 counts a single channel; three input channels need 16·3·3·3 = 432 weights.'),
    1: d('conv-bias-unutma', 'Bias parametrelerini saymayı unutuyor.', 'Forgets the bias parameters.', '432 yalnız ağırlıktır; 16 bias ile 448 olur.', '432 is only the weights; with 16 biases it is 448.'),
    3: d('conv-yalniz-bias', 'Yalnız çıkış kanalı sayısını parametre sayıyor.', 'Counts only the output channel count.', '16 yalnız bias sayısıdır; çekirdek ağırlıkları 432 tanedir.', '16 is only the bias count; kernel weights are 432.'),
  }),
  tag(3, 3, ['u03.modul-kaydi'], {
    0: d('liste-sorun-yok', 'Düz listenin modül gibi izlendiğini sanıyor.', 'Thinks a plain list is tracked like a module.', 'Düz liste kaydolmaz; parameters() bu katmanları döndürmez, dolayısıyla eğitilmezler.', 'A plain list is not registered; parameters() omits these layers, so they never train.'),
    2: d('liste-hizlanir', 'Liste kullanımının modeli hızlandıracağını sanıyor.', 'Thinks a list makes the model faster.', 'Hız kazancı yoktur; yalnız katmanlar optimize ediciden gizlenir.', 'There is no speedup; the layers are simply hidden from the optimizer.'),
    3: d('liste-hata-bekleme', 'Atamanın hata vereceğini sanıyor.', 'Expects the assignment to raise an error.', 'Atama sorunsuz çalışır; sessiz bir hata doğar (parametreler kayıp).', 'The assignment works fine; it is a silent bug, with parameters missing.'),
  }),
  tag(3, 4, ['u03.sekil-izleme'], {
    0: d('flatten-kanal-sayisi', 'Yalnız kanal sayısını giriş boyu sanıyor.', 'Takes only the channel count as the input size.', 'Flatten tüm eksenleri düzleştirir: 16·7·7 = 784, yalnız 16 değil.', 'Flatten collapses all axes: 16·7·7 = 784, not just 16.'),
    1: d('flatten-uzamsal-boyut', 'Yalnız uzamsal boyutu (7·7) alıyor.', 'Takes only the spatial size (7·7).', '49 kanal sayısını unutur; 16 kanalla 16·49 = 784 olur.', '49 drops the channel count; with 16 channels it is 16·49 = 784.'),
    2: d('flatten-eksik-eksen', 'Uzamsal eksenlerden yalnız birini çarpıyor (16·7).', 'Multiplies only one spatial axis (16·7).', '16·7 = 112, 7×7 haritanın bir eksenini atlar; üç eksenin hepsi çarpılır: 784.', '16·7 = 112 skips one spatial axis; all three axes multiply: 784.'),
  }),
  // Ü4 kayıp ve optimize edici
  tag(4, 1, ['u04.kayip-secimi'], {
    0: d('mse-siniflandirma', 'Sınıflandırmada MSE kullanılabileceğini sanıyor.', 'Thinks MSE suits classification.', 'MSE regresyon içindir; çok sınıflı problemde CrossEntropyLoss kullanılır.', 'MSE is for regression; multi-class problems use CrossEntropyLoss.'),
    2: d('bce-cok-sinif', 'İkili kayıpla 10 sınıfı çözmeye çalışıyor.', 'Tries to solve 10 classes with a binary loss.', 'BCELoss ikili problem içindir ve olasılık bekler; 10 sınıf için CrossEntropyLoss gerekir.', 'BCELoss is for binary problems and expects probabilities; 10 classes need CrossEntropyLoss.'),
    3: d('ce-softmax-cift', 'CrossEntropyLoss’a softmax çıktısı verilmesi gerektiğini sanıyor.', 'Thinks CrossEntropyLoss needs softmax output.', 'CrossEntropyLoss içinde log_softmax vardır; önce softmax uygulanırsa iki kez uygulanmış olur ve gradyan zayıflar.', 'CrossEntropyLoss includes log_softmax; applying softmax first does it twice and weakens gradients.'),
  }),
  tag(4, 2, ['u04.optimize-edici'], {
    0: d('zikzak-lr-sifir', 'Zikzağın öğrenme oranının sıfır olmasından geldiğini sanıyor.', 'Thinks zigzag comes from a zero learning rate.', 'Oran sıfırsa parametreler hiç hareket etmez; zikzak dik yöndeki aşırı adımdan gelir.', 'A zero rate means no movement at all; zigzag comes from overshooting along the steep direction.'),
    2: d('zikzak-yanlis-gradyan', 'Zikzağı yanlış hesaplanan gradyana bağlıyor.', 'Blames the zigzag on a wrongly computed gradient.', 'Gradyan doğrudur; sorun, vadinin dik ve sığ yönlerinde aynı oranın kullanılmasıdır.', 'The gradient is correct; the issue is using one rate along steep and shallow directions.'),
    3: d('zikzak-momentum-buyuk', 'Zikzağı momentumun fazlalığına bağlıyor.', 'Blames the zigzag on too much momentum.', 'Düz SGD de zikzak yapar; momentum bunu azaltmak için kullanılır.', 'Plain SGD zigzags too; momentum is used to reduce it.'),
  }),
  tag(4, 3, ['u04.optimize-edici'], {
    0: d('adam-rastgele', 'Adam’ın adım ayarını rastgeleliğe bağlıyor.', 'Attributes the Adam step adjustment to randomness.', 'Ayar belirlidir: adım, gradyan karelerinin hareketli ortalamasının köküne bölünerek ölçeklenir.', 'The adjustment is deterministic: the step is divided by the root of a moving average of squared gradients.'),
    2: d('adam-kayip-normallestirme', 'Adam’ın kaybı normalleştirdiğini sanıyor.', 'Thinks Adam normalises the loss.', 'Adam kayba dokunmaz; parametre başına gradyan ölçeğine göre adım boyunu ayarlar.', 'Adam leaves the loss alone; it rescales each parameter step by gradient magnitude.'),
    3: d('adam-parametre-sayisi', 'Ayarın parametre sayısından geldiğini sanıyor.', 'Thinks the adjustment comes from the parameter count.', 'Parametre sayısı ayara girmez; her parametrenin kendi gradyan geçmişi kullanılır.', 'Parameter count plays no role; each parameter uses its own gradient history.'),
  }),
  tag(4, 4, ['u04.ogrenme-orani'], {
    1: d('nan-az-veri', 'NaN nedenini az veriye bağlıyor.', 'Blames NaN on too little data.', 'Az veri aşırı öğrenme yapar ama ilk adımlarda NaN üretmez; taşma büyük adımdan olur.', 'Little data causes overfitting but not NaN in early steps; overflow comes from large steps.'),
    2: d('nan-dropout', 'Dropout’un NaN yaptığını sanıyor.', 'Thinks dropout produces NaN.', 'Dropout nöronları sıfırlar, değerleri patlatmaz; NaN büyük adımların ıraksamasından gelir.', 'Dropout zeroes units rather than blowing values up; NaN comes from diverging large steps.'),
    3: d('nan-dogrulama-kumesi', 'Doğrulama kümesi boyunun eğitim kaybını etkilediğini sanıyor.', 'Thinks validation set size affects training loss.', 'Eğitim kaybı doğrulama kümesine bağlı değildir; ilk adımlardaki NaN öğrenme oranını gösterir.', 'Training loss does not depend on the validation set; early NaN points to the learning rate.'),
  }),
  // Ü5 eğitim döngüsü ve doğrulama
  tag(5, 1, ['u05.dongu-sirasi'], {
    0: d('dongu-step-once', 'Güncellemeyi gradyan hesaplamadan önce yapıyor.', 'Updates before computing gradients.', 'step gradyanı kullanır; önce backward ile gradyan bulunmalıdır.', 'step uses the gradients; backward must compute them first.'),
    2: d('dongu-step-backward-oncesi', 'step’i backward’dan önce çağırıyor.', 'Calls step before backward.', 'step o anki .grad değerlerini kullanır; backward çalışmadan eski ya da boş gradyanla güncellenir.', 'step uses the current .grad; before backward it updates with stale or empty gradients.'),
    3: d('dongu-backward-once', 'backward’ı ileri geçişten önce çağırıyor.', 'Calls backward before the forward pass.', 'Gradyan, ileri geçişte kurulan grafikten gelir; ileri geçiş olmadan backward çalışmaz.', 'Gradients come from the graph built in the forward pass; backward needs it first.'),
  }),
  tag(5, 2, ['u05.veri-ayirimi'], {
    0: d('test-daha-buyuk', 'Farkın küme boyutu olduğunu sanıyor.', 'Thinks the difference is size.', 'Fark boyut değil rolüdür: test kümesi hiçbir seçimde kullanılmaz.', 'The difference is role, not size: the test set is never used for choices.'),
    2: d('test-egitimde', 'Test kümesinin eğitimde kullanılabileceğini sanıyor.', 'Thinks the test set can be used in training.', 'Eğitimde kullanılırsa tarafsız tahmin olmaz; test yalnız son raporda bir kez kullanılır.', 'If used in training it no longer gives an unbiased estimate; use it once at the very end.'),
    3: d('test-dogrulama-ayni', 'Doğrulama ve test kümesinin aynı şey olduğunu sanıyor.', 'Thinks validation and test sets are the same.', 'Doğrulama kümesi ayar seçmek için tekrar tekrar kullanılır ve ona uyum sağlanır; bu yüzden test ayrı tutulur.', 'Validation is reused for tuning and gets overfit; test is kept apart for that reason.'),
  }),
  tag(5, 3, ['u05.egri-okuma'], {
    0: d('yetersiz-ogrenme-karisimi', 'Doğrulama kaybı artışını yetersiz öğrenme sanıyor.', 'Mistakes rising validation loss for underfitting.', 'Yetersiz öğrenmede iki kayıp da yüksek kalır; burada eğitim kaybı düşüyor, ayrışma aşırı öğrenmedir.', 'In underfitting both losses stay high; here training loss falls, and the divergence signals overfitting.'),
    2: d('lr-sifir-sanma', 'Bunu sıfır öğrenme oranına bağlıyor.', 'Attributes this to a zero learning rate.', 'Oran sıfırsa eğitim kaybı da düşmezdi; burada düşüyor, yani öğrenme var ama genelleme yok.', 'With a zero rate training loss would not fall either; learning happens but generalisation does not.'),
  }),
  tag(5, 4, ['u05.eval-kipi'], {
    0: d('eval-gradyan-kapatir', 'eval()’ın gradyanları kapattığını sanıyor.', 'Thinks eval() turns off gradients.', 'Gradyanı kapatan torch.no_grad()’dır; eval() yalnız Dropout ve BatchNorm davranışını değiştirir.', 'torch.no_grad() turns gradients off; eval() only changes Dropout and BatchNorm behaviour.'),
    2: d('eval-gpu-tasir', 'eval()’ın cihaz değiştirdiğini sanıyor.', 'Thinks eval() moves the model to another device.', 'Cihaz taşıma to(device) işidir; eval() kipi değiştirir.', 'Moving devices is to(device); eval() switches the mode.'),
    3: d('eval-kayip-hesaplar', 'eval()’ın kayıp hesapladığını sanıyor.', 'Thinks eval() computes the loss.', 'Kayıp ayrı bir kayıp fonksiyonuyla hesaplanır; eval() yalnız kip anahtarıdır.', 'Loss is computed by a loss function; eval() is only a mode switch.'),
  }),
  // Ü6 Dataset ve DataLoader
  tag(6, 1, ['u06.adim-sayisi'], {
    0: d('adim-taban-alma', 'Bölümü aşağı yuvarlıyor (drop_last açıkmış gibi).', 'Rounds down as if drop_last were set.', 'drop_last = False iken eksik son yığın da bir adımdır; ⌈1000/64⌉ = 16.', 'With drop_last = False the partial last batch is a step too; ⌈1000/64⌉ = 16.'),
    2: d('adim-batch-boyu', 'Adım sayısını yığın boyuyla karıştırıyor.', 'Confuses steps with batch size.', '64 yığın boyudur; adım sayısı, veri sayısının yığın boyuna bölümünün tavanıdır.', '64 is the batch size; the step count is the ceiling of dataset size over batch size.'),
    3: d('adim-veri-sayisi', 'Adım sayısını veri sayısı sanıyor.', 'Thinks steps equal the number of samples.', '1000 örnek sayısıdır; yığın başına bir adım atıldığı için 16 adım olur.', '1000 is the sample count; one step per batch gives 16 steps.'),
  }),
  tag(6, 2, ['u06.adim-sayisi'], {
    1: d('droplast-etkisiz-sanma', 'drop_last’ın adım sayısını değiştirmediğini sanıyor.', 'Thinks drop_last leaves steps unchanged.', 'Eksik son yığın (40 örnek) atılınca adım 16’dan 15’e düşer.', 'Dropping the partial last batch (40 samples) cuts the steps from 16 to 15.'),
    2: d('droplast-adim-artar', 'drop_last’ın adım eklediğini sanıyor.', 'Thinks drop_last adds steps.', 'drop_last yığın atar, eklemez; adım 15 olur.', 'drop_last removes a batch, never adds one; steps become 15.'),
    3: d('droplast-degismez', 'Ayarın hiçbir etkisi olmadığını sanıyor.', 'Thinks the setting has no effect.', '1000, 64’e tam bölünmediği için fark yaratır: 15 adım, 40 örnek atılır.', '1000 is not divisible by 64, so it matters: 15 steps and 40 samples dropped.'),
  }),
  tag(6, 3, ['u06.dataset-arayuzu'], {
    0: d('dataset-forward-backward', 'Dataset’i model yöntemleriyle karıştırıyor.', 'Mixes Dataset up with model methods.', 'forward ve backward modelle ilgilidir; Dataset için __len__ ve __getitem__ gerekir.', 'forward and backward belong to models; Dataset needs __len__ and __getitem__.'),
    2: d('dataset-step-sanma', 'step’i Dataset yöntemi sanıyor.', 'Thinks step is a Dataset method.', 'step optimize edicinin yöntemidir; DataLoader örnek sayısı için __len__, örnek için __getitem__ çağırır.', 'step belongs to the optimizer; DataLoader calls __len__ for the count and __getitem__ per sample.'),
    3: d('dataset-load-save', 'load ve save’in zorunlu olduğunu sanıyor.', 'Thinks load and save are required.', 'Bu adlar arayüzde yoktur; yükleme gerekirse __init__ içinde yapılır.', 'These names are not part of the interface; loading, if needed, happens in __init__.'),
  }),
  tag(6, 4, ['u06.karistirma'], {
    0: d('shuffle-hizlandirir', 'Karıştırmanın hız kazandırdığını sanıyor.', 'Thinks shuffling speeds things up.', 'Karıştırma hız vermez; amacı sıralı veriden doğan yanlı yığınları önlemektir.', 'Shuffling gives no speedup; its purpose is avoiding biased batches from ordered data.'),
    2: d('shuffle-bellek', 'Karıştırmanın bellek kazandırdığını sanıyor.', 'Thinks shuffling saves memory.', 'Bellek kullanımı yığın boyuna bağlıdır, karıştırmaya değil.', 'Memory use depends on batch size, not shuffling.'),
    3: d('shuffle-dogruluk-olcer', 'Karıştırmanın doğrulama doğruluğunu ölçtüğünü sanıyor.', 'Thinks shuffling measures validation accuracy.', 'Doğruluğu değerlendirme ölçer; karıştırma yalnız eğitim sırasını değiştirir.', 'Evaluation measures accuracy; shuffling only changes training order.'),
  }),
  // Ü7 CNN
  tag(7, 1, ['u07.cikis-boyu'], {
    0: d('conv-boy-ayni-sanma', 'Evrişimin boyutu değiştirmediğini sanıyor.', 'Thinks convolution leaves the size unchanged.', 'Dolgu 0 iken çekirdek kenarlardan taşamaz; boy (32 − 5)/1 + 1 = 28 olur.', 'With padding 0 the kernel cannot overhang the edges; size is (32 − 5)/1 + 1 = 28.'),
    1: d('conv-boy-3x3-aliskanligi', '3×3 çekirdek alışkanlığıyla 30 buluyor.', 'Gets 30 from a 3×3-kernel habit.', '32 − 3 + 1 = 30 çekirdek 3 iken geçerlidir; çekirdek 5 olduğundan 32 − 5 + 1 = 28.', '32 − 3 + 1 = 30 holds for kernel 3; with kernel 5 it is 32 − 5 + 1 = 28.'),
    3: d('conv-boy-bir-eksik', 'Formüldeki +1 terimini unutuyor.', 'Forgets the +1 term in the formula.', '32 − 5 = 27 yalnız kaydırma sayısıdır; ilk konum da sayılınca 28 olur.', '32 − 5 = 27 counts only the shifts; the first position adds one, giving 28.'),
  }),
  tag(7, 2, ['u07.agirlik-paylasimi'], {
    0: d('conv-cok-parametre', 'Evrişimin daha çok parametre kullandığını sanıyor.', 'Thinks convolution uses more parameters.', 'Tam tersine: 3×3 çekirdek 9 ağırlıktır, tam bağlı katman binlerce gerektirir.', 'Quite the opposite: a 3×3 kernel is 9 weights while a dense layer needs thousands.'),
    2: d('conv-renk-ustunlugu', 'Üstünlüğü renk kullanımına bağlıyor.', 'Attributes the advantage to using colour.', 'Burada tek kanallı (gri) girdi var; üstünlük ağırlık paylaşımıdır.', 'The input here is single-channel (grey); the advantage is weight sharing.'),
    3: d('conv-havuzlama-gerekmez', 'Üstünlüğü havuzlamasız çalışmaya bağlıyor.', 'Attributes the advantage to needing no pooling.', 'Havuzlama iki yaklaşımdan bağımsız bir seçimdir; asıl fark ağırlık paylaşımıdır.', 'Pooling is an independent choice in both approaches; the real difference is weight sharing.'),
  }),
  tag(7, 3, ['u07.cikis-boyu'], {
    0: d('pool-bir-azalir', 'Havuzlamanın boyu yalnız 1 azalttığını sanıyor.', 'Thinks pooling reduces size by just 1.', 'MaxPool2d(2) adımı 2 olduğundan boyu yarıya indirir: 14/2 = 7.', 'MaxPool2d(2) has stride 2 and halves the size: 14/2 = 7.'),
    2: d('pool-iki-azalir', 'Boydan 2 çıkarıyor.', 'Subtracts 2 from the size.', 'Havuzlama çıkarma değil bölme uygular; 14/2 = 7, 14 − 2 = 12 değil.', 'Pooling divides rather than subtracts; 14/2 = 7, not 14 − 2 = 12.'),
    3: d('pool-buyutur', 'Havuzlamanın boyu büyüttüğünü sanıyor.', 'Thinks pooling enlarges the map.', 'Havuzlama küçültür; büyütme yukarı örnekleme işidir.', 'Pooling shrinks; enlarging is upsampling.'),
  }),
  tag(7, 4, ['u07.alici-alan'], {
    0: d('alici-alan-kuculur', 'Derinlikle alıcı alanın küçüldüğünü sanıyor.', 'Thinks the receptive field shrinks with depth.', 'Her evrişim ve havuzlama gördüğü bölgeyi genişletir; alıcı alan büyür.', 'Each convolution and pooling widens the region seen; the receptive field grows.'),
    2: d('derin-yalniz-renk', 'Derin nöronların yalnız renge tepki verdiğini sanıyor.', 'Thinks deep units respond only to colour.', 'Derin katmanlar parça ve nesne gibi karmaşık desenlere tepki verir.', 'Deep layers respond to complex patterns such as parts and objects.'),
    3: d('derin-parametre-sifir', 'Derin katman parametrelerinin sıfırlandığını sanıyor.', 'Thinks deep-layer parameters become zero.', 'Parametreler eğitimle öğrenilir ve sıfırlanmaz.', 'Parameters are learned during training and do not become zero.'),
  }),
  // Ü8 aşırı öğrenme ve düzenlileştirme
  tag(8, 1, ['u08.dropout-cikarim'], {
    0: d('dropout-cikarimda-sifirlar', 'Dropout’un çıkarımda da nöron sıfırladığını sanıyor.', 'Thinks dropout still zeroes units at inference.', 'eval() kipinde dropout kapalıdır; tüm nöronlar kullanılır.', 'In eval() mode dropout is off; all units are used.'),
    2: d('dropout-cikis-ikiye-bol', 'Çıkarımda çıkışın ikiye bölündüğünü sanıyor.', 'Thinks the output is halved at inference.', 'Ölçekleme eğitimde (1/(1 − p) ile) yapılır; çıkarımda bölme yoktur.', 'Scaling is done in training (by 1/(1 − p)); there is no division at inference.'),
    3: d('dropout-agirlik-sifirlar', 'Dropout’un ağırlıkları sıfırladığını sanıyor.', 'Thinks dropout zeroes weights.', 'Dropout ağırlıklara değil etkinleştirmelere uygulanır ve kalıcı değildir.', 'Dropout acts on activations, not weights, and is not permanent.'),
  }),
  tag(8, 2, ['u08.erken-durdurma'], {
    0: d('erken-durdurma-egitim-kaybi', 'Eğitim kaybına bakarak durdurulduğunu sanıyor.', 'Thinks it stops on training loss.', 'Eğitim kaybı hep düşebilir; ölçüt doğrulama kaybının iyileşmemesidir.', 'Training loss can keep falling; the criterion is validation loss failing to improve.'),
    2: d('erken-durdurma-lr', 'Öğrenme oranına bakıldığını sanıyor.', 'Thinks it looks at the learning rate.', 'Öğrenme oranı ölçüt değildir; sabır süresince doğrulama kaybı izlenir.', 'The learning rate is not the criterion; validation loss is watched over the patience window.'),
    3: d('erken-durdurma-parametre-sayisi', 'Parametre sayısına bakıldığını sanıyor.', 'Thinks it looks at the parameter count.', 'Parametre sayısı sabittir ve ölçüt olamaz.', 'The parameter count is fixed and cannot be a criterion.'),
  }),
  tag(8, 3, ['u08.yetersiz-ogrenme'], {
    0: d('yetersiz-daha-dropout', 'Yetersiz öğrenmede dropout’u artırıyor.', 'Increases dropout when underfitting.', 'Dropout kapasiteyi kısıtlar; zaten öğrenemeyen modeli daha da kötüleştirir.', 'Dropout restricts capacity; it makes an already underfitting model worse.'),
    2: d('yetersiz-erken-durdur', 'Daha erken durdurmayı çözüm sanıyor.', 'Thinks stopping earlier helps.', 'Erken durdurma aşırı öğrenme içindir; yetersiz modelin daha çok öğrenmeye ihtiyacı var.', 'Early stopping targets overfitting; an underfit model needs to learn more.'),
    3: d('yetersiz-daha-sonum', 'Ağırlık sönümünü artırmayı çözüm sanıyor.', 'Thinks more weight decay helps.', 'Ağırlık sönümü de bir kısıttır; yetersiz öğrenmede kapasite artırılmalıdır.', 'Weight decay is also a constraint; underfitting calls for more capacity.'),
  }),
  tag(8, 4, ['u08.agirlik-sonumu'], {
    0: d('sonum-buyutur', 'Ağırlık sönümünün ağırlıkları büyüttüğünü sanıyor.', 'Thinks weight decay grows weights.', 'Sönüm ağırlıkları sıfıra doğru çeker: gradyana λw eklenir.', 'Decay pulls weights toward zero: λw is added to the gradient.'),
    2: d('sonum-rastgele-sifirlar', 'Ağırlık sönümünü dropout gibi rastgele sıfırlama sanıyor.', 'Confuses weight decay with random zeroing like dropout.', 'Sönüm rastgele değildir; her adımda ağırlıkları orantılı küçültür.', 'Decay is not random; every step it shrinks weights proportionally.'),
    3: d('sonum-nicemleme-karisimi', 'Ağırlık sönümünü nicemleme sanıyor.', 'Confuses weight decay with quantisation.', 'Nicemleme sayı hassasiyetini düşürür; sönüm ağırlık büyüklüğünü cezalandırır.', 'Quantisation lowers number precision; decay penalises weight magnitude.'),
  }),
  // Ü9 diziler
  tag(9, 1, ['u09.sonen-gradyan'], {
    0: d('sonme-lr-kucuk', 'Sönmeyi küçük öğrenme oranına bağlıyor.', 'Blames vanishing on a small learning rate.', 'Sönme gradyanın kendisindedir: adım başına 1’den küçük çarpanların çarpımıdır, oran bunu değiştirmez.', 'Vanishing is in the gradient itself: a product of factors below 1; the rate does not change that.'),
    2: d('sonme-dropout', 'Sönmeyi dropout’a bağlıyor.', 'Blames vanishing on dropout.', 'Sönme dropout olmasa da vardır; zincir kuralı çarpanlarından gelir.', 'Vanishing occurs without dropout; it comes from chain-rule factors.'),
    3: d('sonme-az-veri', 'Sönmeyi az veriye bağlıyor.', 'Blames vanishing on little data.', 'Veri miktarı gradyan çarpanlarını değiştirmez; neden dizi uzunluğuyla üstel küçülmedir.', 'Data amount does not change the factors; the cause is exponential shrinkage with sequence length.'),
  }),
  tag(9, 2, ['u09.lstm-unutma'], {
    0: d('lstm-giris-kapisi', 'Gradyanı giriş kapısının taşıdığını sanıyor.', 'Thinks the input gate carries the gradient.', 'Giriş kapısı yeni bilgi ekler; ∂c_t/∂c_{t−1} = f_t olduğundan taşıyan unutma kapısıdır.', 'The input gate adds new information; since ∂c_t/∂c_{t−1} = f_t, the forget gate carries it.'),
    1: d('lstm-cikis-kapisi', 'Gradyanı çıkış kapısının taşıdığını sanıyor.', 'Thinks the output gate carries the gradient.', 'Çıkış kapısı gizli durumu seçer; hücre durumu yolundaki çarpan f_t’dir.', 'The output gate selects the hidden state; the factor on the cell path is f_t.'),
    3: d('lstm-tanh-turevi', 'Gradyanı tanh türevinin taşıdığını sanıyor.', 'Thinks the tanh derivative carries the gradient.', 'tanh türevi 1’den küçüktür ve düz RNN’deki sönmenin kaynağıdır; hücre yolunda f_t vardır.', 'The tanh derivative is below 1 and is a source of vanishing in plain RNNs; the cell path uses f_t.'),
  }),
  tag(9, 3, ['u09.dikkat'], {
    0: d('dikkat-hiz', 'Bölmenin hız kazandırdığını sanıyor.', 'Thinks the division speeds things up.', '√d’ye bölme hız için değil ölçek içindir: skor büyüklüğünü sabit tutar.', 'Dividing by √d is for scale, not speed: it keeps score magnitude steady.'),
    2: d('dikkat-toplam-bir', 'Bölmenin olasılıkları 1’e topladığını sanıyor.', 'Thinks the division makes probabilities sum to 1.', 'Toplamı 1 yapan softmax’tır; √d softmax girdisini doymaktan korur.', 'Softmax makes the sum 1; √d keeps its input from saturating.'),
    3: d('dikkat-maskeleme', 'Bölmeyi maskeleme sanıyor.', 'Confuses the division with masking.', 'Maskeleme ayrı bir işlemdir (gelecek konumları −∞ yapar); √d yalnız ölçeklemedir.', 'Masking is a separate step (setting future positions to −∞); √d is only scaling.'),
  }),
  tag(9, 4, ['u09.dikkat'], {
    0: d('transformer-az-parametre', 'Transformer’ın RNN’den az parametreli olduğunu sanıyor.', 'Thinks Transformers have fewer parameters than RNNs.', 'Üstünlük parametre sayısı değildir; doğrudan erişim ve paralel hesaptır.', 'The advantage is not parameter count; it is direct access and parallel computation.'),
    2: d('transformer-gizli-durum', 'Gizli durum kullanmasını üstünlük sanıyor.', 'Counts using a hidden state as the advantage.', 'Gizli durum RNN’in özelliğidir; Transformer dikkatle tüm diziye doğrudan bakar.', 'A hidden state is an RNN trait; a Transformer looks at the whole sequence through attention.'),
    3: d('transformer-sira-bilgisi', 'Transformer’ın sıra bilgisine ihtiyaç duymadığını sanıyor.', 'Thinks a Transformer needs no order information.', 'Dikkat sırayı bilmez; konum kodlaması gerekir, bu bir üstünlük değil gereksinimdir.', 'Attention is order-blind; positional encoding is needed, which is a requirement, not an advantage.'),
  }),
  // Ü10 aktarım öğrenmesi ve dağıtım
  tag(10, 1, ['u10.dondurma'], {
    0: d('dondurma-tum-parametre', 'Dondurulan omurganın parametrelerinin de eğitildiğini sanıyor.', 'Thinks frozen backbone parameters are still trained.', '11,7 milyon omurga parametresi dondurulmuştur; yalnız yeni baş eğitilir.', 'The 11.7 million backbone parameters are frozen; only the new head trains.'),
    2: d('dondurma-yalniz-girdi', 'Yalnız giriş boyunu parametre sayıyor.', 'Counts only the input size.', '512 yalnız girdi boyudur; 512·5 ağırlık artı 5 bias = 2 565.', '512 is only the input size; 512·5 weights plus 5 biases = 2,565.'),
    3: d('dondurma-yalniz-sinif', 'Yalnız sınıf sayısını parametre sayıyor.', 'Counts only the class count.', '5 çıkış sayısıdır; ağırlık matrisi 512·5 = 2 560 elemandır, bias ile 2 565.', '5 is the output count; the weight matrix has 512·5 = 2,560 entries, 2,565 with biases.'),
  }),
  tag(10, 2, ['u10.dondurma'], {
    0: d('sifirdan-az-veri', 'Az veriyle sıfırdan eğitmenin güvenli olduğunu sanıyor.', 'Thinks training from scratch is safe with little data.', 'Az veriyle milyonlarca parametre ezberler; önceden eğitilmiş öznitelikler bunu önler.', 'With little data millions of parameters memorise; pretrained features avoid that.'),
    2: d('buyuk-lr-tum-katman', 'Tüm katmanları büyük oranla eğitmenin güvenli olduğunu sanıyor.', 'Thinks training all layers with a big rate is safe.', 'Büyük oran önceden öğrenilmiş öznitelikleri bozar ve aşırı öğrenme riskini artırır.', 'A big rate destroys the pretrained features and raises overfitting risk.'),
    3: d('nicemleme-veri-cozumu', 'Nicemlemenin az veri sorununu çözdüğünü sanıyor.', 'Thinks quantisation solves the small-data problem.', 'Nicemleme dağıtım için boyut küçültür; eğitimdeki veri azlığına çözüm değildir.', 'Quantisation shrinks models for deployment; it does not solve scarce training data.'),
  }),
  tag(10, 3, ['u10.nicemleme'], {
    0: d('nicemleme-buyutur', 'Nicemlemenin dosyayı büyüttüğünü sanıyor.', 'Thinks quantisation enlarges the file.', 'Hassasiyet 32 bitten 8 bite iner; dosya küçülür.', 'Precision drops from 32 to 8 bits; the file shrinks.'),
    1: d('nicemleme-etkisiz', 'Nicemlemenin boyutu değiştirmediğini sanıyor.', 'Thinks quantisation does not change size.', 'Her ağırlık 4 bayt yerine 1 bayt tutulur; boyut yaklaşık dörtte bire iner.', 'Each weight uses 1 byte instead of 4; size drops to about a quarter.'),
    3: d('nicemleme-32-kat', 'Özgün bit sayısını (32) küçülme oranı sanıyor.', 'Takes the original bit width (32) for the shrink ratio.', 'Oran 32 bit / 8 bit = 4’tür; 32 özgün bit genişliğidir.', 'The ratio is 32 bit / 8 bit = 4; 32 is the original bit width.'),
  }),
  tag(10, 4, ['u10.disa-aktarim'], {
    0: d('onnx-egitimi-hizlandirir', 'ONNX’in eğitimi hızlandırdığını sanıyor.', 'Thinks ONNX speeds up training.', 'ONNX eğitimi değil dağıtımı ilgilendirir; eğitilmiş modeli taşınabilir biçime çevirir.', 'ONNX concerns deployment, not training; it converts a trained model to a portable format.'),
    2: d('onnx-dogruluk-artirir', 'ONNX’in doğruluğu artırdığını sanıyor.', 'Thinks ONNX improves accuracy.', 'Dışa aktarım ağırlıkları değiştirmez; doğruluk aynı kalır.', 'Export does not change the weights; accuracy stays the same.'),
    3: d('onnx-sifreler', 'ONNX’in veriyi şifrelediğini sanıyor.', 'Thinks ONNX encrypts data.', 'ONNX bir model grafiği biçimidir; şifreleme sağlamaz.', 'ONNX is a model graph format; it provides no encryption.'),
  }),
]
