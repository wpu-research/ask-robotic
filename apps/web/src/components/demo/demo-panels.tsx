// Demo öğretmen paneli parçaları (sunucu bileşenleri). Veri: lib/demo-okul.ts: sabit, sahte, DB'siz. Her parça "örnek" etiketi taşır.
import { DEMO_KAZANIMLAR, DEMO_OGRENCILER, LEVEL_TR, demoKarne, demoOzet, levelColor, levelOf, type DemoOgrenci } from '@/lib/demo-okul'

export const ExampleChip = ({ children = 'ÖRNEK VERİ' }: { children?: string }) => <span className="dm-chip">{children}</span>

export function DemoStats({ ogrenciler = DEMO_OGRENCILER }: { ogrenciler?: readonly DemoOgrenci[] }) {
  const o = demoOzet(ogrenciler)
  return (
    <div className="og-stats dm-stats">
      <div><b>{o.ogrenci}</b><span>örnek öğrenci</span></div>
      <div><b>{o.ortBiten}/16</b><span>ortalama biten ders</span></div>
      <div><b>{o.takilan}</b><span>takılan öğrenci</span></div>
    </div>
  )
}

export function DemoHeatmap({ rows = DEMO_OGRENCILER, cols = DEMO_KAZANIMLAR.length }: { rows?: readonly DemoOgrenci[]; cols?: number }) {
  const kz = DEMO_KAZANIMLAR.slice(0, cols)
  return (
    <div data-testid="demo-heatmap">
      <div className="og-legend" style={{ marginBottom: 10 }}>
        {(['baslangic', 'gelisiyor', 'ustalasti'] as const).map((l) => <span key={l}><i style={{ background: levelColor(l) }} />{LEVEL_TR[l]}</span>)}
        <span><i style={{ background: 'var(--surface-2)' }} />Kanıt yok</span>
      </div>
      <div className="og-table-wrap" tabIndex={0} role="region" aria-label="Kazanım ısı haritası tablosu (kaydırılabilir)">
        <table className="og-table">
          <thead><tr><th>Öğrenci</th>{kz.map((k) => <th key={k.id} className="rot">{k.baslik}<div className="dm-code">{k.meb}</div></th>)}</tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td>{o.ad}</td>
                {kz.map((k, c) => { const p = o.puan[c]; return <td key={k.id}>{p == null ? <span className="og-heat none">–</span> : <span className="og-heat" style={{ background: levelColor(levelOf(p)) }} title={`${LEVEL_TR[levelOf(p)]} (örnek)`}>{Math.round(p * 100)}</span>}</td> })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function DemoProgress() {
  return (
    <div className="og-table-wrap" tabIndex={0} role="region" aria-label="İlerleme tablosu (kaydırılabilir)">
      <table className="og-table">
        <thead><tr><th>Öğrenci</th><th>Biten ders</th><th>Çalıştığı gün</th><th>XP</th><th>Durum</th></tr></thead>
        <tbody>
          {DEMO_OGRENCILER.map((o) => (
            <tr key={o.id}>
              <td>{o.ad}</td>
              <td><span className={`og-cell ${o.biten >= o.hedef ? 'full' : o.biten > 0 ? 'part dm-part' : ''}`}>{o.biten}/{o.hedef}</span></td>
              <td>{o.gun}</td><td>{o.xp}</td>
              <td>{o.takildi ? <span className="og-tag">{o.takildi}</span> : <span className="muted">Akışta</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function DemoKarne({ id = 'o3' }: { id?: string }) {
  const { ogrenci: o, satirlar } = demoKarne(id)
  return (
    <article className="panel og-report dm-karne" data-testid="demo-karne">
      <header className="og-head">
        <div>
          <p className="v2-eyebrow">Gelişim karnesi <ExampleChip /></p>
          <h3 style={{ margin: 0 }}>{o.ad}</h3>
          <p className="muted">Örnek 6-A · gerçek bir öğrenci değildir</p>
        </div>
      </header>
      <div className="og-stats og-report-stats">
        <div><b>{o.biten}</b><span>Biten ders</span></div>
        <div><b>{o.gun}</b><span>Çalıştığı gün</span></div>
        <div><b>{o.xp}</b><span>XP</span></div>
      </div>
      <h4 className="panel-title" style={{ margin: 0 }}>Kazanımlar (zayıf önce)</h4>
      <ul className="dm-kz">
        {satirlar.map((s) => (
          <li key={s.id}>
            <span className="og-heat" style={{ background: levelColor(s.seviye) }}>{Math.round(s.puan * 100)}</span>
            <div><b>{s.baslik}</b> <small>{LEVEL_TR[s.seviye]}</small>
              <div className="dm-code">{s.meb}{s.mebMetin ? `: ${s.mebMetin}` : ''}</div></div>
          </li>
        ))}
      </ul>
      <p className="muted og-matrix-note">Biçimlendirici değerlendirmedir, not yerine geçmez. MEB kodu eşlemesi taslaktır; okul öğretmeni kendi planında doğrular.</p>
    </article>
  )
}
