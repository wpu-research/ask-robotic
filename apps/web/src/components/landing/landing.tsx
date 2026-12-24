import Link from 'next/link'
import type { CatalogModule } from '@/lib/catalog'
import { KADEMELER, kademeUrunleri, katalogHref, URUNLER, type Kademe } from '@/lib/urunler'
import { Mascot } from '@/components/lesson-v2/mascot'
import { dictionaries, type Locale } from '@/i18n'
import { ContinueLink, HeroDemo, MeetTabs } from './landing-client'
import { HeroScene } from './hero-scene'
import { ProgramArt, type ProgramArtKind } from './program-art'
import { CAREER_PHOTOS } from '@/lib/career-photos'
import { CAREERS, careerHours } from '@/lib/kariyer'
import '@/app/landing.css'

const ART: Partial<Record<Kademe, ProgramArtKind>> = { ilkokul: 'kids', ortaokul: 'teen', lise: 'eng', universite: 'uni' }
/** Ana sayfada ilk dört kariyer; tamamı /yol-haritasi'nde. */
const HOME_CAREERS = CAREERS.slice(0, 4)

/** "Bugünün planı" kartındaki örnek ustalık değerleri (belirsizlik aralığıyla; Macademia'daki "TUS örneği" gibi örnek olarak işaretli). */
const SAMPLE = [{ p: 31, u: 17 }, { p: 58, u: 14 }, { p: 72, u: 11 }]

/**
 * Tanıtım ana sayfası (giriş yapmamış ziyaretçi için "/"), macademia.online'ın bölüm sırasıyla: kahraman (çizim sahne + Mac'in
 * konuşma balonu "bugünün planı") · nasıl çalışır (dört adım) · programlarımız (yaş kademesi kartları, araçlar, kariyerler) · hemen dene · Mac · kurumsal bant ·
 * hakkımızda ilkeleri · başla. Sayılar katalogdan gelir (uydurma istatistik yok).
 */
