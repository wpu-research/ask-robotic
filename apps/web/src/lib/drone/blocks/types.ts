// Drone blokları: Blockly serileştirme (JSON) biçiminin bizim kullandığımız alt kümesi. Blockly'ye bağımlılık yok.
export interface BlockJson {
  type: string
  id?: string
  x?: number
  y?: number
  fields?: Record<string, unknown>
  inputs?: Record<string, { block?: BlockJson; shadow?: BlockJson }>
  next?: { block?: BlockJson }
  extraState?: { elseIfCount?: number; hasElse?: boolean }
}
export interface ProgramState {
  blocks?: { languageVersion?: number; blocks: BlockJson[] }
  variables?: Array<{ name: string; id: string; type?: string }>
}
export type Lang = 'tr' | 'en'
