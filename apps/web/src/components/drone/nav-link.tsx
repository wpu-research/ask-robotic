'use client'
// Haberleşme: CRSF RC kanal paketi inceleyici (bayt bayt üret/çöz, CRC), MAVLink v2 HEARTBEAT alan dökümü, paket hızı ve menzil sezgisi.
// Mantık lib/drone/nav/{crsf,mavlink,link}.ts. Bir bayta tıklamak onun en düşük bitini çevirir (bozulmuş bayt).
import { useMemo, useState } from 'react'
import { CRSF_TICK_MAX, CRSF_TICK_MID, CRSF_TICK_MIN, buildRcFrame, frameAirtimeMs, parseFrame, ticksToUs, usToTicks } from '@/lib/drone/nav/crsf'
import { BASE_MODE_FLAGS, GCS_TIMEOUT_S, HEARTBEAT_CRC_EXTRA, HEARTBEAT_DEFAULT, MAV_AUTOPILOT, MAV_STATE, MAV_TYPE, buildHeartbeatFrame, parseHeartbeatFrame, type Heartbeat } from '@/lib/drone/nav/mavlink'
import { DB_PER_DOUBLING, RF_RATES, fspl, marginDb, rangeKm } from '@/lib/drone/nav/link'

type Lang = 'tr' | 'en'
const hx = (b: number) => b.toString(16).toUpperCase().padStart(2, '0')
const nf = (lang: Lang, v: number, d = 1) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })
const CH_NAMES = ['A (roll)', 'E (pitch)', 'T (thr)', 'R (yaw)', 'AUX1 (arm)', 'AUX2 (mode)', 'AUX3', 'AUX4']
const CH_NAMES_TR = ['A (yuvarlanma)', 'E (yunuslama)', 'T (gaz)', 'R (sapma)', 'AUX1 (arm)', 'AUX2 (kip)', 'AUX3', 'AUX4']

function ByteStrip({ bytes, flips, onFlip, label, hue }: { bytes: number[]; flips: Record<number, boolean>; onFlip: (i: number) => void; label: string; hue: (i: number) => string }) {
  return (
    <div className="nv-bytes" role="group" aria-label={label}>
      {bytes.map((b, i) => <button key={i} type="button" className={`nv-byte ${hue(i)} ${flips[i] ? 'flipped' : ''}`} onClick={() => onFlip(i)} aria-pressed={!!flips[i]} aria-label={`byte ${i}: ${hx(b)}`} title={`#${i}`}>{hx(b)}</button>)}
    </div>
  )
}

