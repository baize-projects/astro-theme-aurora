import { isAllowedCnResourceUrl, type CdnDeliveryMode } from '../cn-policy.ts'
import { defaultLocale, localeSegments, type AuroraLocale } from '../i18n.ts'

export const astroEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}

function nodeProcessEnv(): Record<string, string | undefined> {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}
}

export function currentBaseUrl(): string {
  return astroEnv.BASE_URL || nodeProcessEnv().ASTRO_BASE || '/'
}

export function configuredPathSlugMode(): string | undefined {
  return nodeProcessEnv().ASTRO_PATH_SLUG ?? astroEnv.ASTRO_PATH_SLUG
}

function splitUrlSuffix(raw: string): { pathname: string; suffix: string } {
  const withoutOrigin = raw.trim().replace(/^[a-z][a-z\d+.-]*:\/\/[^/]+/i, '')
  const match = /^([^?#]*)([?#][\s\S]*)?$/.exec(withoutOrigin)
  return {
    pathname: match?.[1] || '/',
    suffix: match?.[2] || '',
  }
}

function cleanPath(path: string): string {
  const { pathname } = splitUrlSuffix(path)
  return `/${pathname.replace(/^\/+/, '').replace(/\/+/g, '/')}`
}

function basePath(base: string): string {
  const normalized = cleanPath(base)
  return normalized === '/' ? '/' : normalized.replace(/\/$/, '')
}

export function normalizeRoutePath(path: string): string {
  const normalized = cleanPath(path)
  const trimmed = normalized === '/' ? '/' : normalized.replace(/\/+$/, '')
  if (trimmed === '/' || /\.(?:html|htm)$/.test(trimmed)) return trimmed
  if (/\.html?$/i.test(trimmed)) return trimmed
  return `${trimmed}/`
}

export function prefixLogicalBase(logicalPath: string, base = currentBaseUrl()): string {
  const normalizedPath = normalizeRoutePath(logicalPath)
  const normalizedBase = basePath(base)
  if (normalizedBase === '/') return normalizedPath
  return normalizeRoutePath(`${normalizedBase}${normalizedPath === '/' ? '/' : normalizedPath}`)
}

export function withBase(path: string, base = currentBaseUrl()): string {
  const normalizedPath = normalizeRoutePath(path)
  const normalizedBase = basePath(base)
  if (normalizedBase === '/' || normalizedPath === normalizedBase || normalizedPath.startsWith(`${normalizedBase}/`)) return normalizedPath
  return normalizeRoutePath(`${normalizedBase}${normalizedPath}`)
}

export function withoutBase(path: string, base = currentBaseUrl()): string {
  const normalized = normalizeRoutePath(path)
  const normalizedBase = basePath(base)
  if (normalizedBase === '/' || (normalized !== normalizedBase && !normalized.startsWith(`${normalizedBase}/`))) return normalized
  return normalizeRoutePath(normalized.slice(normalizedBase.length) || '/')
}

/** Prefixes a logical base-free route path with the deployment base. */
export function sitePath(logicalPath: string): string {
  return prefixLogicalBase(logicalPath)
}

export function localeFromPath(path: string): AuroraLocale {
  const normalized = withoutBase(path)
  if (normalized === '/cn/' || normalized.startsWith('/cn/')) return 'zh-CN'
  if (normalized === '/tw/' || normalized.startsWith('/tw/')) return 'zh-TW'
  return defaultLocale
}

/** Strips any leading locale segment (`/cn/` or `/tw/`) from a logical base-free route. */
export function stripLocalePath(logicalPath: string): string {
  const normalized = normalizeRoutePath(logicalPath)
  if (normalized === '/cn/' || normalized === '/tw/') return '/'
  if (normalized.startsWith('/cn/')) return normalizeRoutePath(normalized.slice('/cn'.length))
  if (normalized.startsWith('/tw/')) return normalizeRoutePath(normalized.slice('/tw'.length))
  return normalized
}

export function localePath(logicalPath: string, locale: AuroraLocale): string {
  const unprefixed = stripLocalePath(logicalPath)
  const segment = localeSegments[locale]
  return normalizeRoutePath(segment ? `/${segment}${unprefixed}` : unprefixed)
}

export function localizedSitePath(logicalPath: string, locale: AuroraLocale): string {
  return sitePath(localePath(logicalPath, locale))
}

/** Prefixes a logical base-free static asset path with the deployment base unconditionally. */
export function logicalAssetPath(logicalPath: string, base = currentBaseUrl()): string {
  const { pathname, suffix } = splitUrlSuffix(logicalPath)
  const normalizedPath = `/${pathname.replace(/^\/+/, '').replace(/\/+/g, '/')}`
  const normalizedBase = basePath(base)
  if (normalizedBase === '/') return `${normalizedPath}${suffix}`
  return `${normalizedBase}${normalizedPath === '/' ? '/' : normalizedPath}${suffix}`
}

export function assetPath(path: string, base = currentBaseUrl()): string {
  const { pathname, suffix } = splitUrlSuffix(path)
  const normalizedPath = `/${pathname.replace(/^\/+/, '').replace(/\/+/g, '/')}`
  const normalizedBase = basePath(base)
  if (normalizedBase === '/') return `${normalizedPath}${suffix}`
  if (normalizedPath === normalizedBase || normalizedPath.startsWith(`${normalizedBase}/`)) {
    return `${normalizedPath}${suffix}`
  }
  return `${normalizedBase}${normalizedPath === '/' ? '/' : normalizedPath}${suffix}`
}

export function publicAssetPath(path: string, base = currentBaseUrl()): string {
  if (!path) return logicalAssetPath('/favicon.svg', base)
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|data:|#)/i.test(path)) return path
  return assetPath(path, base)
}

export interface RuntimeAssetOptions {
  fallback?: string
  cdnMode?: CdnDeliveryMode
  siteOrigin?: string
  base?: string
}

/**
 * Resolves an auto-loaded site or content asset URL (cover, avatar, logo, QR, moment photo).
 * In `cn` mode, cross-origin URLs are replaced by the logical local `fallback` (or `''` when omitted).
 * Empty inputs also resolve through `logicalAssetPath(fallback, base)` so bases like `/assets/` work.
 */
export function resolveRuntimeAsset(
  value: string | undefined,
  options: RuntimeAssetOptions = {},
): string {
  const {
    fallback = '/favicon.svg',
    cdnMode = 'en',
    siteOrigin,
    base = currentBaseUrl(),
  } = options
  const trimmed = value?.trim() || ''
  if (!trimmed) {
    return fallback ? logicalAssetPath(fallback, base) : ''
  }
  if (cdnMode === 'cn' && !isAllowedCnResourceUrl(trimmed, siteOrigin)) {
    return fallback ? logicalAssetPath(fallback, base) : ''
  }
  return publicAssetPath(trimmed, base)
}

export function resolvePostCover(
  cover: string | undefined,
  options: Omit<RuntimeAssetOptions, 'fallback'> & { fallback?: string } = {},
): string {
  return resolveRuntimeAsset(cover, {
    ...options,
    fallback: options.fallback ?? '/assets/default-cover.jpg',
  })
}

const STATIC_FILE_EXTENSION = /\.(?:xml|txt|json|svg|png|jpe?g|webp|gif|avif|ico|pdf|zip|gz|mp3|mp4|webm|woff2?|ttf|css|m?js|webmanifest)$/i

/**
 * Resolves user-configured internal menu/footer/navbar links while preserving
 * `?query` and `#hash`, localized `/rss.xml`, and non-directory static files.
 */
export function resolveInternalHref(href: string, locale: AuroraLocale): string {
  const trimmed = href.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('#') || trimmed.startsWith('?')) return trimmed
  const { pathname, suffix } = splitUrlSuffix(trimmed)
  const clean = cleanPath(pathname)
  if (clean === '/rss.xml') {
    const segment = localeSegments[locale]
    return `${logicalAssetPath(segment ? `/${segment}/rss.xml` : '/rss.xml')}${suffix}`
  }
  if (STATIC_FILE_EXTENSION.test(clean)) {
    return `${logicalAssetPath(clean)}${suffix}`
  }
  return `${localizedSitePath(clean, locale)}${suffix}`
}
