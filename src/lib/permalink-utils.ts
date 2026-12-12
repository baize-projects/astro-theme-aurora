const LOCALE_DIRECTORY_SEGMENTS = new Set([
  'en',
  'cn',
  'tw',
  'zh',
  'zh-cn',
  'zh_cn',
  'zh-tw',
  'zh_tw',
])

const UNSUPPORTED_EXPLICIT_FILE_EXTENSIONS = new Set([
  'asp',
  'aspx',
  'cgi',
  'htm',
  'html',
  'json',
  'jsp',
  'md',
  'mdx',
  'pdf',
  'php',
  'rss',
  'shtml',
  'txt',
  'xhtml',
  'xml',
])

/**
 * Strips only a recognized leading locale folder (`en/`, `cn/`, `tw/`, `zh-CN/`, `zh-TW/`)
 * from a content entry ID while preserving business subdirectories (`frontend/intro`).
 */
export function entryRelativeSlug(id: string): string {
  const normalized = id.replace(/\\/g, '/').replace(/\.md$/i, '')
  const segments = normalized.split('/').filter(Boolean)
  if (segments.length > 1 && LOCALE_DIRECTORY_SEGMENTS.has(segments[0].toLowerCase())) {
    return segments.slice(1).join('/')
  }
  return segments.join('/') || normalized
}

export function normalizeSlugSegment(segment: string): string {
  const normalized = segment
    .normalize('NFKC')
    .trim()
    .replace(/#/g, '-sharp')
    .replace(/\?/g, '-q')
    .replace(/%/g, '-pct')
    .replace(/[\u0000-\u0020\u007f\\:*"<>|]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  return normalized || 'post'
}

/**
 * Normalizes a single- or multi-segment article/page slug so URL structural
 * characters (`#`, `?`, `%`) and filesystem-illegal filename characters never
 * corrupt route paths or diverge from OG card filenames, while preserving
 * valid URL path characters such as `+` (`C++`).
 */
export function normalizeSlugPath(rawSlug: string): string {
  const segments = rawSlug
    .replace(/\\/g, '/')
    .split('/')
    .map((part) => part.trim())
    .filter((part) => Boolean(part) && part !== '.' && part !== '..')
    .map(normalizeSlugSegment)
  return segments.length > 0 ? segments.join('/') : 'post'
}

export function resolvePageSlug(id: string, explicitSlug?: string): string {
  return normalizeSlugPath(explicitSlug || entryRelativeSlug(id))
}

export function isHtmlAliasFileRoute(path: string): boolean {
  return /\.(?:html|htm)$/.test(path)
}

/**
 * Ensures explicit permalinks and historical aliases use either directory routes
 * or lowercase `.html` / `.htm` file extensions. Rejects uppercase `.HTML` / `.HTM`
 * upfront with an actionable migration hint rather than silently rewriting links.
 */
export function assertValidPermalinkPath(rawRoute: string, entryLabel?: string): void {
  const trimmed = rawRoute.trim()
  if (!trimmed) return
  const withoutOrigin = trimmed.replace(/^[a-z][a-z\d+.-]*:\/\/[^/]+/i, '')
  const pathname = (withoutOrigin.split(/[?#]/, 1)[0] || '').trim()
  if (!pathname || pathname.endsWith('/')) return

  const suffix = entryLabel ? ` for ${entryLabel}` : ''
  if (/\.html?$/i.test(pathname) && !/\.(?:html|htm)$/.test(pathname)) {
    const suggested = pathname.replace(/\.html?$/i, (ext) => ext.toLowerCase())
    throw new Error(
      `Invalid uppercase HTML permalink extension: ${rawRoute}${suffix}. Use lowercase "${suggested}" so static file routes resolve across case-sensitive hosts (set commentPath: "${rawRoute}" if needed to retain historical comment keys).`,
    )
  }

  const extMatch = /\/[^/]+\.([a-z][a-z0-9]{1,7})$/i.exec(pathname)
  if (extMatch) {
    const extLower = extMatch[1].toLowerCase()
    if (extLower !== 'html' && extLower !== 'htm' && UNSUPPORTED_EXPLICIT_FILE_EXTENSIONS.has(extLower)) {
      throw new Error(
        `Unsupported file permalink extension: ${rawRoute}${suffix}. Only directory routes and lowercase ".html" or ".htm" aliases are supported.`,
      )
    }
  }
}
