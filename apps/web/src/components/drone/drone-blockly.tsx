'use client'
// Drone blok çalışma alanı (Blockly, zelos). Yalnız istemcide, dinamik import ile yüklenir. Programı Blockly JSON olarak
// dışarı verir; Python üretimi lib/drone/blocks/python.ts'dedir (Blockly'den bağımsız). `loadKey` değişince `program` yüklenir.
import { useEffect, useRef, useState } from 'react'
import type * as BlocklyNS from 'blockly'
import { COLOURS, blockDefs, toolbox } from '@/lib/drone/blocks/defs'
import type { ProgramState } from '@/lib/drone/blocks/types'

type Lang = 'tr' | 'en'
const shade = (hex: string, k: number) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return '#' + c.map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('')
}
const style = (hex: string) => ({ colourPrimary: hex, colourSecondary: shade(hex, 0.25), colourTertiary: shade(hex, -0.25) })

export function DroneBlockly({ lang, program, loadKey, onChange }: { lang: Lang; program: ProgramState; loadKey: string; onChange: (s: ProgramState) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const wsRef = useRef<BlocklyNS.WorkspaceSvg | null>(null)
  const bk = useRef<typeof BlocklyNS | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const live = useRef({ program, onChange })
  live.current = { program, onChange }
  const loading = useRef(false)
  const lastLoad = useRef<string | null>(null)

  useEffect(() => {
    let disposed = false, ws: BlocklyNS.WorkspaceSvg | null = null, ro: ResizeObserver | null = null, timer: ReturnType<typeof setTimeout> | null = null
    ;(async () => {
      try {
        const Blockly = await import('blockly')
        const Msgs = await (lang === 'en' ? import('blockly/msg/en') : import('blockly/msg/tr')).catch(() => null)
        if (disposed || !host.current) return
        if (Msgs) Blockly.setLocale(Msgs as unknown as Parameters<typeof Blockly.setLocale>[0])
        Blockly.defineBlocksWithJsonArray(blockDefs(lang))
        bk.current = Blockly
        const theme = Blockly.Theme.defineTheme('drone_bloklar', {
          name: 'drone_bloklar',
          base: Blockly.Themes.Classic,
          blockStyles: {
            logic_blocks: style(COLOURS.logic), loop_blocks: style(COLOURS.loop), math_blocks: style(COLOURS.math), text_blocks: style(COLOURS.time),
            variable_blocks: style(COLOURS.vars), variable_dynamic_blocks: style(COLOURS.vars),
          },
          componentStyles: {
            workspaceBackgroundColour: '#f3f6fc', toolboxBackgroundColour: '#ffffff', toolboxForegroundColour: '#2d3552', flyoutBackgroundColour: '#e6edf7', flyoutOpacity: 1,
            scrollbarColour: '#8b97ad', scrollbarOpacity: 0.5, selectedGlowColour: '#ffd23f', selectedGlowOpacity: 0.9, insertionMarkerColour: '#000000', insertionMarkerOpacity: 0.25,
          },
          fontStyle: { family: 'system-ui, "Segoe UI", Roboto, sans-serif', weight: '700', size: 16 },
        })
        ws = Blockly.inject(host.current, {
          renderer: 'zelos', theme, toolbox: toolbox(lang) as unknown as BlocklyNS.utils.toolbox.ToolboxInfo, media: '/blockly/media/', sounds: false,
          grid: { spacing: 0, length: 0, colour: '#0000', snap: false }, trashcan: true, scrollbars: true, move: { scrollbars: true, drag: true, wheel: true },
          zoom: { controls: true, wheel: false, pinch: true, startScale: host.current.clientWidth < 520 ? 0.85 : 1.05, minScale: 0.5, maxScale: 2, scaleSpeed: 1.2 },
          collapse: false, comments: false, disable: false,
        })
        wsRef.current = ws
        const w = ws
        ;(host.current as HTMLDivElement & { __blocklyWs?: unknown }).__blocklyWs = ws // test/hata ayıklama
        const emit = () => { timer = null; if (!disposed) live.current.onChange(Blockly.serialization.workspaces.save(w) as unknown as ProgramState) }
        w.addChangeListener((e: BlocklyNS.Events.Abstract) => {
          if (loading.current || e.isUiEvent || e.type === Blockly.Events.VAR_CREATE) return
          if (timer) clearTimeout(timer)
          timer = setTimeout(emit, 120)
        })
        ro = new ResizeObserver(() => { if (wsRef.current) Blockly.svgResize(wsRef.current) })
        ro.observe(host.current)
        setReady(true)
      } catch (err) {
        console.error('Blockly yüklenemedi', err)
        setFailed(true)
      }
    })()
    return () => { disposed = true; if (timer) clearTimeout(timer); ro?.disconnect(); ws?.dispose(); wsRef.current = null; setReady(false) }
  }, [lang])

  useEffect(() => {
    const ws = wsRef.current, Blockly = bk.current
    if (!ready || !ws || !Blockly || lastLoad.current === loadKey) return
    lastLoad.current = loadKey
    loading.current = true
    Blockly.Events.disable()
    try {
      ws.clear()
      Blockly.serialization.workspaces.load(JSON.parse(JSON.stringify(live.current.program)), ws, { recordUndo: false })
      ws.clearUndo()
      ws.scrollCenter()
    } catch (err) { console.error('Program yüklenemedi', err) } finally { Blockly.Events.enable(); loading.current = false }
  }, [loadKey, ready])
  // dil değişince çalışma alanı yeniden kurulur; yeniden yükle
  useEffect(() => { lastLoad.current = null }, [lang])

  return (
    <div className="db-ws" data-blockly-ready={ready} data-testid="drone-blockly">
      <div ref={host} className="db-host" />
      {failed && <p className="db-fail" role="alert">{lang === 'en' ? 'Could not load the block editor.' : 'Blok düzenleyici yüklenemedi.'}</p>}
    </div>
  )
}
