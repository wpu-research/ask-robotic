import type { TopicRows } from '../course-topics'

export const LLM_TOPICS: TopicRows = {
  1: [
    ['bpe-birlestirme', 'BPE birleştirmelerini en sık bitişik çifti birleştirerek elle uygular', 'Applies BPE merges by hand by joining the most frequent adjacent pair', 'uygula', []],
    ['turkce-token-sayisi', 'Türkçe ve İngilizce metinlerin token sayısı farkının nedenini açıklar', 'Explains why Turkish and English texts differ in token count', 'anla', []],
    ['token-maliyeti', 'Giriş ve çıkış tokenı fiyatlarından bir isteğin maliyetini hesaplar', 'Computes the cost of a request from input and output token prices', 'uygula', []],
    ['baglam-penceresi', 'Bağlam penceresine hangi içeriklerin girdiğini ayırt eder', 'Distinguishes what content counts toward the context window', 'anla', []],
  ],
  2: [
    ['kosinus-benzerlik', 'Kosinüs benzerliğini nokta çarpımı ve vektör uzunluklarından hesaplar', 'Computes cosine similarity from the dot product and vector lengths', 'uygula', []],
    ['ogretim-gommesi-siniri', 'Öğretim gömmesinin eş anlamlı ama ortak kelimesiz cümlelerdeki sınırını açıklar', 'Explains the limit of the teaching embedding on synonymous sentences with no shared words', 'anla', []],
    ['gomme-model-gecisi', 'Gömme modeli değiştirilirken dizinin yeniden üretilmesi gerektiğini gerekçelendirir', 'Justifies rebuilding the index when the embedding model changes', 'degerlendir', []],
  ],
  3: [
    ['veri-talimat-ayirma', 'Kullanıcı verisini etiketlerle talimattan ayırmanın nedenini açıklar', 'Explains why user data is separated from instructions with tags', 'anla', []],
    ['kalip-secimi', 'Verilen bir örnekten prompt kalıbını (birkaç örnekli) tanır', 'Recognizes the prompt pattern (few-shot) from a given example', 'hatirla', []],
    ['sistem-promptu-icerigi', 'Sistem promptuna konacak sabit içeriği mesajlardaki değişken içerikten ayırır', 'Separates fixed system prompt content from variable message content', 'anla', []],
    ['uydurmayi-azaltma', 'Belirsizlikte "bilmiyorum" demeyi isteyen bir kural seçer', 'Chooses a rule that asks the model to say "I do not know" when unsure', 'uygula', []],
  ],
  4: [
    ['sema-kurallari', 'JSON şemasındaki tür ve additionalProperties kurallarının hangi hatayı verdiğini belirler', 'Determines which error the type and additionalProperties rules produce in a JSON schema', 'uygula', []],
    ['onarim-dongusu-siniri', 'Onarım döngüsüne deneme sınırı konmasının nedenini açıklar', 'Explains why a repair loop needs an attempt limit', 'anla', []],
    ['sinirda-dogrulama', 'Yapılandırılmış çıktı özelliği olsa da uygulama sınırında doğrulama yapılmasını gerekçelendirir', 'Justifies validating at the application boundary even with structured output support', 'degerlendir', []],
  ],
  5: [
    ['parca-ortusmesi', 'Parçalar arası örtüşmenin sınırdaki bilgiyi koruma amacını açıklar', 'Explains how chunk overlap preserves information at boundaries', 'anla', []],
    ['bilmiyorum-esigi', 'Eşiğin altında parça kalmadığında "notlarda yok" cevabını verecek davranışı seçer', 'Chooses the behavior that answers "not in the notes" when no chunk passes the threshold', 'uygula', []],
    ['hibrit-siralama', 'Hibrit yeniden sıralamanın birleştirdiği iki sinyali sayar', 'Names the two signals combined by hybrid re-ranking', 'hatirla', []],
    ['arama-olcumu', 'Arama kalitesini üretimden bağımsız olarak altın kümede isabet@k ile ölçer', 'Measures retrieval quality independently of generation with hit@k on a gold set', 'uygula', []],
  ],
  6: [
    ['arac-cagrisi-dongusu', 'Araç çağrısını kimin çalıştırdığını döngü içinde açıklar', 'Explains who executes a tool call within the loop', 'anla', []],
    ['arac-hata-yonetimi', 'Araç hatasını is_error işaretli bir tool_result ile modele bildirir', 'Reports a tool error to the model with a tool_result marked is_error', 'uygula', []],
    ['adim-siniri', 'Adım sınırına ulaşan ajanın dürüstçe bulgularını bildirmesini açıklar', 'Explains why an agent at its step limit should honestly report its findings', 'anla', []],
    ['ajan-mi-akis-mi', 'Adımları belli bir işin sabit iş akışına uygun olduğuna karar verir', 'Decides that a task with known steps suits a fixed workflow', 'degerlendir', []],
  ],
  7: [
    ['eslesme-metrikleri', 'Tam eşleşme, normalize eşleşme ve token F1 değerlerini hesaplar', 'Computes exact match, normalized match and token F1', 'uygula', []],
    ['hakem-dogrulama', 'LLM hakemin kararlarını insan puanlarıyla karşılaştırmanın gerekliliğini açıklar', 'Explains why LLM judge decisions must be compared with human scores', 'degerlendir', []],
    ['dayanaklilik-kontrolu', 'Dayanaklılık kontrolünün kaynakta olmayan sayıları yakaladığını gösterir', 'Shows that a groundedness check catches numbers absent from the source', 'coz-analiz', []],
  ],
  8: [
    ['tckn-saglama', 'T.C. kimlik numarasını sağlama haneleriyle doğrulayıp yanlış pozitifi eler', 'Validates a T.C. ID number with its check digits to filter false positives', 'uygula', []],
    ['dolayli-enjeksiyon', 'Dolaylı prompt enjeksiyonunu doğrudan enjeksiyondan ayırt eder', 'Distinguishes indirect from direct prompt injection', 'anla', []],
    ['katmanli-savunma', 'Katmanlı savunmaya ait olan ve olmayan önlemleri ayırt eder', 'Tells which measures belong to a layered defense and which do not', 'coz-analiz', []],
    ['kvkk-en-az-veri', 'KVKK veri en aza indirme ilkesini modele gönderilen veriye uygular', 'Applies the KVKK data minimization principle to data sent to the model', 'uygula', []],
  ],
  9: [
    ['onbellek-on-ek', 'Prompt önbelleğinin ön ek eşleşmesiyle çalıştığını ve değişen ön ekin etkisini açıklar', 'Explains that prompt caching works by prefix match and what a changing prefix does', 'anla', []],
    ['toplu-isleme', 'Acele olmayan işi toplu işlemeye yönlendirir', 'Routes non-urgent work to batch processing', 'uygula', []],
    ['akisli-cevap', 'Akışlı cevabın yalnız algılanan bekleme süresini iyileştirdiğini ayırt eder', 'Distinguishes that streaming only improves perceived waiting time', 'anla', []],
    ['yeniden-deneme-429', '429 hatasında üstel beklemeli yeniden deneme ve kuyruk uygular', 'Applies exponential backoff and queuing on a 429 error', 'uygula', []],
  ],
  10: [
    ['anahtar-sunucuda', 'API anahtarının neden yalnız sunucuda tutulduğunu açıklar', 'Explains why the API key is kept only on the server', 'anla', []],
    ['textdecoder-stream', 'TextDecoder stream: true seçeneğinin bölünen baytları birleştirdiğini açıklar', 'Explains that TextDecoder stream: true joins split bytes', 'anla', []],
    ['sse-olay-siniri', 'SSE metninde olayın boş satırla bittiğini okur ve tamponlar', 'Reads that an SSE event ends with a blank line and buffers partial events', 'uygula', []],
    ['durdurma-akisi', 'Kullanıcı durdurunca sunucudaki model akışının da kesilmesini gerekçelendirir', 'Justifies aborting the upstream model stream when the user stops', 'degerlendir', []],
  ],
}
