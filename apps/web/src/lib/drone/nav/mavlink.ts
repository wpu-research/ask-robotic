// MAVLink v2 çerçevesi ve HEARTBEAT (msgid 0). Çerçeve: STX 0xFD, len, incompat, compat, seq, sysid, compid, msgid(3 bayt LE),
// yük, sağlama (2 bayt LE). Sağlama: CRC-16/MCRF4XX (X.25 algoritması, son XOR yok), 0xFFFF ile başlar,
// STX hariç tüm başlık+yük baytları üzerinden, sonuna CRC_EXTRA (HEARTBEAT için 50) eklenerek.
export const MAV_STX_V2 = 0xfd
export const HEARTBEAT_ID = 0
export const HEARTBEAT_CRC_EXTRA = 50

export function crc16Mcrf4xx(data: ArrayLike<number>, init = 0xffff): number {
  let crc = init
  for (let i = 0; i < data.length; i++) {
    let t = (data[i] & 0xff) ^ (crc & 0xff)
    t = (t ^ (t << 4)) & 0xff
    crc = ((crc >> 8) ^ (t << 8) ^ (t << 3) ^ (t >> 4)) & 0xffff
  }
  return crc
}

export interface Heartbeat { customMode: number; type: number; autopilot: number; baseMode: number; systemStatus: number; mavlinkVersion: number }

export const MAV_TYPE: Record<number, string> = { 0: 'GENERIC', 1: 'FIXED_WING', 2: 'QUADROTOR', 6: 'GCS', 13: 'HEXAROTOR', 14: 'OCTOROTOR' }
export const MAV_AUTOPILOT: Record<number, string> = { 0: 'GENERIC', 3: 'ARDUPILOTMEGA', 8: 'INVALID (no autopilot)', 12: 'PX4' }
export const MAV_STATE: Record<number, string> = { 0: 'UNINIT', 1: 'BOOT', 2: 'CALIBRATING', 3: 'STANDBY', 4: 'ACTIVE', 5: 'CRITICAL', 6: 'EMERGENCY', 7: 'POWEROFF', 8: 'FLIGHT_TERMINATION' }
export const BASE_MODE_FLAGS: [number, string][] = [[128, 'SAFETY_ARMED'], [64, 'MANUAL_INPUT_ENABLED'], [32, 'HIL_ENABLED'], [16, 'STABILIZE_ENABLED'], [8, 'GUIDED_ENABLED'], [4, 'AUTO_ENABLED'], [2, 'TEST_ENABLED'], [1, 'CUSTOM_MODE_ENABLED']]

export const HEARTBEAT_DEFAULT: Heartbeat = { customMode: 0, type: 2, autopilot: 3, baseMode: 0x81, systemStatus: 4, mavlinkVersion: 3 }

/** Yük, alanların boyuta göre sıralı tel sırasında: custom_mode(u32), type, autopilot, base_mode, system_status, mavlink_version (9 bayt). */
export function heartbeatPayload(h: Heartbeat): number[] {
  const c = h.customMode >>> 0
  return [c & 0xff, (c >> 8) & 0xff, (c >> 16) & 0xff, (c >>> 24) & 0xff, h.type, h.autopilot, h.baseMode, h.systemStatus, h.mavlinkVersion].map((v) => v & 0xff)
}

export interface MavHeader { seq: number; sysid: number; compid: number }

/** MAVLink v2 çerçevesi. truncate: yükün sondaki sıfır baytları kesilir (v2 kuralı, en az 1 bayt kalır). */
export function buildHeartbeatFrame(h: Heartbeat, hd: MavHeader = { seq: 0, sysid: 1, compid: 1 }, truncate = true): number[] {
  let payload = heartbeatPayload(h)
  if (truncate) { let n = payload.length; while (n > 1 && payload[n - 1] === 0) n--; payload = payload.slice(0, n) }
  const head = [payload.length, 0, 0, hd.seq & 0xff, hd.sysid & 0xff, hd.compid & 0xff, HEARTBEAT_ID & 0xff, (HEARTBEAT_ID >> 8) & 0xff, (HEARTBEAT_ID >> 16) & 0xff]
  const crc = crc16Mcrf4xx([...head, ...payload, HEARTBEAT_CRC_EXTRA])
  return [MAV_STX_V2, ...head, ...payload, crc & 0xff, crc >> 8]
}

export interface MavField { name: string; offset: number; length: number; hex: string; value: string; note: string }
export interface MavParsed {
  ok: boolean
  error: 'short' | 'stx' | 'length' | 'crc' | 'msgid' | null
  heartbeat: Heartbeat | null
  crcGiven: number
  crcCalc: number
  fields: MavField[]
  flags: string[]
}

