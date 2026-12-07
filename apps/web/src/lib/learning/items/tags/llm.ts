// Kaynaklar: toplu işleme %50 / <1 saat https://platform.claude.com/docs/en/build-with-claude/batch-processing ; araç hatası (is_error) https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
// LLM dersi quiz maddesi etiketleri. Şık numaraları units-*.ts sırasını izler (0 tabanlı).
import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('llm')

export const LLM_ITEM_TAGS: ItemTag[] = [
  // Ü1 tokenlar, bağlam, maliyet
  tag(1, 1, ['u01.bpe-birlestirme'], {
    1: d('bpe-uzun-kelime-silme', "BPE'nin uzun kelimeleri sözlükten attığını sanıyor.", 'Thinks BPE removes long words from the vocabulary.', 'BPE hiçbir şey çıkarmaz; en sık bitişik çifti yeni bir parça olarak ekler.', 'BPE removes nothing; it adds the most frequent adjacent pair as a new piece.'),
    2: d('bpe-alfabetik-sanma', 'BPE\'nin kelimeleri alfabetik sıraya dizdiğini sanıyor.', 'Thinks BPE sorts words alphabetically.', 'Sıralama değil sıklık belirleyicidir: her adımda en sık çift birleştirilir.', 'Frequency, not ordering, decides: each step merges the most frequent pair.'),
    3: d('bpe-rastgele-numara', 'Harflere rastgele numara vermenin BPE olduğunu sanıyor.', 'Thinks assigning random numbers to letters is BPE.', 'Numara vermek kimlik atamaktır; BPE sayımla çift birleştirerek parça üretir.', 'Numbering assigns ids; BPE builds pieces by counting and merging pairs.'),
  }),
  tag(1, 2, ['u01.turkce-token-sayisi'], {
    0: d('turkce-kisa-sanma', 'Türkçe cümlelerin daha kısa olduğu için token sayısının az olacağını sanıyor.', 'Thinks Turkish sentences are shorter so they use fewer tokens.', "Sondan eklemeli kelimeler uzar ve ş/ğ/ı gibi harfler UTF-8'de iki bayttır; token sayısı artar.", 'Agglutinative words are longer and letters like ş/ğ/ı take two UTF-8 bytes; token count rises.'),
    2: d('turkce-okuyamama', 'Modelin Türkçeyi okuyamadığını sanıyor.', 'Thinks the model cannot read Turkish.', 'Mesele okuma değil tokenlaştırmadır: Türkçe daha çok parçaya bölünür.', 'The issue is tokenization, not reading: Turkish splits into more pieces.'),
    3: d('turkce-noktalama-yok', 'Türkçede noktalama olmadığını sanıyor.', 'Thinks Turkish has no punctuation.', 'Türkçede noktalama vardır; token farkı ekler ve iki baytlık harflerden gelir.', 'Turkish has punctuation; the gap comes from suffixes and two-byte letters.'),
  }),
  tag(1, 3, ['u01.token-maliyeti'], {
    0: d('maliyet-tek-fiyat', 'Giriş ve çıkış tokenlarını tek bir fiyatla hesaplıyor.', 'Prices input and output tokens with one single rate.', 'Giriş (2 $) ve çıkış (10 $) ayrı fiyatlanır. 0,0064 $ hiçbir doğru yoldan çıkmaz: 6400 tokenın tamamı en ucuz fiyatla bile 6400 × 2 / 1 000 000 = 0,0128 $ eder.', 'Input ($2) and output ($10) are priced separately. $0.0064 cannot come from a correct route: even all 6400 tokens at the cheaper rate cost 6400 × 2 / 1,000,000 = $0.0128.'),
    1: d('maliyet-yalniz-giris', 'Yalnız giriş tokenlarının ücretlendiğini sanıyor.', 'Thinks only input tokens are billed.', '6000 × 2 / 1 000 000 = 0,012 $ yalnız girişi verir; çıkış 400 × 10 / 1 000 000 = 0,004 $ eklenir.', '6000 × 2 / 1,000,000 = $0.012 is input only; output adds 400 × 10 / 1,000,000 = $0.004.'),
    3: d('maliyet-milyon-olcegi', 'Milyon token ölçeğini yanlış uyguluyor.', 'Misapplies the per-million token scale.', 'Fiyat milyon token başınadır: toplam 0,012 + 0,004 = 0,016 $; 0,04 $ ölçek hatasıdır.', 'Prices are per million tokens: total 0.012 + 0.004 = $0.016; $0.04 is a scale error.'),
  }),
  tag(1, 4, ['u01.baglam-penceresi'], {
    0: d('pencere-sistem-disi', 'Sistem promptunun pencereye girmediğini sanıyor.', 'Thinks the system prompt is outside the window.', 'Sistem promptu da istekte gönderilir ve pencereden yer tutar.', 'The system prompt is sent in the request and uses window space.'),
    1: d('pencere-gecmis-disi', 'Sohbet geçmişinin pencereye girmediğini sanıyor.', 'Thinks chat history is outside the window.', 'Geçmiş her istekte yeniden gönderilir; pencereye dahildir.', 'History is resent with every request, so it counts toward the window.'),
    2: d('pencere-cevap-disi', 'Üretilen cevabın pencereye sayılmadığını sanıyor.', 'Thinks the generated answer does not count toward the window.', 'Cevap tokenları da aynı pencerede yer tutar.', 'Answer tokens also occupy the same window.'),
  }),
  // Ü2 gömmeler
  tag(2, 1, ['u02.kosinus-benzerlik'], {
    0: d('kosinus-bir-eksi', 'Kosinüsü 1 - nokta çarpımı olarak hesaplıyor.', 'Computes cosine as 1 minus the dot product.', 'Birim vektörlerde kosinüs doğrudan nokta çarpımıdır: 0,92; 1 - 0,92 = 0,08 uzaklıktır.', 'For unit vectors cosine is the dot product itself: 0.92; 1 - 0.92 = 0.08 is a distance.'),
    1: d('kosinus-yariya-bolme', 'Nokta çarpımını ikiye bölmek gerektiğini sanıyor.', 'Thinks the dot product must be halved.', 'Uzunluklar 1 olduğundan bölünecek bir çarpan yoktur; kosinüs 0,92 kalır.', 'With lengths of 1 there is nothing to divide by; cosine stays 0.92.'),
    3: d('kosinus-ikiye-katlama', 'Kosinüsün iki vektör için ikiye katlandığını sanıyor.', 'Thinks cosine doubles across two vectors.', 'Kosinüs en çok 1 olabilir; 1,84 bu aralığın dışındadır.', 'Cosine is at most 1; 1.84 is outside that range.'),
  }),
  tag(2, 2, ['u02.kosinus-benzerlik'], {
    1: d('kosinus-uzunluk-sabitleme', 'Uzunluğun her zaman sabit bir değere zorlandığını sanıyor.', 'Thinks length is always forced to a fixed value.', 'Uzunluk sabitlenmez; nokta çarpımı uzunlukların çarpımına bölünerek etkisi giderilir.', 'Length is not fixed; the dot product is divided by the product of lengths, cancelling it.'),
    2: d('kosinus-siralama', 'Kosinüsün vektörleri sıraladığını sanıyor.', 'Thinks cosine sorts vectors.', 'Kosinüs bir sıralama değil, iki vektör arasındaki açının ölçüsüdür.', 'Cosine is not sorting; it measures the angle between two vectors.'),
    3: d('kosinus-ilk-boyut', 'Yalnız ilk boyuta bakıldığını sanıyor.', 'Thinks only the first dimension is used.', 'Nokta çarpımı tüm boyutları toplar; hiçbiri atlanmaz.', 'The dot product sums over all dimensions; none is skipped.'),
  }),
  tag(2, 3, ['u02.ogretim-gommesi-siniri'], {
    0: d('gomme-ortak-kelime-yanilgi', 'Ortak kelimeli cümlelerde de yanıldığını sanıyor.', 'Thinks it also fails on sentences with shared words.', 'Kelime gövdelerini ve harf üçlülerini karmayla 64 boyuta atadığı için ortak kelime/ek paylaşan cümleler yakın düşer; bu yüzey örtüşmesini yakalamaktır, sorulan zayıflık değil. Sorulan sınır, ortak yüzeyi olmayan eş anlamlılardır (kelime sırası ve olumsuzluğa duyarsızlık ayrı bir sınırdır).', 'It hashes word stems and letter trigrams into 64 dimensions, so sentences sharing words or suffixes land close; that is capturing surface overlap, not the weakness asked about. The asked limit is synonyms with no shared surface (insensitivity to word order and negation is a separate limit).'),
    2: d('gomme-ayni-cumle', 'Aynı cümlenin iki kopyasında yanılabileceğini sanıyor.', 'Thinks it can fail on two copies of the same sentence.', 'Aynı metin aynı vektörü verir; kosinüs 1 olur.', 'Identical text gives the identical vector; cosine is 1.'),
  }),
  tag(2, 4, ['u02.gomme-model-gecisi'], {
    0: d('gomme-yalniz-yeni-belge', 'Yalnız yeni belgeleri yeni modelle gömmenin yeteceğini sanıyor.', 'Thinks embedding only new documents with the new model is enough.', 'Karışık dizinde iki farklı uzay olur ve benzerlikler anlamsızlaşır; hepsi yeniden üretilmeli.', 'A mixed index has two different spaces and similarities become meaningless; rebuild everything.'),
    1: d('gomme-eski-model-soru', 'Soruları eski modelle gömmeye devam edebileceğini sanıyor.', 'Thinks queries can keep using the old model.', "Sorgu ve belge aynı modelle gömülmelidir; farklı modellerin uzayları uyuşmaz.", "Queries and documents must use the same model; different models' spaces do not align."),
    2: d('gomme-esik-sabit', 'Eşiğin model değişse de aynı kalabileceğini sanıyor.', 'Thinks the threshold can stay the same across models.', 'Skor dağılımı modele göre değişir; eşik altın kümeyle yeniden ayarlanmalı.', 'Score distributions differ by model; re-tune the threshold with the gold set.'),
  }),
  // Ü3 prompt kalıpları
  tag(3, 1, ['u03.veri-talimat-ayirma'], {
    0: d('etiket-token-tasarrufu', 'Etiketlerin token tasarrufu sağladığını sanıyor.', 'Thinks tags save tokens.', 'Etiketler ek token tutar; amaç veri sınırını belirlemektir.', 'Tags cost extra tokens; the purpose is marking where data ends.'),
    2: d('etiket-api-zorunlu', "API'nin etiketsiz metni reddettiğini sanıyor.", 'Thinks the API rejects untagged text.', 'API etiket şartı koymaz; etiket modelin veriyi talimattan ayırmasına yardım eder.', 'The API requires no tags; tags help the model separate data from instructions.'),
    3: d('etiket-hiz', 'Etiketlerin cevabı hızlandırdığını sanıyor.', 'Thinks tags speed up the answer.', 'Etiketler hız değil güvenlik ve netlik sağlar.', 'Tags give safety and clarity, not speed.'),
  }),
  tag(3, 2, ['u03.kalip-secimi'], {
    0: d('kalip-sifir-atis', 'Örnek vermenin sıfır atış olduğunu sanıyor.', 'Thinks giving examples is zero-shot.', 'Sıfır atışta örnek yoktur; iki örnek göstermek birkaç örnekli kalıptır.', 'Zero-shot has no examples; showing two examples is few-shot.'),
    1: d('kalip-adim-plani', 'Örnekli biçim göstermeyi adım adım plan sanıyor.', 'Mistakes format examples for a step-by-step plan.', 'Adım planı süreci tarif eder; burada girdi/çıktı örnekleri gösterilir.', 'A step plan describes a process; here input/output examples are shown.'),
    3: d('kalip-rol-kurallar', 'Örneklerle biçim göstermeyi rol ve kurallar sanıyor.', 'Mistakes examples for role and rules.', 'Rol ve kurallar tarifle yönlendirir; örnek vererek göstermek birkaç örnekli kalıptır.', 'Role and rules instruct by description; instruction by examples is few-shot.'),
  }),
  tag(3, 3, ['u03.sistem-promptu-icerigi'], {
    1: d('sistem-kullanici-sorusu', 'Kullanıcının anlık sorusunu sistem promptuna koymak gerektiğini sanıyor.', 'Thinks the current user question belongs in the system prompt.', 'Soru her istekte değişir; değişen içerik mesajlarda, sabit kurallar sistem promptunda durur.', 'The question changes each request; changing content goes in messages, fixed rules in the system prompt.'),
    2: d('sistem-saat', 'Günün saatini sistem promptuna koymanın uygun olduğunu sanıyor.', 'Thinks the time of day belongs in the system prompt.', 'Değişen saat önbellek ön ekini bozar; mesajlara konmalı.', 'A changing time breaks the cache prefix; put it in messages.'),
    3: d('sistem-rastgele-ornek', 'Rastgele bir örneğin sistem promptunda olabileceğini sanıyor.', 'Thinks a random example can live in the system prompt.', 'Sistem promptu kararlı olmalı; rastgele içerik kararsızlık getirir.', 'The system prompt should be stable; random content adds instability.'),
  }),
  tag(3, 4, ['u03.uydurmayi-azaltma'], {
    0: d('uydurma-her-zaman-cevap', '"Her zaman cevap ver" kuralının doğruluğu artıracağını sanıyor.', 'Thinks "always answer" improves accuracy.', 'Bu kural bilinmeyende de cevap uydurmaya iter; çıkış yolu "bilmiyorum" demektir.', 'It pushes the model to invent answers when unsure; the way out is saying "I do not know".'),
    1: d('uydurma-uzun-yaz', '"Uzun yaz" kuralının uydurmayı azalttığını sanıyor.', 'Thinks "write long" reduces fabrication.', 'Uzun cevap daha çok uydurma alanı açar; kural belirsizlikte ne yapılacağını söylemeli.', 'Longer answers leave more room to invent; the rule should say what to do when unsure.'),
    2: d('uydurma-yaratici-ol', '"Yaratıcı ol" kuralının güvenli olduğunu sanıyor.', 'Thinks "be creative" is safe.', 'Yaratıcılık kaynak dışı üretimi teşvik eder ve uydurmayı artırır.', 'Creativity encourages output beyond the source and raises fabrication.'),
  }),
  // Ü4 yapılandırılmış çıktı
  tag(4, 1, ['u04.sema-kurallari'], {
    0: d('sema-required-sanma', 'Değerin eksik alan hatası verdiğini sanıyor.', 'Thinks the value gives a missing-field error.', 'Alan mevcut ama türü yanlış; required eksik alanda verilir.', 'The field exists but has the wrong type; required fires on a missing field.'),
    2: d('sema-enum-sanma', 'Hatanın enum olduğunu sanıyor.', 'Thinks the error is enum.', 'Sorun izinli değer listesi değil; "88" bir string ve integer bekleniyor, tür hatası.', 'The issue is not an allowed-value list; "88" is a string where integer is expected: a type error.'),
    3: d('sema-pattern-sanma', 'Hatanın pattern olduğunu sanıyor.', 'Thinks the error is pattern.', 'Pattern bir string desenini denetler; burada türün kendisi uyuşmuyor.', 'Pattern checks a string against a regex; here the type itself mismatches.'),
  }),
  tag(4, 2, ['u04.sema-kurallari'], {
    1: d('ekstra-hepsi-opsiyonel', "additionalProperties: false'ın tüm alanları isteğe bağlı yaptığını sanıyor.", 'Thinks additionalProperties: false makes all fields optional.', 'Zorunluluğu required belirler; bu anahtar tanımsız alanları engeller.', 'required controls mandatory fields; this key blocks undeclared ones.'),
    2: d('ekstra-bos-dizi', 'Bu anahtarın dizilerin boş olmasını engellediğini sanıyor.', 'Thinks this key forbids empty arrays.', 'Dizi uzunluğu minItems ile sınırlanır; bu anahtar nesne alanlarıyla ilgilidir.', 'Array length is limited by minItems; this key concerns object properties.'),
    3: d('ekstra-yuvarlama', 'Bu anahtarın sayıları yuvarladığını sanıyor.', 'Thinks this key rounds numbers.', 'Doğrulayıcı değer dönüştürmez, yalnız denetler.', 'A validator checks values; it does not transform them.'),
  }),
  tag(4, 3, ['u04.onarim-dongusu-siniri'], {
    0: d('deneme-api-limiti', "API'nin ikiden fazla denemeyi reddettiğini sanıyor.", 'Thinks the API rejects more than two attempts.', 'Böyle bir API kuralı yok; sınırı maliyet ve gecikme için biz koyarız.', 'There is no such API rule; we set the limit for cost and latency.'),
    1: d('deneme-sema-degismesin', 'Sınırın şemayı sabit tutmak için olduğunu sanıyor.', 'Thinks the limit is to keep the schema unchanged.', 'Sınır şemayla ilgisizdir; her deneme yeni bir istek ve yeni maliyettir.', 'The limit is unrelated to the schema; each retry is a new request and new cost.'),
    3: d('deneme-json-kisa', "Sınırın JSON'u kısaltmak için olduğunu sanıyor.", 'Thinks the limit is to shorten the JSON.', 'Deneme sayısı çıktının uzunluğunu değil, harcanan istek sayısını sınırlar.', 'Attempt count limits the number of requests, not output length.'),
  }),
  tag(4, 4, ['u04.sinirda-dogrulama'], {
    0: d('dogrulama-asla-gerekmez', 'Yapılandırılmış çıktı varsa doğrulamanın asla gerekmediğini sanıyor.', 'Thinks validation is never needed with structured output.', 'Veri önbellekten, eski sürümden ya da başka yoldan gelebilir; sınırda doğrulama sürer.', 'Data may come from cache, an older version or another path; keep validating at the boundary.'),
    1: d('dogrulama-yalniz-ingilizce', 'Doğrulamanın yalnız İngilizce metinde gerektiğini sanıyor.', 'Thinks validation is only needed for English text.', 'Doğrulama dilden bağımsızdır; şema uyumunu denetler.', 'Validation is language-independent; it checks schema conformance.'),
    2: d('dogrulama-yalniz-diziler', 'Yalnız dizilerin doğrulanması gerektiğini sanıyor.', 'Thinks only arrays need validation.', 'Her tür alan (sayı, metin, nesne) hatalı gelebilir.', 'Any field type (number, string, object) can arrive wrong.'),
  }),
  // Ü5 RAG
  tag(5, 1, ['u05.parca-ortusmesi'], {
    0: d('ortusme-dizin-kucultur', 'Örtüşmenin dizini küçülttüğünü sanıyor.', 'Thinks overlap shrinks the index.', 'Örtüşme aynı metni iki parçada tutar; dizin küçülmez, biraz büyür.', 'Overlap keeps the same text in two chunks; the index grows slightly.'),
    2: d('ortusme-gomme-hizi', 'Örtüşmenin gömmeyi hızlandırdığını sanıyor.', 'Thinks overlap speeds up embedding.', 'Daha çok metin gömüleceği için hız artmaz; amaç sınırdaki bilgiyi korumaktır.', 'More text gets embedded, so speed does not improve; the goal is protecting boundary information.'),
    3: d('ortusme-kisa-cevap', 'Örtüşmenin cevabı kısalttığını sanıyor.', 'Thinks overlap shortens the answer.', 'Örtüşme arama adımında parça bütünlüğü içindir; cevap uzunluğuna etkisi yoktur.', 'Overlap serves chunk integrity in retrieval; it does not affect answer length.'),
  }),
  tag(5, 2, ['u05.bilmiyorum-esigi'], {
    1: d('esik-yine-de-cevap', 'En yakın parçayla yine de cevap üretmenin makul olduğunu sanıyor.', 'Thinks answering with the nearest chunk anyway is reasonable.', 'Eşiği geçen parça yoksa dayanak da yoktur; cevap uydurma olur.', 'If no chunk passes the threshold there is no grounding; the answer would be fabricated.'),
    2: d('esik-sifirlama', 'Eşiğin otomatik sıfırlanabileceğini sanıyor.', 'Thinks the threshold can be reset automatically.', 'Eşik sıfırlanınca her parça geçer ve bilmiyorum davranışı ortadan kalkar.', 'Resetting the threshold lets every chunk pass and removes the "I do not know" behavior.'),
    3: d('esik-yok-sayma', 'Soruyu yok saymanın uygun olduğunu sanıyor.', 'Thinks ignoring the question is fine.', 'Kullanıcıya cevap verilmeli: "notlarda yok" demek dürüst bir cevaptır.', 'The user deserves a reply: saying "not in the notes" is an honest answer.'),
  }),
  tag(5, 3, ['u05.hibrit-siralama'], {
    0: d('hibrit-uzunluk-tarih', 'Hibrit sıralamanın uzunluk ve tarihe baktığını sanıyor.', 'Thinks hybrid ranking uses length and date.', 'Hibrit sıralama vektör benzerliği ile anahtar kelime örtüşmesini birleştirir.', 'Hybrid ranking combines vector similarity with keyword overlap.'),
    1: d('hibrit-token-fiyat', 'Token sayısı ve fiyatın sıralama sinyali olduğunu sanıyor.', 'Thinks token count and price are ranking signals.', 'Bunlar maliyet ölçüleridir; ilgi sıralamasına girmezler.', 'Those are cost measures; they do not enter relevance ranking.'),
    3: d('hibrit-yazar-baslik', 'Yazar ve başlığın birleştirilen sinyaller olduğunu sanıyor.', 'Thinks author and title are the combined signals.', 'Bunlar üst veridir; hibritin iki sinyali vektör benzerliği ve anahtar kelime örtüşmesidir.', 'Those are metadata; the two hybrid signals are vector similarity and keyword overlap.'),
  }),
  tag(5, 4, ['u05.arama-olcumu'], {
    0: d('olcum-cevap-uzunlugu', 'Cevap uzunluğunun arama kalitesini ölçtüğünü sanıyor.', 'Thinks answer length measures retrieval quality.', 'Uzunluk doğru parçanın bulunup bulunmadığını söylemez; isabet@k bunu ölçer.', 'Length does not say whether the right chunk was found; hit@k does.'),
    1: d('olcum-sicaklik', 'Sıcaklığın arama kalitesi ölçüsü olduğunu sanıyor.', 'Thinks temperature measures retrieval quality.', 'Sıcaklık üretimin rastgeleliğidir; arama adımıyla ilgisizdir.', 'Temperature is generation randomness; it is unrelated to retrieval.'),
    2: d('olcum-yanit-suresi', 'Yanıt süresinin arama kalitesini gösterdiğini sanıyor.', 'Thinks response time shows retrieval quality.', 'Süre hızı ölçer, doğruluğu değil.', 'Time measures speed, not correctness.'),
  }),
  // Ü6 araç kullanımı
  tag(6, 1, ['u06.arac-cagrisi-dongusu'], {
    0: d('arac-model-calistirir', 'Modelin aracı kendisinin çalıştırdığını sanıyor.', 'Thinks the model runs the tool itself.', 'Kullanıcı tanımlı araçta model yalnız çağrı ve argüman üretir; çalıştırmak uygulamanın işidir.', "For user-defined tools the model only emits the call and arguments; running it is the app's job."),
    2: d('arac-tarayici-sanma', 'Aracı her zaman kullanıcının tarayıcısının çalıştırdığını sanıyor.', "Thinks the user's browser always runs the tool.", 'Araç, çağrıyı alan uygulama kodunda çalışır; yeri tarayıcı olmak zorunda değildir.', 'The tool runs in the app code that receives the call; it need not be the browser.'),
    3: d('arac-sonuc-tahmin', 'Araç sonucunun tahmin edildiğini sanıyor.', 'Thinks the tool result is guessed.', 'Sonuç gerçek bir çalıştırmadan gelir ve tool_result olarak modele geri verilir.', 'The result comes from a real execution and is returned as a tool_result.'),
  }),
  tag(6, 2, ['u06.arac-hata-yonetimi'], {
    0: d('hata-sessiz-devam', 'Hatayı gizleyip döngüyü sessizce sürdürmenin uygun olduğunu sanıyor.', 'Thinks hiding the error and continuing silently is fine.', 'Yutulan hata, modelin eksik sonucu tahminle doldurma riskini doğurur; hata is_error: true işaretli tool_result ile bildirilir, model de yeniden deneyebilir ya da durumu kullanıcıya söyler.', 'A swallowed error risks the model filling the missing result with guesses; report it as a tool_result with is_error: true so the model can retry or tell the user.'),
    1: d('hata-rastgele-sonuc', 'Hata yerine rastgele bir sonuç göndermenin işe yarayacağını sanıyor.', 'Thinks sending a random result instead of the error works.', 'Sahte sonuç modeli yanlış bilgiyle devam ettirir.', 'A fake result makes the model proceed on false information.'),
    3: d('hata-sistem-promptu', 'Hatada sistem promptunu yeniden göndermenin çözüm olduğunu sanıyor.', 'Thinks resending the system prompt solves an error.', 'Sistem promptu hata bilgisi taşımaz; model hatayı tool_result ile öğrenir.', 'The system prompt carries no error information; the model learns of it via tool_result.'),
  }),
  tag(6, 3, ['u06.adim-siniri'], {
    1: d('sinir-kaldirma', 'Ajanın sınırı kendisinin kaldırabileceğini sanıyor.', 'Thinks the agent can lift the limit itself.', 'Sınır bir güvenlik önlemidir; ajan onu aşmaz.', 'The limit is a safety measure; the agent does not override it.'),
    2: d('sinir-tahmin-cevap', 'Tahmini bir cevap uydurmanın kabul edilebilir olduğunu sanıyor.', 'Thinks inventing a guessed answer is acceptable.', 'İş bitmediyse dürüst olan, elindeki bulguları ve bitiremediğini bildirmektir.', 'If unfinished, the honest move is reporting findings so far and what remains.'),
    3: d('sinir-bastan-baslama', 'Sınıra ulaşınca baştan başlamanın uygun olduğunu sanıyor.', 'Thinks restarting at the limit is appropriate.', 'Baştan başlamak sınırı etkisiz kılar ve maliyeti büyütür.', 'Restarting defeats the limit and inflates cost.'),
  }),
  tag(6, 4, ['u06.ajan-mi-akis-mi'], {
    0: d('akis-acik-uclu', 'Açık uçlu araştırmanın sabit akışla yapılabileceğini sanıyor.', 'Thinks open-ended research fits a fixed workflow.', 'Adımları baştan bilinmeyen işler ajan ister; sabit akış adımlar belliyse uygundur.', 'Tasks whose steps are unknown need an agent; fixed workflows suit known steps.'),
    1: d('akis-hata-arama', 'Bilinmeyen kod tabanında hata aramanın sabit akış olduğunu sanıyor.', 'Thinks hunting a bug in an unknown codebase is a fixed workflow.', 'Her adım bir öncekinin bulgusuna bağlıdır; bu ajan işidir.', 'Each step depends on the previous finding; that is agent work.'),
    2: d('akis-degisen-plan', 'Adımları değişen planlamanın sabit akışa uygun olduğunu sanıyor.', 'Thinks planning with changing steps fits a fixed workflow.', 'Adımlar değişiyorsa sabit sıralama yetmez; ajan gerekir.', 'If steps vary, a fixed sequence will not do; an agent is needed.'),
  }),
  // Ü7 değerlendirme
  tag(7, 1, ['u07.eslesme-metrikleri'], {
    0: d('esles-ikisi-bir', 'Büyük harf ve noktanın tam eşleşmede de önemsiz olduğunu sanıyor.', 'Thinks case and period do not matter even for exact match.', 'Tam eşleşme karakter karakter karşılaştırır: "Yüzde 10." ≠ "yüzde 10", puan 0.', 'Exact match compares character by character: "Yüzde 10." ≠ "yüzde 10", score 0.'),
    1: d('esles-ikisi-sifir', 'Normalize eşleşmenin de 0 verdiğini sanıyor.', 'Thinks normalized match also gives 0.', 'Normalize edince küçük harf ve noktasız hâl aynı olur; puan 1.', 'After normalization (lowercase, no period) they are equal; score 1.'),
    3: d('esles-ters-sira', 'Tam eşleşmenin 1, normalizenin 0 vereceğini sanıyor.', 'Thinks exact gives 1 and normalized gives 0.', 'Normalize eşleşme daha toleranslıdır; tam eşleşme başarısızken normalize başarılı olur, tersi olmaz.', 'Normalized match is more lenient; it can pass where exact fails, not the reverse.'),
  }),
  tag(7, 2, ['u07.eslesme-metrikleri'], {
    1: d('f1-kucuk-deger', "F1'in iki değerden küçüğüne eşit olduğunu sanıyor.", 'Thinks F1 equals the smaller of the two values.', 'F1 harmonik ortalamadır: 2 × 0,5 × 1 / 1,5 ≈ 0,67.', 'F1 is a harmonic mean: 2 × 0.5 × 1 / 1.5 ≈ 0.67.'),
    2: d('f1-aritmetik-ortalama', "F1'i aritmetik ortalama sanıyor.", 'Thinks F1 is the arithmetic mean.', '(0,5 + 1) / 2 = 0,75 aritmetik ortalamadır; F1 harmonik ortalama olduğundan 0,67 çıkar.', '(0.5 + 1) / 2 = 0.75 is the arithmetic mean; F1 is harmonic, giving 0.67.'),
    3: d('f1-yuksek-olan', "F1'in yüksek değere eşit olduğunu sanıyor.", 'Thinks F1 equals the higher value.', 'F1 düşük değere daha duyarlıdır ve burada 1,00 olamaz; 0,67 çıkar.', 'F1 is pulled toward the lower value and cannot be 1.00 here; it is 0.67.'),
  }),
  tag(7, 3, ['u07.hakem-dogrulama'], {
    0: d('hakem-uzun-prompt', 'Daha uzun prompt yazmanın hakemi güvenilir yapacağını sanıyor.', 'Thinks a longer prompt makes the judge reliable.', 'Güvenilirlik insan puanlarıyla uyumla ölçülür; prompt uzunluğu bunu garanti etmez.', 'Reliability is measured by agreement with human scores; prompt length does not guarantee it.'),
    2: d('hakem-sicaklik', 'Sıcaklığı artırmanın hakemi iyileştireceğini sanıyor.', 'Thinks raising temperature improves the judge.', 'Sıcaklık artınca kararlar daha tutarsız olur; doğruluk kanıtı değildir.', 'Higher temperature makes judgments less consistent; it is no evidence of accuracy.'),
    3: d('hakem-kendi-cevabi', 'Hakemi kendi cevabını puanlamaya zorlamanın uygun olduğunu sanıyor.', 'Thinks making the judge score its own answer is fine.', 'Modeller kendi çıktılarını kayırabilir; bu önyargıyı artırır.', 'Models can favor their own output; this adds bias.'),
  }),
  tag(7, 4, ['u07.dayanaklilik-kontrolu'], {
    0: d('dayanak-yazim', 'Dayanaklılık kontrolünün yazım hatası yakaladığını sanıyor.', 'Thinks groundedness catches spelling errors.', 'Kontrol cevaptaki iddianın kaynakta olup olmadığına bakar, yazıma değil.', 'It checks whether a claim is in the source, not spelling.'),
    1: d('dayanak-yavas', 'Yavaş cevabı yakaladığını sanıyor.', 'Thinks it catches slow answers.', 'Süre bir hız ölçüsüdür; dayanaklılık içerik kaynağını denetler.', 'Time is a speed metric; groundedness checks content sourcing.'),
    2: d('dayanak-uzun', 'Uzun cevabı yakaladığını sanıyor.', 'Thinks it catches long answers.', 'Uzunluk dayanaklılıkla ilgisizdir; kaynakta olmayan sayı yakalanır.', 'Length is unrelated; a number absent from the source is what gets caught.'),
  }),
  // Ü8 güvenlik ve gizlilik
  tag(8, 1, ['u08.tckn-saglama'], {
    0: d('tckn-yine-de-maskele', 'Desene uyan her 11 haneli sayının maskelenmesi gerektiğini sanıyor.', 'Thinks every 11-digit pattern match must be masked.', 'Sağlama tutmuyorsa büyük olasılıkla kimlik numarası değildir; maskelemek yanlış pozitif üretir.', 'If the check digits fail it is most likely not an ID number; masking creates a false positive.'),
    2: d('tckn-istegi-reddet', 'İsteği reddetmenin doğru olduğunu sanıyor.', 'Thinks rejecting the request is correct.', 'Kimlik numarası olmayan bir sayı yüzünden istek reddedilmez; yalnız maskelenmez.', 'A number that is not an ID is no reason to reject; it is just not masked.'),
    3: d('tckn-duzelt', 'Numarayı düzeltmenin uygun olduğunu sanıyor.', 'Thinks correcting the number is appropriate.', 'Kullanıcı verisi değiştirilmez; sağlama hatası numaranın kimlik olmadığını gösterir.', 'User data is not altered; a failed check shows it is not an ID.'),
  }),
  tag(8, 2, ['u08.dolayli-enjeksiyon'], {
    1: d('enjeksiyon-dogrudan-karisim', 'Kullanıcının doğrudan kötü istek yazmasının dolaylı enjeksiyon olduğunu sanıyor.', 'Thinks a user typing a malicious request directly is indirect injection.', 'Bu doğrudan enjeksiyondur; dolaylıda talimat modelin okuduğu içeriğe gizlenir.', 'That is direct injection; in indirect injection the instruction hides in content the model reads.'),
    2: d('enjeksiyon-anahtar-calma', 'API anahtarı çalınmasının enjeksiyon olduğunu sanıyor.', 'Thinks API key theft is injection.', "Anahtar çalınması kimlik bilgisi sızıntısıdır; enjeksiyon modelin talimatlarını ele geçirmektir.", "Key theft is a credential leak; injection hijacks the model's instructions."),
    3: d('enjeksiyon-yavaslik', 'Yavaş cevabın enjeksiyon belirtisi olduğunu sanıyor.', 'Thinks a slow answer indicates injection.', 'Hız enjeksiyonla ilgisizdir; saldırı içerikteki gizli talimattır.', 'Speed is unrelated; the attack is a hidden instruction in content.'),
  }),
  tag(8, 3, ['u08.katmanli-savunma'], {
    0: d('savunma-etiket-disi', 'Güvenilmeyen içeriği etiketlemenin savunma parçası olmadığını sanıyor.', 'Thinks tagging untrusted content is not part of defense.', 'Etiketleme veriyi talimattan ayırır ve katmanlı savunmanın parçasıdır.', 'Tagging separates data from instructions and is part of layered defense.'),
    1: d('savunma-yetki-disi', 'Araç yetkisini daraltmanın savunma olmadığını sanıyor.', 'Thinks narrowing tool permissions is not defense.', 'Dar yetki, enjeksiyon başarılı olsa bile zararı sınırlar.', 'Narrow permissions limit damage even if an injection succeeds.'),
    3: d('savunma-insan-onayi-disi', 'Geri alınamaz eylemde insan onayının savunma olmadığını sanıyor.', 'Thinks human approval for irreversible actions is not defense.', 'İnsan onayı son güvenlik kapısıdır ve katmanlı savunmaya dahildir.', 'Human approval is a last gate and belongs to layered defense.'),
  }),
  tag(8, 4, ['u08.kvkk-en-az-veri'], {
    0: d('kvkk-suresiz-saklama', 'Tüm sohbetleri süresiz saklamanın uygun olduğunu sanıyor.', 'Thinks keeping all chats indefinitely is fine.', 'En aza indirme gereksiz veriyi toplamamayı ve saklamamayı gerektirir.', 'Minimization means not collecting or keeping unnecessary data.'),
    1: d('kvkk-yurt-disi', 'Veriyi her zaman yurt dışına aktarmanın gerektiğini sanıyor.', 'Thinks data must always be sent abroad.', 'Aktarım ilkenin gereği değildir; asıl ilke yalnız gereken veriyi göndermektir.', 'Transfer is not what the principle requires; it requires sending only the necessary data.'),
    2: d('kvkk-bilgi-vermeme', 'Kullanıcıya hiç bilgi vermemenin uygun olduğunu sanıyor.', 'Thinks giving the user no information is fine.', 'En aza indirme ilkesi bilgi vermemeyi değil, gereksiz veri işlememeyi gerektirir.', 'Minimization means not processing unnecessary data, not withholding information.'),
  }),
  // Ü9 servis ve maliyet
  tag(9, 1, ['u09.onbellek-on-ek'], {
    0: d('onbellek-saat-token', 'Sorunun saatin çok token tutması olduğunu sanıyor.', 'Thinks the problem is that the time uses many tokens.', 'Saat birkaç tokendır; sorun ön ekin her istekte değişip eşleşmeyi bozmasıdır.', 'The time is a few tokens; the problem is that the changing prefix breaks the match.'),
    2: d('onbellek-api-reddi', "API'nin saati reddettiğini sanıyor.", 'Thinks the API rejects the time.', 'API reddetmez; önbellek sadece birebir aynı ön eki arar.', 'The API does not reject it; the cache just looks for an identical prefix.'),
    3: d('onbellek-gece', 'Önbelleğin yalnız gece çalıştığını sanıyor.', 'Thinks the cache only works at night.', 'Önbellek saatle değil ön ek eşleşmesiyle çalışır.', 'The cache works by prefix match, not by time of day.'),
  }),
  tag(9, 2, ['u09.toplu-isleme'], {
    1: d('toplu-akisli', 'Her isteği akışlı göndermenin uygun olduğunu sanıyor.', 'Thinks sending each request streamed is best.', 'Akış algılanan gecikmeyi azaltır ama fiyatı düşürmez; gece işinde gerekmez.', 'Streaming cuts perceived latency but not price; it is not needed for a night job.'),
    2: d('toplu-en-buyuk-model', 'En büyük modeli en yüksek çabayla çalıştırmanın uygun olduğunu sanıyor.', 'Thinks running the biggest model at maximum effort is best.', 'Sınıflandırma için gereksiz maliyettir; gerçek zamanlı olmayan işte Message Batches API %50 indirim sağlar (çoğu toplu iş 1 saatten kısa sürede biter).', 'Needless cost for classification; for non-real-time work the Message Batches API gives a 50% discount (most batches finish in under an hour).'),
    3: d('toplu-onbellek-kapat', 'Önbelleği kapatmanın maliyeti düşüreceğini sanıyor.', 'Thinks turning off caching lowers cost.', 'Önbellek ortak ön eki ucuza okutur; kapatmak maliyeti artırır.', 'Caching reads a shared prefix cheaply; disabling it raises cost.'),
  }),
  tag(9, 3, ['u09.akisli-cevap'], {
    0: d('akis-token-sayisi', 'Akışın toplam token sayısını azalttığını sanıyor.', 'Thinks streaming reduces total tokens.', 'Üretilen token sayısı aynıdır; yalnız gösterim zamanı değişir.', 'The number of generated tokens is the same; only display timing changes.'),
    1: d('akis-fatura', 'Akışın aylık faturayı düşürdüğünü sanıyor.', 'Thinks streaming lowers the monthly bill.', 'Token sayısı aynı kaldığı için fatura değişmez.', 'Tokens stay the same, so the bill is unchanged.'),
    3: d('akis-dogruluk', 'Akışın doğruluğu artırdığını sanıyor.', 'Thinks streaming improves accuracy.', 'Akış yalnız teslim biçimidir; model aynı cevabı üretir.', 'Streaming is only a delivery mode; the model produces the same answer.'),
  }),
  tag(9, 4, ['u09.yeniden-deneme-429'], {
    0: d('retry-hemen-dongu', "429'da hemen aynı isteği döngüde göndermenin işe yarayacağını sanıyor.", 'Thinks immediately looping the same request works on 429.', 'Hız sınırı aşılmışken hızlı tekrar yükü artırır; üstel bekleme gerekir.', 'Rapid retries while rate limited add load; exponential backoff is needed.'),
    1: d('retry-uygulama-kapat', 'Uygulamayı kapatmanın doğru olduğunu sanıyor.', 'Thinks shutting the app down is correct.', '429 geçicidir; kapatmak gereksiz kesintidir.', '429 is temporary; shutting down is needless downtime.'),
    2: d('retry-yok-say', 'Hatayı yok saymanın uygun olduğunu sanıyor.', 'Thinks ignoring the error is fine.', 'Yok sayılan hata istek kaybına yol açar; beklenip yeniden denenmeli ya da bildirilmeli.', 'An ignored error loses the request; wait and retry or notify.'),
  }),
  // Ü10 akışlı web sohbet
  tag(10, 1, ['u10.anahtar-sunucuda'], {
    0: d('anahtar-okuyamaz', 'Tarayıcının anahtarı okuyamadığını sanıyor.', 'Thinks the browser cannot read the key.', 'Tarayıcıdaki kod ve ağ trafiği kullanıcıya açıktır; anahtar rahatça okunur.', 'Browser code and network traffic are visible to the user; the key is easily read.'),
    2: d('anahtar-yavaslatir', "API'nin tarayıcı isteklerini yavaşlattığını sanıyor.", 'Thinks the API slows browser requests.', 'Sebep hız değil güvenliktir.', 'The reason is security, not speed.'),
    3: d('anahtar-uzun', 'Anahtarın çok uzun olduğu için konmadığını sanıyor.', 'Thinks the key is not used because it is too long.', 'Uzunluk sorun değildir; görünür olması ve kötüye kullanılabilmesi sorundur.', 'Length is no issue; visibility and possible misuse are.'),
  }),
  tag(10, 2, ['u10.textdecoder-stream'], {
    1: d('decoder-hizlandirir', "stream: true'nun akışı hızlandırdığını sanıyor.", 'Thinks stream: true speeds up the stream.', 'Seçenek hızla değil, baytların doğru birleşmesiyle ilgilidir.', 'The option concerns correct joining of bytes, not speed.'),
    2: d('decoder-json', 'Seçeneğin JSON ayrıştırdığını sanıyor.', 'Thinks the option parses JSON.', 'TextDecoder yalnız bayttan metne çevirir; JSON ayrıştırma ayrı adımdır.', 'TextDecoder only converts bytes to text; JSON parsing is a separate step.'),
    3: d('decoder-baglanti', 'Seçeneğin bağlantıyı açık tuttuğunu sanıyor.', 'Thinks the option keeps the connection open.', 'Bağlantı ağ katmanının işidir; bu seçenek yalnız çözme durumunu korur.', "The connection is the network layer's job; this option only preserves decoding state."),
  }),
  tag(10, 3, ['u10.sse-olay-siniri'], {
    0: d('sse-noktali-virgul', 'Olayın noktalı virgülle bittiğini sanıyor.', 'Thinks an event ends with a semicolon.', "SSE'de olaylar boş satırla (\\n\\n) ayrılır.", 'In SSE events are separated by a blank line (\\n\\n).'),
    1: d('sse-kapanis-etiketi', 'Olayın kapanış etiketiyle bittiğini sanıyor.', 'Thinks an event ends with a closing tag.', 'SSE bir etiket biçimi değil, satır tabanlı bir metin biçimidir.', 'SSE is a line-based text format, not a tag format.'),
    3: d('sse-sabit-uzunluk', 'Olayın sabit uzunlukta olduğunu sanıyor.', 'Thinks events have a fixed length.', 'Olay uzunluğu değişir; sınırı boş satır belirler, bu yüzden yarım kalan parça tamponlanır.', 'Event length varies; the blank line marks the end, which is why partial pieces are buffered.'),
  }),
  tag(10, 4, ['u10.durdurma-akisi'], {
    0: d('durdur-akis-surdur', 'Akışı sürdürüp sonucu saklamanın uygun olduğunu sanıyor.', 'Thinks continuing the stream and storing the result is fine.', 'Kimsenin okumadığı tokenlar da faturalanır; üretim kesilmeli.', 'Tokens nobody reads are still billed; generation should be cut.'),
    1: d('durdur-hata-yeniden', 'Hata döndürüp yeniden başlatmanın doğru olduğunu sanıyor.', 'Thinks returning an error and restarting is right.', 'Kullanıcı durdurmak istedi; yeniden başlatmak isteğine aykırıdır.', 'The user asked to stop; restarting contradicts that.'),
    2: d('durdur-hicbir-sey', 'Sunucunun hiçbir şey yapmamasının yeterli olduğunu sanıyor.', 'Thinks the server doing nothing is enough.', 'Üretim modele giden akışta sürer; stream.abort() ile kesilmelidir.', 'Generation continues on the upstream stream; cut it with stream.abort().'),
  }),
]
