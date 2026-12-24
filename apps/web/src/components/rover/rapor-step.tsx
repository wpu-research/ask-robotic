'use client'
// Öğrencinin proje raporu editörü. `locked` iken salt okunur; PDF tarayıcının yazdırma penceresiyle alınır.
import { useEffect, useRef, useState } from 'react'
import { REPORT_SECTIONS, type ReportSectionId, type RoverReport, type ScenarioResult } from '@/lib/rover/contract'
import type { KitTask as RoverTask } from '@/lib/rover/kit'
import { MAX_IMAGE_CHARS, MAX_IMAGES, MAX_SECTION_CHARS, reportHtml, resultCells, resultHeads, safeSketch } from './rapor-html'
import './rover-rapor.css'

/** Sözleşmedeki ipuçları yalnız Türkçe; İngilizceleri burada. */
const HINTS_EN: Record<ReportSectionId, string> = {
  amac: 'What will the rover do? Describe your assigned task in your own words.',
  mekanik: 'Which parts did you assemble, in what order? How did you think about weight and balance?',
  elektronik: 'Which sensor is wired to which pin? Where does the power come from?',
  yazilim: 'The steps of your program (algorithm). Which decisions depend on the sensors?',
  test: 'Your simulation results are added below automatically. In how many tries did you succeed?',
  sorunlar: 'What went wrong and how did you solve it?',
  sonuc: 'What did you learn? What would you do differently on a real rover?',
}

/** Öğrencinin Arduino kodu, salt okunur. Rapor ve öğretmen ekranı aynı görünümü kullanır. */
export function SketchKodu({ sketch, en, open }: { sketch: string; en: boolean; open?: boolean }) {
  return (
    <details className="rvr-code-wrap" open={open}>
      <summary>{en ? 'Arduino C++ code (.ino)' : 'Arduino C++ kodu (.ino)'} · {sketch.split('\n').length} {en ? 'lines' : 'satır'}</summary>
      <pre className="rvr-code" tabIndex={0}><code>{sketch}</code></pre>
    </details>
  )
}

