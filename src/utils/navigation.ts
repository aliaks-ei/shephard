export function sanitizeRedirectPath(value: unknown, fallback = '/'): string {
  const candidate = Array.isArray(value) ? value[0] : value

  if (typeof candidate !== 'string') {
    return fallback
  }

  const path = candidate.trim()
  if (!path.startsWith('/') || path.startsWith('//')) {
    return fallback
  }

  if (path.includes('\n') || path.includes('\r')) {
    return fallback
  }

  return path
}

// Window event a service worker message raises to open an in-app route. The router
// handles it with a client-side push and calls preventDefault().
export const OPEN_ROUTE_EVENT = 'shephard:open-route'

export type OpenRouteEventDetail = {
  path: string
}
