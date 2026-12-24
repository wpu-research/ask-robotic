// /konular kataloğu ve ana sayfa "Programlarımız": ikisi de lib/urunler.ts'ten çizilir.
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Landing } from '@/components/landing/landing'
import { kademeUrunleri, KADEMELER, URUNLER } from '@/lib/urunler'
import { TopicsView } from './topics-view'

let query = ''
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(query), useRouter: () => ({ push: () => {} }), usePathname: () => '/konular' }))

const cards = (h: string) => [...h.matchAll(/data-urun="([^"]+)"/g)].map((m) => m[1])

describe('/konular', () => {
  it('süzgeçsiz bütün ürünler; ?kademe= ve ?alan= süzer', () => {
    query = ''
    expect(cards(renderToString(<TopicsView catalog={[]} sizes={{}} />)).sort()).toEqual(URUNLER.map((x) => x.key).sort())
    query = 'kademe=lise'
    expect(cards(renderToString(<TopicsView catalog={[]} sizes={{}} />))).toEqual(kademeUrunleri('lise').map((x) => x.key))
    query = 'kademe=universite&alan=elektronik'
    expect(cards(renderToString(<TopicsView catalog={[]} sizes={{}} />))).toEqual(URUNLER.filter((x) => x.alan === 'elektronik').map((x) => x.key))
  })
})

describe('ana sayfa #programlar', () => {
  it('dört kademe kartı, ürün bağlantıları, araçlar şeridi, dört kariyer', () => {
    const h = renderToString(<Landing catalog={[]} parts={1} locale="tr" />)
    for (const k of KADEMELER) expect(h).toContain(`/konular?kademe=${k.key}`)
    for (const x of URUNLER.filter((u) => u.kademe !== 'yol')) expect(h, x.href).toContain(`href="${x.href}"`)
    expect(h.match(/href="\/yol-haritasi#hedef-/g)).toHaveLength(4)
    expect(h).not.toContain('{products}')
  })
})
