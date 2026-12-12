import { normalizeCommentPath } from '../comments.ts'
import { defaultLocale, normalizeLocale, type AuroraLocale } from '../i18n.ts'
import {
  assertValidPermalinkPath,
  entryRelativeSlug,
  isHtmlAliasFileRoute,
  normalizeSlugPath,
  resolvePageSlug,
} from '../permalink-utils.ts'
import type { PostEntry, RouteManifestEntry, RouteMode, RouteOptions } from './types.ts'
import { configuredPathSlugMode, localePath, normalizeRoutePath, sitePath, stripLocalePath } from './paths.ts'

export { assertValidPermalinkPath, entryRelativeSlug, isHtmlAliasFileRoute, normalizeSlugPath, resolvePageSlug }

function defaultMode(post: PostEntry): RouteMode {
  if (post.data.permalink) return 'explicit'
  if (post.data.permalinkMode === 'uid') return 'uid'
  if (post.data.permalinkMode === 'explicit') return 'explicit'
  return configuredPathSlugMode() === 'uid' ? 'uid' : 'slug'
}

function toCanonicalDirectoryRoute(route: string): string {
  if (/\/index\.(?:html|htm)$/.test(route)) {
    return normalizeRoutePath(route.replace(/\/index\.(?:html|htm)$/, '/'))
  }
  if (/\.(?:html|htm)$/.test(route)) {
    return normalizeRoutePath(route.replace(/\.(?:html|htm)$/, '/'))
  }
  return normalizeRoutePath(route)
}

function normalizeAliasRoute(route: string, locale: AuroraLocale, postId?: string): string {
  assertValidPermalinkPath(route, postId)
  const localized = localePath(route, locale)
  // Only `/index.html` is natively served by directory routes (`.../index.html`).
  // Historical `/index.htm` paths must be preserved as explicit `.htm` file endpoints.
  if (/\/index\.html$/.test(localized)) {
    return normalizeRoutePath(localized.replace(/\/index\.html$/, '/'))
  }
  return localized
}

export function postSlug(post: PostEntry, mode: RouteMode = defaultMode(post)): string {
  if (mode === 'uid') return post.data.legacyUid
  return normalizeSlugPath(post.data.slug || entryRelativeSlug(post.id))
}

export function resolvePostPath(post: PostEntry, options: RouteOptions = {}): string {
  const locale = options.locale || defaultLocale
  const mode = options.mode ?? defaultMode(post)
  if (mode === 'explicit' && post.data.permalink) {
    assertValidPermalinkPath(post.data.permalink, post.id)
    const localized = localePath(post.data.permalink, locale)
    return options.htmlExtension ? localized : toCanonicalDirectoryRoute(localized)
  }
  const path = `/post/${postSlug(post, mode)}`
  return localePath(normalizeRoutePath(options.htmlExtension ? `${path}.html` : path), locale)
}

export function postPath(post: PostEntry, options: RouteOptions = {}): string {
  return sitePath(resolvePostPath(post, options))
}

export function postAliases(post: PostEntry): string[] {
  return postAliasesForLocale(post, defaultLocale)
}

export function postAliasesForLocale(post: PostEntry, locale: AuroraLocale): string[] {
  const canonical = resolvePostPath(post, { locale })
  const aliases = new Set<string>(post.data.legacyPermalinks.map((path) => normalizeAliasRoute(path, locale, post.id)))
  if (post.data.permalink && isHtmlAliasFileRoute(post.data.permalink.trim().split(/[?#]/, 1)[0] || '')) {
    aliases.add(normalizeAliasRoute(post.data.permalink, locale, post.id))
  }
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
    || (post.data.permalink && /\.html?$/i.test(post.data.permalink) ? post.data.permalink : undefined)
  const explicitCommentPath = post.data.commentPath
  const rawCommentSource = explicitCommentPath || (locale === defaultLocale ? historicalPath || canonicalPath : canonicalPath)
  const commentPath = normalizeCommentPath(rawCommentSource)
  return {
    id: post.id,
    title: post.data.title,
    canonicalPath,
    canonicalUrlPath: sitePath(canonicalPath),
    aliases: postAliasesForLocale(post, locale),
    legacyUid: post.data.legacyUid,
    commentId: post.data.commentId || (locale === defaultLocale ? post.data.legacyUid : `${post.data.legacyUid}:${locale}`),
    commentPath,
    locale,
    translationKey: post.data.translationKey,
  }
}

const RESERVED_ROUTE_PREFIXES = ['/tags/', '/categories/', '/archives/', '/authors/', '/moments/', '/og/', '/search/', '/about/', '/links/', '/page/', '/preflight/']
const RESERVED_EXACT_ROUTES = new Set([
  '/',
  '/404/',
  '/404.html',
  '/index.html',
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
  const claimedTranslations = new Map<string, string>()
  for (const post of posts) {
    const postLocale = locale ?? normalizeLocale((post.data as { lang?: string }).lang)
    if (post.data.translationKey) {
      const translationSlot = `${postLocale}::${post.data.translationKey}`
      const existingTranslator = claimedTranslations.get(translationSlot)
      if (existingTranslator && existingTranslator !== post.id) {
        throw new Error(`Translation key collision: "${post.data.translationKey}" in ${postLocale} is claimed by ${existingTranslator} and ${post.id}`)
      }
      claimedTranslations.set(translationSlot, post.id)
    }
    const rawPermalinks = [
      ...(post.data.permalink ? [post.data.permalink] : []),
      ...post.data.legacyPermalinks,
    ]
    for (const rawPermalink of rawPermalinks) {
      assertValidPermalinkPath(rawPermalink, post.id)
    }
    const paths = [resolvePostPath(post, { locale: postLocale }), ...postAliasesForLocale(post, postLocale)]
    for (const path of paths) {
      const normalized = normalizeRoutePath(path)
      if (!normalized.endsWith('/') && !isHtmlAliasFileRoute(normalized)) {
        throw new Error(`Unsupported file permalink extension: ${normalized} for ${post.id}`)
      }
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
