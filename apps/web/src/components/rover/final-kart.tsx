// ESOF 323 sayfasındaki "Final projesi" kartı (sunucu bileşeni): final = dönem sonu robot projesi.
// ESOF 323 finali yalnız 4WD Rover; diğer robotlar yalnız okul derslerinde (/rover seçim ekranı).
// Giriş yapmış öğrenci rover projesinin, durumunu ve notunu görür.
import Link from 'next/link'
import { eq, roverProjects } from '@ask/db'
import { getDb } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/current'
import { kitOf } from '@/lib/rover/kits'
import './rover-proje.css'

const STATUS: Record<string, { tr: string; en: string }> = {
  taslak: { tr: 'Taslak', en: 'Draft' }, teslim: { tr: 'Teslim edildi', en: 'Submitted' },
  notlandi: { tr: 'Notlandı', en: 'Graded' }, iade: { tr: 'Düzeltme istendi', en: 'Revision requested' },
}

export async function FinalKart({ en }: { en: boolean }) {
  const lang = en ? 'en' : 'tr'
  const user = await getCurrentUser().catch(() => null)
  const rover = kitOf('rover')
  const all = user
    ? await getDb().select({ id: roverProjects.id, task: roverProjects.task, status: roverProjects.status, grade: roverProjects.grade })
      .from(roverProjects).where(eq(roverProjects.userId, user.id)).catch(() => [])
    : []
  const rows = all.filter((r) => ((r.task as { robot?: string }).robot ?? 'rover') === 'rover')
  return (
    <section className="panel" aria-labelledby="rb-final" data-testid="esof-final">
      <h2 id="rb-final" className="panel-title">{en ? 'Final project: 4WD Arduino Rover' : 'Final projesi: 4WD Arduino Rover'}</h2>
      <p className="muted">{en
        ? 'Your ESOF 323 final grade comes from the 4WD Arduino Rover project. Assemble it, wire it, program it, solve your personal task in simulation, write the report and submit. Your instructor grades it with the rubric: mechanics 15%, electronics 20%, software 25%, scenario 25%, report 15%.'
        : 'ESOF 323 final notun 4WD Arduino Rover projesinden gelir. Rover\'ın montajını, kablolamasını ve programını yap. Sana özel görevi simülasyonda çöz, raporunu yaz ve teslim et. Eğitmen rubrikle notlar: mekanik %15, elektronik %20, yazılım %25, senaryo %25, rapor %15.'}</p>
      <p className="eng-card"><b>{rover.emoji} {rover.title[lang]}</b> <span className="eng-card-use">{rover.summary[lang]}</span></p>
      {rows.length > 0 && (
        <table className="rv-table">
          <thead><tr><th>{en ? 'Robot / task' : 'Robot / görev'}</th><th>{en ? 'Status' : 'Durum'}</th><th>{en ? 'Final grade' : 'Final notu'}</th></tr></thead>
          <tbody>{rows.map((r) => {
            const t = r.task as { robot?: string; kind: string }
            const k = kitOf(t.robot)
            return <tr key={r.id}><td>{k.emoji} {k.title[lang]}: {k.taskTitles[t.kind]?.[lang] ?? t.kind}</td><td>{STATUS[r.status]?.[lang] ?? r.status}</td><td><b>{r.grade ?? '—'}</b></td></tr>
          })}</tbody>
        </table>
      )}
      <p><Link className="btn btn-primary" href="/rover?robot=rover" data-testid="esof-final-link">{rows.length ? (en ? 'Open my final project' : 'Final projemi aç') : (en ? 'Start the final project' : 'Final projesine başla')}</Link></p>
    </section>
  )
}
