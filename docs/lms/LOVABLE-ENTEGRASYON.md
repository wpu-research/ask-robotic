# Çevrimiçi üniversite (Lovable + Supabase) ↔ MacademiaX final projeleri

İki final projesi Lovable'daki öğrenci sistemine bağlanır:
- **ESOF 323 Robotik**: 4WD Arduino Rover projesi (`/rover?robot=rover`)
- **ESOF 301 İşletim Sistemleri**: Pi terminalinde Python final projesi (`/esof301/final`)

## Akış
1. Öğrenci Lovable'da giriş yapmıştır, ders sayfasında **Final projesi** düğmesine basar.
2. Lovable, Supabase Edge Function `final-sso`'yu çağırır. İşlev kullanıcıyı Supabase oturumundan doğrular ve 5 dakikalık,
   tek kullanımlık, HMAC-SHA256 imzalı bir jeton üretir. Tarayıcı `https://<site>/api/lms/sso?t=<jeton>` adresine gider.
3. Site imzayı doğrular. Hesap (yalnız Supabase kullanıcı kimliğiyle eşleşir, e-postayla değil), şubeye özel "Çevrimiçi Üniversite" kurumu,
   ders + şube sınıfı ve üyelik kendiliğinden açılır. Öğrenci projesine, öğretmen sınıfın notlama sayfasına yönlenir.
4. Öğretmen sitede notlayınca (ya da iade edince) site `LMS_GRADE_WEBHOOK_URL`'e imzalı POST gönderir (Edge Function `final-grade`).
   Lovable istersen notları `GET /api/lms/notlar?course=esof301` ile de çekebilir.

## Ortak gizli anahtar
- En az 32 karakter, rastgele: `openssl rand -base64 48`
- Site (Railway): `LMS_SSO_SECRET=<anahtar>`, `LMS_GRADE_WEBHOOK_URL=https://<proje>.supabase.co/functions/v1/final-grade`
- Supabase: `supabase secrets set LMS_SSO_SECRET=<anahtar> MACX_SITE=https://<site>`
- Anahtar tarayıcıya ya da Lovable istemci koduna ASLA konmaz; yalnız Edge Function'da durur.

## Jeton biçimi
`base64url(JSON) + "." + base64url(HMAC_SHA256(anahtar, base64url(JSON)))`

