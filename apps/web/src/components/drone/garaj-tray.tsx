'use client'
// Parça tepsisi: kategoriye göre parça kartları; kartı montaj yuvasına sürükle-bırak.
// Klavye/dokunmatik yedeği: karta tıklamak (Enter) da yuvaya takar. Yuvadaki ✕ çıkarır.
import { useState } from 'react'
import { CATALOG, CATEGORY_LABEL, PART_CATEGORIES, partById, type PartCategory, type Selection } from '@/lib/drone/garaj'

const MIME = 'application/x-drone-part'

export function GarajTray({ sel, onPick, lang }: { sel: Selection; onPick: (c: PartCategory, id: string) => void; lang: 'tr' | 'en' }) {
  const en = lang === 'en'
  const [cat, setCat] = useState<PartCategory>('frame')
  const [over, setOver] = useState<PartCategory | null>(null)
  const [dragCat, setDragCat] = useState<PartCategory | null>(null)

  const drop = (slot: PartCategory, e: React.DragEvent) => {
    e.preventDefault(); setOver(null); setDragCat(null)
    const raw = e.dataTransfer.getData(MIME)
    const [c, id] = raw.split(':') as [PartCategory, string]
    if (c === slot && id) onPick(c, id)
  }

  return (
    <div className="gr-tray" data-testid="garaj-tray">
      <div className="gr-slots" role="list" aria-label={en ? 'Assembly slots' : 'Montaj yuvaları'}>
        {PART_CATEGORIES.map((c) => {
          const p = partById(c, sel[c])
          const cls = ['gr-slot', p ? 'full' : '', over === c ? 'over' : '', dragCat === c ? 'target' : '', dragCat && dragCat !== c ? 'dim' : ''].join(' ')
          return (
            <div key={c} role="listitem" className={cls} data-testid={`garaj-slot-${c}`}
              onDragOver={(e) => { if (dragCat === c) { e.preventDefault(); setOver(c) } }}
              onDragLeave={() => setOver((o) => (o === c ? null : o))}
              onDrop={(e) => drop(c, e)}
              onClick={() => setCat(c)}>
              <small>{CATEGORY_LABEL[c][lang]}</small>
              <b>{p ? p.name : (en ? 'drop here' : 'buraya bırak')}</b>
              {p && <button type="button" aria-label={en ? 'Remove' : 'Çıkar'} onClick={(e) => { e.stopPropagation(); onPick(c, '') }}>✕</button>}
            </div>
          )
        })}
      </div>
      <div className="gr-tabs" role="tablist">
        {PART_CATEGORIES.map((c) => <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{CATEGORY_LABEL[c][lang]}</button>)}
      </div>
      <div className="gr-cards">
        {CATALOG[cat].map((p) => (
          <button key={p.id} type="button" draggable className={`gr-card ${sel[cat] === p.id ? 'on' : ''}`} data-testid={`garaj-card-${p.id}`}
            onDragStart={(e) => { e.dataTransfer.setData(MIME, `${cat}:${p.id}`); e.dataTransfer.effectAllowed = 'copy'; setDragCat(cat) }}
            onDragEnd={() => { setDragCat(null); setOver(null) }}
            onClick={() => onPick(cat, p.id)}>
            <b>{p.name}</b><small>{p.massG} g</small>
          </button>
        ))}
      </div>
      <p className="gr-hint">{en ? 'Drag a card onto its slot, or click it.' : 'Kartı yuvasına sürükle ya da tıkla.'}</p>
    </div>
  )
}
