// Kablo şeması: seçilen parçalardan düğüm + kablo listesi üretir (DOM'suz; çizim components/drone/garaj-wiring.tsx).
// UART ataması sırası: alıcı, VTX, ESC telemetrisi. FC'de yetmeyen UART kablosu "error" işaretlenir.
import { partById, type PartCategory } from './catalog'
import type { Selection } from './engine'

export type WireKind = 'power' | 'phase' | 'signal' | 'uart'
export type NodeId = 'battery' | 'esc' | 'm1' | 'm2' | 'm3' | 'm4' | 'fc' | 'rx' | 'vtx'
export interface WireNode { id: NodeId; category: PartCategory | 'motor'; label: string; present: boolean }
export interface Wire {
  from: NodeId; to: NodeId; kind: WireKind
  tr: string; en: string
  /** UART kablolarında FC'deki numara (1'den başlar). */ uart?: number
  error?: boolean
}
export interface Wiring { nodes: WireNode[]; wires: Wire[]; maxV: number | null; uartsFree: number; uartsUsed: number }

export function wiringFor(sel: Selection): Wiring {
  const bat = partById('battery', sel.battery), esc = partById('esc', sel.esc), motor = partById('motor', sel.motor)
  const fc = partById('fc', sel.fc), rx = partById('rx', sel.rx), vtx = partById('vtx', sel.vtx)
  const maxV = bat ? +(bat.cells * 4.2).toFixed(1) : null
  const vtxt = maxV ? `${maxV} V` : 'VBAT'
  const nodes: WireNode[] = [
    { id: 'battery', category: 'battery', label: bat?.name ?? 'Batarya', present: !!bat },
    { id: 'esc', category: 'esc', label: esc?.name ?? 'ESC', present: !!esc },
    ...(['m1', 'm2', 'm3', 'm4'] as const).map((id, i) => ({ id, category: 'motor' as const, label: `M${i + 1}`, present: !!motor })),
    { id: 'fc', category: 'fc', label: fc?.name ?? 'FC', present: !!fc },
    { id: 'rx', category: 'rx', label: rx?.name ?? 'Alıcı', present: !!rx },
    { id: 'vtx', category: 'vtx', label: vtx?.name ?? 'VTX', present: !!vtx },
  ]
  const wires: Wire[] = []
  if (bat && esc) wires.push({ from: 'battery', to: 'esc', kind: 'power', tr: `XT60 güç girişi, en çok ${vtxt} (${bat.cells}S × 4,2 V)`, en: `XT60 power lead, up to ${vtxt} (${bat.cells}S × 4.2 V)` })
  if (esc && motor) for (const m of ['m1', 'm2', 'm3', 'm4'] as const) wires.push({ from: 'esc', to: m, kind: 'phase', tr: '3 faz kablosu (sıra yönü belirler)', en: '3 phase wires (order sets direction)' })
  if (esc && fc) wires.push({ from: 'esc', to: 'fc', kind: 'signal', tr: `8 pinli kablo: VBAT, GND, M1–M4 sinyali (DShot), akım${esc.telemetryUart ? ', telemetri' : ''}`, en: `8-pin harness: VBAT, GND, M1–M4 signal (DShot), current${esc.telemetryUart ? ', telemetry' : ''}` })

  let next = 1
  const free = fc?.uarts ?? 0
  const takeUart = () => { const n = next++; return { uart: n, error: n > free } }
  if (fc && rx) {
    const u = rx.uartsUsed ? takeUart() : {}
    wires.push({ from: 'fc', to: 'rx', kind: 'uart', ...u, tr: `${'uart' in u ? `UART${u.uart}` : 'UART'}: 5 V, GND, TX→RX, RX→TX (${rx.protocol})`, en: `${'uart' in u ? `UART${u.uart}` : 'UART'}: 5 V, GND, TX→RX, RX→TX (${rx.protocol})` })
  }
  if (fc && vtx) {
    const digital = vtx.system !== 'analog'
    const pw = digital ? `güç ${vtxt} (VBAT)` : 'güç FC 5 V/9 V pedinden'
    const pwEn = digital ? `power ${vtxt} (VBAT)` : 'power from FC 5 V/9 V pad'
    if (vtx.uartsUsed) {
      const u = takeUart()
      const what = digital ? 'MSP DisplayPort (OSD)' : 'SmartAudio (yalnız TX)'
      const whatEn = digital ? 'MSP DisplayPort (OSD)' : 'SmartAudio (TX only)'
      wires.push({ from: 'fc', to: 'vtx', kind: 'uart', ...u, tr: `UART${u.uart}: ${what}; ${pw}`, en: `UART${u.uart}: ${whatEn}; ${pwEn}` })
    } else wires.push({ from: 'fc', to: 'vtx', kind: 'power', tr: `UART yok; ${pw}, video sinyali FC OSD'sinden geçer`, en: `no UART; ${pwEn}, video passes through FC OSD` })
  }
  if (fc && esc?.telemetryUart) {
    const u = takeUart()
    // Telemetri teli 8 pinli kabloda gelir; ayrı kablo değil, FC içinde bir UART'a bağlanır.
    wires.push({ from: 'esc', to: 'fc', kind: 'uart', ...u, tr: `ESC telemetrisi FC'de UART${u.uart} RX'ine bağlanır`, en: `ESC telemetry goes to UART${u.uart} RX on the FC` })
  }
  return { nodes, wires, maxV, uartsFree: free, uartsUsed: next - 1 }
}
