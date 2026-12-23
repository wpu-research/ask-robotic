// Robot köpek blok programından Arduino .ino: rover üreticisini (ino.ts) yeniden kullanır. Köpeğe özgü bloklar
// (kp_*, ayrıca köpekte anlamı değişen rb_move/rb_turn/rb_stop/rb_speed/rb_heading) önce işlev çağrısına çevrilir,
// sonra bu çağrıların PCA9685 (I2C, 0x40) + MPU6050 tabanlı tanımları koda eklenir.
import type { MikroProject, PBlock } from '../../mikro/types'
import type { RoverPins } from '../contract'
import { roverIno } from '../ino'

const GAIT_NO: Record<string, number> = { trot: 0, walk: 1, crawl: 2 }
const POSE_NO: Record<string, number> = { dur: 0, otur: 1, kalk: 2 }
const num = (v: number): PBlock => ({ type: 'math_number', fields: { NUM: v } })

/** Blok → işlev çağrısı (callnoreturn / callreturn). */
function call(name: string, args: Array<PBlock | undefined>, ret = false, src?: PBlock): PBlock {
  const inputs: Record<string, { block?: PBlock; shadow?: PBlock }> = {}
  args.forEach((a, i) => { inputs[`ARG${i}`] = { block: a ?? num(0) } })
  return { type: ret ? 'procedures_callreturn' : 'procedures_callnoreturn', id: src?.id, extraState: { name, params: args.map((_, i) => `a${i}`) }, inputs, next: src?.next } as PBlock
}
const inp = (b: PBlock, n: string): PBlock | undefined => { const i = b.inputs?.[n]; return (i?.block && !i.block.disabled ? i.block : i?.shadow) ?? undefined }
const neg = (x: PBlock | undefined): PBlock => ({ type: 'math_single', fields: { OP: 'NEG' }, inputs: { NUM: { block: x ?? num(0) } } } as PBlock)

function tr(b: PBlock | undefined): PBlock | undefined {
  if (!b) return b
  const f = (n: string) => String(b.fields?.[n] ?? '')
  let out: PBlock
  switch (b.type) {
    case 'kp_gait': out = call('kpYuru', [num(GAIT_NO[f('GAIT')] ?? 0), inp(b, 'P')], false, b); break
    case 'kp_turn': case 'rb_turn': out = call('kpDon', [f('DIR') === 'right' ? neg(inp(b, 'DEG')) : inp(b, 'DEG')], false, b); break
    case 'kp_pose': out = call('kpPoz', [num(POSE_NO[f('POSE')] ?? 0)], false, b); break
    case 'kp_leg': out = call('kpBacak', [num(Number(f('LEG')) * 2 + (f('JOINT') === 'knee' ? 1 : 0)), inp(b, 'DEG')], false, b); break
    case 'kp_tilt': out = call(f('AXIS') === 'roll' ? 'kpYanEgim' : 'kpOnEgim', [], true, b); break
    case 'rb_move': out = call('kpGit', [f('DIR') === 'back' ? neg(inp(b, 'CM')) : inp(b, 'CM')], false, b); break
    case 'rb_stop': out = call('kpPoz', [num(0)], false, b); break
    case 'rb_speed': out = call('kpHiz', [inp(b, 'P')], false, b); break
    case 'rb_heading': out = call('kpYon', [], true, b); break
    case 'rb_reset': out = call('kpYonSifirla', [], false, b); break
    default: out = { ...b }
  }
  if (out.inputs) out.inputs = Object.fromEntries(Object.entries(out.inputs).map(([k, v]) => [k, { ...v, block: tr(v.block), shadow: v.shadow }]))
  if (out.next) out.next = { ...out.next, block: tr(out.next.block) }
  return out
}

