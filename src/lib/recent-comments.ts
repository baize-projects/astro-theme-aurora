import {
  isAllowedCnResourceUrl,
  isCommentProviderPermitted,
  loadProviderClient,
  resolvePermittedCommentEndpoint,
  type CdnMode,
  type CommentProvider,
} from './comment-adapters.ts'
import type { AuroraConfig } from './config-loader.ts'

export interface RecentComment {
  id: string
  author: string
  avatar?: string
  content: string
  href: string
  createdAt?: string
}

type RecentSettings = Pick<AuroraConfig['comments'], 'twikoo' | 'waline'>

const LOGICAL_ROUTE_NAMESPACES = new Set([
  '/post',
  '/cn',
  '/tw',
  '/page',
  '/tags',
  '/categories',
  '/archives',
  '/authors',
  '/about',
  '/links',
  '/moments',
  '/search',
])

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}

function asText(...values: unknown[]): string {
  const value = values.find((item) => typeof item === 'string' && item.trim())
  return typeof value === 'string' ? value.replace(/<(script|style|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500) : ''
}

function safeAvatar(value: unknown, siteOrigin: string, cdnMode: CdnMode): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return undefined
  if (cdnMode === 'cn') {
    if (!isAllowedCnResourceUrl(trimmed, siteOrigin)) return undefined
    try {
      const resolved = new URL(trimmed, siteOrigin)
      return trimmed.startsWith('/') ? trimmed : resolved.toString()
    } catch {
      return undefined
    }
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) return trimmed
  try {
    const url = new URL(trimmed)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url.toString() : undefined
  } catch { return undefined }
}

function lookupManifestRoute(pathname: string, routeMap?: Readonly<Record<string, string>>): string | undefined {
  if (!routeMap) return undefined
  const direct = routeMap[pathname]
  if (direct) return direct
  const alt = pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : `${pathname}/`
  return routeMap[alt]
}

function safeTarget(
  value: unknown,
  base: string,
  siteOrigin: string,
  routeMap?: Readonly<Record<string, string>>,
): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined
  const candidate = value.trim()
  if (candidate.startsWith('//') || candidate.includes('\\') || /[\u0000-\u001f]/.test(candidate)) return undefined
  if (!candidate.startsWith('/') && !/^https?:\/\//i.test(candidate)) return undefined
  let url: URL
  try { url = new URL(candidate, siteOrigin) } catch { return undefined }
  let origin: URL
  try { origin = new URL(siteOrigin) } catch { return undefined }
  if (url.origin !== origin.origin || url.username || url.password) return undefined
  const pathname = url.pathname
  const mapped = lookupManifestRoute(pathname, routeMap)
  if (mapped) return `${mapped}${url.search}${url.hash}`

  const normalizedBase = base === '/' ? '' : `/${base.replace(/^\/+|\/+$/g, '')}`
  if (!normalizedBase) return `${pathname}${url.search}${url.hash}`

  const overlapsLogicalNamespace = LOGICAL_ROUTE_NAMESPACES.has(normalizedBase)
  const doublePrefix = `${normalizedBase}${normalizedBase}`
  const alreadyPrefixed = overlapsLogicalNamespace
    ? (pathname === doublePrefix || pathname.startsWith(`${doublePrefix}/`))
    : (pathname === normalizedBase || pathname.startsWith(`${normalizedBase}/`))

  const withBase = alreadyPrefixed
    ? pathname
    : `${normalizedBase}${pathname === '/' ? '/' : (pathname.startsWith('/') ? pathname : `/${pathname}`)}`
  return `${withBase}${url.search}${url.hash}`
}

function asTimestamp(...values: unknown[]): string | undefined {
  const value = values.find((item) => item !== undefined && item !== null && item !== '')
  if (typeof value === 'number' && Number.isFinite(value)) {
    const milliseconds = value < 100000000000 ? value * 1000 : value
    const date = new Date(milliseconds)
    return Number.isNaN(date.valueOf()) ? undefined : date.toISOString()
  }
  if (typeof value === 'string') {
    const date = new Date(value)
    return Number.isNaN(date.valueOf()) ? undefined : date.toISOString()
  }
  return undefined
}

