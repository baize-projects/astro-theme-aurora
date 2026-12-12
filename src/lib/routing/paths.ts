import { defaultLocale, localeSegments, type AuroraLocale } from '../i18n.ts'

export const astroEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}

function cleanPath(path: string): string {
  const withoutOrigin = path.replace(/^[a-z][a-z\d+.-]*:\/\/[^/]+/i, '')
  const withoutQuery = withoutOrigin.split(/[?#]/, 1)[0] || '/'
  return `/${withoutQuery.replace(/^\/+/, '').replace(/\/+/g, '/')}`
}

function basePath(base: string): string {
  const normalized = cleanPath(base)
  return normalized === '/' ? '/' : normalized.replace(/\/$/, '')
}

export function normalizeRoutePath(path: string): string {
  const normalized = cleanPath(path)
  if (normalized === '/' || normalized.endsWith('.html')) return normalized
  return `${normalized.replace(/\/+$/, '')}/`
}

export function withBase(path: string, base = astroEnv.BASE_URL || '/'): string {
  const normalizedPath = normalizeRoutePath(path)
  const normalizedBase = basePath(base)
  if (normalizedBase === '/' || normalizedPath === normalizedBase || normalizedPath.startsWith(`${normalizedBase}/`)) return normalizedPath
  return normalizeRoutePath(`${normalizedBase}${normalizedPath}`)
}

export function withoutBase(path: string, base = astroEnv.BASE_URL || '/'): string {
  const normalized = normalizeRoutePath(path)
  const normalizedBase = basePath(base)
  if (normalizedBase === '/' || (normalized !== normalizedBase && !normalized.startsWith(`${normalizedBase}/`))) return normalized
  return normalizeRoutePath(normalized.slice(normalizedBase.length))
}

export function sitePath(path: string): string { return withBase(path) }

export function localeFromPath(path: string): AuroraLocale {
  const normalized = withoutBase(path)
  if (normalized === '/cn/' || normalized.startsWith('/cn/')) return 'zh-CN'
  if (normalized === '/tw/' || normalized.startsWith('/tw/')) return 'zh-TW'
  return defaultLocale
}

export function stripLocalePath(path: string): string {
  const normalized = normalizeRoutePath(withoutBase(path))
  if (normalized === '/cn/' || normalized === '/tw/') return '/'
  if (normalized.startsWith('/cn/')) return normalizeRoutePath(normalized.slice('/cn'.length))
  if (normalized.startsWith('/tw/')) return normalizeRoutePath(normalized.slice('/tw'.length))
  return normalized
}

export function localePath(path: string, locale: AuroraLocale): string {
  const unprefixed = stripLocalePath(path)
  const segment = localeSegments[locale]
  return normalizeRoutePath(segment ? `/${segment}${unprefixed}` : unprefixed)
}

export function localizedSitePath(path: string, locale: AuroraLocale): string {
  return sitePath(localePath(path, locale))
}

export function assetPath(path: string, base = astroEnv.BASE_URL || '/'): string {
  const clean = path.replace(/^\/+/, '')
  const cleanBase = base === '/' ? '' : base.replace(/^\/+|\/+$/g, '')
  return `/${[cleanBase, clean].filter(Boolean).join('/')}`
}

export function publicAssetPath(path: string, base = astroEnv.BASE_URL || '/'): string {
  if (!path) return assetPath('/favicon.svg', base)
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|data:|#)/i.test(path)) return path
  return assetPath(path, base)
}
