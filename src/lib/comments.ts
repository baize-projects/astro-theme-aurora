/** Providers available to Aurora 3 at runtime. */
export type CommentProvider = 'giscus' | 'valine' | 'twikoo' | 'waline' | 'none'
export interface CommentIdentityInput { legacyUid: string; canonicalPath: string; legacyPath: string }

function extractCleanPathname(path: string): string {
  const pathname = String(path || '/')
    .replace(/^[a-z][a-z\d+.-]*:\/\/[^/]+/i, '')
    .split(/[?#]/, 1)[0] || '/'
  return `/${pathname.replace(/^\/+/, '').replace(/\/+/g, '/')}`
}

export function normalizeCommentPath(path: string, trailingSlash?: boolean): string {
  const raw = extractCleanPathname(path)
  if (raw === '/') return '/'
  const withoutTrailing = raw.replace(/\/+$/, '')
  if (trailingSlash === false) return withoutTrailing || '/'
  if (trailingSlash === true) return `${withoutTrailing}/`
  // Preserve explicit `.html` / `.htm` file pathnames unless the input itself ended with `/`.
  if (/\.html?$/i.test(withoutTrailing) && !raw.endsWith('/')) return withoutTrailing
  return `${withoutTrailing}/`
}

export function commentIdentity(provider: Exclude<CommentProvider, 'none'>, input: CommentIdentityInput): string {
  const legacyPath = input.legacyPath || input.canonicalPath
  // Aurora 2.x calls cleanPath() for Valine, which removes a non-root final
  // slash. Twikoo and Waline receive the historical pathname unchanged.
  if (provider === 'valine') return normalizeCommentPath(legacyPath, false)
  if (provider === 'twikoo' || provider === 'waline') return normalizeCommentPath(legacyPath)
  return normalizeCommentPath(input.canonicalPath)
}

export function commentIdentityAliases(provider: Exclude<CommentProvider, 'none'>, input: CommentIdentityInput): string[] {
  const legacyRaw = input.legacyPath || input.canonicalPath
  const preservedLegacy = normalizeCommentPath(legacyRaw)
  const values = new Set([
    commentIdentity(provider, input),
    preservedLegacy,
    normalizeCommentPath(legacyRaw, true),
    normalizeCommentPath(input.canonicalPath),
    input.legacyUid,
  ])
  return [...values]
}