const HELPERS = `// ---------- Robot köpek: PCA9685 servo sürücü (I2C 0x40) + MPU6050 ----------
// Servo kanalları: bacak i (0 sol ön, 1 sağ ön, 2 sol arka, 3 sağ arka) için kalça 2i, diz 2i+1.
// SERVO_MIN/SERVO_MAX: 0° ve 180° darbe sayısı (4096 adım, 50 Hz). Kendi servolarına göre ayarla.
const byte PCA_ADRES = 0x40;
const int SERVO_MIN = 110, SERVO_MAX = 510;
const int KALCA_ORTA = 90, DIZ_ORTA = 90;  // ayakta duruş açıları
int kpTur = 0;        // 0 tırıs, 1 yürü, 2 sürün
float kpHizY = 0;     // yürüyüş hızı (%), eksi geri
int kpSurusHizi = 50; // "git" ve "dön" hızı
float kpAci = 0, kpEgimOn = 0, kpEgimYan = 0, kpGyroSapma = 0;
unsigned long kpSon = 0;
float kpFaz = 0;

void pcaYaz(byte reg, byte deger) {
  Wire.beginTransmission(PCA_ADRES);
  Wire.write(reg);
  Wire.write(deger);
  Wire.endTransmission();
}
void pcaBaslat() {
  pcaYaz(0x00, 0x10);  // uyku: frekans ayarı için
  pcaYaz(0xFE, 121);   // ön bölücü: 25 MHz / (4096 * 50 Hz) - 1
  pcaYaz(0x00, 0x20);  // uyan, otomatik artırma
  delay(5);
}
// Kanal kanal servo açısı (0-180).
void pcaServo(byte kanal, float aci) {
  int darbe = map(constrain((int)aci, 0, 180), 0, 180, SERVO_MIN, SERVO_MAX);
  Wire.beginTransmission(PCA_ADRES);
  Wire.write(0x06 + 4 * kanal);
  Wire.write(0); Wire.write(0);
  Wire.write(darbe & 0xFF); Wire.write(darbe >> 8);
  Wire.endTransmission();
}

void mpuYaz(byte reg, byte deger) {
  Wire.beginTransmission(0x68); Wire.write(reg); Wire.write(deger); Wire.endTransmission();
}
// İvmeölçerden eğim, jiroskop Z’den dönüş açısı (sensör düz, yazılı yüzü yukarı).
void kpImu() {
  Wire.beginTransmission(0x68); Wire.write(0x3B);
  if (Wire.endTransmission(false) != 0 || Wire.requestFrom(0x68, 14) != 14) return;
  int16_t v[7];
  for (byte i = 0; i < 7; i++) v[i] = (Wire.read() << 8) | Wire.read();
  kpEgimOn = atan2(v[0], v[2]) * 57.3;
  kpEgimYan = atan2(v[1], v[2]) * 57.3;
  unsigned long simdi = micros();
  kpAci += (v[6] - kpGyroSapma) / 65.5 * (simdi - kpSon) / 1000000.0;
  kpSon = simdi;
}
void kpImuBaslat() {
  mpuYaz(0x6B, 0x00); mpuYaz(0x1B, 0x08); delay(100);
  long t = 0;
  for (int i = 0; i < 300; i++) { kpImu(); Wire.beginTransmission(0x68); Wire.write(0x47); Wire.endTransmission(false); Wire.requestFrom(0x68, 2); t += (int16_t)((Wire.read() << 8) | Wire.read()); delay(3); }
  kpGyroSapma = t / 300.0; kpAci = 0; kpSon = micros();
}

// Bir yürüyüş adımı: kalça faz ile öne-arkaya, diz kaldırma. Tırıs: çapraz bacaklar birlikte;
// yürü: sırayla; sürün: aynı anda yalnız bir bacak havada (üç ayak yerde = kararlı).
void kpAdim(float ileri, float don) {
  const float FAZ[3][4] = {{0, 3.1416, 3.1416, 0}, {0, 3.1416, 1.5708, 4.7124}, {0, 3.1416, 1.5708, 4.7124}};
  const float HZ[3] = {2.5, 1.6, 1.0};
  kpFaz += 2 * 3.1416 * HZ[kpTur] * 0.02;
  for (byte i = 0; i < 4; i++) {
    float f = kpFaz + FAZ[kpTur][i];
    float yon = (i % 2 == 0) ? ileri - don : ileri + don;  // sol bacaklar 0,2; sağ 1,3
    float kalca = KALCA_ORTA + 25 * yon * sin(f);
    float kaldir = cos(f) > (kpTur == 2 ? 0.7 : 0) ? 30 * cos(f) : 0;
    pcaServo(2 * i, (i % 2 == 0) ? kalca : 180 - kalca);
    pcaServo(2 * i + 1, DIZ_ORTA + kaldir);
  }
}
// delay() yerine: beklerken adım atmayı ve IMU’yu sürdürür (20 ms’lik adım döngüsü).
void kpBekle(float ms) {
  unsigned long bas = millis();
  while (millis() - bas < ms) {
    kpImu();
    if (kpHizY != 0) kpAdim(kpHizY / 100.0, 0);
    delay(20);
  }
}
void kpYuru(float tur, float hiz) { kpTur = constrain((int)tur, 0, 2); kpHizY = constrain(hiz, -100, 100); kpBekle(20); }
void kpPoz(float p) {
  kpHizY = 0;
  for (byte i = 0; i < 4; i++) { pcaServo(2 * i, KALCA_ORTA); pcaServo(2 * i + 1, p == 1 ? (i < 2 ? DIZ_ORTA : DIZ_ORTA + 60) : DIZ_ORTA); }
  delay(p == 0 ? 20 : 400);
}
void kpBacak(float kanal, float aci) { pcaServo(constrain((int)kanal, 0, 7), 90 + constrain(aci, -90, 90)); delay(abs((int)aci) * 2 + 15); }
void kpHiz(float p) { kpSurusHizi = constrain((int)p, 10, 100); }
// Yol, adım süresinden TAHMİN edilir (tırıs tam hızda ~20 cm/sn); kendi köpeğinde ölçüp düzelt.
void kpGit(float cm) {
  const float ORAN[3] = {1.0, 0.6, 0.3};
  float v = 20.0 * ORAN[kpTur] * kpSurusHizi / 100.0;
  kpHizY = cm >= 0 ? kpSurusHizi : -kpSurusHizi;
  kpBekle(fabs(cm) / v * 1000);
  kpPoz(0);
}
// Yerinde adımlayarak dönüş: + sola, - sağa; açıyı jiroskop ölçer.
void kpDon(float derece) {
  float hedef = kpAci + derece;
  unsigned long bas = millis();
  while (millis() - bas < 3000 + fabs(derece) * 40 && fabs(hedef - kpAci) > 3) {
    kpImu();
    kpAdim(0, hedef > kpAci ? 1 : -1);
    delay(20);
  }
  kpPoz(0);
}
float kpOnEgim() { kpImu(); return round(kpEgimOn); }
float kpYanEgim() { kpImu(); return round(kpEgimYan); }
float kpYon() { kpImu(); return round(kpAci); }
void kpYonSifirla() { kpAci = 0; }
void kpBaslat() {
  Wire.begin();
  Wire.setWireTimeout(3000, true);
  pcaBaslat();
  kpPoz(0);
  delay(1000);  // köpek kıpırdamadan dursun: jiroskop sapması ölçülür
  kpImuBaslat();
}
`

