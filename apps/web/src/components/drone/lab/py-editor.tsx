'use client'
// Python editörü (CodeMirror 6): Python vurgusu, satır numarası, en az 16 satır yükseklik, tam genişlik. Tab girintiler, Esc+Tab odaktan çıkar.
// Hata satırı (Python hata iletisindeki "line N") işaretlenebilir. Dil paketi MIT lisanslı @codemirror/lang-python'dır.
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { StateEffect, StateField, type Extension } from '@codemirror/state'
import { Decoration, EditorView, WidgetType, drawSelection, highlightActiveLine, keymap, lineNumbers, type DecorationSet } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { useEffect, useRef } from 'react'

const setErrLine = StateEffect.define<{ line: number; msg: string | null } | null>()
class ErrMsg extends WidgetType {
  constructor(readonly msg: string) { super() }
  eq(o: ErrMsg) { return o.msg === this.msg }
  toDOM() { const s = document.createElement('span'); s.className = 'cm-errmsg'; s.textContent = `  ← ${this.msg}`; s.setAttribute('data-testid', 'py-errmsg'); return s }
}
const errField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) {
    d = d.map(tr.changes)
    for (const e of tr.effects) if (e.is(setErrLine)) {
      const v = e.value
      if (!v || v.line < 1 || v.line > tr.state.doc.lines) { d = Decoration.none; continue }
      const ln = tr.state.doc.line(v.line)
      const ranges = [Decoration.line({ class: 'cm-errline', attributes: { 'data-err': '1' } }).range(ln.from)]
      if (v.msg) ranges.push(Decoration.widget({ widget: new ErrMsg(v.msg), side: 1 }).range(ln.to))
      d = Decoration.set(ranges, true)
    }
    return d
  },
  provide: (f) => EditorView.decorations.from(f),
})

const hl = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.modifier, t.operatorKeyword], color: '#c792ea' },
  { tag: [t.string, t.character], color: '#c3e88d' },
  { tag: [t.number, t.bool, t.null], color: '#f78c6c' },
  { tag: [t.comment, t.lineComment], color: '#7f8ea3', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.variableName)], color: '#82aaff' },
  { tag: [t.self, t.className], color: '#ffcb6b' },
])

/** Satır yüksekliği px; en az 16 satırlık alan: 16 × 22.5 = 360 px. */
export const PY_MIN_LINES = 16
const LINE_PX = 22.5

export function PyEditor({ value, onChange, label, errorLine, errorMessage, testId = 'drone-code' }: { value: string; onChange(v: string): void; label: string; errorLine?: number | null; /** Hata satırının sonunda gösterilen kısa açıklama. */ errorMessage?: string | null; testId?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const cb = useRef(onChange)
  cb.current = onChange
  const init = useRef({ value, label })

  useEffect(() => {
    const theme = EditorView.theme({
      '&': { backgroundColor: '#12161f', color: '#e6edf7', fontSize: '14px', width: '100%' },
      '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', lineHeight: `${LINE_PX}px`, overflow: 'auto', minHeight: `${PY_MIN_LINES * LINE_PX + 16}px`, maxHeight: '60vh' },
      '.cm-content': { caretColor: '#fff', padding: '8px 0', minHeight: `${PY_MIN_LINES * LINE_PX + 16}px` },
      '.cm-gutters': { backgroundColor: '#12161f', color: '#64748b', border: 'none', borderRight: '1px solid #273044' },
      '.cm-activeLine': { backgroundColor: 'rgba(148,163,184,.08)' },
      '.cm-activeLineGutter': { backgroundColor: 'rgba(148,163,184,.12)', color: '#cbd5e1' },
      '.cm-errline': { backgroundColor: 'rgba(239,68,68,.25)', boxShadow: 'inset 3px 0 0 #ef4444' },
      '.cm-errmsg': { color: '#fca5a5', fontStyle: 'italic', fontSize: '12px' },
      '&.cm-focused': { outline: '2px solid #60a5fa', outlineOffset: '-2px' },
      '.cm-cursor': { borderLeftColor: '#fff' },
    }, { dark: true })
    const exts: Extension[] = [
      lineNumbers(), highlightActiveLine(), history(), drawSelection(), python(), indentUnit.of('    '), syntaxHighlighting(hl), theme, errField,
      keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
      EditorView.contentAttributes.of({ 'aria-label': init.current.label, 'data-testid': testId, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
      EditorView.updateListener.of((u) => { if (u.docChanged) cb.current(u.state.doc.toString()) }),
    ]
    const v = new EditorView({ doc: init.current.value, extensions: exts, parent: host.current! })
    view.current = v
    return () => { v.destroy(); view.current = null }
  }, [testId])

  // dışarıdan gelen değer (görev değişimi, sıfırlama) editöre yansır
  useEffect(() => {
    const v = view.current
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
  }, [value])
  useEffect(() => {
    const v = view.current; if (!v) return
    const ok = !!errorLine && errorLine >= 1 && errorLine <= v.state.doc.lines
    v.dispatch({ effects: ok ? [setErrLine.of({ line: errorLine!, msg: errorMessage ?? null }), EditorView.scrollIntoView(v.state.doc.line(errorLine!).from, { y: 'nearest' })] : setErrLine.of(null) })
  }, [errorLine, errorMessage])

  return <div ref={host} className="lab-pyed" data-testid={`${testId}-host`} />
}
