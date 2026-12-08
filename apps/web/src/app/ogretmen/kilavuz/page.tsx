import type { Metadata } from 'next'
import Link from 'next/link'
import { GUIDE_FAQ, GUIDE_SECTIONS } from '@/lib/ogretmen-kilavuz'
import { PrintButton } from '@/components/teacher/print-button'
import '../../ogretmen.css'

export const metadata: Metadata = { title: 'Öğretmen kılavuzu' }

// Giriş gerekmez: okul değerlendirmesi yapan yönetici ve BT sorumlusu da okuyabilsin. Veri içermez.
export default function Kilavuz() {
  return (
    <div className="page og">
      <div className="og-head og-no-print">
        <div>
          <p className="v2-eyebrow"><Link href="/ogretmen">Öğretmen paneli</Link></p>
          <h1>Öğretmen kılavuzu</h1>
          <p className="muted">Kısa adımlarla ilk gün, ders akışı, değerlendirme ve sık sorunlar. Yazdırabilirsiniz.</p>
        </div>
        <PrintButton />
      </div>
      <div className="og-print">
        <h1 className="og-print-only">Öğretmen kılavuzu</h1>
        <nav className="panel og-no-print" aria-label="İçindekiler">
          {GUIDE_SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`} style={{ marginRight: 14 }}>{s.title}</a>)}
          <a href="#sss">Sık sorulan sorular</a>
        </nav>
        {GUIDE_SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="panel" style={{ breakInside: 'avoid' }}>
            <h2 className="panel-title">{s.title}</h2>
            {s.lead && <p>{s.lead}</p>}
            {s.steps && <ol>{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>}
            {s.bullets && <ul>{s.bullets.map((x) => <li key={x}>{x}</li>)}</ul>}
            {s.links && (
              <p className="og-no-print">{s.links.map((l) => <Link key={l.href} className="btn btn-ghost btn-sm" href={l.href} style={{ marginRight: 8 }}>{l.label}</Link>)}</p>
            )}
          </section>
        ))}
        <section id="sss" className="panel">
          <h2 className="panel-title">Sık sorulan sorular</h2>
          {GUIDE_FAQ.map((f) => (
            <div key={f.q} style={{ breakInside: 'avoid' }}>
              <p style={{ marginBottom: 2 }}><b>{f.q}</b></p>
              <p className="muted" style={{ marginTop: 0 }}>{f.a}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
