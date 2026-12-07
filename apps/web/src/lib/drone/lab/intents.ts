// Hazır amaç seçimi: öğrenci gövdeyi bir kullanım amacıyla seçer; amaç, çerçeveyle birlikte uyumlu bir parça takımı önerir.
// Parçaların hepsi tepside ayrıca değiştirilebilir (uyumluluk motoru hata verir).
import type { Selection } from '@/lib/drone/garaj'
import { bi, type Bi } from './stages'

export type IntentId = 'freestyle' | 'uzun' | 'sinematik'
export interface Intent { id: IntentId; title: Bi; desc: Bi; sel: Required<{ [K in keyof Selection]: string }> }

export const INTENTS: Intent[] = [
  {
    id: 'freestyle', title: bi('Freestyle 5"', 'Freestyle 5"'),
    desc: bi('Çevik, güçlü, 6S. Takla ve hızlı manevra için.', 'Agile, powerful, 6S. For flips and fast manoeuvres.'),
    sel: { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' },
  },
  {
    id: 'uzun', title: bi('Uzun menzil 7"', 'Long range 7"'),
    desc: bi('Büyük pervane, verimli motor, uzun uçuş süresi.', 'Big propellers, efficient motors, long flight time.'),
    sel: { frame: 'frame-7in-315', motor: 'motor-2806-1300', esc: 'esc-45a-305', prop: 'prop-7040', battery: 'bat-6s-2200', fc: 'fc-f7-305', rx: 'rx-elrs-900', vtx: 'vtx-walksnail' },
  },
  {
    id: 'sinematik', title: bi('Sinematik 3"', 'Cinematic 3"'),
    desc: bi('Küçük, hafif, yumuşak uçuş. İç mekan çekimi.', 'Small, light, smooth. For indoor filming.'),
    sel: { frame: 'frame-3in-142', motor: 'motor-1404-3850', esc: 'esc-35a-20', prop: 'prop-3030', battery: 'bat-4s-650', fc: 'fc-f4-aio-20', rx: 'rx-elrs-24', vtx: 'vtx-analog-aio' },
  },
]
export const intentById = (id: string | null | undefined): Intent | undefined => INTENTS.find((i) => i.id === id)