| Alan | Değer |
|---|---|
| v | 1 |
| sub | Supabase `auth.users.id` |
| name | Ad soyad (≤120) |
| role | `student` ya da `teacher` (Lovable'daki role göre; öğrenci kendisi seçemez) |
| course | `esof323` ya da `esof301` |
| section | Şube/dönem, ör. `2026-guz-1` (aynı değer = aynı sınıf) |
| iat, exp | Unix saniye; `exp - iat ≤ 300` |
| jti | Rastgele benzersiz kimlik (`crypto.randomUUID()`) |

## Edge Function: `final-sso` (Deno)
```ts
// supabase/functions/final-sso/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2'

const SECRET = Deno.env.get('LMS_SSO_SECRET')!
const SITE = Deno.env.get('MACX_SITE')! // https://<site>
// Supabase SDK apikey ve x-client-info başlıklarını da gönderir; izin listesinde olmalı. Kaynak: Lovable sitenizin adresi.
const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('LOVABLE_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

async function hmac(data: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('unauthorized', { status: 401, headers: cors })
  const { course } = await req.json() // 'esof323' | 'esof301'
  if (course !== 'esof323' && course !== 'esof301') return new Response('bad course', { status: 400, headers: cors })

  // Rol ve şube Lovable'daki kendi tablolarınızdan okunur (tablo/alan adlarını şemanıza göre değiştirin).
  // ÖNEMLİ: öğrenci `profiles.role` ve `enrollments` satırlarını DEĞİŞTİREMEMELİ (RLS/sütun yetkisi); yoksa kendini öğretmen yapabilir.
  // Rolü ayrı, yalnız yöneticinin yazabildiği bir tabloda (ör. user_roles) tutmak daha güvenlidir.
  const { data: profile } = await supabase.from('profiles').select('full_name, role').eq('id', user.id).single()
  const { data: enr } = await supabase.from('enrollments').select('section').eq('user_id', user.id).eq('course_code', course).single()
  if (!enr) return new Response('not enrolled', { status: 403, headers: cors })

  const now = Math.floor(Date.now() / 1000)
  const claims = {
    v: 1, sub: user.id, name: profile?.full_name ?? user.email ?? 'Öğrenci',
    role: profile?.role === 'teacher' || profile?.role === 'instructor' ? 'teacher' : 'student',
    course, section: enr.section, iat: now, exp: now + 120, jti: crypto.randomUUID(),
  }
  const body = b64u(new TextEncoder().encode(JSON.stringify(claims)))
  const token = `${body}.${b64u(await hmac(body))}`
  return Response.json({ url: `${SITE}/api/lms/sso?t=${token}` }, { headers: cors })
})
```
Lovable'daki düğme: `const { data } = await supabase.functions.invoke('final-sso', { body: { course: 'esof301' } }); window.location.href = data.url`

## Edge Function: `final-grade` (not alıcı)
```ts
// supabase/functions/final-grade/index.ts  (verify_jwt = false; imzayı kendisi denetler)
import { createClient } from 'npm:@supabase/supabase-js@2'
const SECRET = Deno.env.get('LMS_SSO_SECRET')!
const enc = new TextEncoder()
const keyP = crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
const hexToBytes = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)))

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 })
  const time = req.headers.get('x-lms-time') ?? '', sig = req.headers.get('x-lms-signature') ?? ''
  if (!/^\d{1,12}$/.test(time) || !/^[0-9a-f]{64}$/.test(sig) || Math.abs(Date.now() / 1000 - Number(time)) > 300) return new Response('bad signature', { status: 401 })
  const raw = await req.text()
  if (raw.length > 20_000) return new Response('too large', { status: 413 })
  // sabit zamanlı karşılaştırma: Web Crypto verify
  const ok = await crypto.subtle.verify('HMAC', await keyP, hexToBytes(sig), enc.encode(`${time}.${raw}`))
  if (!ok) return new Response('bad signature', { status: 401 })
  const g = JSON.parse(raw)
  // şema denetimi
  if (g.type !== 'final.grade' || typeof g.externalId !== 'string' || !['esof323', 'esof301'].includes(g.course) || typeof g.section !== 'string'
    || !['taslak', 'teslim', 'notlandi', 'iade'].includes(g.status) || !(g.grade === null || (Number.isInteger(g.grade) && g.grade >= 0 && g.grade <= 100))) {
    return new Response('bad body', { status: 400 })
  }
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  // Sıra ve eşzamanlılık: yalnız daha yeni kaynak sürümü (updatedAt) yazılır; karşılaştırma ve yazma tek SQL ifadesinde (aşağıdaki işlev).
  if (typeof g.updatedAt !== 'string' || Number.isNaN(Date.parse(g.updatedAt))) return new Response('bad body', { status: 400 })
  const { error } = await admin.rpc('upsert_final_grade', {
    p_user_id: g.externalId, p_course_code: g.course, p_section: g.section, p_status: g.status, p_grade: g.grade,
    p_rubric: g.rubric, p_feedback: g.feedback, p_submitted_at: g.submittedAt, p_graded_at: g.gradedAt, p_source_updated_at: g.updatedAt,
  })
  return error ? new Response('db error', { status: 500 }) : new Response('ok')
})
```

Tablo ve atomik yazma işlevi (Supabase SQL):
```sql
create table if not exists final_grades (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_code text not null, section text not null,
  status text not null, grade int check (grade is null or grade between 0 and 100),
  rubric jsonb, feedback text, submitted_at timestamptz, graded_at timestamptz,
  source_updated_at timestamptz not null,
  primary key (user_id, course_code, section)
);
alter table final_grades enable row level security;
create policy "ogrenci kendi notunu okur" on final_grades for select using (auth.uid() = user_id);
-- Eğitmen okuma kuralını kendi ders/şube tablonuza göre ekleyin. Yazma kuralı YOK: yalnız service role (Edge Function) yazar.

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
Her bildirimde `updatedAt` vardır ve projedeki her değişiklikte (teslim, notlama, iade) ilerler; `gradedAt` sıralama için kullanılmaz.

`supabase/config.toml`: `[functions.final-grade] verify_jwt = false`

## Not çekme (mutabakat)
Webhook başarısız olursa (ağ hatası) not kaybolmasın diye Lovable günde bir kez ya da "Notları yenile" düğmesiyle çeker ve her satırı aynı `upsert_final_grade` işleviyle yazar (eski sürüm yeniyi ezemez).

`GET /api/lms/notlar?course=esof301&since=2026-12-01T00:00:00Z`; başlıklar `x-lms-time: <unix sn>`,
`x-lms-signature: hex(HMAC(anahtar, "<time>.course=esof301&since=2026-12-01T00:00:00Z"))` (sorgu dizesi gönderildiği gibi).

## Güvenlik notları
- Hesap eşleşmesi yalnız `sub` ile; aynı e-postalı mevcut hesaplara dokunulmaz.
- Jeton tek kullanımlıktır (`jti` saklanır), en çok 5 dk geçerlidir, saat kayması payı 60 sn.
- Rol yalnız imzalı jetondan gelir ve her girişte eşitlenir (öğretmenlikten çıkarılan kişi yetkisini kaybeder).
- Her ders + şube sitede ayrı bir kurumdur; öğretmen yalnız öğretmen olarak girdiği şubelerin sınıfını, öğrencilerini ve raporlarını görür.
- Öğrenciye düşürülen kişi sonraki girişinde bütün şubelerdeki öğretmen yetkisini kaybeder.
- Tarayıcıda başka bir hesap açıkken gelen giriş bağlantısı sessizce hesap değiştirmez; onay sayfası gösterir. Hiç oturum yokken açılan bağlantı doğrudan giriş yapar: öğrencilere, başkasının gönderdiği "final projesi" bağlantısını açmamalarını, hep ders sayfasındaki düğmeyi kullanmalarını söyleyin (proje sayfasında girişli kişinin adı görünür).
- Webhook yeniden denenmez; mutabakat için not çekme uç noktası kullanılır.
- Anahtar sızarsa iki tarafta da değiştirin; eski jetonlar en geç 5 dk sonra geçersizdir.

## Lovable'a yapıştırılacak istem
> Ders sayfalarına (ESOF 323 ve ESOF 301) "Final projesi" düğmesi ekle. Düğme `supabase.functions.invoke('final-sso', { body: { course } })`
> çağırsın, dönen `url`'e `window.location.href` ile gitsin. `final-sso` ve `final-grade` Edge Function'larını bu belgedeki kodla oluştur;
> `profiles`/`enrollments` adlarını bizim şemamıza uyarla. `final_grades` tablosunu ve `upsert_final_grade` işlevini bu belgedeki SQL ile oluştur
> (RLS: öğrenci yalnız kendi satırını, eğitmen dersinin satırlarını okur; yazma yalnız service role). Öğrenci `profiles.role` ve `enrollments` satırlarını değiştirememeli.
> `LMS_SSO_SECRET` yalnız Edge Function gizlilerinde dursun, istemci koduna ya da depoya yazma.
> Öğrenci not sayfasında final notunu ve durumunu göster.
