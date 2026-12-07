'use client'
// Sertifika sayfası: ilerleme listesi, ad girişi ve yazdırılabilir sertifika. Tüm veri tarayıcıdadır.
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { NAME_MAX, buildCertificate, missingUnits, normalizeName, passedUnits } from '@/lib/drone/certificate'
import { DRONE_UNIT_TOTAL, unitHref } from '@/lib/drone/course'
import { loadName, resetQuizProgress, saveName, useQuizProgress } from '@/lib/drone/progress-store'

export function Certificate({ lang, titles }: { lang: 'tr' | 'en'; titles: { n: number; title: string }[] }) {
  const en = lang === 'en'
  const p = useQuizProgress()
  const [name, setName] = useState('')
  useEffect(() => { setName(loadName()) }, [])
  const done = new Set(passedUnits(p))
  const missing = missingUnits(p)
  const cert = buildCertificate(p, name, titles, lang)
  const clean = normalizeName(name)
  const notice = en ? 'This certificate is not an official document. It records completion of the course quizzes on this platform and is not issued or approved by any authority.' : 'Bu sertifika resmî bir belge değildir. Platformdaki ders sınavlarının tamamlandığını gösteren bir katılım kaydıdır; hiçbir kurum tarafından verilmemiş ya da onaylanmamıştır.'
  return (
    <>
      <section className="cert-screen" data-testid="cert-progress">
        <h2>{en ? `Progress: ${done.size} / ${DRONE_UNIT_TOTAL} units` : `İlerleme: ${done.size} / ${DRONE_UNIT_TOTAL} ünite`}</h2>
        <ul className="cert-units">
          {titles.map((u) => (
            <li key={u.n} className={done.has(u.n) ? 'ok' : ''}>
              <span aria-hidden="true">{done.has(u.n) ? '✓' : '○'}</span>
              <Link href={unitHref(u.n)}>{u.n}. {u.title}</Link>
              <span className="rb-tcell">{done.has(u.n) ? (en ? 'passed' : 'geçildi') : (en ? 'not passed yet' : 'henüz geçilmedi')}</span>
            </li>
          ))}
        </ul>
        {missing.length > 0 && <p data-testid="cert-missing">{en ? `Missing units: ${missing.join(', ')}.` : `Eksik üniteler: ${missing.join(', ')}.`}</p>}
        <p className="cert-note">{en ? 'Progress is stored only in this browser (localStorage); clearing site data or switching browsers resets it.' : 'İlerleme yalnız bu tarayıcıda (localStorage) saklanır; site verisini silersen ya da başka tarayıcı kullanırsan sıfırlanır.'}</p>
        <button type="button" className="btn btn-ghost" onClick={() => { if (window.confirm(en ? 'Reset all quiz progress?' : 'Tüm sınav ilerlemesi sıfırlansın mı?')) resetQuizProgress() }}>{en ? 'Reset progress' : 'İlerlemeyi sıfırla'}</button>
      </section>
      {cert && (
        <section className="cert-screen" data-testid="cert-ready">
          <h2>{en ? 'Your certificate' : 'Sertifikan'}</h2>
          <label className="cert-label">{en ? 'Name to print' : 'Basılacak ad'}
            <input value={name} maxLength={NAME_MAX} placeholder={en ? 'Full name' : 'Ad Soyad'} data-testid="cert-name"
              onChange={(e) => { setName(e.target.value); saveName(e.target.value) }} />
          </label>
          <button type="button" className="btn btn-primary" disabled={!clean} onClick={() => window.print()} data-testid="cert-print">{en ? 'Print / save as PDF' : 'Yazdır / PDF kaydet'}</button>
          {!clean && <p className="cert-note">{en ? 'Enter your name to enable printing.' : 'Yazdırmak için adını gir.'}</p>}
        </section>
      )}
      {cert && clean && (
        <article className="cert-print" data-testid="cert-sheet" aria-label={en ? 'Certificate' : 'Sertifika'}>
          <p className="cert-eyebrow">{en ? 'Drone Academy' : 'Drone Akademisi'}</p>
          <h2>{en ? 'Certificate of Completion' : 'Katılım Sertifikası'}</h2>
          <p>{en ? 'This is to record that' : 'Bu belge, şu kişinin'}</p>
          <p className="cert-name">{clean}</p>
          <p>{en ? `passed the quiz of all ${cert.total} units of the Drone Academy course on ${cert.date}.` : `Drone Akademisi dersinin ${cert.total} ünitesinin tamamının sınavını ${cert.date} tarihinde geçtiğini kaydeder.`}</p>
          <ol className="cert-list">{cert.units.map((u) => <li key={u.n}>{u.title}</li>)}</ol>
          <p className="cert-disclaimer">{notice}</p>
        </article>
      )}
      {!cert && <p className="cert-note">{notice}</p>}
    </>
  )
}
