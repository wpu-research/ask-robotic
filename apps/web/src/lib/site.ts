/**
 * Canlı alan adı (kanonik): canonical, site haritası ve paylaşım önizlemeleri bundan üretilir.
 * www kanonik seçildi: apex (macademia.com.tr) kayıt firmasında CNAME alamaz, www → Railway CNAME ile çalışır;
 * apex www'ye 301 ile yönlenir (next.config.ts ve kayıt firması yönlendirmesi). Eski robotix.macademia.com.tr de buraya 301.
 */
export const SITE_URL = 'https://www.macademia.com.tr'
