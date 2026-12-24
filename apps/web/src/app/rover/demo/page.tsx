import type { Metadata } from 'next'
import { RoverProje } from '@/components/rover/rover-proje'
import { getLocale } from '@/i18n/server'
import { ARENA_KINDS } from '@/lib/rover/arena-task'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Rover projesi: deneme', robots: { index: false, follow: false } }

type SP = Promise<{ gorev?: string | string[]; seviye?: string | string[] }>

/** Girişsiz deneme sayfası: rover final projesinin bütün adımları açık; hiçbir şey sunucuya kaydedilmez. */
export default async function RoverDemoPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const kind = typeof sp.gorev === 'string' && (ARENA_KINDS as readonly string[]).includes(sp.gorev) ? sp.gorev : 'labirent'
  const level = sp.seviye === 'lise' ? 'lise' : 'orta'
  const en = (await getLocale()) === 'en'
  return (
    <div className="page page-tool">
      <header className="page-title">
        <p className="eyebrow">{en ? 'Robotics' : 'Robotik'}</p>
        <h1>{en ? 'Rover project: demo' : 'Rover projesi: deneme'}</h1>
        <p className="muted">{en
          ? 'Try the whole project without an account: assemble, wire, write Arduino code and run it in the 3D arena.'
          : 'Bütün projeyi hesap açmadan dene: monte et, kablola, Arduino kodunu yaz ve 3B arenada çalıştır.'}</p>
      </header>
      <div className="tool-body">
        <RoverProje en={en} userName={en ? 'Guest' : 'Misafir'} demo={{ kind, level }} />
      </div>
    </div>
  )
}