export function SonucTablosu({ results, task, en }: { results: ScenarioResult[]; task: RoverTask; en: boolean }) {
  if (!results.length) return <p className="muted">{en ? 'No simulation results yet.' : 'Henüz simülasyon sonucu yok.'}</p>
  return (
    <div className="rvr-table-wrap">
      <table className="rvr-table">
        <thead><tr>{resultHeads(en).map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{results.map((r, i) => <tr key={i}>{resultCells(r, task, en).map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

/** En fazla 900 px genişlikte JPEG; sınıra sığana kadar önce kalite, sonra boyut düşer. */
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas')
    for (let width = Math.min(900, img.naturalWidth); width >= 1; width = Math.floor(width * 0.8)) {
      canvas.width = width
      canvas.height = Math.max(1, Math.round((img.naturalHeight * width) / img.naturalWidth))
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.7, 0.55, 0.4]) {
        const data = canvas.toDataURL('image/jpeg', quality)
        if (data.length <= MAX_IMAGE_CHARS) return data
      }
    }
    throw new Error('size')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function RaporStep({ value, onChange, results, task, studentName, en, locked, sketch }: {
  value: RoverReport; onChange: (r: RoverReport) => void; results: ScenarioResult[]; task: RoverTask; studentName: string; en: boolean; locked: boolean
  /** Arduino IDE akışındaki .ino; Yazılım bölümüne ve PDF'e kendiliğinden eklenir. */
  sketch?: string | null
}) {
  const ino = safeSketch(sketch)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Görsel küçültme sürerken yazılan metin kaybolmasın diye son değer tutulur.
  const latest = useRef(value)
  const lockedRef = useRef(locked)
  useEffect(() => { latest.current = value; lockedRef.current = locked })

  const emit = (next: RoverReport) => { latest.current = next; onChange(next) }
  const setSection = (id: ReportSectionId, text: string) => emit({ ...latest.current, sections: { ...latest.current.sections, [id]: text } })

  async function addImages(files: File[]) {
    setError('')
    setBusy(true)
    for (const file of files) {
      if (latest.current.images.length >= MAX_IMAGES) { setError(en ? `At most ${MAX_IMAGES} images.` : `En çok ${MAX_IMAGES} görsel eklenebilir.`); break }
      try {
        const dataUrl = await shrink(file)
        if (lockedRef.current) break
        emit({ ...latest.current, images: [...latest.current.images, { id: `g${Date.now().toString(36)}${latest.current.images.length}`, caption: '', dataUrl }] })
      } catch {
        setError(en ? 'This image could not be read. Try a JPG or PNG file.' : 'Bu görsel okunamadı. JPG ya da PNG dosyası dene.')
      }
    }
    setBusy(false)
  }

  function print() {
    setError('')
    const w = window.open('', '_blank')
    if (!w) { setError(en ? 'The browser blocked the new window. Allow pop-ups and try again.' : 'Tarayıcı yeni pencereyi engelledi. Açılır pencerelere izin verip yeniden dene.'); return }
    w.document.write(reportHtml({ report: value, results, task, studentName, en, sketch: ino }))
    w.document.close()
    void Promise.all(Array.from(w.document.images, (i) => i.decode().catch(() => {}))).then(() => { w.focus(); w.print() })
  }

  return (
    <div className="rvr">
      <div className="rvr-bar">
        {locked && <span className="chip">{en ? 'Submitted: read only' : 'Teslim edildi: salt okunur'}</span>}
        <button type="button" className="btn btn-ghost btn-sm" onClick={print}>{en ? 'Download as PDF' : 'PDF olarak indir'}</button>
      </div>
      {REPORT_SECTIONS.map((s) => {
        const text = value.sections[s.id] ?? ''
        return (
          <section key={s.id} className="panel rvr-section">
            <label htmlFor={`rvr-${s.id}`} className="rvr-title">{en ? s.en : s.tr}</label>
            <p id={`rvr-${s.id}-hint`} className="muted rvr-hint">{en ? HINTS_EN[s.id] : s.hint}</p>
            <textarea id={`rvr-${s.id}`} aria-describedby={`rvr-${s.id}-hint`} className="rvr-text" rows={5} maxLength={MAX_SECTION_CHARS} readOnly={locked}
              value={text} onChange={(e) => setSection(s.id, e.target.value)} />
            <small className="muted rvr-count">{text.length}/{MAX_SECTION_CHARS}</small>
            {s.id === 'yazilim' && ino && <SketchKodu sketch={ino} en={en} />}
            {s.id === 'test' && <SonucTablosu results={results} task={task} en={en} />}
          </section>
        )
      })}
      <section className="panel rvr-section">
        <h3 className="rvr-title">{en ? 'Images' : 'Görseller'} ({value.images.length}/{MAX_IMAGES})</h3>
        <div className="rvr-images">
          {value.images.map((img) => (
            <figure key={img.id} className="rvr-figure">
              {/* eslint-disable-next-line @next/next/no-img-element -- gömülü base64 görsel */}
              <img src={img.dataUrl} alt={img.caption || (en ? 'Report image' : 'Rapor görseli')} />
              <input type="text" maxLength={200} readOnly={locked} value={img.caption} placeholder={en ? 'Caption' : 'Altyazı'} aria-label={en ? 'Caption' : 'Altyazı'}
                onChange={(e) => emit({ ...latest.current, images: latest.current.images.map((i) => (i.id === img.id ? { ...i, caption: e.target.value } : i)) })} />
              {!locked && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => emit({ ...latest.current, images: latest.current.images.filter((i) => i.id !== img.id) })}>
                  {en ? 'Remove' : 'Kaldır'}
                </button>
              )}
            </figure>
          ))}
        </div>
        {!locked && value.images.length < MAX_IMAGES && (
          <label className="rvr-file">
            <span>{busy ? (en ? 'Processing…' : 'Hazırlanıyor…') : en ? 'Add image' : 'Görsel ekle'}</span>
            <input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; void addImages(files) }} />
          </label>
        )}
      </section>
      {error && <p className="rvr-error" role="alert">{error}</p>}
    </div>
  )
}
