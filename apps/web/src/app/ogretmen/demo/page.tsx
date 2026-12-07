import type { Metadata } from 'next'
import Link from 'next/link'
import { DEMO_OGRENCILER, DEMO_SINIF, demoKazanimCsv } from '@/lib/demo-okul'
import { DemoHeatmap, DemoKarne, DemoProgress, DemoStats, ExampleChip } from '@/components/demo/demo-panels'
import '../../ogretmen.css'
import '../../okullar.css'

export const metadata: Metadata = { title: 'Demo öğretmen paneli (örnek veri)', description: 'Örnek sınıf ve örnek öğrencilerle öğretmen panelinin demo görünümü. Gerçek veri yok, giriş gerekmez.' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

// Demo: giriş ve veritabanı gerekmez; hiçbir şey kaydedilmez. Veri sabittir (lib/demo-okul.ts).
export default async function DemoOgretmen({ searchParams }: Props) {
  const sp = await searchParams
  const secili = DEMO_OGRENCILER.find((o) => o.id === sp.ogrenci)?.id ?? 'o3'
  const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(demoKazanimCsv())}`
  return (
    <div className="page og">
      <p className="dm-banner" role="note" data-testid="demo-banner">
        Bu sayfa bir DEMODUR. Sınıf, öğrenciler ve ilerleme tamamen örnektir (gerçek kişi ya da okul değildir); hiçbir veri kaydedilmez.{' '}
        <Link href="/okullar#teklif">Okulunuz için teklif isteyin</Link>
      </p>
      <div className="og-head">
        <div>
          <p className="v2-eyebrow">Öğretmen paneli <ExampleChip /></p>
          <h1>{DEMO_SINIF.ad}</h1>
          <p className="muted">{DEMO_SINIF.kademe} · {DEMO_SINIF.ogretmen} · {DEMO_SINIF.ders}</p>
        </div>
        <a className="btn btn-ghost" href={csv} download="ornek-sinif-kazanim.csv">Örnek CSV indir</a>
      </div>
      <DemoStats />
      <section className="panel" aria-labelledby="ilerleme">
        <h2 id="ilerleme" className="panel-title">İlerleme ve “kim takıldı?” <ExampleChip /></h2>
        <DemoProgress />
      </section>
      <section className="panel" aria-labelledby="kazanim">
        <h2 id="kazanim" className="panel-title">Kazanım ısı haritası <ExampleChip /></h2>
        <p className="muted og-matrix-note">Sütunlarda platform kazanımı ve ilgili MEB kodu görünür. Eşleme taslaktır; ayrıntı için <Link href="/okullar#meb">MEB eşlemesi</Link>.</p>
        <DemoHeatmap />
      </section>
      <section aria-labelledby="karne">
        <h2 id="karne" className="panel-title">Örnek karne</h2>
        <nav className="og-tabs" aria-label="Karne öğrencisi">
          {DEMO_OGRENCILER.map((o) => <Link key={o.id} href={`/ogretmen/demo?ogrenci=${o.id}#karne`} aria-current={o.id === secili ? 'page' : undefined}>{o.id.slice(1)}</Link>)}
        </nav>
        <DemoKarne id={secili} />
      </section>
    </div>
  )
}
