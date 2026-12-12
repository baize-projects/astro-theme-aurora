import { defaultLocale, normalizeLocale, type AuroraLocale } from '../i18n.ts'
import type { PostEntry, RouteManifestEntry, RouteMode, RouteOptions } from './types.ts'
import { astroEnv, localePath, normalizeRoutePath, sitePath, stripLocalePath } from './paths.ts'

function defaultMode(post: PostEntry): RouteMode {
  if (post.data.permalink) return 'explicit'
  if (post.data.permalinkMode === 'uid') return 'uid'
  if (post.data.permalinkMode === 'explicit') return 'explicit'
  return astroEnv.ASTRO_PATH_SLUG === 'uid' ? 'uid' : 'slug'
}

export function postSlug(post: PostEntry, mode: RouteMode = defaultMode(post)): string {
  if (mode === 'uid') return post.data.legacyUid
  return post.data.slug || post.id.replace(/\.md$/i, '')
}

export function resolvePostPath(post: PostEntry, options: RouteOptions = {}): string {
  const mode = options.mode ?? defaultMode(post)
  if (mode === 'explicit' && post.data.permalink) return localePath(post.data.permalink, options.locale || defaultLocale)
  const path = `/post/${postSlug(post, mode)}`
  return localePath(normalizeRoutePath(options.htmlExtension ? `${path}.html` : path), options.locale || defaultLocale)
}

export function postPath(post: PostEntry, options: RouteOptions = {}): string {
  return sitePath(resolvePostPath(post, options))
}

export function postAliases(post: PostEntry): string[] {
  return postAliasesForLocale(post, defaultLocale)
}

export function postAliasesForLocale(post: PostEntry, locale: AuroraLocale): string[] {
  const canonical = resolvePostPath(post, { locale })
  const aliases = new Set<string>(post.data.legacyPermalinks.map((path) => localePath(path, locale)))
  const slugPath = resolvePostPath(post, { mode: 'slug', locale })
  const uidPath = resolvePostPath(post, { mode: 'uid', locale })
  aliases.add(`${slugPath.replace(/\/$/, '')}.html`)
  if (uidPath !== canonical) aliases.add(uidPath)
  if (slugPath !== canonical) aliases.add(slugPath)
  aliases.delete(canonical)
  return [...aliases]
}

export function routeManifestEntry(post: PostEntry): RouteManifestEntry {
  return routeManifestEntryForLocale(post, defaultLocale)
}

export function routeManifestEntryForLocale(post: PostEntry, locale: AuroraLocale): RouteManifestEntry {
  const canonicalPath = resolvePostPath(post, { locale })
  const historicalPath = post.data.legacyPermalinks.find((path) => path.startsWith('/'))
  const explicitCommentPath = post.data.commentPath
  const commentPath = normalizeRoutePath(explicitCommentPath || (locale === defaultLocale ? historicalPath || canonicalPath : canonicalPath))
  return {
    id: post.id, title: post.data.title, canonicalPath, canonicalUrlPath: sitePath(canonicalPath),
    aliases: postAliasesForLocale(post, locale), legacyUid: post.data.legacyUid,
    commentId: post.data.commentId || (locale === defaultLocale ? post.data.legacyUid : `${post.data.legacyUid}:${locale}`), commentPath,
    locale, translationKey: post.data.translationKey,
  }
}

const RESERVED_ROUTE_PREFIXES = ['/tags/', '/categories/', '/archives/', '/authors/', '/moments/', '/og/', '/search/', '/about/', '/links/', '/page/', '/preflight/']
const RESERVED_EXACT_ROUTES = new Set([
  '/',
  '/404/',
  '/llms.txt',
  '/llms.txt/',
  '/llms-full.txt',
  '/llms-full.txt/',
  '/rss.xml',
  '/rss.xml/',
  '/sitemap.xml',
  '/sitemap.xml/',
  '/robots.txt',
  '/robots.txt/',
  '/route-manifest.json',
  '/route-manifest.json/',
])

/** Fail the build instead of silently selecting whichever entry was visited last. */
export function assertNoRouteCollisions(posts: PostEntry[], locale?: AuroraLocale): void {
  const claimed = new Map<string, string>()
  for (const post of posts) {
    const postLocale = locale ?? normalizeLocale((post.data as { lang?: string }).lang)
    const paths = [resolvePostPath(post, { locale: postLocale }), ...postAliasesForLocale(post, postLocale)]
    for (const path of paths) {
      const normalized = normalizeRoutePath(path)
      const previous = claimed.get(normalized)
      if (previous && previous !== post.id) {
        throw new Error(`Route collision: ${normalized} is claimed by ${previous} and ${post.id}`)
      }
      claimed.set(normalized, post.id)
      const unprefixed = stripLocalePath(normalized)
      if (RESERVED_EXACT_ROUTES.has(unprefixed) || RESERVED_ROUTE_PREFIXES.some((prefix) => unprefixed.startsWith(prefix))) {
        throw new Error(`Route collision: ${normalized} for ${post.id} overlaps a reserved site route`)
      }
    }
  }
}
