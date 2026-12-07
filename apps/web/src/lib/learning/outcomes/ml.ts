// Makine öğrenmesi dersinin (lib/ml/lessons.ts, 48 ders) ÜNİTE DÜZEYİ kazanımları: 'makine-ogrenmesi.uNN' (NN = ders sırası).
// Metinler "...yapabilir" biçiminde ölçülebilir ifadelerdir. Ders verisini (sahneler, kod) istemciye çekmemek için lessons.ts import edilmez;
// sayı/sıra eşitliği outcomes/ml.test.ts ile course-targets kaynağına karşı doğrulanır.
import { unitOutcomes, type Row } from './courses'

export const ML_COURSE = 'makine-ogrenmesi'
const ML_UNITS: readonly Row[] = [
  [1, "Doğrusal regresyonu gradyan inişiyle eğitip PWM–hız doğrusunu bulabilir", "Trains linear regression with gradient descent to fit a PWM-speed line"],
  [2, "Sigmoid ile tek nöronun olasılık çıktısını yorumlayabilir", "Interprets the probability output of a single sigmoid neuron"],
  [3, "Perceptronun hatadan ağırlık güncelleyerek doğruyu nasıl oturttuğunu açıklayabilir", "Explains how a perceptron updates weights from errors to place its line"],
  [4, "Gizli katmanın doğrusal olmayan sınırı nasıl çizdiğini gösterebilir", "Shows how a hidden layer draws a non-linear boundary"],
  [5, "Eğitim ve doğrulama hatasından aşırı öğrenmeyi tanıyabilir", "Spots overfitting from training versus validation error"],
  [6, "Aynı learn() döngüsünün regresyon ve sınıflamada nasıl kullanıldığını açıklayabilir", "Explains how one learn() loop serves regression and classification"],
  [7, "Sigmoid, tanh ve ReLU eğrilerini karşılaştırıp uygun olanı seçebilir", "Compares sigmoid, tanh and ReLU and picks a suitable one"],
  [8, "Öğrenme oranının gradyan inişinde adım boyunu nasıl belirlediğini gösterebilir", "Shows how the learning rate sets the step size in gradient descent"],
  [9, "Geri yayılımda hatanın katman katman ağırlıklara nasıl paylaştığını izleyebilir", "Traces how backpropagation shares the error among weights layer by layer"],
  [10, "Zincir kuralıyla bir ağırlığın kayba etkisini (türevini) adım adım hesaplayabilir", "Computes a weight's effect on the loss step by step with the chain rule"],
  [11, "k en yakın komşu ile yeni bir ölçümü sınıflayıp k değerinin etkisini yorumlayabilir", "Classifies a new measurement with k-NN and interprets the effect of k"],
  [12, "Naive Bayes ile iki sensörün kanıtını birleştirip olasılık hesaplayabilir", "Combines two sensors' evidence into a probability with Naive Bayes"],
  [13, "Kelime sayımı ve +1 yumuşatmayla spam puanı hesaplayabilir", "Computes a spam score with word counts and +1 smoothing"],
  [14, "Karar ağacında en iyi bölünmeyi saflık ölçütüyle seçebilir", "Picks the best split in a decision tree using an impurity measure"],
  [15, "Rastgele ormanın oylamayla tek ağaca göre neden daha kararlı olduğunu açıklayabilir", "Explains why a random forest's vote is steadier than a single tree"],
  [16, "Gradyan artırmada her ağacın öncekinin hatasını nasıl düzelttiğini gösterebilir", "Shows how each tree in gradient boosting corrects the previous one's error"],
  [17, "Destek vektör makinesinde marjin ve destek vektörlerini tanımlayabilir", "Defines the margin and support vectors in a support vector machine"],
  [18, "k-means ile etiketsiz noktaları kümeleyip merkezlerin yakınsamasını izleyebilir", "Clusters unlabelled points with k-means and follows centroid convergence"],
  [19, "DBSCAN'de eps ve minPts ile kümeleri ve gürültüyü ayırabilir", "Separates clusters from noise in DBSCAN using eps and minPts"],
  [20, "PCA ile iki ölçümü bilgi kaybını yorumlayarak tek bileşene indirebilir", "Reduces two measurements to one component with PCA and reads the information lost"],
  [21, "Piksel girdisinden softmax ile rakam sınıflayan modeli yorumlayabilir", "Interprets a model that classifies digits from pixels with softmax"],
  [22, "Geçiş tablosundan bir sonraki kelimeyi tahmin eden mini dil modelini açıklayabilir", "Explains a mini language model that predicts the next word from a transition table"],
  [23, "Otokodlayıcının sıkıştırma ve yeniden kurma adımlarını anlatabilir", "Describes the compress and reconstruct steps of an autoencoder"],
  [24, "Q-öğrenme güncelleme kuralıyla bir durum-eylem değerini hesaplayabilir", "Computes a state-action value with the Q-learning update rule"],
  [25, "Matris ayrıştırmayla öğrenci-proje puanı tahmin edebilir", "Predicts a student-project rating with matrix factorisation"],
  [26, "Eşiği kaydırıp kesinlik, duyarlılık ve F1 değişimini hesaplayabilir", "Moves the threshold and computes the change in precision, recall and F1"],
  [27, "SHAP ile bir tahmini özelliklerin payına ayırıp yorumlayabilir", "Splits a prediction into feature contributions with SHAP and interprets it"],
  [28, "Boruta'da gölge özelliklerle gerçekten işe yarayan sensörleri seçebilir", "Selects genuinely useful sensors with Boruta's shadow features"],
  [29, "Kare kare nesne kimliği eşleştirip izden hız hesaplayabilir", "Matches object ids across frames and computes speed from a track"],
  [30, "Gövde açısı ve zaman penceresiyle kural tabanlı düşme alarmı kurabilir", "Builds a rule-based fall alarm from body angle and a time window"],
  [31, "Işın atma testiyle bir noktanın çokgen bölgede olup olmadığını belirleyebilir", "Decides with ray casting whether a point lies inside a polygon zone"],
  [32, "Kosinüs benzerliği ve eşikle yüz doğrulayıp yanlış kabul/ret dengesini yorumlayabilir", "Verifies faces with cosine similarity and a threshold and reads the false accept/reject trade-off"],
  [33, "Kelime vektörlerinde yakınlığı kosinüs benzerliğiyle ölçebilir", "Measures closeness of word vectors with cosine similarity"],
  [34, "Sorgu, anahtar, değer ve softmax ile dikkat ağırlıklarını hesaplayabilir", "Computes attention weights with query, key, value and softmax"],
  [35, "RAG akışında erişim ve üretim adımlarını sırayla açıklayabilir", "Explains the retrieval and generation steps of a RAG flow in order"],
  [36, "Ajan döngüsünü (düşün, araç çağır, gözle) bir görev üzerinde izleyebilir", "Follows the agent loop (think, call a tool, observe) on a task"],
  [37, "Model damıtmada öğretmenin yumuşak çıktılarının öğrenciye nasıl aktarıldığını gösterebilir", "Shows how a teacher's soft outputs transfer to a student in distillation"],
  [38, "İkili aramada adım sayısını log2(n) ile tahmin edebilir", "Estimates the step count of binary search as log2(n)"],
  [39, "Ekleme, birleştirme ve taban sıralamasının karmaşıklığını karşılaştırabilir", "Compares the complexity of insertion, merge and radix sort"],
  [40, "LRU önbellekte bir erişim dizisi için isabet ve ıska sayısını bulabilir", "Counts hits and misses of an LRU cache for an access sequence"],
  [41, "İşaretle-süpür ile köklerden ulaşılamayan nesneleri bulabilir", "Finds objects unreachable from the roots with mark-and-sweep"],
  [42, "Çağrı yığını, öbek ve closure arasındaki bellek farkını açıklayabilir", "Explains the memory difference between call stack, heap and closures"],
  [43, "Olay döngüsünde çıktı sırasını mikro ve makro görev kuyruklarından tahmin edebilir", "Predicts output order in the event loop from the micro and macro task queues"],
  [44, "Kilitlenme ve yarış durumunu koşullarından tanıyıp önlem önerebilir", "Recognises deadlock and race conditions from their conditions and proposes a fix"],
  [45, "Git'te dal açıp birleştirerek bir çakışmayı çözebilir", "Resolves a conflict by branching and merging in Git"],
  [46, "CI/CD hattında test ve canary aşamalarının sırasını gerekçelendirebilir", "Justifies the order of test and canary stages in a CI/CD pipeline"],
  [47, "Yük eşiğine göre otomatik ölçeklemenin kopya sayısını hesaplayabilir", "Computes replica count for autoscaling from a load threshold"],
  [48, "Jeton kovasıyla hız sınırı uygulayıp istek kabul/ret sayısını hesaplayabilir", "Applies a token-bucket rate limit and counts accepted and rejected requests"],
]

export const ML_UNIT_ROWS = ML_UNITS
export const ML_UNIT_OUTCOMES = unitOutcomes(ML_COURSE, 'lise', ML_UNITS)