function Crsf({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [us, setUs] = useState<number[]>([1500, 1500, 1000, 1500, 1000, 1500, 1500, 1500])
  const [flips, setFlips] = useState<Record<number, boolean>>({})
  const ticks = useMemo(() => [...us.map(usToTicks), ...new Array(8).fill(CRSF_TICK_MID)], [us])
  const base = useMemo(() => buildRcFrame(ticks), [ticks])
  const frame = base.map((b, i) => (flips[i] ? b ^ 1 : b))
  const p = parseFrame(frame)
  const nFlip = Object.values(flips).filter(Boolean).length
  const hue = (i: number) => (i === 0 ? 'adr' : i === 1 ? 'len' : i === 2 ? 'typ' : i === frame.length - 1 ? 'crc' : 'pay')
  const errText = { short: t('çerçeve çok kısa', 'frame too short'), length: t('uzunluk alanı çerçeveyle uyuşmuyor', 'length field does not match the frame'), crc: t('CRC HATASI: çerçeve atılır', 'CRC ERROR: frame is dropped'), type: t('bilinmeyen tip', 'unknown type') }
  return (
    <div className="nv-sub" id="crsf">
      <h3>{t('CRSF RC kanal paketi', 'CRSF RC channels packet')}</h3>
      <p>{t('Kumandadaki alıcıdan uçuş kontrolcüsüne giden RC_CHANNELS_PACKED paketi: adres 0xC8, uzunluk, tip 0x16, 16 kanal × 11 bit (22 bayt, en düşük bit önce), CRC8. CRC; tip ve yük baytları üzerinden polinom 0xD5 (DVB-S2) ile hesaplanır, adres ve uzunluk dahil değildir.', 'The RC_CHANNELS_PACKED packet from the receiver to the flight controller: address 0xC8, length, type 0x16, 16 channels × 11 bits (22 bytes, LSB first), CRC8. The CRC covers the type and payload bytes with polynomial 0xD5 (DVB-S2); address and length are excluded.')}</p>
      <div className="nv-chs">
        {us.map((v, i) => <label key={i}>{lang === 'en' ? CH_NAMES[i] : CH_NAMES_TR[i]} <input type="range" min={988} max={2012} step={4} value={v} onChange={(e) => setUs(us.map((x, j) => (j === i ? +e.target.value : x)))} aria-label={lang === 'en' ? CH_NAMES[i] : CH_NAMES_TR[i]} /><b>{v} µs</b><small>→ {usToTicks(v)}</small></label>)}
      </div>
      <p className="nv-note">{t(`Kanal değeri 11 bittir: ${CRSF_TICK_MIN} ≈ 988 µs, ${CRSF_TICK_MID} ≈ 1500 µs, ${CRSF_TICK_MAX} ≈ 2012 µs. Kalan 8 kanal ortada (${CRSF_TICK_MID}).`, `Each channel is 11 bits: ${CRSF_TICK_MIN} ≈ 988 µs, ${CRSF_TICK_MID} ≈ 1500 µs, ${CRSF_TICK_MAX} ≈ 2012 µs. The other 8 channels sit at centre (${CRSF_TICK_MID}).`)}</p>
      <ByteStrip bytes={frame} flips={flips} onFlip={(i) => setFlips({ ...flips, [i]: !flips[i] })} label={t('CRSF çerçevesi baytları', 'CRSF frame bytes')} hue={hue} />
      <p className="nv-legend nv-keys"><span><i className="nv-sw nv-byte adr" />{t('adres', 'address')}</span><span><i className="nv-sw nv-byte len" />{t('uzunluk', 'length')}</span><span><i className="nv-sw nv-byte typ" />{t('tip', 'type')}</span><span><i className="nv-sw nv-byte pay" />{t('yük', 'payload')}</span><span><i className="nv-sw nv-byte crc" />CRC8</span></p>
      <div className="nv-ctl">
        <small>{t('Bir bayta tıkla: en düşük biti çevrilir (iletimde bozulma).', 'Click a byte: its lowest bit flips (corruption in transit).')}</small>
        <button type="button" className="btn btn-ghost" disabled={nFlip === 0} onClick={() => setFlips({})}>{t('Bozulmayı geri al', 'Undo corruption')}</button>
      </div>
      <div className={`nv-verdict ${p.ok ? 'ok' : 'bad'}`} role="status" data-testid="nv-crsf-status">
        {p.ok ? t('Çerçeve geçerli: CRC uyuşuyor.', 'Frame valid: CRC matches.') : (p.error ? errText[p.error] : '')}
        {' '}<span className="nv-mono">CRC {t('pakette', 'in frame')} 0x{hx(p.crcGiven)} · {t('hesaplanan', 'computed')} 0x{hx(p.crcCalc)}</span>
      </div>
      <table className="nv-table"><thead><tr><th>{t('Alan', 'Field')}</th><th>{t('Bayt', 'Byte')}</th><th>{t('Değer', 'Value')}</th><th>{t('Açıklama', 'Note')}</th></tr></thead>
        <tbody>{p.fields.map((f) => <tr key={f.name}><td>{f.name}</td><td className="nv-mono">{f.length > 1 ? `${f.offset}-${f.offset + f.length - 1}` : f.offset}</td><td className="nv-mono nv-wrap">{f.hex}</td><td>{f.note}</td></tr>)}</tbody></table>
      {p.channels.length > 0 && <div className="nv-decoded" aria-label={t('Çözülen kanallar', 'Decoded channels')}>{p.channels.slice(0, 8).map((c, i) => <div key={i}><small>CH{i + 1}</small><div className="nv-bar"><i style={{ width: `${(Math.min(Math.max(c, CRSF_TICK_MIN), CRSF_TICK_MAX) - CRSF_TICK_MIN) / (CRSF_TICK_MAX - CRSF_TICK_MIN) * 100}%` }} /></div><span className="nv-mono">{c} · {ticksToUs(c)} µs</span></div>)}</div>}
      <p className="nv-note">{t(`Çerçeve ${frame.length} bayt; 416 666 baud, bayt başına 10 bit (8N1) ile hatta ${nf(lang, frameAirtimeMs(frame.length), 2)} ms sürer. Bozuk çerçeveyi alıcı atar; uçuş kontrolcüsü son iyi kanalları tutar, uzun süre paket gelmezse failsafe devreye girer.`, `The frame is ${frame.length} bytes; at 416,666 baud with 10 bits per byte (8N1) it takes ${nf(lang, frameAirtimeMs(frame.length), 2)} ms on the wire. A corrupted frame is dropped; the flight controller holds the last good channels and triggers failsafe if packets stop for long.`)}</p>
    </div>
  )
}

function Mavlink({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [hb, setHb] = useState<Heartbeat>(HEARTBEAT_DEFAULT)
  const [seq, setSeq] = useState(0)
  const [flips, setFlips] = useState<Record<number, boolean>>({})
  const base = useMemo(() => buildHeartbeatFrame(hb, { seq, sysid: 1, compid: 1 }), [hb, seq])
  const frame = base.map((b, i) => (flips[i] ? b ^ 1 : b))
  const p = parseHeartbeatFrame(frame)
  const hue = (i: number) => (i === 0 ? 'adr' : i < 10 ? 'len' : i >= frame.length - 2 ? 'crc' : 'pay')
  const errText = { short: t('çerçeve çok kısa', 'frame too short'), stx: t('başlangıç baytı 0xFD değil', 'start byte is not 0xFD'), length: t('uzunluk uyuşmuyor', 'length mismatch'), crc: t('CRC HATASI: mesaj atılır', 'CRC ERROR: message dropped'), msgid: t('HEARTBEAT değil', 'not a HEARTBEAT') }
  const set = (k: keyof Heartbeat, v: number) => setHb({ ...hb, [k]: v })
  const toggleFlag = (m: number) => set('baseMode', hb.baseMode ^ m)
  return (
    <div className="nv-sub" id="mavlink">
      <h3>MAVLink v2 HEARTBEAT</h3>
      <p>{t(`Otopilotun yer istasyonuna "yaşıyorum" mesajı, 1 Hz. Çerçeve: 0xFD, uzunluk, bayraklar, sıra no, sistem/bileşen no, mesaj no (3 bayt), yük, 2 bayt sağlama. Sağlama CRC-16/MCRF4XX (X.25) ile hesaplanır ve sonuna mesaja özel bir CRC_EXTRA baytı (HEARTBEAT için ${HEARTBEAT_CRC_EXTRA}) katılır: iki taraf alan düzeninde anlaşmazsa sağlama tutmaz.`, `The autopilot's "I'm alive" message to the ground station, at 1 Hz. Frame: 0xFD, length, flags, sequence, system/component id, message id (3 bytes), payload, 2-byte checksum. The checksum is CRC-16/MCRF4XX (X.25) with a per-message CRC_EXTRA byte (${HEARTBEAT_CRC_EXTRA} for HEARTBEAT) mixed in at the end: if the two sides disagree on the field layout the checksum fails.`)}</p>
      <div className="nv-ctl">
        <label>type <select value={hb.type} onChange={(e) => set('type', +e.target.value)}>{Object.entries(MAV_TYPE).map(([k, v]) => <option key={k} value={k}>{k} {v}</option>)}</select></label>
        <label>autopilot <select value={hb.autopilot} onChange={(e) => set('autopilot', +e.target.value)}>{Object.entries(MAV_AUTOPILOT).map(([k, v]) => <option key={k} value={k}>{k} {v}</option>)}</select></label>
        <label>system_status <select value={hb.systemStatus} onChange={(e) => set('systemStatus', +e.target.value)}>{Object.entries(MAV_STATE).map(([k, v]) => <option key={k} value={k}>{k} {v}</option>)}</select></label>
        <label>custom_mode <input type="number" min={0} max={255} value={hb.customMode} onChange={(e) => set('customMode', Math.max(0, Math.min(255, +e.target.value || 0)))} /></label>
        <label>seq <input type="number" min={0} max={255} value={seq} onChange={(e) => setSeq(Math.max(0, Math.min(255, +e.target.value || 0)))} /></label>
      </div>
      <div className="nv-flags" role="group" aria-label="base_mode">{BASE_MODE_FLAGS.map(([m, n]) => <label key={m} className="nv-ck"><input type="checkbox" checked={(hb.baseMode & m) !== 0} onChange={() => toggleFlag(m)} /> {n}</label>)}</div>
      <ByteStrip bytes={frame} flips={flips} onFlip={(i) => setFlips({ ...flips, [i]: !flips[i] })} label={t('MAVLink çerçevesi baytları', 'MAVLink frame bytes')} hue={hue} />
      <div className="nv-ctl"><small>{t('Bir bayta tıkla: en düşük biti çevrilir.', 'Click a byte: its lowest bit flips.')}</small><button type="button" className="btn btn-ghost" disabled={Object.values(flips).every((v) => !v)} onClick={() => setFlips({})}>{t('Bozulmayı geri al', 'Undo corruption')}</button></div>
      <div className={`nv-verdict ${p.ok ? 'ok' : 'bad'}`} role="status" data-testid="nv-mav-status">
        {p.ok ? t('Mesaj geçerli: sağlama uyuşuyor.', 'Message valid: checksum matches.') : (p.error ? errText[p.error] : '')}
        {' '}<span className="nv-mono">CRC {t('pakette', 'in frame')} 0x{p.crcGiven.toString(16).toUpperCase().padStart(4, '0')} · {t('hesaplanan', 'computed')} 0x{p.crcCalc.toString(16).toUpperCase().padStart(4, '0')}</span>
      </div>
      <table className="nv-table"><thead><tr><th>{t('Alan', 'Field')}</th><th>{t('Bayt', 'Byte')}</th><th>{t('Ham', 'Raw')}</th><th>{t('Değer', 'Value')}</th><th>{t('Açıklama', 'Note')}</th></tr></thead>
        <tbody>{p.fields.map((f) => <tr key={f.name}><td>{f.name}</td><td className="nv-mono">{f.offset < 0 ? '–' : f.length > 1 ? `${f.offset}-${f.offset + f.length - 1}` : f.offset}</td><td className="nv-mono nv-wrap">{f.hex}</td><td className="nv-mono">{f.value}</td><td>{f.note}</td></tr>)}</tbody></table>
      <p className="nv-note">{t(`MAVLink v2 yükün sondaki sıfır baytlarını göndermez (en az 1 bayt kalır); alıcı eksikleri sıfırla doldurur. Alanlar yükte tanım sırasıyla değil boyuta göre sıralıdır (önce 4 baytlık custom_mode). Yer istasyonu heartbeat'i 1 Hz bekler; ArduPilot'ta GCS failsafe varsayılanı yaklaşık ${GCS_TIMEOUT_S} sn sessizliktir. Sıra numarasındaki atlamalar kaybolan paketi gösterir.`, `MAVLink v2 omits trailing zero bytes of the payload (at least 1 byte stays); the receiver pads with zeros. Fields are ordered by size on the wire, not in declaration order (the 4-byte custom_mode first). The ground station expects a heartbeat at 1 Hz; the ArduPilot GCS failsafe default is about ${GCS_TIMEOUT_S} s of silence. Gaps in the sequence number reveal lost packets.`)}</p>
    </div>
  )
}

function Range({ lang }: { lang: Lang }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [rate, setRate] = useState(1)
  const [tx, setTx] = useState(20)
  const [gain, setGain] = useState(4)
  const [fade, setFade] = useState(10)
  const [d, setD] = useState(1)
  const r = RF_RATES[rate]
  const b = { txDbm: tx, gainDb: gain, fMHz: 2400, sensDbm: r.sensDbm, fadeDb: fade }
  const km = rangeKm(b), m = marginDb(d, b)
  return (
    <div className="nv-sub" id="menzil">
      <h3>{t('Paket hızı ve menzil sezgisi', 'Packet rate and range intuition')}</h3>
      <div className="nv-ctl">
        <label>{t('Paket hızı', 'Packet rate')} <select value={rate} onChange={(e) => setRate(+e.target.value)} data-testid="nv-rate">{RF_RATES.map((x, i) => <option key={x.name} value={i}>{x.name}</option>)}</select></label>
        <label>{t('Verici gücü', 'TX power')} <input type="range" min={10} max={30} step={1} value={tx} onChange={(e) => setTx(+e.target.value)} aria-label={t('Verici gücü dBm', 'TX power dBm')} /><b>{tx}</b> dBm</label>
        <label>{t('Anten kazancı toplamı', 'Total antenna gain')} <input type="range" min={0} max={10} step={1} value={gain} onChange={(e) => setGain(+e.target.value)} aria-label={t('Anten kazancı dB', 'Antenna gain dB')} /><b>{gain}</b> dB</label>
        <label>{t('Sönüm payı', 'Fade margin')} <input type="range" min={0} max={25} step={1} value={fade} onChange={(e) => setFade(+e.target.value)} aria-label={t('Sönüm payı dB', 'Fade margin dB')} /><b>{fade}</b> dB</label>
        <label>{t('Mesafe', 'Distance')} <input type="range" min={0.1} max={20} step={0.1} value={d} onChange={(e) => setD(+e.target.value)} aria-label={t('Mesafe km', 'Distance km')} /><b>{nf(lang, d, 1)}</b> km</label>
      </div>
      <div className="nv-stats" data-testid="nv-range">
        <div><small>{t('GÜNCELLEME SÜRESİ', 'UPDATE PERIOD')}</small><b>{nf(lang, 1000 / r.hz, 1)}</b> ms</div>
        <div><small>{t('DUYARLILIK', 'SENSITIVITY')}</small><b>{r.sensDbm}</b> dBm</div>
        <div><small>{t('YOL KAYBI', 'PATH LOSS')} @ {nf(lang, d, 1)} km</small><b>{nf(lang, fspl(d, 2400), 1)}</b> dB</div>
        <div><small>{t('PAY', 'MARGIN')} @ {nf(lang, d, 1)} km</small><b className={m >= fade ? 'nv-good' : m >= 0 ? 'nv-warnc' : 'nv-badc'}>{nf(lang, m, 1)}</b> dB</div>
        <div><small>{t('SERBEST UZAY MENZİLİ', 'FREE-SPACE RANGE')}</small><b>{nf(lang, km, 1)}</b> km</div>
      </div>
      <p className="nv-note">{t(`Sezgi: sinyal her 2× mesafede ${nf(lang, DB_PER_DOUBLING, 1)} dB zayıflar (serbest uzay, 2,4 GHz). Düşük paket hızı daha duyarlı alıcı demektir: 500 Hz'den 50 Hz'e inmek yaklaşık 12 dB kazandırır, yani menzil yaklaşık 4 katına çıkar; bedeli 2 ms yerine 20 ms güncelleme gecikmesidir. Bu hesap serbest uzay ve görüş hattı içindir; ağaç, bina, yerden yansıma ve çevredeki gürültü gerçek menzili birkaç kat kısaltır. Duyarlılık değerleri ExpressLRS 2.4 GHz için yaklaşık ve varsayılandır, vericiniz değişir. Sınır yaklaşıldığında failsafe için kayıp RC paketlerine bağlı eve dönüş kurulur (bkz. ara nokta görevi).`, `Intuition: the signal weakens ${nf(lang, DB_PER_DOUBLING, 1)} dB for every doubling of distance (free space, 2.4 GHz). A lower packet rate means a more sensitive receiver: going from 500 Hz to 50 Hz gains about 12 dB, i.e. roughly 4× the range, at the cost of 20 ms instead of 2 ms update latency. This is free space with line of sight; trees, buildings, ground reflections and local noise shorten real range by several times. Sensitivities are approximate defaults for ExpressLRS 2.4 GHz and vary by hardware. Link-loss RTL covers the edge case (see the waypoint mission).`)}</p>
    </div>
  )
}

export function NavLink({ lang }: { lang: Lang }) {
  return (
    <div className="nv-lab" data-testid="nv-link-lab">
      <Crsf lang={lang} />
      <Mavlink lang={lang} />
      <Range lang={lang} />
    </div>
  )
}
