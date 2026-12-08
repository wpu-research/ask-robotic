// /bugun kapısı: giriş yapmamış VE sihirbazı (/basla) geçmemiş ziyaretçi /basla'ya yönlenir (yaşa uygun öneri için profil gerekir).
// profile: undefined = henüz okunmadı; null = yok.
export function shouldSendToBasla(sessionStatus: 'loading' | 'guest' | 'user' | string, profile: unknown | null | undefined): boolean {
  return sessionStatus === 'guest' && profile === null
}
