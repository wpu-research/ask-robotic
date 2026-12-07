'use client'
// TEKNOFEST parkurları: yarışma seçici, kısa açıklama (hedef kitle, görevler, puan), kaynak bağlantıları, parametre tablosu
// ("şartname" / "varsayılan, şartnamede yok" etiketli) ve her yarışmanın simülatörü.
import { useState } from 'react'
import { COMPETITIONS, type CompId } from '@/lib/drone/teknofest/catalog'
import { SOURCE_LABEL } from '@/lib/drone/teknofest/common'
import { CHAMP_COURSES, type CourseId } from '@/lib/drone/teknofest/sampiyona'
import type { Category } from '@/lib/drone/teknofest/lise'
import type { RouteKind } from '@/lib/drone/teknofest/avci'
import { TkFlight } from './tk-flight'
import { TkPyLab } from './tk-py-lab'

type Lang = 'tr' | 'en'

export function TeknofestHub({ lang, initial = 'lise' }: { lang: Lang; initial?: CompId }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [id, setId] = useState<CompId>(initial)
  const [task, setTask] = useState<'lise1' | 'lise2'>('lise1')
  const [cat, setCat] = useState<Category>('lise')
  const [seed, setSeed] = useState(7)
  const [course, setCourse] = useState<CourseId>('kare')
  const [route, setRoute] = useState<RouteKind>('circle')
  const [avciTab, setAvciTab] = useState<'fly' | 'py'>('fly')
  const comp = COMPETITIONS.find((c) => c.id === id)!

  return (
    <div className="tk-hub" data-testid="tk-hub">
      <div className="dr-seg tk-picker" role="group" aria-label={t('Yarışma seç', 'Choose a competition')}>
        {COMPETITIONS.map((c) => <button key={c.id} type="button" aria-pressed={c.id === id} onClick={() => setId(c.id)} data-testid={`tk-comp-${c.id}`}>{c.name[lang]}</button>)}
      </div>

      <section className="tk-card" aria-labelledby="tk-title">
        <h2 id="tk-title">{comp.name[lang]}</h2>
        <p><b>{t('Kimler katılır', 'Who competes')}:</b> {comp.audience[lang]}</p>
        <h3>{t('Görevler', 'Tasks')}</h3>
        <ul>{comp.tasks.map((k, i) => <li key={i}>{k[lang]}</li>)}</ul>
        <p><b>{t('Puan', 'Scoring')}:</b> {comp.points[lang]}</p>
        <p><b>{t('Bu sayfada', 'On this page')}:</b> {comp.here[lang]}</p>
        <p className="tk-src"><b>{t('Kaynak', 'Source')}:</b> {comp.sources.map((s, i) => <span key={s.url}>{i > 0 && ' · '}<a href={s.url} target="_blank" rel="noreferrer noopener">{s.label[lang]}</a></span>)}</p>
      </section>

      {id === 'lise' && (
        <section aria-label={t('Simülatör', 'Simulator')}>
          <div className="dr-3d-bar tk-opts">
            <div className="dr-seg" role="group" aria-label={t('Görev', 'Task')}>
              <button type="button" aria-pressed={task === 'lise1'} onClick={() => setTask('lise1')} data-testid="tk-task-1">{t('Görev 1: ∞ rotası', 'Task 1: ∞ route')}</button>
              <button type="button" aria-pressed={task === 'lise2'} onClick={() => setTask('lise2')} data-testid="tk-task-2">{t('Görev 2: yük bırakma', 'Task 2: payload drop')}</button>
            </div>
            <div className="dr-seg" role="group" aria-label={t('Kategori', 'Category')}>
              <button type="button" aria-pressed={cat === 'lise'} onClick={() => setCat('lise')}>{t('Liseler Arası', 'High-School')}</button>
              <button type="button" aria-pressed={cat === 'uluslararasi'} onClick={() => setCat('uluslararasi')}>{t('Uluslararası', 'International')}</button>
            </div>
            {task === 'lise2' && <label className="dr-3d-sel"><span>{t('Hedef yerleşimi (tohum)', 'Target layout (seed)')}</span><input type="number" min={1} max={9999} value={seed} onChange={(e) => setSeed(Math.max(1, Math.min(9999, Number(e.target.value) || 1)))} /></label>}
          </div>
          <TkFlight lang={lang} mode={task} category={cat} seed={seed} />
        </section>
      )}

      {id === 'sampiyona' && (
        <section aria-label={t('Simülatör', 'Simulator')}>
          <div className="dr-3d-bar tk-opts">
            <div className="dr-seg" role="group" aria-label={t('Parkur', 'Course')}>
              {CHAMP_COURSES.map((c) => <button key={c.id} type="button" aria-pressed={course === c.id} onClick={() => setCourse(c.id)} data-testid={`tk-course-${c.id}`}>{c.name[lang]}</button>)}
            </div>
            <span className="tk-badge" data-testid="tk-representative">{t('temsili parkur', 'representative course')}</span>
            <span className="dr-3d-hint">{CHAMP_COURSES.find((c) => c.id === course)!.blurb[lang]}</span>
          </div>
          <TkFlight lang={lang} mode="sampiyona" course={course} />
        </section>
      )}

      {id === 'avci' && (
        <section aria-label={t('Simülatör', 'Simulator')}>
          <div className="dr-3d-bar tk-opts">
            <div className="dr-seg" role="group" aria-label={t('Kip', 'Mode')}>
              <button type="button" aria-pressed={avciTab === 'fly'} onClick={() => setAvciTab('fly')} data-testid="tk-avci-fly">{t('Elle uç', 'Fly by hand')}</button>
              <button type="button" aria-pressed={avciTab === 'py'} onClick={() => setAvciTab('py')} data-testid="tk-avci-py">{t('Python (otonom)', 'Python (autonomous)')}</button>
            </div>
            {avciTab === 'fly' && (
              <>
                <div className="dr-seg" role="group" aria-label={t('Hedef rotası', 'Target route')}>
                  <button type="button" aria-pressed={route === 'circle'} onClick={() => setRoute('circle')}>{t('Daire', 'Circle')}</button>
                  <button type="button" aria-pressed={route === 'eight'} onClick={() => setRoute('eight')}>{t('Sekiz', 'Eight')}</button>
                </div>
                <label className="dr-3d-sel"><span>{t('GNSS bozukluğu (tohum)', 'GNSS corruption (seed)')}</span><input type="number" min={1} max={9999} value={seed} onChange={(e) => setSeed(Math.max(1, Math.min(9999, Number(e.target.value) || 1)))} /></label>
              </>
            )}
          </div>
          {avciTab === 'fly' ? <TkFlight lang={lang} mode="avci" seed={seed} route={route} /> : <TkPyLab lang={lang} taskId="hunter" />}
        </section>
      )}

      {id === 'suru' && <section aria-label={t('Simülatör', 'Simulator')}><TkPyLab lang={lang} taskId="swarm" /></section>}

      <p className="tk-note" role="note">{t('Simülasyon, resmi değil: bu bir eğitim simülatörüdür, TEKNOFEST ürünü değildir. Esas alınan şartnameler 2026 yılına aittir (Sürü İHA: V2, 15.06.2026); kesin kurallar için resmi şartnameye bak.', 'Simulation, not official: this is a training simulator, not a TEKNOFEST product. Based on the 2026 rulebooks (Swarm UAV: V2, 15 Jun 2026); see the official rulebook for binding rules.')}</p>

      {comp.params.length > 0 && (
        <section className="tk-params" aria-labelledby="tk-params-h">
          <h3 id="tk-params-h">{t('Parametreler', 'Parameters')}</h3>
          <p className="tk-note">{t('Şartnamede ölçüsü olmayan değerler simülatör varsayılanıdır ve öyle işaretlenmiştir.', 'Values the rulebook does not give are simulator defaults and are marked as such.')}</p>
          <table>
            <thead><tr><th>{t('Parametre', 'Parameter')}</th><th>{t('Değer', 'Value')}</th><th>{t('Kaynak', 'Source')}</th></tr></thead>
            <tbody>
              {comp.params.map((p) => (
                <tr key={p.id} data-source={p.source}>
                  <td>{p.label[lang]}</td><td>{p.value}{p.unit ? ` ${p.unit}` : ''}</td>
                  <td><span className={`tk-tag ${p.source}`}>{SOURCE_LABEL[p.source][lang]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
