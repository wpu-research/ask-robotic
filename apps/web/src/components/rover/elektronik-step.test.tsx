import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { referenceRoverCircuit } from '@/lib/rover/wiring'
import { kitOf } from '@/lib/rover/kits'
import { ElektronikStep } from './elektronik-step'

const circuit = referenceRoverCircuit()
const html = (kitId: 'rover' | 'kiskac') => renderToString(
  <ElektronikStep kitId={kitId} circuit={circuit} onCircuit={() => {}} wiring={kitOf('rover').analyzeWiring(circuit)} locked={false} en={false} />,
)

describe('ElektronikStep', () => {
  it('WebGL yoksa (ve öbür kitlerde) 2B tuval ve kontrol listesi görünür, 3B düğmeleri yoktur', () => {
    for (const h of [html('rover'), html('kiskac')]) {
      expect(h).toContain('rv-canvas'); expect(h).toContain('data-testid="rover-wiring-checks"')
      expect(h).not.toContain('rover-wiring3d'); expect(h).not.toContain('rover-wiring-mode')
    }
  })
})
