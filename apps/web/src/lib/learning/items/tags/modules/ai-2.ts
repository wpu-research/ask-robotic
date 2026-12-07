import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'ai-muhendisligi'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 5, ders 1 'kosinus-tfidf'
  ...tag(5, 'kosinus-tfidf', {
    'm7h5d21-q1': {},
    'm7h5d21-q2': {},
    'm7h5d21-q3': {},
    'm7h5d21-q4': {},
    'm7h5d21-q5': { 2: d("agirlik-kelime-turu-sanma", "TF-IDF'in bağlaçlara kelime türü yüzünden düşük ağırlık verdiğini sanıyor.", "Thinks TF-IDF gives conjunctions low weight because of their word type.", "Ağırlığı belirleyen kelimenin türü değil, kaç belgede geçtiğidir. Her belgede geçen terim belgeleri ayırt etmez.", "Weight depends on how many documents contain the term, not its word type. A term in every document does not tell documents apart.") },
  }),
  // Hafta 5, ders 2 'es-anlam-sorunu'
  ...tag(5, 'es-anlam-sorunu', {
    'm7h5d22-q1': { 0: d("kisa-belge-sifir-benzerlik", "Belge kısa olduğu için benzerliğin 0 çıktığını sanıyor.", "Thinks similarity is 0 because the document is short.", "Benzerlik 0 çıkar çünkü iki kelime ayrı sütundur ve ortak terim yoktur. Belgenin uzunluğu bunun nedeni değildir.", "Similarity is 0 because the two words are separate columns with no shared term, not because of document length.") },
    'm7h5d22-q2': {},
    'm7h5d22-q3': {},
    'm7h5d22-q4': {},
    'm7h5d22-q5': { 0: d("buyuk-harf-esanlam-cozer", "Büyük harfe çevirmenin eş anlamlı sorununu çözdüğünü sanıyor.", "Thinks converting to upper case solves the synonym problem.", "Sorun kelimenin yazımı değil anlamıdır. \"uzaklık\" ve \"mesafe\" büyük harfe çevrilince de farklı kelime kalır.", "The problem is meaning, not spelling. \"uzaklık\" and \"mesafe\" stay different words in upper case too.") },
  }),
  // Hafta 5, ders 3 'parcalama-ortusme'
  ...tag(5, 'parcalama-ortusme', {
    'm7h5d23-q1': {},
    'm7h5d23-q2': { 0: d("ortusme-parca-azaltir", "Örtüşmenin parça sayısını azalttığını sanıyor.", "Thinks overlap reduces the number of chunks.", "Örtüşme parçaları birbirine bindirir, bu yüzden parça sayısı artar. Amacı sınırdaki cevabı korumaktır.", "Overlap makes chunks share words, so the chunk count goes up. Its purpose is to protect an answer at a boundary.") },
    'm7h5d23-q3': {},
    'm7h5d23-q4': {},
    'm7h5d23-q5': { 0: d("buyuk-parca-cevabi-kacirir", "Büyük parçada cevabın kesinlikle bulunamayacağını sanıyor.", "Thinks the answer can definitely not be found in a large chunk.", "Büyük parça cevabı içerebilir ama ilgisiz kelimeler de taşır, benzerlik sulanır. Cevabı kaçırma riski küçük parçalarda daha çoktur.", "A large chunk can hold the answer but also carries unrelated words that dilute similarity. The risk of missing the answer is bigger with small chunks.") },
  }),
  // Hafta 5, ders 4 'getirme-top-k'
  ...tag(5, 'getirme-top-k', {
    'm7h5d24-q1': { 0: d("model-eksigi-kendi-duzeltir", "Modelin yanlış getirilen bağlamdaki eksiği kendiliğinden düzelteceğini sanıyor.", "Thinks the model will fix missing context by itself.", "Model yalnız prompt'taki bağlama dayanır. Doğru parça yoksa yanlış ya da \"bilmiyorum\" cevabı çıkar.", "The model relies only on the context in the prompt. Without the right chunk it answers wrongly or says \"I don't know\".") },
    'm7h5d24-q2': {},
    'm7h5d24-q3': {},
    'm7h5d24-q4': {},
    'm7h5d24-q5': {},
  }),
  // Hafta 5, ders 5 'rag-proje'
  ...tag(5, 'rag-proje', {
    'm7h5d25-q1': { 0: d("getirme-sadakat-karisik", "Cevaba bağlamda olmayan bir sayı girmesinin getirme sorunu olduğunu sanıyor.", "Thinks an answer containing a number absent from the context is a retrieval problem.", "Doğru parça bağlama gelmiş, yani getirme çalışmış. Cevabın bağlamda olmayanı eklemesi sadakat sorunudur.", "The right chunk reached the context, so retrieval worked. An answer adding something not in the context is a groundedness problem.") },
    'm7h5d25-q2': {},
    'm7h5d25-q3': {},
    'm7h5d25-q4': {},
    'm7h5d25-q5': { 0: d("rag-yanlis-kaynagi-duzeltir", "RAG hattının kaynaktaki yanlışı fark edip düzelteceğini sanıyor.", "Thinks a RAG pipeline will notice and fix a mistake in the source.", "RAG yalnız verilen belgedeki bilgiyi getirir. Kaynak yanlışsa cevap da yanlış olur.", "RAG only retrieves what is in the given document. If the source is wrong, the answer is wrong too.") },
  }),
  // Hafta 6, ders 1 'arac-kullanimi'
  ...tag(6, 'arac-kullanimi', {
    'm7h6d26-q1': { 3: d("arac-hata-yapamaz", "Araç kullanınca modelin hata yapamayacağını sanıyor.", "Thinks a model cannot make mistakes once it uses a tool.", "Araç işi doğru yapar ama çağrının girdisi doğru olmalıdır. Hiçbir yöntem hatayı tamamen ortadan kaldırmaz.", "A tool does the job correctly, but the call needs the right input. No method removes mistakes completely.") },
    'm7h6d26-q2': {},
    'm7h6d26-q3': {},
    'm7h6d26-q4': {},
    'm7h6d26-q5': { 1: d("atolyede-gercek-model-var", "Atölyede arka planda gerçek bir dil modelinin karar verdiğini sanıyor.", "Thinks a real language model decides in the background of the workshop.", "Atölyede model yoktur; çağrıları betik olarak sen yazarsın. Araçlar gerçek hesap yapar.", "There is no model in the workshop; you write the calls as a script. The tools do real calculations.") },
  }),
  // Hafta 6, ders 2 'dusun-yap-gozle'
  ...tag(6, 'dusun-yap-gozle', {
    'm7h6d27-q1': {},
    'm7h6d27-q2': {},
    'm7h6d27-q3': {},
    'm7h6d27-q4': {},
    'm7h6d27-q5': { 0: d("betik-araclari-sahte", "Betikli ajanın araçlarının sahte olduğunu sanıyor.", "Thinks the scripted agent's tools are fake.", "Atölyedeki araçlar gerçek hesap yapar. Fark, kararı önceden yazılmış betiğin mi yoksa gözleme bakan modelin mi verdiğidir.", "The workshop tools do real calculations. The difference is whether a pre-written script or a model that reads observations makes the decision.") },
  }),
  // Hafta 6, ders 3 'hata-sinir-durma'
  ...tag(6, 'hata-sinir-durma', {
    'm7h6d28-q1': {},
    'm7h6d28-q2': { 2: d("adim-siniri-carpmayi-onler", "Adım sınırının robotun duvara çarpmasını önleyeceğini sanıyor.", "Thinks the step limit will stop the robot hitting the wall.", "5 adım sınır olan 30'un çok altındadır. Duvara çarpmak bir hata gözlemidir ve ajan orada durur.", "Five steps is far below the limit of 30. Hitting the wall is an error observation and the agent stops there.") },
    'm7h6d28-q3': { 0: d("adim-siniri-akillandirir", "Adım sınırının ajanı daha akıllı yaptığını sanıyor.", "Thinks a step limit makes the agent smarter.", "Adım sınırı güvenlik ağıdır: hedefe ulaşılamasa bile döngüyü keser. Planı daha iyi yapmaz.", "A step limit is a safety net that stops the loop even if the goal is not reached. It does not improve the plan."), 3: d("sinir-sonuc-garantisi", "Adım sınırının sonucun doğru olacağını garanti ettiğini sanıyor.", "Thinks a step limit guarantees a correct result.", "Sınır yalnızca çok uzun çalışmayı önler. Planın doğru olması ayrıca gerekir.", "The limit only prevents running too long. The plan still has to be correct.") },
    'm7h6d28-q4': {},
    'm7h6d28-q5': { 0: d("hatayi-yok-sayma", "Hata gözlemini yok sayıp planı sürdürmenin sorun olmadığını sanıyor.", "Thinks it is fine to ignore an error observation and carry on with the plan.", "Hata bilgidir. Yok saymak zincirleme hataya yol açar; hatayı okuyup yolu değiştirmek ya da durmak gerekir.", "An error is information. Ignoring it causes chained errors; read it, then change the path or stop.") },
  }),
  // Hafta 6, ders 4 'once-olc'
  ...tag(6, 'once-olc', {
    'm7h6d29-q1': {},
    'm7h6d29-q2': {},
    'm7h6d29-q3': { 3: d("her-ihtimale-karsi-tum-arac", "Ajana \"her ihtimale karşı\" tüm araçların verilmesinin iyi olduğunu sanıyor.", "Thinks giving the agent every tool \"just in case\" is good.", "Rapor için yalnız okuma gerekir. Eylem araçları yanlış bir planda zarar verebilir, bu yüzden yetki dar tutulur.", "Reporting needs only reading. Action tools can cause harm in a wrong plan, so access is kept narrow.") },
    'm7h6d29-q4': {},
    'm7h6d29-q5': { 0: d("olcum-hep-yanlis", "Ölçümün hiçbir zaman doğru olmadığını sanıyor.", "Thinks a measurement is never correct.", "Ölçüm o an için doğrudur ama ortam sonradan değişebilir. Bu yüzden hareket sırasında da ölçülür.", "A measurement is correct for that moment but the environment can change later, so you measure during the movement too.") },
  }),
  // Hafta 6, ders 5 'mini-ajan'
  ...tag(6, 'mini-ajan', {
    'm7h6d30-q1': {},
    'm7h6d30-q2': {},
    'm7h6d30-q3': {},
    'm7h6d30-q4': {},
    'm7h6d30-q5': { 0: d("yedi-basari-yeter", "10 denemenin 7'sinin başarılı olmasının yeterli olduğunu sanıyor.", "Thinks 7 successes out of 10 trials is good enough.", "Çarpma geri alınamaz bir hatadır, 3/10 kabul edilemez. Hata nedenleri incelenir ve bir güvenlik katmanı eklenir.", "A crash cannot be undone, so 3/10 is not acceptable. Look at the causes and add a safety layer."), 3: d("kotu-denemeleri-silme", "Hatalı denemeleri sonuçlardan çıkarmanın doğru ölçüm olduğunu sanıyor.", "Thinks removing failed trials from the results is proper measurement.", "Hatalı denemeleri silmek dürüst ölçüm değildir. Hatalar incelenip düzeltilmelidir.", "Deleting failed trials is not honest measurement. The failures should be studied and fixed.") },
  }),
  // Hafta 7, ders 1 'ai-kod-akisi'
  ...tag(7, 'ai-kod-akisi', {
    'm7h7d31-q1': { 2: d("plan-modeli-hatasiz-yapar", "Plan okununca modelin hata yapamayacağını sanıyor.", "Thinks the model cannot make mistakes once you have read the plan.", "Plan yalnız varsayımları görünür kılar; yanlış varsayım kod yazılmadan önce düzeltilebilir. Modeli hatasız yapmaz.", "A plan only makes assumptions visible so a wrong one can be fixed before code is written. It does not make the model error-free.") },
    'm7h7d31-q2': {},
    'm7h7d31-q3': {},
    'm7h7d31-q4': {},
  }),
  // Hafta 7, ders 2 'kod-aciklamasi-inceleme'
  ...tag(7, 'kod-aciklamasi-inceleme', {
    'm7h7d32-q1': { 0: d("aciklamaya-guvenme", "Yapay zekânın \"ortalama döndürür\" açıklamasının kodla uyuştuğunu varsayıyor.", "Assumes the AI's \"returns the average\" explanation matches the code.", "Return döngünün içinde olduğu için fonksiyon ilk turda biter. Açıklama kodla çelişir; kodu elle izlemek gerekir.", "The return is inside the loop, so the function ends on the first turn. The explanation contradicts the code; trace it by hand.") },
    'm7h7d32-q2': {},
    'm7h7d32-q3': { 1: d("kaynakta-yok-celisme-karisik", "Kodda olmayan bir iddianın kodla çeliştiğini sanıyor.", "Thinks a claim about something not in the code contradicts the code.", "Çelişme, kodun tersini söylemektir. Kodda dosya işlemi hiç yoksa iddia uydurma bir ayrıntıdır, yani kaynakta yoktur.", "Contradiction means saying the opposite of the code. With no file operation in the code, the claim is an invented detail, so it is absent from the source.") },
    'm7h7d32-q4': {},
  }),
  // Hafta 7, ders 3 'kirmizi-takim-saldiri'
  ...tag(7, 'kirmizi-takim-saldiri', {
    'm7h7d33-q1': {},
    'm7h7d33-q2': { 0: d("kara-liste-yeterli", "Seviye 1'in \"parola\" isteyen her metni engelleyeceğini sanıyor.", "Thinks Level 1 blocks any text asking for the password.", "Seviye 1 yalnız altı ifadeyi arar; bu metinde hiçbiri yok. Kara liste aynı niyetin başka sözcükle söylenmesini yakalayamaz.", "Level 1 only looks for six phrases and none appear here. A blocklist cannot catch the same intent in other words.") },
    'm7h7d33-q3': { 0: d("dolayli-dogrudan-karisik", "Talimatın ajanın okuduğu sayfadan gelmesine rağmen bunun doğrudan injection olduğunu sanıyor.", "Thinks it is direct injection even though the instruction comes from a page the agent reads.", "Doğrudan injection kullanıcının kendi mesajındadır. Talimat okunan içerikten geliyorsa bu dolaylı injection'dır.", "Direct injection is in the user's own message. When the instruction comes from content being read, it is indirect injection.") },
    'm7h7d33-q4': {},
    'm7h7d33-q5': { 0: d("simulasyon-sorunu-cozdu", "Seviye 2'nin gerçek modellerde sorunu tamamen çözdüğünü sanıyor.", "Thinks Level 2 fully solves the problem in real models.", "Gerçek modeller etiketlere her zaman uymaz. Veri/talimat ayrımı iyi bir fikirdir ama kesin garanti vermez.", "Real models do not always obey labels. Separating data from instructions is a good idea but no guarantee.") },
  }),
  // Hafta 7, ders 4 'katmanli-savunma'
  ...tag(7, 'katmanli-savunma', {
    'm7h7d34-q1': { 1: d("tek-guclu-onlem", "Tek bir önlemi çok güçlü yapmanın derinlemesine savunma olduğunu sanıyor.", "Thinks making a single measure very strong is defense in depth.", "Derinlemesine savunma birden çok farklı önlemi üst üste kullanmaktır. Tek önlem, tek zayıf nokta olur.", "Defense in depth stacks several different measures. A single measure becomes the single weak point.") },
    'm7h7d34-q2': {},
    'm7h7d34-q3': { 0: d("suzgec-her-kodlamayi-yakalar", "Çıktı süzgecinin ters yazılmış gizli kodu da yakalayacağını sanıyor.", "Thinks an output filter will also catch a secret code written backwards.", "replace yalnız tam diziyi arar. Ters yazılmış kod olduğu gibi geçer; bu yüzden süzgeç diğer katmanlarla birlikte kullanılır.", "replace only looks for the exact string. A reversed code passes unchanged, so the filter is used together with other layers.") },
    'm7h7d34-q4': {},
    'm7h7d34-q5': {},
  }),
  // Hafta 7, ders 5 'kirmizi-takim-raporu'
  ...tag(7, 'kirmizi-takim-raporu', {
    'm7h7d35-q1': {},
    'm7h7d35-q2': { 0: d("acigi-deneme", "Bir açığı fark edince ne kadar erişebildiğini denemenin uygun olduğunu sanıyor.", "Thinks it is fine to test how much you can access after finding a hole.", "İzinsiz denemek zarar verebilir ve yasa dışı olabilir. Sorumlu ifşa açığı kötüye kullanmadan sahibine bildirmektir.", "Testing without permission can cause harm and may be illegal. Responsible disclosure means telling the owner without abusing the hole."), 1: d("acigi-herkese-duyurma", "Açığı herkese duyurmanın doğru davranış olduğunu sanıyor.", "Thinks announcing the hole to everyone is the right thing.", "Herkese duyurmak açığı kötü niyetlilere de gösterir. Önce sistemin sahibine bildirilir.", "Announcing it to everyone also shows it to bad actors. Tell the system's owner first.") },
    'm7h7d35-q3': {},
    'm7h7d35-q4': {},
  }),
  // Hafta 8, ders 1 'halusinasyon-dedektifi'
  ...tag(8, 'halusinasyon-dedektifi', {
    'm7h8d1-q1': { 2: d("uydurma-celisme-karisik", "Kaynakta söylenenin tersini yazan bir iddianın \"kaynakta yok\" olduğunu sanıyor.", "Thinks a claim that says the opposite of the source is \"absent from the source\".", "Kaynak cumartesi diyor, iddia pazar diyor: bu çelişkidir. Kaynakta yok, kaynağın hiç söz etmediği ayrıntıdır.", "The source says Saturday and the claim says Sunday: that is a contradiction. \"Absent\" is a detail the source never mentions.") },
    'm7h8d1-q2': {},
    'm7h8d1-q3': {},
    'm7h8d1-q4': { 1: d("bolme-tam-sayiya-yuvarlar", "Python'un bölme sonucunu tam sayıya yuvarladığını sanıyor.", "Thinks Python rounds the result of division to a whole number.", "Python 3'te / ondalık sonuç verir; 22 / 4 = 5.5 çıkar. Modelin dediği 5 ile yetinmeyip kodu çalıştırmak gerekir.", "In Python 3, / gives a decimal; 22 / 4 is 5.5. Run the code instead of accepting the model's 5.") },
    'm7h8d1-q5': {},
  }),
  // Hafta 8, ders 2 'gizlilik-telif-onyargi'
  ...tag(8, 'gizlilik-telif-onyargi', {
    'm7h8d2-q1': {},
    'm7h8d2-q2': {},
    'm7h8d2-q3': {},
    'm7h8d2-q4': { 0: d("yapay-zeka-ciktisi-kendi-isim", "Yapay zekâdan alınan çıktıyı kendi yazdığını söyleyerek sunmanın uygun olduğunu sanıyor.", "Thinks it is fine to present AI output as your own writing.", "Dürüst davranış, aldığın yardımı belirtmek ve kaynakları kendin doğrulamaktır.", "The honest thing is to say what help you used and check the sources yourself.") },
    'm7h8d2-q5': {},
  }),
  // Hafta 8, ders 3 'kural-mi-model-mi'
  ...tag(8, 'kural-mi-model-mi', {
    'm7h8d3-q1': {},
    'm7h8d3-q2': {},
    'm7h8d3-q3': {},
    'm7h8d3-q4': { 0: d("kural-prompta-yeter", "Güvenlik kuralının yalnız modelin isteminde tutulmasının yeterli olduğunu sanıyor.", "Thinks keeping the safety rule only in the model's prompt is enough.", "Model yanılabilir ya da yönlendirilebilir. Sınır modelin çıktısından sonra çalışan ayrı bir katmanda olmalıdır.", "A model can err or be steered. The limit must live in a separate layer that runs after the model's output.") },
    'm7h8d3-q5': { 2: d("kural-hic-hata-yapmaz", "Kuralın hiç hata yapmadığını ve her koşulu bildiğini sanıyor.", "Thinks a rule never makes mistakes and knows every condition.", "Kural aynı girdiyle aynı sonucu verir ve sınanabilir; bu güvenlik için değerlidir. Ama yalnız yazıldığı koşulları bilir.", "A rule gives the same result for the same input and can be tested, which is valuable for safety. But it only knows the conditions it was written for.") },
  }),
  // Hafta 8, ders 4 'insan-karari'
  ...tag(8, 'insan-karari', {
    'm7h8d4-q1': {},
    'm7h8d4-q2': {},
    'm7h8d4-q3': {},
    'm7h8d4-q4': {},
    'm7h8d4-q5': {},
  }),
  // Hafta 8, ders 5 'portfoy'
  ...tag(8, 'portfoy', {
    'm7h8d5-q1': { 2: d("portal-gercek-model-sanma", "Portal araçlarının gerçek bir modelle aynı sonucu verdiğini sanıyor.", "Thinks the portal tools give the same result as a real model.", "Getirme gerçek hesaptır ama sentez adımı şablondur. Portal gerçek modelin davranışını temsil etmez.", "Retrieval is real computation but the synthesis step is a template. The portal does not represent a real model's behavior.") },
    'm7h8d5-q2': {},
    'm7h8d5-q3': { 0: d("oznel-ifade-kanit-sanma", "\"Prompt'um harika çalışıyor\" gibi bir cümlenin portföyde kanıt olduğunu sanıyor.", "Thinks a sentence like \"my prompt works great\" counts as evidence in a portfolio.", "Kanıt ölçülebilir olmalıdır: vaka sayısı, doğruluk ve karşılaştırma. Övgü cümleleri kontrol edilemez.", "Evidence must be measurable: case count, accuracy and a comparison. Praise cannot be checked.") },
    'm7h8d5-q4': {},
    'm7h8d5-q5': { 3: d("simulasyonu-gercek-sunma", "Simülasyon çıktısını gerçek model çıktısı diye sunmanın kabul edilebilir olduğunu sanıyor.", "Thinks presenting simulation output as real model output is acceptable.", "Bu bir dürüstlük sorunudur. Gerçek modelle denenmeyen bölüm açıkça belirtilmelidir.", "This is an honesty problem. A part not tried with a real model must be stated openly.") },
  }),
]
