import type { Metadata } from 'next'
import { RoverProje } from '@/components/rover/rover-proje'
import { getLocale } from '@/i18n/server'
import { ARENA_KINDS } from '@/lib/rover/arena-task'
import { isRobotId, type RobotId } from '@/lib/rover/kit'
import { kitOf } from '@/lib/rover/kits'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Rover projesi: deneme', robots: { index: false, follow: false } }

type SP = Promise<{ robot?: string | string[]; gorev?: string | string[]; seviye?: string | string[] }>

/** Girişsiz deneme sayfası: robot final projesinin (varsayılan rover, `?robot=cizgi` vb.) bütün adımları açık; hiçbir şey sunucuya kaydedilmez. */
export default async function RoverDemoPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const robot: RobotId = isRobotId(sp.robot) ? sp.robot : 'rover'
  const kit = kitOf(robot)
  const kinds: readonly string[] = robot === 'rover' ? ARENA_KINDS : kit.taskKinds
  const kind = typeof sp.gorev === 'string' && kinds.includes(sp.gorev) ? sp.gorev : robot === 'rover' ? 'labirent' : kinds[0]
  const level = sp.seviye === 'lise' ? 'lise' : 'orta'
  const en = (await getLocale()) === 'en'
  return (
    <div className="page page-tool">
      <header className="page-title">
        <p className="eyebrow">{en ? 'Robotics' : 'Robotik'}</p>
        <h1>{robot === 'rover' ? (en ? 'Rover project: demo' : 'Rover projesi: deneme') : `${kit.title[en ? 'en' : 'tr']}: ${en ? 'demo' : 'deneme'}`}</h1>
        <p className="muted">{kit.three?.arena
          ? en
            ? 'Try the whole project without an account: assemble, wire, write Arduino code and run it in the 3D arena.'
            : 'Bütün projeyi hesap açmadan dene: monte et, kablola, Arduino kodunu yaz ve 3B arenada çalıştır.'
          : en
            ? 'Try the whole project without an account: assemble, wire, program with blocks and run it in the simulator.'
            : 'Bütün projeyi hesap açmadan dene: monte et, kablola, bloklarla programla ve simülasyonda çalıştır.'}</p>
      </header>
      <div className="tool-body">
        <RoverProje en={en} userName={en ? 'Guest' : 'Misafir'} demo={{ kind, level, robot }} />
      </div>
    </div>
  )
}
