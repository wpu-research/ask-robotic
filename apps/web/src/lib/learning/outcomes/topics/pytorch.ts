import type { TopicRows } from '../course-topics'

export const PYTORCH_TOPICS: TopicRows = {
  1: [
    ['yayinlama-sekil', 'Yayınlama kuralını sağdan sola uygulayarak işlem sonucunun şeklini bulur', 'Applies the broadcasting rule right to left to find the result shape', 'uygula', []],
    ['matmul-sekil', 'matmul işleminin iç boyut şartını kontrol edip sonuç şeklini hesaplar', 'Checks the matmul inner-dimension rule and computes the result shape', 'uygula', []],
    ['view-bitisik', 'view ile reshape arasındaki farkı bitişik bellek açısından açıklar', 'Explains the difference between view and reshape in terms of contiguous memory', 'anla', []],
  ],
  2: [
    ['zincir-kurali', 'Zincir kuralıyla küçük bir grafikte yerel türevleri çarparak gradyan hesaplar', 'Computes gradients on a small graph by multiplying local derivatives with the chain rule', 'uygula', []],
    ['gradyan-birikimi', 'backward çağrılarında gradyanın biriktiğini ve zero_grad gereğini açıklar', 'Explains that gradients accumulate across backward calls and why zero_grad is needed', 'anla', []],
    ['no-grad', 'torch.no_grad bloğunun grafiği kurmayarak bellek ve zaman kazandırdığını açıklar', 'Explains that torch.no_grad saves memory and time by not building the graph', 'anla', []],
  ],
  3: [
    ['parametre-sayisi', 'Linear ve Conv2d katmanlarının parametre sayısını elle hesaplar', 'Computes the parameter count of Linear and Conv2d layers by hand', 'uygula', []],
    ['modul-kaydi', 'Katmanların nn.Module tarafından izlenmesi için ModuleList gibi kapların gerektiğini açıklar', 'Explains that containers such as ModuleList are needed for nn.Module to track layers', 'anla', []],
    ['sekil-izleme', 'Katman katman şekil izleyerek Flatten sonrası Linear giriş boyunu bulur', 'Traces shapes layer by layer to find the Linear input size after Flatten', 'uygula', []],
  ],
  4: [
    ['kayip-secimi', 'Probleme göre kayıp fonksiyonunu ve beklediği girdiyi (logit) seçer', 'Chooses the loss function and its expected input (logits) for the problem', 'uygula', []],
    ['optimize-edici', 'SGD ve Adam güncelleme kurallarının davranış farklarını açıklar', 'Explains the behavioural differences between SGD and Adam update rules', 'anla', []],
    ['ogrenme-orani', 'Öğrenme oranı çok büyük olduğunda görülen belirtileri (NaN kayıp) tanır', 'Recognises the symptoms of too large a learning rate (NaN loss)', 'coz-analiz', []],
  ],
  5: [
    ['dongu-sirasi', 'Eğitim döngüsünün dört adımını doğru sırayla yazar', 'Writes the four steps of the training loop in the correct order', 'uygula', []],
    ['veri-ayirimi', 'Test kümesinin doğrulama kümesinden farkını ve neden dokunulmaması gerektiğini açıklar', 'Explains how the test set differs from validation and why it must stay untouched', 'anla', []],
    ['egri-okuma', 'Eğitim ve doğrulama kaybı eğrilerinden aşırı öğrenmeyi ayırt eder', 'Tells overfitting apart from training and validation loss curves', 'coz-analiz', []],
    ['eval-kipi', 'model.eval() ile torch.no_grad işlevlerini birbirinden ayırt eder', 'Distinguishes the roles of model.eval() and torch.no_grad', 'anla', []],
  ],
  6: [
    ['adim-sayisi', 'batch_size ve drop_last ayarlarına göre tur başına adım sayısını hesaplar', 'Computes steps per epoch from batch_size and drop_last settings', 'uygula', []],
    ['dataset-arayuzu', 'Harita tarzı Dataset için gereken __len__ ve __getitem__ yöntemlerini belirtir', 'States the __len__ and __getitem__ methods a map-style Dataset needs', 'hatirla', []],
    ['karistirma', 'Eğitimde karıştırmanın sıralı veriden doğan yanlı gradyanları önlediğini açıklar', 'Explains that shuffling in training prevents biased gradients from ordered data', 'anla', []],
  ],
  7: [
    ['cikis-boyu', 'Conv2d ve MaxPool2d çıkış boyunu formülle hesaplar', 'Computes Conv2d and MaxPool2d output sizes with the formula', 'uygula', []],
    ['agirlik-paylasimi', 'Evrişimin ağırlık paylaşımı sayesinde tam bağlı katmandan az parametre kullandığını açıklar', 'Explains that convolution uses fewer parameters than a dense layer through weight sharing', 'anla', []],
    ['alici-alan', 'Derinlik arttıkça alıcı alanın büyüdüğünü ve daha karmaşık desenlere yol açtığını açıklar', 'Explains that the receptive field grows with depth, giving more complex patterns', 'anla', []],
  ],
  8: [
    ['dropout-cikarim', 'Dropout eğitimde ve çıkarımda (eval) farklı çalıştığını açıklar', 'Explains that dropout behaves differently in training and inference (eval)', 'anla', []],
    ['erken-durdurma', 'Erken durdurmanın doğrulama kaybına göre karar verdiğini açıklar', 'Explains that early stopping decides based on validation loss', 'anla', []],
    ['yetersiz-ogrenme', 'İki kaybın da yüksek kaldığı yetersiz öğrenmede uygun çözümü seçer', 'Chooses the right fix when both losses stay high (underfitting)', 'coz-analiz', []],
    ['agirlik-sonumu', 'Ağırlık sönümünün (L2) ağırlıkları sıfıra doğru küçülttüğünü açıklar', 'Explains that weight decay (L2) shrinks weights toward zero', 'anla', []],
  ],
  9: [
    ['sonen-gradyan', 'Düz RNN ağında zincir kuralı çarpanlarının sönen gradyana yol açtığını gösterir', 'Shows that chain-rule factors cause vanishing gradients in a plain RNN', 'coz-analiz', []],
    ['lstm-unutma', 'LSTM ağında unutma kapısının hücre durumu gradyanını taşıdığını açıklar', 'Explains that the LSTM forget gate carries the cell-state gradient', 'anla', []],
    ['dikkat', 'Ölçekli nokta çarpımı dikkatini ve Transformer ile RNN arasındaki farkı açıklar', 'Explains scaled dot-product attention and the Transformer advantage over RNNs', 'anla', []],
  ],
  10: [
    ['dondurma', 'Omurgayı dondurup yeni bir baş eğiterek eğitilen parametre sayısını hesaplar', 'Freezes the backbone, trains a new head, and computes the trainable parameter count', 'uygula', []],
    ['nicemleme', 'int8 nicemlemenin model boyutuna etkisini hesaplar', 'Computes the effect of int8 quantisation on model size', 'uygula', []],
    ['disa-aktarim', 'ONNX dışa aktarımının modeli farklı çalışma ortamlarında koşturmayı sağladığını açıklar', 'Explains that ONNX export lets the model run in different runtimes', 'anla', []],
  ],
}