export function kopekIno(code: MikroProject, pins: Record<string, string | null>, o: { title?: string } = {}): { code: string; warnings: string[] } {
  const blocks = (code.workspace.blocks?.blocks ?? []).map((b) => tr(b)!)
  const p2: MikroProject = { ...code, workspace: { ...code.workspace, blocks: { ...code.workspace.blocks, blocks } } }
  // rover üreticisine yalnız köpekte de anlamlı pinler gider (mesafe, buzzer)
  const rp = { TRIG: pins.TRIG ?? null, ECHO: pins.ECHO ?? null, BUZZER: pins.BUZZER ?? null } as unknown as RoverPins
  const r = roverIno(p2, rp, { title: o.title ?? code.name ?? 'Robot köpek' })
  const warnings = r.warnings.filter((w) => !/^Desteklenmeyen/.test(w) || !/kp/.test(w))
  if (pins.SDA !== 'A4' || pins.SCL !== 'A5') warnings.push('PCA9685 ve MPU6050 I2C hattında: SDA → A4, SCL → A5 bağlanmalı; yoksa servolar dönmez.')
  const lines = r.code.split('\n')
  // yardımcılar başlık yorumlarının hemen ardına; kpBaslat setup'ın ilk satırı
  const at = lines.findIndex((l) => l === '')
  lines.splice(at + 1, 0, '#include <Wire.h>', '', ...HELPERS.split('\n'))
  const s = lines.indexOf('void setup() {')
  lines.splice(s + 1, 0, '  kpBaslat();')
  let out = lines.join('\n')
  // rover üreticisi bekle() kullanır; köpekte beklerken adım atmayı sürdür
  out = out.replace(/\bvoid bekle\(float ms\) \{\n {2}if \(ms > 0\) delay\(ms\);\n\}/, 'void bekle(float ms) {\n  kpBekle(ms);\n}')
  return { code: out.replace('Yüklemeden önce roverı havaya kaldır ve tekerleri dene.', 'Yüklemeden önce köpeği bir kutunun üstüne koy, bacakları boşta dene.'), warnings }
}