function rowsFrom(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  const record = asRecord(value)
  if (!record) return []
  if (Array.isArray(record.comments)) return record.comments
  if (Array.isArray(record.comment)) return record.comment
  if (Array.isArray(record.data)) return record.data
  return []
}

export function normalizeRecentComments(
  value: unknown,
  base: string,
  siteOrigin: string,
  cdnMode: CdnMode = 'en',
  routeMap?: Readonly<Record<string, string>>,
): RecentComment[] {
  return rowsFrom(value).flatMap((raw, index) => {
    const row = asRecord(raw)
    if (!row) return []
    const author = asText(row.nick, row.author, row.name) || 'Anonymous'
    const content = asText(row.commentText, row.comment, row.content, row.text)
    const href = safeTarget(row.url, base, siteOrigin, routeMap)
      || safeTarget(row.path, base, siteOrigin, routeMap)
      || safeTarget(row.href, base, siteOrigin, routeMap)
    if (!href || !content) return []
    const avatar = safeAvatar(row.avatar || row.avatarUrl, siteOrigin, cdnMode)
    const id = asText(row.id, row._id) || `${href}:${index}`
    return [{ id, author, ...(avatar ? { avatar } : {}), content, href, createdAt: asTimestamp(row.created, row.createdAt, row.time, row.date) }]
  })
}

export async function fetchRecentComments(
  provider: CommentProvider,
  settings: RecentSettings,
  count: number,
  base: string,
  siteOrigin: string,
  cdnMode: CdnMode = 'en',
  routeMap?: Readonly<Record<string, string>>,
): Promise<RecentComment[]> {
  if (!isCommentProviderPermitted(provider, cdnMode)) {
    if (cdnMode === 'cn') throw new Error(`${provider} recent comments are disabled in site_meta.cdn: cn mode`)
    return []
  }
  const runtimeOrigin = cdnMode === 'cn' && typeof globalThis.location?.origin === 'string'
    ? globalThis.location.origin
    : siteOrigin

  let result: unknown
  if (provider === 'twikoo') {
    if (!settings.twikoo.envId) return []
    const envId = resolvePermittedCommentEndpoint(settings.twikoo.envId, cdnMode, runtimeOrigin)
    if (!envId) throw new Error('Twikoo recent-comments endpoint must be same-origin in CN mode')
    const api = await loadProviderClient('twikoo', { twikooEnvId: envId, cdnMode, allowedOrigin: runtimeOrigin })
    if (typeof api.getRecentComments !== 'function') throw new Error('Twikoo recent-comments API is unavailable')
    result = await (api.getRecentComments as (options: Record<string, unknown>) => Promise<unknown>)({
      envId,
      ...(settings.twikoo.region ? { region: settings.twikoo.region } : {}),
      pageSize: count,
      includeReply: false,
    })
  } else if (provider === 'waline') {
    if (!settings.waline.serverUrl) return []
    const serverURL = resolvePermittedCommentEndpoint(settings.waline.serverUrl, cdnMode, runtimeOrigin)
    if (!serverURL) throw new Error('Waline recent-comments serverURL must be same-origin in CN mode')
    const api = await loadProviderClient('waline', { walineServerUrl: serverURL, cdnMode, allowedOrigin: runtimeOrigin })
    if (typeof api.RecentComments !== 'function') throw new Error('Waline recent-comments API is unavailable')
    result = await (api.RecentComments as (options: Record<string, unknown>) => Promise<unknown>)({
      serverURL,
      count,
    })
  } else {
    return []
  }
  return normalizeRecentComments(result, base, runtimeOrigin, cdnMode, routeMap).slice(0, count)
}
