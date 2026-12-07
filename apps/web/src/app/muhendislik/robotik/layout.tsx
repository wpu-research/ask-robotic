import type { Metadata } from 'next'
import './robotik.css'

// ESOF 323 üniversite dersi: menülerde ve site haritasında yok; arama motorlarına kapalı (rotalar çalışır)
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function RobotikLayout({ children }: { children: React.ReactNode }) {
  return children
}
