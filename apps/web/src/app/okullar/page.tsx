import type { Metadata } from 'next'
import Link from 'next/link'
import { BANDS, TOPICS, bandText, topicText } from '@/lib/learning-paths'
import { getLocale, getT } from '@/i18n/server'
import { DOGRULANMADI, KURS_ESLEME, MEB_PROGRAMLARI, mebForCourse } from '@/lib/meb-kazanim'
import { DEMO_OGRENCILER } from '@/lib/demo-okul'
import { DemoHeatmap, DemoKarne, ExampleChip } from '@/components/demo/demo-panels'
import { LeadForm } from '@/components/dilkur/lead-form'
import '../ogretmen.css'
import '../okullar.css'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t('schools.metaTitle'), description: t('schools.metaDescription') }
}

// Okul tanıtım sayfası. Strateji: docs/strateji-okul-platformu.tr.md. Öğretmen paneli ve lisanslar: docs/altyapi-okul-uyelik.md.
// Metinler: i18n/{tr,en}/schools.ts.
const WHY = [
  { key: 'hardware', icon: '🧰' }, { key: 'ladder', icon: '🪜' }, { key: 'doing', icon: '✦' },
  { key: 'ready', icon: '📋' }, { key: 'measurable', icon: '📊' }, { key: 'privacy', icon: '🔒' },
] as const
const TEACHER = ['classes', 'qr', 'assign', 'stuck', 'present', 'league'] as const
const MEB = ['bt', 'ai', 'robotics', 'tech'] as const

