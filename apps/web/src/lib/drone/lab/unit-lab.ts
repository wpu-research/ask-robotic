// Ünite → Lab eşlemesi (UX-PLAN U4): her drone ünitesi, ilgili aracı doğru aşama/görevle açan bir bağlantıya sahiptir.
// URL biçimi: <araç>?asama=<bölüm>&gorev=<adım|program>. Araç sayfaları bu parametreleri okur.
const D = '/muhendislik/drone'
export interface UnitLab { href: string; tr: string; en: string }
const L = (path: string, tr: string, en: string): UnitLab => ({ href: `${D}/${path}`, tr, en })

const TABLE: Record<number, UnitLab> = {
  1: L('lab?asama=mekanik', 'Drone Lab: gövdeyi seç', 'Drone Lab: pick the frame'),
  2: L('lab?asama=mekanik', 'Drone Lab: motor ve pervane tak', 'Drone Lab: fit motors and props'),
  3: L('lab?asama=ucus', 'Drone Lab: kumandayla uç', 'Drone Lab: fly with the sticks'),
  4: L('lab?asama=ucus', 'Drone Lab: uçuş kipleri', 'Drone Lab: flight modes'),
  5: L('lab?asama=mekanik', 'Drone Lab: mekanik montaj', 'Drone Lab: mechanical assembly'),
  6: L('lab?asama=elektronik', 'Drone Lab: elektronik ve kablolama', 'Drone Lab: electronics and wiring'),
  7: L('lab?asama=ayar', 'Drone Lab: ayar ve test', 'Drone Lab: setup and test'),
  8: L('lab?asama=ayar', 'Drone Lab: motor testi ve failsafe', 'Drone Lab: motor test and failsafe'),
  9: L('lab?asama=ucus', 'Drone Lab: kendi drone\'unla uç', 'Drone Lab: fly your own drone'),
  10: L('lab?asama=bloklar&gorev=ilk-kalkis', 'Drone Lab: ilk kalkış (bloklar)', 'Drone Lab: first takeoff (blocks)'),
  11: L('lab?asama=python&gorev=hover', 'Drone Lab: Python ile hover', 'Drone Lab: hover with Python'),
  12: L('lab?asama=python&gorev=pid-alt', 'Drone Lab: PID ile irtifa', 'Drone Lab: altitude with PID'),
  13: L('lab?asama=python&gorev=square', 'Drone Lab: Python ile kare', 'Drone Lab: square with Python'),
  14: L('lab?asama=ucus', 'Drone Lab: serbest uçuş', 'Drone Lab: free flight'),
  15: L('seyrusefer?asama=kalman&gorev=r', 'Seyrüsefer Lab: Kalman süzgeci', 'Navigation Lab: Kalman filter'),
  16: L('seyrusefer?asama=gorev&gorev=wps', 'Seyrüsefer Lab: ara nokta görevi', 'Navigation Lab: waypoint mission'),
  17: L('seyrusefer?asama=haberlesme&gorev=ch', 'Seyrüsefer Lab: CRSF ve MAVLink', 'Navigation Lab: CRSF and MAVLink'),
  18: L('seyrusefer?asama=fuzyon&gorev=outage', 'Seyrüsefer Lab: GPS + IMU füzyonu', 'Navigation Lab: GPS + IMU fusion'),
  19: L('gorus?asama=kamera&gorev=move', 'Görüş Lab: sanal kamera', 'Vision Lab: virtual camera'),
  20: L('gorus?asama=nesne&gorev=thr', 'Görüş Lab: nesne tanıma', 'Vision Lab: object detection'),
  21: L('gorus?asama=lidar&gorev=go', 'Görüş Lab: lidar ve kaçınma', 'Vision Lab: lidar and avoidance'),
  22: L('gorus?asama=slam&gorev=play', 'Görüş Lab: SLAM sezgisi', 'Vision Lab: SLAM intuition'),
  23: L('lab?asama=python', 'Drone Lab: Python ile uç', 'Drone Lab: fly with Python'),
  24: L('teknofest', 'TEKNOFEST Lab: parkurları uç', 'TEKNOFEST Lab: fly the courses'),
}

/** Ünite için Lab bağlantısı (her ünite 1-24 için vardır; bilinmeyen numara Drone Lab'ın başına gider). */
export const unitLab = (n: number): UnitLab => TABLE[n] ?? L('lab', 'Drone Lab', 'Drone Lab')
