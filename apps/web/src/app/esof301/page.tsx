import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from '@/i18n/server'
import { OS_KINDS, OS_RUBRIC, OS_TITLES } from '@/lib/os-proje/contract'

export const metadata: Metadata = { title: 'ESOF 301 İşletim Sistemleri' }

// ESOF 301 giriş sayfası: final projesi bağlantısı (çevrimiçi üniversite portalı buraya ya da doğrudan /esof301/final'e bağlanır).
export default async function Esof301() {
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng">
      <header className="page-title">
        <p className="eyebrow">ESOF 301</p>
        <h1>{en ? 'Operating Systems' : 'İşletim Sistemleri'}</h1>
      </header>
      <section className="panel" aria-labelledby="os-final" data-testid="esof301-final">
        <h2 id="os-final" className="panel-title">{en ? 'Final project' : 'Final projesi'}</h2>
        <p className="muted">{en
          ? 'Each student gets one of the ten topics below at random, with a personal input. You work in the Pi terminal: create folders and files, write Python, run and check it. Then write the report and submit.'
          : 'Her öğrenciye aşağıdaki on başlıktan biri rastgele ve kişiye özel girdiyle atanır. Pi terminalinde çalışırsın: klasör ve dosyaları oluştur, Python yaz, çalıştır ve denetle. Sonra raporunu yaz ve teslim et.'}</p>
        <ol className="eng-list">{OS_KINDS.map((k) => <li key={k}>{OS_TITLES[k][lang]}</li>)}</ol>
        <p className="muted">{en ? 'Grading' : 'Notlama'}: {OS_RUBRIC.map((c) => `${en ? c.en : c.tr} %${c.weight}`).join(' · ')}</p>
        <p><Link className="btn btn-primary" href="/esof301/final" data-testid="esof301-final-link">{en ? 'Open my final project' : 'Final projemi aç'}</Link></p>
      </section>
    </div>
  )
}
