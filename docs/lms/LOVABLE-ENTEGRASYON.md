# Çevrimiçi üniversite (Lovable Cloud) ↔ MacademiaX: ESOF 323 final projesi

Kapsam **yalnız ESOF 323 Robotik**: 4WD Arduino Rover final projesi. Lovable'daki ESOF 301 dersleri, Pi terminali ve
ESOF 301 final proje akışı bu entegrasyonun dışındadır ve **değişmez**.

| | Adres |
|---|---|
| Lovable sitesi (`LOVABLE_ORIGIN`) | `https://muratarslan.site` |
| MacademiaX sitesi (`MACX_SITE`) | `https://robotix.macademia.com.tr` |
| Giriş (MacademiaX'te) | `GET https://robotix.macademia.com.tr/api/lms/sso?t=<jeton>` |
| Not alıcısı (Lovable'da, siz yazacaksınız) | `POST https://muratarslan.site/api/public/final-grade` |
| Not çekme (MacademiaX'te) | `GET https://robotix.macademia.com.tr/api/lms/notlar?course=esof323` |

## Akış
1. Öğrenci Lovable'da giriş yapmıştır ve **ESOF 323 ders sayfasındadır**; oradaki **Final projesi** düğmesine basar.
   Giriş bağlantısı yalnız bu düğmeye basılınca, o anda üretilir. Başka sayfada, e-postada, bildirimde ya da önceden üretilmiş
   bir bağlantı olarak yer almaz; saklanmaz, paylaşılmaz.
2. Lovable'ın **sunucu tarafı** (Edge Function ya da sunucu rotası) kullanıcıyı oturumundan doğrular, ESOF 323 kaydını ve şubesini
   okur, 2 dakikalık tek kullanımlık imzalı jeton üretir ve `{ url }` döner. Tarayıcı o adrese gider.
3. MacademiaX imzayı doğrular. Hesap (yalnız `sub` ile eşleşir, e-postayla değil), şubeye özel kurum, sınıf ve üyelik kendiliğinden
   açılır. Öğrenci doğrudan rover projesine (robot seçimi yok), öğretmen sınıfın notlama sayfasına yönlenir.
4. Öğretmen notlayınca ya da iade edince MacademiaX not alıcısına imzalı POST gönderir.
5. Lovable ayrıca notları günde bir kez (ya da "Notları yenile" düğmesiyle) çeker; kaçan bildirim böyle telafi edilir,
   `taslak` ve `teslim` durumları da yalnız bu yolla görünür (teslimde bildirim gönderilmez).

## Ortak gizli anahtar: `LMS_SSO_SECRET`
- 64 karakter, MacademiaX'te (Railway) üretildi. Site sahibi Railway panelinden kopyalayıp Lovable'ın gizli değişkenlerine girer.
- Sohbete, istemci koduna, depoya ya da günlüğe ASLA yazılmaz; yalnız sunucu tarafında okunur.
- Anahtar UTF-8 metin olarak kullanılır (base64 çözülmez).
- Lovable'daki diğer gizliler: `MACX_SITE=https://robotix.macademia.com.tr`, `LOVABLE_ORIGIN=https://muratarslan.site`.

## 1) Giriş jetonu (Lovable üretir, MacademiaX doğrular)

```
govde  = base64url( UTF8( JSON.stringify(alanlar) ) )          // dolgu (=) yok
imza   = base64url( HMAC_SHA256( anahtar, govde ) )            // govde'nin ASCII baytları üzerinde; dolgu yok
jeton  = govde + "." + imza
adres  = https://robotix.macademia.com.tr/api/lms/sso?t=<jeton>
```

| Alan | Tür | Değer |
|---|---|---|
| `v` | sayı | `1` |
| `sub` | metin | Lovable'daki kullanıcı kimliği (`auth.users.id`); 1–128 karakter, değişmez |
| `name` | metin | Ad soyad, en çok 120 karakter |
| `role` | metin | `student` ya da `teacher`. Lovable'daki sunucu tarafı kayıttan gelir; kullanıcı kendisi seçemez |
| `course` | metin | `esof323` (başka değer gönderilmez) |
| `section` | metin | Şube/dönem, ör. `2026-guz-1`. En çok 64 karakter. Aynı değer aynı sınıf demektir; öğrenci ve öğretmeni aynı değeri almalı |
| `iat` | sayı | Üretim anı, Unix saniye |
| `exp` | sayı | Bitiş, Unix saniye; `exp - iat ≤ 300` (önerilen 120) |
| `jti` | metin | Rastgele benzersiz kimlik (`crypto.randomUUID()`); her jeton bir kez kullanılır |

MacademiaX yanıtları: geçerli jeton → 303 ile proje sayfası; geçersiz, süresi dolmuş ya da ikinci kez kullanılmış jeton → 4xx hata sayfası (HTML).
Saat kayması payı 60 sn.

Örnek sunucu kodu (Web Crypto; Deno, Node 20+ ve Workers'ta aynen çalışır):
```ts
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))
}

// Girişli kullanıcı sunucuda doğrulandıktan SONRA çağrılır. role ve section sunucuda, veritabanından okunur.
export async function finalSsoUrl(user: { id: string; fullName: string }, role: 'student' | 'teacher', section: string) {
  const now = Math.floor(Date.now() / 1000)
  const claims = { v: 1, sub: user.id, name: user.fullName.slice(0, 120), role, course: 'esof323', section, iat: now, exp: now + 120, jti: crypto.randomUUID() }
  const body = b64u(new TextEncoder().encode(JSON.stringify(claims)))
  return `${process.env.MACX_SITE}/api/lms/sso?t=${body}.${b64u(await hmac(process.env.LMS_SSO_SECRET!, body))}`
}
```
Jetonu üreten uç nokta:
- Yalnız `POST`, yalnız girişli kullanıcı; `Origin` `https://muratarslan.site` değilse reddeder.
- Kullanıcının ESOF 323'e kaydı (ya da eğitmenliği) yoksa 403 döner. Dersi istekten almaz; ESOF 323 sabittir.
- Rol ve kayıt satırlarını öğrenci DEĞİŞTİREMEMELİ (RLS/sütun yetkisi); yoksa kendini öğretmen yapabilir. Rolü yalnız yöneticinin
  yazabildiği ayrı bir tabloda tutmak en güvenlisi.
- Düğme: `const { url } = await (await fetch('<uç nokta>', { method: 'POST' })).json(); window.location.href = url`

## 2) Not bildirimi (MacademiaX gönderir, Lovable doğrular)

`POST https://muratarslan.site/api/public/final-grade`

Başlıklar:
- `content-type: application/json`
- `x-lms-time`: gönderim anı, Unix saniye (ondalık metin)
- `x-lms-signature`: `hex( HMAC_SHA256( anahtar, x-lms-time + "." + hamGövde ) )`; 64 küçük harfli onaltılık karakter

İmza, isteğin **ham gövde metni** üzerinden hesaplanır. Gövdeyi önce metin olarak okuyun, imzayı doğrulayın, sonra `JSON.parse`
edin; ayrıştırıp yeniden `stringify` etmek imzayı bozar.

Gövde alanları:

| Alan | Tür | Değer |
|---|---|---|
| `type` | metin | `final.grade` |
| `externalId` | metin | Jetondaki `sub` (Lovable kullanıcı kimliği) |
| `course` | metin | `esof323` |
| `section` | metin | Jetondaki `section` |
| `status` | metin | `taslak` (çalışıyor), `teslim` (teslim etti), `notlandi`, `iade` (düzeltme istendi). Bildirimde `notlandi` ya da `iade` gelir; dördü de not çekmede görülür |
| `grade` | sayı ya da `null` | 0–100 tam sayı; yalnız `notlandi` durumunda dolu |
| `rubric` | nesne ya da `null` | `{ mekanik, elektronik, yazilim, senaryo, rapor }`, her biri 0–100. Ağırlıklar %15, %20, %25, %25, %15 |
| `feedback` | metin ya da `null` | Öğretmenin yazılı geri bildirimi |
| `submittedAt` | ISO 8601 ya da `null` | Son teslim anı (UTC) |
| `gradedAt` | ISO 8601 ya da `null` | Son notlama anı (UTC) |
| `updatedAt` | ISO 8601 | **Not sürüm zamanı**, aşağıda |

**Not sürüm zamanı (`updatedAt`)**: projenin MacademiaX'teki son değişiklik anıdır (UTC, milisaniyeli). Projedeki her değişiklikte
(taslak kaydı, teslim, notlama, iade, yeniden notlama) ilerler ve hiç geri gitmez. Alıcı her kayıt için bunu `source_updated_at`
olarak saklar ve gelen bildirimi **yalnız `updatedAt` saklanandan büyükse** yazar; eşit ya da küçükse yazmadan `200` döner.
Karşılaştırma ve yazma tek SQL ifadesinde olmalı (aşağıdaki işlev). Sıralama için `gradedAt` ya da varış sırası kullanılmaz:
iade edilen projede `gradedAt` eski kalabilir, bildirimler de sırasız gelebilir.

Alıcının sırasıyla yapacakları:
1. `POST` değilse 405. Bu rota oturum istemez (herkese açık); tek yetki imzadır.
2. `x-lms-time` 1–12 rakam, `x-lms-signature` 64 onaltılık karakter değilse ya da `|şimdi − time| > 300 sn` ise 401.
3. Ham gövde 20 000 karakterden uzunsa 413.
4. İmzayı sabit zamanlı karşılaştırmayla doğrula (`crypto.subtle.verify`); tutmazsa 401.
5. Şema denetimi (aşağıdaki kod); tutmazsa 400. `course` `esof323` değilse 400.
6. `upsert_final_grade` ile yaz; hata olursa 500, değilse 200.

MacademiaX 5 sn bekler, yeniden denemez; 2xx dışındaki yanıt ya da zaman aşımı kayıp sayılır ve not çekmeyle telafi edilir.

Örnek alıcı:
```ts
const enc = new TextEncoder()
const hexToBytes = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)))

export async function POST(req: Request) {
  const time = req.headers.get('x-lms-time') ?? '', sig = req.headers.get('x-lms-signature') ?? ''
  if (!/^\d{1,12}$/.test(time) || !/^[0-9a-f]{64}$/.test(sig) || Math.abs(Date.now() / 1000 - Number(time)) > 300) return new Response('bad signature', { status: 401 })
  const raw = await req.text()
  if (raw.length > 20_000) return new Response('too large', { status: 413 })
  const key = await crypto.subtle.importKey('raw', enc.encode(process.env.LMS_SSO_SECRET!), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  if (!(await crypto.subtle.verify('HMAC', key, hexToBytes(sig), enc.encode(`${time}.${raw}`)))) return new Response('bad signature', { status: 401 })
  let g: any
  try { g = JSON.parse(raw) } catch { return new Response('bad body', { status: 400 }) }
  if (g?.type !== 'final.grade' || typeof g.externalId !== 'string' || g.course !== 'esof323' || typeof g.section !== 'string'
    || !['taslak', 'teslim', 'notlandi', 'iade'].includes(g.status) || !(g.grade === null || (Number.isInteger(g.grade) && g.grade >= 0 && g.grade <= 100))
    || typeof g.updatedAt !== 'string' || Number.isNaN(Date.parse(g.updatedAt))) return new Response('bad body', { status: 400 })
  // admin: service role yetkili sunucu istemcisi
  const { error } = await admin.rpc('upsert_final_grade', {
    p_user_id: g.externalId, p_course_code: g.course, p_section: g.section, p_status: g.status, p_grade: g.grade,
    p_rubric: g.rubric, p_feedback: g.feedback, p_submitted_at: g.submittedAt, p_graded_at: g.gradedAt, p_source_updated_at: g.updatedAt,
  })
  return error ? new Response('db error', { status: 500 }) : new Response('ok')
}
```

Tablo ve atomik yazma işlevi (SQL). ESOF 301'in mevcut tablolarına dokunmaz; ayrı tablodur:
```sql
create table if not exists final_grades (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_code text not null check (course_code = 'esof323'), section text not null,
  status text not null, grade int check (grade is null or grade between 0 and 100),
  rubric jsonb, feedback text, submitted_at timestamptz, graded_at timestamptz,
  source_updated_at timestamptz not null,
  primary key (user_id, course_code, section)
);
alter table final_grades enable row level security;
create policy "ogrenci kendi notunu okur" on final_grades for select using (auth.uid() = user_id);
-- Eğitmen okuma kuralını kendi ders/şube tablonuza göre ekleyin. Yazma kuralı YOK: yalnız service role yazar.

create or replace function upsert_final_grade(
  p_user_id uuid, p_course_code text, p_section text, p_status text, p_grade int, p_rubric jsonb, p_feedback text,
  p_submitted_at timestamptz, p_graded_at timestamptz, p_source_updated_at timestamptz
) returns void language sql security definer set search_path = public as $$
  insert into final_grades (user_id, course_code, section, status, grade, rubric, feedback, submitted_at, graded_at, source_updated_at)
  values (p_user_id, p_course_code, p_section, p_status, p_grade, p_rubric, p_feedback, p_submitted_at, p_graded_at, p_source_updated_at)
  on conflict (user_id, course_code, section) do update set
    status = excluded.status, grade = excluded.grade, rubric = excluded.rubric, feedback = excluded.feedback,
    submitted_at = excluded.submitted_at, graded_at = excluded.graded_at, source_updated_at = excluded.source_updated_at
  where final_grades.source_updated_at < excluded.source_updated_at;
$$;
revoke all on function upsert_final_grade from public, anon, authenticated;
grant execute on function upsert_final_grade to service_role;
```

## 3) Not çekme (Lovable ister, MacademiaX yanıtlar)

`GET https://robotix.macademia.com.tr/api/lms/notlar?course=esof323&since=2026-12-01T00:00:00Z` (`since` isteğe bağlı; `updatedAt ≥ since`)

Başlıklar: `x-lms-time: <unix sn>` ve
`x-lms-signature: hex( HMAC_SHA256( anahtar, x-lms-time + "." + sorguDizesi ) )`. Sorgu dizesi baştaki `?` olmadan ve **gönderildiği
gibi** imzalanır, ör. `course=esof323&since=2026-12-01T00:00:00Z`.

Yanıt: `200 { "grades": [ … ] }`. Her öğe bildirimdeki alanların aynısıdır (`type` hariç). İmza tutmazsa 401.
Her satır aynı `upsert_final_grade` işleviyle yazılır; eski sürüm yeniyi ezemez. Yalnız sunucudan çağrılır.

## Güvenlik notları
- Hesap eşleşmesi yalnız `sub` ile; aynı e-postalı mevcut hesaplara dokunulmaz.
- Jeton tek kullanımlıktır (`jti` saklanır), en çok 5 dk geçerlidir.
- Rol yalnız imzalı jetondan gelir ve her girişte eşitlenir (öğretmenlikten çıkarılan kişi sonraki girişte yetkisini kaybeder).
- Her şube MacademiaX'te ayrı bir kurumdur; öğretmen yalnız öğretmen olarak girdiği şubeyi görür.
- Tarayıcıda başka bir hesap açıkken gelen giriş bağlantısı sessizce hesap değiştirmez; onay sayfası gösterir. Hiç oturum yokken
  açılan bağlantı doğrudan giriş yapar. Bu yüzden bağlantı yalnız ders sayfasındaki düğmeyle üretilir ve hiçbir yerde gösterilmez.
- ESOF 323 sınıfında proje her zaman rover'dır; yalnız rover projesinin notu aktarılır.
- Anahtar sızarsa iki tarafta da değiştirin; eski jetonlar en geç 5 dk sonra geçersizdir.

## Lovable'a yapıştırılacak istem
> Bu belgeye göre ESOF 323 final projesini MacademiaX'e bağla. **Yalnız ESOF 323**; ESOF 301 derslerine, Pi terminaline ve
> ESOF 301 final proje akışına dokunma.
> 1. ESOF 323 ders sayfasına "Final projesi" düğmesi ekle. Düğme sunucu tarafındaki bir uç noktayı çağırsın; uç nokta girişli
>    kullanıcıyı doğrulayıp ESOF 323 kaydını, rolünü ve şubesini veritabanından okusun, belgedeki biçimde jeton üretip `{ url }`
>    dönsün; tarayıcı `window.location.href = url` ile gitsin. Giriş bağlantısı başka hiçbir yerde üretilmesin ya da gösterilmesin.
> 2. `POST /api/public/final-grade` not alıcısını belgedeki sıra ve imza denetimiyle yaz (ham gövde üzerinden HMAC, ±300 sn).
> 3. `final_grades` tablosunu ve `upsert_final_grade` işlevini belgedeki SQL ile oluştur (RLS: öğrenci yalnız kendi satırını,
>    eğitmen dersinin satırlarını okur; yazma yalnız service role).
> 4. Günde bir kez ve eğitmenin "Notları yenile" düğmesiyle `GET /api/lms/notlar?course=esof323` çağır, satırları aynı işlevle yaz.
> 5. Öğrencinin ESOF 323 not sayfasında final durumunu, notunu, rubriğini ve geri bildirimi göster.
> 6. `LMS_SSO_SECRET` yalnız sunucu gizlilerinde dursun; istemci koduna, depoya ya da günlüğe yazma. Öğrenci rol ve kayıt
>    satırlarını değiştirememeli.