// İletişim adresi ortamdan gelir (NEXT_PUBLIC_CONTACT_EMAIL); yoksa düğme pilot bölümüne iner.
const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL
export default async function Okullar() {
  const t = await getT()
  const locale = await getLocale()
  const contactHref = CONTACT ? `mailto:${CONTACT}?subject=${encodeURIComponent(t('schools.mailSubject'))}` : '#teklif'
  return (
    <div className="page schools">
      <section className="sc-hero">
        <p className="v2-eyebrow">{t('schools.eyebrow')}</p>
        <h1>{t('schools.title')}</h1>
        <p className="sc-lead">{t('schools.lead')}</p>
        <div className="sc-cta">
          <a className="v2-btn accent" href={contactHref}>{t('schools.ctaPilot')}</a>
          <Link className="v2-btn ghost" href="/basla">{t('schools.ctaTry')}</Link>
        </div>
      </section>

      <section className="sc-why" aria-labelledby="neden">
        <h2 id="neden" className="sr-only">{t('schools.whyTitle')}</h2>
        {WHY.map((w) => <div key={w.key} className="sc-card"><span aria-hidden="true">{w.icon}</span><b>{t(`schools.why.${w.key}.title`)}</b><p>{t(`schools.why.${w.key}.text`)}</p></div>)}
      </section>

      <section aria-labelledby="bantlar">
        <h2 id="bantlar" className="tp-section">{t('schools.bandsTitle')}</h2>
        <div className="sc-bands">
          {BANDS.map((band) => { const b = bandText(band, locale); return (
            <div key={band.key} className="sc-band">
              <small>{b.grades} · {b.ages}</small>
              <b>{b.title}</b>
              <p>{b.blurb}</p>
              <ul>{TOPICS.filter((x) => x.bands.includes(band.key)).map((x) => <li key={x.key}>{topicText(x, locale).title}</li>)}</ul>
            </div>
          ) })}
        </div>
      </section>

      <section className="sc-two">
        <div className="sc-card wide">
          <h2>{t('schools.teacherTitle')}</h2>
          <ul className="sc-checks">{TEACHER.map((x) => <li key={x}>{t(`schools.teacher.${x}`)}</li>)}</ul>
          <p className="muted">{t('schools.teacherNote')}</p>
        </div>
        <div className="sc-card wide">
          <h2>{t('schools.flowTitle')}</h2>
          <ol className="sc-flow">
            <li><b>{t('schools.flow.m5')}</b><span>{t('schools.flow.curious')}</span></li>
            <li><b>{t('schools.flow.m25')}</b><span>{t('schools.flow.lesson')}</span></li>
            <li><b>{t('schools.flow.m10')}</b><span>{t('schools.flow.discuss')}</span></li>
          </ol>
        </div>
      </section>

      <section className="sc-section" aria-labelledby="onizleme">
        <h2 id="onizleme" className="tp-section">{t('schools.previewTitle')} <ExampleChip /></h2>
        <p className="muted">{t('schools.previewLead')}</p>
        <div className="dm-preview">
          <div className="dm-frame">
            <b>{t('schools.previewHeat')}</b>
            <DemoHeatmap rows={DEMO_OGRENCILER.slice(0, 6)} cols={4} />
          </div>
          <div className="dm-frame">
            <b>{t('schools.previewKarne')}</b>
            <DemoKarne id="o3" />
          </div>
        </div>
        <div className="sc-cta">
          <Link className="v2-btn accent" href="/ogretmen/demo">{t('schools.previewCta')}</Link>
          <span className="muted">{t('schools.previewNote')}</span>
        </div>
      </section>

      <section aria-labelledby="meb">
        <h2 id="meb" className="tp-section">{t('schools.mebTitle')}</h2>
        <div className="sc-table" role="table" aria-label={t('schools.mebLabel')}>
          <div role="row" className="head"><span role="columnheader">{t('schools.mebCols.course')}</span><span role="columnheader">{t('schools.mebCols.grade')}</span><span role="columnheader">{t('schools.mebCols.match')}</span></div>
          {MEB.map((r) => <div role="row" key={r}><span role="cell">{t(`schools.meb.${r}.course`)}</span><span role="cell">{t(`schools.meb.${r}.grade`)}</span><span role="cell">{t(`schools.meb.${r}.match`)}</span></div>)}
        </div>
        <p className="muted sc-note">{t('schools.mebNote')}</p>
      </section>

      <section className="sc-section" id="meb-kodlar" aria-labelledby="meb-kodlar-b">
        <h2 id="meb-kodlar-b" className="tp-section">{t('schools.mebCodesTitle')}</h2>
        <p className="muted">{t('schools.mebCodesLead')}</p>
        {KURS_ESLEME.map((e) => { const k = mebForCourse(e.kurs); return (
          <div key={e.kurs} className="sc-card wide sc-meb-group">
            <h3>{e.ad}</h3>
            {!k?.kazanimlar.length && <p className="muted">{t('schools.mebCodesNone')}</p>}
            {k?.kazanimlar.map((z) => (
              <div key={z.kod} className="sc-meb-row">
                <code>{z.kod}</code>
                <span>{z.metin}<br /><small className="muted">{MEB_PROGRAMLARI[z.program].ad} · {z.tema}</small></span>
                <a className="sc-ok" href={z.kaynak} target="_blank" rel="noopener noreferrer">{t('schools.mebCodesVerified')} ↗</a>
              </div>
            ))}
            {e.not && <p className="muted sc-note">{e.not}</p>}
          </div>
        ) })}
        <div className="sc-card wide sc-meb-group">
          <h3 className="sc-warn">{t('schools.mebCodesUnverified')}</h3>
          {DOGRULANMADI.map((d) => <div key={d.ad} className="sc-meb-row"><b>{d.ad}</b><span className="muted">{d.neden}</span><span className="sc-warn">{t('schools.mebCodesUnverified').toLowerCase()}</span></div>)}
        </div>
        <p className="muted sc-note">{t('schools.mebSource')}: {Object.values(MEB_PROGRAMLARI).map((p) => <a key={p.id} href={p.kaynak} target="_blank" rel="noopener noreferrer">{p.ad} ({p.surum})</a>).reduce<React.ReactNode[]>((a, x, i) => (i ? [...a, ' · ', x] : [x]), [])}</p>
      </section>

      <section className="sc-section sc-kvkk" id="kvkk" aria-labelledby="kvkk-b">
        <div className="sc-card wide">
          <h2 id="kvkk-b">{t('schools.kvkkTitle')}</h2>
          <ul>
            <li>{t('schools.kvkk.roles')}</li>
            <li>{t('schools.kvkk.noEmail')}</li>
            <li>{t('schools.kvkk.noAds')}</li>
          </ul>
          <p className="muted">{t('schools.kvkk.notice')} <Link href="/yasal/kvkk-aydinlatma">{t('schools.kvkk.noticeLink')}</Link></p>
        </div>
      </section>

      <section className="sc-hero sc-end" id="pilot">
        <h2>{t('schools.pilotTitle')}</h2>
        <p className="sc-lead">{t('schools.pilotLead')}</p>
        <p className="sc-lead"><Link href="/ogretmen/kilavuz">Öğretmen kılavuzunu inceleyin</Link></p>
        <a className="v2-btn accent" href={contactHref}>{t('schools.pilotCta')}</a>
      </section>

      <section className="sc-section" id="teklif" aria-labelledby="teklif-b">
        <h2 id="teklif-b" className="tp-section" style={{ textAlign: 'center' }}>{t('schools.formTitle')}</h2>
        <p className="muted" style={{ textAlign: 'center' }}>{t('schools.formLead')}</p>
        <div className="sc-form"><LeadForm /></div>
      </section>
    </div>
  )
}