export function Landing({ catalog, parts, locale }: { catalog: CatalogModule[]; parts: number; locale: Locale }) {
  const L = dictionaries[locale].landing
  const X = L.mx
  const lessons = catalog.reduce((n, m) => n + m.weeks.reduce((k, w) => k + w.lessons.length, 0), 0)
  const products = URUNLER.filter((x) => x.kademe !== 'yol').length
  const fill = (s: string) => s.replace('{products}', String(products)).replace('{lessons}', String(lessons)).replace('{courses}', String(catalog.length)).replace('{parts}', String(parts))
  return (
    <div className="mx-home">
      <section className="mx-hero">
        <div className="wrap">
          <div>
            <p className="eyebrow">{X.hero.eyebrow}</p>
            <h1>{X.hero.title1}<em>{X.hero.em}</em>{X.hero.title2}</h1>
            <p className="lead">{X.hero.lead}</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/basla">{X.hero.primary}</Link>
              <Link className="btn btn-outline" href="#programlar">{X.hero.secondary}</Link>
            </div>
            <p className="mx-hero-sub"><ContinueLink label={L.hero.continue} /><span className="muted">{L.hero.noHardware}</span></p>
          </div>
          <div className="hero-visual">
            <HeroScene />
            <div className="today-card" aria-label={X.hero.card.label}>
              <div className="label"><span>{X.hero.card.label}</span><span className="chip chip-line">{X.hero.card.tag}</span></div>
              <strong>{X.hero.card.title}</strong>
              <ul>
                {X.hero.card.rows.map((r, i) => (
                  <li key={r}><span>{r}</span><span className="today-bar" aria-hidden="true"><i style={{ width: `${SAMPLE[i].p}%` }} /></span><b>%{SAMPLE[i].p}</b><small>±{SAMPLE[i].u}</small></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <span className="mx-wave" aria-hidden="true" />
      </section>

      <section className="section" id="yontem">
        <div className="wrap">
          <div className="section-head">
            <div><p className="eyebrow">{X.how.eyebrow}</p><h2>{X.how.title}</h2></div>
            <p>{X.how.lead} <a className="mx-link" href="/#yontem">{X.how.link}</a></p>
          </div>
          <div className="steps">
            {X.how.steps.map((s) => <div key={s.title} className="step"><h3>{s.title}</h3><p>{s.text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section soft" id="programlar">
        <div className="wrap">
          <div className="section-head">
            <div><p className="eyebrow">{X.programs.eyebrow}</p><h2>{X.programs.title}</h2></div>
            <p>{fill(X.programs.lead)}</p>
          </div>
          <div className="mx-cards mx-feature mx-kademeler" data-testid="home-levels">
            {KADEMELER.map((k) => {
              const items = kademeUrunleri(k.key)
              return (
                <article key={k.key} className="mx-card" data-kademe={k.key}>
                  <Link href={katalogHref({ kademe: k.key })} className="mx-card-img" aria-hidden="true" tabIndex={-1}><ProgramArt kind={ART[k.key]!} /></Link>
                  <div className="mx-card-body">
                    <h3><Link href={katalogHref({ kademe: k.key })}>{k.title[locale]}</Link></h3>
                    <span className="mx-card-meta">{k.yas[locale]} · {X.programs.productCount.replace('{n}', String(items.length))}</span>
                    <ul className="mx-kademe-list">{items.map((x) => <li key={x.key}><Link href={x.href}>{x.title[locale]}</Link></li>)}</ul>
                    <Link className="mx-link" href={katalogHref({ kademe: k.key })}>{X.programs.seeAll} →</Link>
                  </div>
                </article>
              )
            })}
          </div>
          <div className="mx-tools" data-testid="home-tools">
            <b>{X.programs.tools}</b>
            {kademeUrunleri('arac').map((x) => <Link key={x.key} href={x.href}>{x.title[locale]}</Link>)}
          </div>
          <div className="mx-subhead mx-careers-head" id="hedefler">
            <h3>{X.programs.careersTitle}</h3>
            <span className="mx-careers-links"><Link href="/yol-haritasi/anket">{X.programs.careersSurvey} →</Link><Link href="/yol-haritasi">{X.programs.careersLink} →</Link></span>
          </div>
          <div className="mx-cards mx-feature mx-adult" data-testid="home-careers">
            {HOME_CAREERS.map((c) => (
              <Link key={c.slug} href={`/yol-haritasi#hedef-${c.slug}`} className="mx-card">
                <span className="mx-card-img"><img src={CAREER_PHOTOS[c.slug].file} alt={CAREER_PHOTOS[c.slug].alt[locale]} width={800} height={500} loading="lazy" /><span className="mx-adult-tag">{X.programs.careersTag}</span></span>
                <span className="mx-card-body"><h3>{c[locale].title}</h3><span className="mx-card-meta">{X.programs.careersMeta.replace('{n}', String(c.core.length)).replace('{h}', String(careerHours(c)))}</span><p>{c[locale].summary}</p></span>
              </Link>
            ))}
          </div>
          <details className="mx-photo-credits">
            <summary>{X.programs.careersCredits}</summary>
            <ul>
              {HOME_CAREERS.map((c) => { const p = CAREER_PHOTOS[c.slug]; return <li key={c.slug}><a href={p.source} rel="noopener">{p.title}</a> · {p.creator} · <a href={p.licenseUrl} rel="license noopener">{p.license}</a></li> })}
            </ul>
            <p>{X.programs.careersCreditsNote}</p>
          </details>
        </div>
      </section>

      <section className="section">
        <div className="wrap mx-demo">
          <div>
            <p className="eyebrow">{X.demo.eyebrow}</p>
            <h2 className="mx-h2">{X.demo.title}</h2>
            <p className="muted">{X.demo.lead}</p>
          </div>
          <HeroDemo L={L} />
        </div>
      </section>

      <section className="section soft">
        <div className="wrap">
          <div className="section-head">
            <div className="mx-meet-title"><Mascot size={64} mood="happy" /><div><p className="eyebrow">{X.meet.eyebrow}</p><h2>{L.meet.title}</h2></div></div>
            <p>{L.meet.lead}</p>
          </div>
          <MeetTabs L={L} />
        </div>
      </section>

      <section className="band" id="kurumsal">
        <div className="wrap">
          <div>
            <p className="eyebrow">{X.corporate.eyebrow}</p>
            <h2>{X.corporate.title}</h2>
            <p>{X.corporate.lead}</p>
            <div className="hero-actions"><Link className="btn btn-primary" href="/okullar">{X.corporate.cta}</Link></div>
          </div>
          <ul className="feature-list">
            {X.corporate.items.map((it) => <li key={it}><span>{it}</span><span className="chip chip-ready">{X.corporate.ready}</span></li>)}
          </ul>
        </div>
      </section>

      <section className="section" id="hakkimizda">
        <div className="wrap mx-about">
          <div>
            <p className="eyebrow">{X.about.eyebrow}</p>
            <h2 className="mx-h2">{X.about.title1}<br />{X.about.title2}</h2>
            <p className="muted">{X.about.p1}</p>
            <p className="muted">{X.about.p2}</p>
          </div>
          <div className="principles">
            {L.trust.items.map((it) => <div key={it.title}><h3>{it.title}</h3><p>{it.text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="section soft">
        <div className="wrap mx-final">
          <Mascot size={88} mood="happy" />
          <div>
            <p className="eyebrow">{X.final.eyebrow}</p>
            <h2 className="mx-h2">{L.final.title}</h2>
            <p className="muted">{L.final.lead}</p>
          </div>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/basla">{L.final.cta}</Link>
            <Link className="btn btn-outline" href="/giris">{X.final.login}</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
