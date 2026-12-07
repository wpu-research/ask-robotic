// CRSF (Crossfire / ExpressLRS) RC kanal paketi: [adres][uzunluk][tip][yük...][CRC8].
// RC_CHANNELS_PACKED: adres 0xC8 (uçuş kontrolcüsü), tip 0x16, yük 22 bayt = 16 kanal × 11 bit (LSB önce).
// uzunluk = tip + yük + CRC = 24. CRC8: polinom 0xD5 (DVB-S2), başlangıç 0, tip ve yük üzerinden (adres ve uzunluk hariç).
export const CRSF_ADDR_FC = 0xc8
export const CRSF_TYPE_RC = 0x16
export const CRSF_POLY = 0xd5
export const CRSF_TICK_MIN = 172 // 988 µs
export const CRSF_TICK_MID = 992 // 1500 µs
export const CRSF_TICK_MAX = 1811 // 2012 µs

export function crc8(data: ArrayLike<number>, poly = CRSF_POLY): number {
  let crc = 0
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i] & 0xff
    for (let b = 0; b < 8; b++) crc = crc & 0x80 ? ((crc << 1) ^ poly) & 0xff : (crc << 1) & 0xff
  }
  return crc
}

/** CRSF tiki → mikrosaniye (PWM eşdeğeri). */
export const ticksToUs = (t: number) => Math.round((t - CRSF_TICK_MID) * 5 / 8 + 1500)
/** Mikrosaniye → CRSF tiki, 11 bite kırpılır. */
export const usToTicks = (us: number) => Math.max(0, Math.min(2047, Math.round((us - 1500) * 8 / 5 + CRSF_TICK_MID)))

/** 16 kanalı (11 bit) 22 bayta paketle. */
export function packChannels(ch: number[]): number[] {
  const out = new Array<number>(22).fill(0)
  let bit = 0
  for (let i = 0; i < 16; i++) {
    const v = (ch[i] ?? CRSF_TICK_MID) & 0x7ff
    for (let b = 0; b < 11; b++, bit++) if (v & (1 << b)) out[bit >> 3] |= 1 << (bit & 7)
  }
  return out
}

export function unpackChannels(payload: ArrayLike<number>): number[] {
  const ch: number[] = []
  let bit = 0
  for (let i = 0; i < 16; i++) {
    let v = 0
    for (let b = 0; b < 11; b++, bit++) if ((payload[bit >> 3] >> (bit & 7)) & 1) v |= 1 << b
    ch.push(v)
  }
  return ch
}

export function buildRcFrame(ch: number[]): number[] {
  const body = [CRSF_TYPE_RC, ...packChannels(ch)]
  return [CRSF_ADDR_FC, body.length + 1, ...body, crc8(body)]
}

export interface CrsfField { name: string; offset: number; length: number; hex: string; note: string }
export interface CrsfParsed {
  ok: boolean
  error: 'short' | 'length' | 'crc' | 'type' | null
  address: number
  len: number
  type: number
  channels: number[]
  crcGiven: number
  crcCalc: number
  fields: CrsfField[]
}

const hx = (b: number) => b.toString(16).toUpperCase().padStart(2, '0')

export function parseFrame(bytes: ArrayLike<number>): CrsfParsed {
  const b = Array.from(bytes, (v) => v & 0xff)
  const res: CrsfParsed = { ok: false, error: null, address: b[0] ?? 0, len: b[1] ?? 0, type: b[2] ?? 0, channels: [], crcGiven: 0, crcCalc: 0, fields: [] }
  if (b.length < 4) { res.error = 'short'; return res }
  if (b.length !== res.len + 2) { res.error = 'length'; return res }
  const body = b.slice(2, b.length - 1)
  res.crcGiven = b[b.length - 1]
  res.crcCalc = crc8(body)
  res.fields = [
    { name: 'sync/address', offset: 0, length: 1, hex: hx(b[0]), note: b[0] === CRSF_ADDR_FC ? 'flight controller' : '?' },
    { name: 'length', offset: 1, length: 1, hex: hx(b[1]), note: `${b[1]} = type + payload + CRC` },
    { name: 'type', offset: 2, length: 1, hex: hx(b[2]), note: b[2] === CRSF_TYPE_RC ? 'RC_CHANNELS_PACKED' : '?' },
  ]
  if (b[2] === CRSF_TYPE_RC && body.length === 23) {
    res.channels = unpackChannels(body.slice(1))
    res.fields.push({ name: 'payload', offset: 3, length: 22, hex: body.slice(1).map(hx).join(' '), note: '16 × 11 bit' })
  } else if (b[2] === CRSF_TYPE_RC) { res.error = 'length'; return res }
  else res.fields.push({ name: 'payload', offset: 3, length: body.length - 1, hex: body.slice(1).map(hx).join(' '), note: '' })
  res.fields.push({ name: 'crc8', offset: b.length - 1, length: 1, hex: hx(res.crcGiven), note: `DVB-S2 0xD5, calc ${hx(res.crcCalc)}` })
  if (res.crcGiven !== res.crcCalc) { res.error = 'crc'; return res }
  if (b[2] !== CRSF_TYPE_RC) { res.error = 'type'; return res }
  res.ok = true
  return res
}

/** Hat süresi: CRSF 416 666 baud, 8N1 (bayt başına 10 bit). */
export function frameAirtimeMs(nBytes: number, baud = 416666): number { return (nBytes * 10 * 1000) / baud }