const hx = (b: number) => b.toString(16).toUpperCase().padStart(2, '0')

export function parseHeartbeatFrame(bytes: ArrayLike<number>): MavParsed {
  const b = Array.from(bytes, (v) => v & 0xff)
  const res: MavParsed = { ok: false, error: null, heartbeat: null, crcGiven: 0, crcCalc: 0, fields: [], flags: [] }
  if (b.length < 12) { res.error = 'short'; return res }
  if (b[0] !== MAV_STX_V2) { res.error = 'stx'; return res }
  const len = b[1]
  const signed = (b[2] & 1) !== 0
  if (b.length !== 10 + len + 2 + (signed ? 13 : 0)) { res.error = 'length'; return res }
  const msgid = b[7] | (b[8] << 8) | (b[9] << 16)
  const payload = b.slice(10, 10 + len)
  res.crcGiven = b[10 + len] | (b[11 + len] << 8)
  res.crcCalc = crc16Mcrf4xx([...b.slice(1, 10 + len), HEARTBEAT_CRC_EXTRA])
  const f = (name: string, offset: number, length: number, value: string, note = ''): void => {
    res.fields.push({ name, offset, length, hex: b.slice(offset, offset + length).map(hx).join(' '), value, note })
  }
  f('STX', 0, 1, '0xFD', 'MAVLink v2')
  f('len', 1, 1, String(len), 'payload bytes (trailing zeros truncated)')
  f('incompat_flags', 2, 1, String(b[2]), signed ? 'signed' : 'unsigned')
  f('compat_flags', 3, 1, String(b[3]))
  f('seq', 4, 1, String(b[4]), 'packet counter; gaps = loss')
  f('sysid', 5, 1, String(b[5]))
  f('compid', 6, 1, String(b[6]))
  f('msgid', 7, 3, String(msgid), msgid === HEARTBEAT_ID ? 'HEARTBEAT' : '?')
  if (msgid !== HEARTBEAT_ID) { res.error = 'msgid'; return res }
  const p = [...payload, ...new Array(Math.max(0, 9 - payload.length)).fill(0)]
  const hb: Heartbeat = { customMode: (p[0] | (p[1] << 8) | (p[2] << 16) | (p[3] << 24)) >>> 0, type: p[4], autopilot: p[5], baseMode: p[6], systemStatus: p[7], mavlinkVersion: p[8] }
  res.heartbeat = hb
  res.flags = BASE_MODE_FLAGS.filter(([m]) => hb.baseMode & m).map(([, n]) => n)
  const pf = (name: string, i: number, n: number, value: string, note = ''): void => {
    if (i < len) f(name, 10 + i, Math.min(n, len - i), value, note)
    else res.fields.push({ name, offset: -1, length: 0, hex: '(00)', value, note: 'truncated, implied 0' })
  }
  pf('custom_mode', 0, 4, String(hb.customMode), 'uint32 (autopilot-specific flight mode)')
  pf('type', 4, 1, `${hb.type} ${MAV_TYPE[hb.type] ?? ''}`.trim(), 'MAV_TYPE')
  pf('autopilot', 5, 1, `${hb.autopilot} ${MAV_AUTOPILOT[hb.autopilot] ?? ''}`.trim(), 'MAV_AUTOPILOT')
  pf('base_mode', 6, 1, `0x${hx(hb.baseMode)}`, res.flags.join(' | ') || 'none')
  pf('system_status', 7, 1, `${hb.systemStatus} ${MAV_STATE[hb.systemStatus] ?? ''}`.trim(), 'MAV_STATE')
  pf('mavlink_version', 8, 1, String(hb.mavlinkVersion))
  f('checksum', 10 + len, 2, `0x${res.crcGiven.toString(16).toUpperCase().padStart(4, '0')}`, `CRC-16/MCRF4XX + CRC_EXTRA ${HEARTBEAT_CRC_EXTRA}; calc 0x${res.crcCalc.toString(16).toUpperCase().padStart(4, '0')}`)
  if (res.crcGiven !== res.crcCalc) { res.error = 'crc'; return res }
  res.ok = true
  return res
}

/** Bağlantı sağlığı: heartbeat 1 Hz; GCS ArduPilot'ta ~5 sn (varsayılan) sessizlikte bağlantıyı kayıp sayar. */
export const HEARTBEAT_HZ = 1
export const GCS_TIMEOUT_S = 5
