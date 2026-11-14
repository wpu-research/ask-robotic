import type { Metadata } from 'next'
import Link from 'next/link'
import { getT } from '@/i18n/server'
import { IntroVideo } from '@/components/intro/intro-video'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t('intro.metaTitle'), description: t('intro.metaDescription') }
}

// Veli tanıtım sayfası: basılı afişteki QR kod buraya gelir (adres afişte basılı, değiştirme).
// Metinler: i18n/{tr,en}/intro.ts. Video: public/video/macademiax-tanitim.mp4 (aynı adla değiştirilebilir).
const GAIN = [
  { key: 'kit', icon: '🎒' }, { key: 'home', icon: '🏠' }, { key: 'doing', icon: '✋' },
  { key: 'safe', icon: '🛟' }, { key: 'ladder', icon: '🪜' }, { key: 'progress', icon: '📈' },
] as const
const JOURNEY = [
  { key: 's1', icon: '🧩' }, { key: 's2', icon: '🤖' }, { key: 's3', icon: '🛠️' }, { key: 's4', icon: '🔌' },
] as const
const DIFF = ['material', 'place', 'pace', 'mistake', 'help'] as const
const FACTS = ['what', 'who', 'where', 'when', 'why', 'how'] as const

export default async function Tanitim() {
  const t = await getT()
  return (
    <div className="page schools intro">
      <section className="sc-hero">
        <p className="v2-eyebrow">{t('intro.eyebrow')}</p>
        <h1>{t('intro.title')}</h1>
        <p className="sc-lead">{t('intro.lead')}</p>
        <div className="sc-cta">
          <Link className="v2-btn accent" href="/basla">{t('intro.ctaStart')}</Link>
          <a className="v2-btn ghost" href="#video">{t('intro.ctaVideo')}</a>
        </div>
      </section>

      <section id="video" aria-labelledby="video-baslik" className="in-video">
        <h2 id="video-baslik" className="tp-section">{t('intro.videoTitle')}</h2>
        <IntroVideo src="/video/macademiax-tanitim.mp4" poster="/video/macademiax-tanitim.jpg" unmuteLabel={t('intro.unmute')} />
        <p className="sc-note">{t('intro.videoNote')}</p>
      </section>

      <section aria-labelledby="kazanim">
        <h2 id="kazanim" className="tp-section">{t('intro.gainTitle')}</h2>
        <div className="sc-why">
          {GAIN.map((g) => <div key={g.key} className="sc-card"><span aria-hidden="true">{g.icon}</span><b>{t(`intro.gain.${g.key}.title`)}</b><p>{t(`intro.gain.${g.key}.text`)}</p></div>)}
        </div>
      </section>

      <section aria-labelledby="yol">
        <h2 id="yol" className="tp-section">{t('intro.journeyTitle')}</h2>
        <p className="sc-note">{t('intro.journeyLead')}</p>
        <ol className="in-journey">
          {JOURNEY.map((s) => (
            <li key={s.key} className="sc-band">
              <span className="in-ic" aria-hidden="true">{s.icon}</span>
              <small>{t(`intro.journey.${s.key}.age`)}</small>
              <b>{t(`intro.journey.${s.key}.name`)}</b>
              <p><strong>{t('intro.doesLabel')}:</strong> {t(`intro.journey.${s.key}.does`)}</p>
              <p><strong>{t('intro.getsLabel')}:</strong> {t(`intro.journey.${s.key}.gets`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="fark">
        <h2 id="fark" className="tp-section">{t('intro.diffTitle')}</h2>
        <div className="sc-table in-diff">
          <div className="head"><span>{t('intro.diffHead.topic')}</span><span>{t('intro.diffHead.kit')}</span><span>{t('intro.diffHead.us')}</span></div>
          {DIFF.map((d) => <div key={d}><b>{t(`intro.diff.${d}.topic`)}</b><span>{t(`intro.diff.${d}.kit`)}</span><span>{t(`intro.diff.${d}.us`)}</span></div>)}
        </div>
        <div className="sc-card in-limit">
          <h2>{t('intro.limitTitle')}</h2>
          <p>{t('intro.limitText')}</p>
        </div>
      </section>

      <section aria-labelledby="kisaca">
        <h2 id="kisaca" className="tp-section">{t('intro.factsTitle')}</h2>
        <dl className="in-facts">
          {FACTS.map((f) => <div key={f} className="sc-card"><dt>{t(`intro.facts.${f}.q`)}</dt><dd>{t(`intro.facts.${f}.a`)}</dd></div>)}
        </dl>
      </section>

      <section className="sc-end">
        <h2>{t('intro.endTitle')}</h2>
        <p className="sc-lead">{t('intro.endLead')}</p>
        <div className="sc-cta in-center">
          <Link className="v2-btn accent" href="/basla">{t('intro.ctaStart')}</Link>
          <Link className="v2-btn ghost" href="/fiyatlar">{t('intro.ctaPricing')}</Link>
        </div>
      </section>
    </div>
  )
}
