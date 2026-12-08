import type { Instrumentation } from 'next'
import { cleanPath, errorParts, reportError } from '@/lib/obs/log'

// Sunucu hataları (render, route, action, proxy) tek yerden kaydedilir: yapılandırılmış JSON + isteğe bağlı Sentry.
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  await reportError({
    source: 'server', ...errorParts(err), path: cleanPath(request.path), method: request.method,
    routePath: context.routePath, routeType: context.routeType,
  })
}
