// 5" FPV yarış/freestyle drone'u: parametre ön ayarı ve kumanda eğrileri. DOM yok.
// Fizik motoru yeni değil: flight3d.ts'teki quadStep'in QuadParams'ı doldurulur (≈0,65 kg, kol 0,11 m, motor başına ~14 N).
import { QUAD_DEFAULTS, type AttGains, type QuadParams, type V3 } from '../flight3d'
import { DEG, G, clamp } from '../physics'

/** 5" FPV: 650 g (4S 1300 mAh dâhil), motor-merkez 0,11 m, motor başına 14 N (TWR ≈ 8,8), motor gecikmesi 25 ms. */
export const FPV_5IN: QuadParams = {
  ...QUAD_DEFAULTS,
  massKg: 0.65, payloadKg: 0, armM: 0.11, maxThrustN: 14, thrustModel: 0.3, motorTau: 0.025,
  inertia: [0.0018, 0.002, 0.0032], kYaw: 0.012, drag: 0.12, rotDrag: 0.0003,
}

/** Fizik adımı: sabit 500 Hz. */
export const PHYSICS_HZ = 500
export const PHYSICS_DT = 1 / PHYSICS_HZ

/** Hız döngüsü kazançları (N·m/(rad/s) vb.): kp ≈ I·35 1/s. */
export const FPV_GAINS: AttGains = {
  angleP: [8, 8, 0], rateP: [0.065, 0.07, 0.11], rateI: [0.12, 0.13, 0.2], rateD: [0.0006, 0.0006, 0],
  rateMaxDps: 1000, torqueMax: [1.6, 1.6, 0.2], dCutoffHz: 80,
}

/**
 * Başka bir gövde için kazançlar: hız döngüsü eylemsizlikle, tork sınırı itki × kol ile orantılı ölçeklenir
 * (aynı kapalı döngü bant genişliği). Garajdan gelen drone'lar bununla uçar.
 */
export function gainsFor(p: QuadParams): AttGains {
  const b = FPV_5IN, g = FPV_GAINS
  const ki = (i: number) => p.inertia[i] / b.inertia[i]
  const kt = (p.maxThrustN * p.armM) / (b.maxThrustN * b.armM)
  const sc = (v: V3): V3 => [v[0] * ki(0), v[1] * ki(1), v[2] * ki(2)]
  return { ...g, rateP: sc(g.rateP), rateI: sc(g.rateI), rateD: sc(g.rateD), torqueMax: [g.torqueMax[0] * kt, g.torqueMax[1] * kt, g.torqueMax[2] * kt] }
}

export type FlightMode = 'angle' | 'acro'

export interface RateProfile {
  /** Tam çubukta azami dönüş hızı, °/s: [yuvarlanma, yunuslama, sapma]. */ maxDps: V3
  /** 0 doğrusal, 1 tam kübik (merkez yumuşak). */ expo: number
  /** Angle modunda azami eğim, °. */ maxAngleDeg: number
  /** Angle modunda sapma hızı, °/s. */ angleYawDps: number
}
export const FPV_RATES: RateProfile = { maxDps: [650, 650, 450], expo: 0.45, maxAngleDeg: 40, angleYawDps: 120 }

/** Çubuk (−1..1) → normalize komut, merkez yumuşatmalı: (1−e)·x + e·x³. */
export const expoCurve = (x: number, e: number) => { const c = clamp(x, -1, 1); return (1 - e) * c + e * c * c * c }

/** Askıda kalma için motor başına bağıl itki (0..1). */
export const hoverRel = (p: QuadParams = FPV_5IN) => (p.massKg + p.payloadKg) * G / (4 * p.maxThrustN)

/**
 * Gaz çubuğu (0..1) → motor başına bağıl itki (0..1). Çubuğun ortası (0,5) askıda kalma gazıdır (gerçek kumandalardaki
 * "throttle mid" ayarı): altı 0'a, üstü 1'e doğrusal gider.
 */
export function throttleToRel(u: number, p: QuadParams = FPV_5IN): number {
  const c = clamp(u, 0, 1), h = hoverRel(p)
  return c <= 0.5 ? h * c / 0.5 : h + (1 - h) * (c - 0.5) / 0.5
}

export const maxTiltRad = (r: RateProfile = FPV_RATES) => r.maxAngleDeg * DEG
