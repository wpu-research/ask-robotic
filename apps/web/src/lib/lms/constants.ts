// Çevrimiçi üniversite entegrasyonu sabitleri (döngüsel içe aktarmayı önlemek için ayrı dosya).
export const LMS_PROVIDER = 'lovable'
/**
 * Her ders + şube kendi kurumuna düşer (kısa ad: önek + özet). Kurum genelindeki öğretmen ekranları (panel, rapor, sezon,
 * öğrenci taşıma) böylece şubeyle sınırlı kalır. Önekteki ":" okul kaydında üretilemez (orada yalnız [a-z0-9-]), yani kısa ad önceden alınamaz.
 */
export const LMS_ORG_PREFIX = 'lms:lovable:'
export const isLmsOrgSlug = (slug: string | null | undefined) => !!slug && slug.startsWith(LMS_ORG_PREFIX)
