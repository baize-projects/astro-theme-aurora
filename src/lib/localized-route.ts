import type { CollectionEntry } from 'astro:content'
import { collectAuthors, type ResolvedAuthorProfile } from './authors.ts'
import { config } from './config.ts'
import { isLocale, isPublicPost, resolveAuthorName, translationFor } from './content.ts'
import { type AuroraLocale } from './i18n.ts'
import {
  buildAuthorLocaleLinks,
  buildCategoryLocaleLinks,
  buildCustomPageLocaleLinks,
  buildPostLocaleLinks,
  buildStaticLocaleLinks,
  buildTagLocaleLinks,
} from './locale-links.ts'
import { ogCardPathForPost } from './og-card.ts'
import { excerptFor, previousNext, selectHomePosts } from './posts.ts'
import {
  assertNoRouteCollisions,
  entryRelativeSlug,
  isHtmlAliasFileRoute,
  localePath,
  logicalAssetPath,
  normalizeRoutePath,
  normalizeSlugPath,
  postAliasesForLocale,
  publicAssetPath,
  resolvePostPath,
  routeManifestEntryForLocale,
  sitePath,
  stripLocalePath,
  type RouteManifestEntry,
} from './routing.ts'
import { collectCategories, collectTags, type TaxonomyItem } from './taxonomy.ts'

export type Post = CollectionEntry<'posts'>
export type Page = CollectionEntry<'pages'>

export function pageSlug(page: Page): string {
  return normalizeSlugPath(page.data.slug || entryRelativeSlug(page.id))
}

export function isAboutPage(page: Page): boolean {
  return pageSlug(page) === 'about' || page.data.translationKey === 'about'
}

export function isLinksPage(page: Page): boolean {
  return pageSlug(page) === 'links' || page.data.translationKey === 'links'
}

export function findAboutPage(pages: Page[], locale: AuroraLocale): Page | undefined {
  return pages.find((page) => isPublicPost(page) && isLocale(page, locale) && isAboutPage(page))
}

export function findLinksPage(pages: Page[], locale: AuroraLocale): Page | undefined {
  return pages.find((page) => isPublicPost(page) && isLocale(page, locale) && isLinksPage(page))
}

export function findPageCounterpart(allPages: Page[], page: Page, targetLocale: AuroraLocale): Page | undefined {
  const byKey = translationFor(allPages.filter(isPublicPost), page, targetLocale)
  if (byKey) return byKey
  const slug = pageSlug(page)
  return allPages.find((candidate) =>
    candidate !== page
    && isPublicPost(candidate)
    && isLocale(candidate, targetLocale)
    && pageSlug(candidate) === slug,
  )
}

export function collectLocalizedStaticPaths(allPosts: Post[], allPages: Page[], locale: AuroraLocale = 'zh-CN'): string[] {
  const posts = allPosts.filter(isPublicPost).filter((post) => isLocale(post, locale))
  assertNoRouteCollisions(posts, locale)
  const pages = allPages.filter(isPublicPost).filter((page) => isLocale(page, locale))
  const paths = new Set<string>(['search', 'tags', 'categories', 'about', 'links', 'moments'])
  for (const tag of collectTags(posts)) paths.add(`tags/${tag.slug}`)
  for (const category of collectCategories(posts)) paths.add(`categories/${category.slug}`)
  for (const author of collectAuthors(posts, locale)) paths.add(`authors/${author.slug}`)
  for (const page of pages.filter((entry) => !isAboutPage(entry) && !isLinksPage(entry))) paths.add(`page/${pageSlug(page)}`)
  for (const post of posts) {
    const candidates = [resolvePostPath(post, { locale }), ...postAliasesForLocale(post, locale)]
    for (const candidate of candidates.filter((path) => !isHtmlAliasFileRoute(path))) {
      const stripped = stripLocalePath(candidate).replace(/^\//, '').replace(/\/$/, '')
      if (stripped) paths.add(stripped)
    }
  }
  return [...paths]
}

export interface ResolvedLocalizedRoute {
  path: string
  defaultCurrentPath: string
  posts: Post[]
  tags: TaxonomyItem[]
  categories: TaxonomyItem[]
  authors: ResolvedAuthorProfile[]
  tag?: TaxonomyItem
  category?: TaxonomyItem
  authorProfile?: ResolvedAuthorProfile
  isSearch: boolean
  isTags: boolean
  isCategories: boolean
  isAbout: boolean
  isLinks: boolean
  isMoments: boolean
  isNotFound: boolean
  aboutPage?: Page
  linksPage?: Page
  pageEntry?: Page
  post?: Post
  isAlias: boolean
  manifest?: RouteManifestEntry
  description?: string
  jsonLd?: Record<string, unknown>
  localeLinks: Partial<Record<AuroraLocale, string>>
  alternateLocaleLinks: Partial<Record<AuroraLocale, string>>
  navigation: { previous?: Post; next?: Post }
}

export function resolveLocalizedRoute(
  rawParamPath: string | undefined,
  allPosts: Post[],
  allPages: Page[],
  siteOrigin: URL | undefined,
  locale: AuroraLocale = 'zh-CN',
): ResolvedLocalizedRoute {
  const path = normalizeRoutePath(`/${rawParamPath || ''}`)
  const allPublicPosts = allPosts.filter(isPublicPost)
  const posts = allPublicPosts.filter((entry) => isLocale(entry, locale))
  assertNoRouteCollisions(posts, locale)
  const publicPages = allPages.filter(isPublicPost)
  const pages = publicPages.filter((entry) => isLocale(entry, locale))
  const tags = collectTags(posts)
  const categories = collectCategories(posts)
  const authors = collectAuthors(posts, locale)

  const tag = path.startsWith('/tags/') && path !== '/tags/' ? tags.find((item) => `/tags/${item.slug}/` === path) : undefined
  const category = path.startsWith('/categories/') && path !== '/categories/' ? categories.find((item) => `/categories/${item.slug}/` === path) : undefined
  const authorProfile = path.startsWith('/authors/') && path !== '/authors/' ? authors.find((item) => `/authors/${item.slug}/` === path) : undefined
  const isSearch = path === '/search/'
  const isTags = path === '/tags/'
  const isCategories = path === '/categories/'
  const isAbout = path === '/about/'
  const isLinks = path === '/links/'
  const isMoments = path === '/moments/'
  const isNotFound = path === '/404/'
  const aboutPage = isAbout ? findAboutPage(publicPages, locale) : undefined
  const linksPage = isLinks ? findLinksPage(publicPages, locale) : undefined
  const pageEntry = path.startsWith('/page/')
    ? pages.find((entry) => !isAboutPage(entry) && !isLinksPage(entry) && `/page/${pageSlug(entry)}/` === path)
    : undefined

  const routeMap = new Map<string, { post: Post; isAlias: boolean }>()
  for (const entry of posts) {
    const canonical = normalizeRoutePath(resolvePostPath(entry, { locale }))
    for (const candidate of [canonical, ...postAliasesForLocale(entry, locale)]) {
      if (!isHtmlAliasFileRoute(candidate)) {
        routeMap.set(stripLocalePath(candidate), {
          post: entry,
          isAlias: normalizeRoutePath(candidate) !== canonical,
        })
      }
    }
  }

  const matchedPost = routeMap.get(path)
  const post = matchedPost?.post
  const isAlias = matchedPost?.isAlias ?? false
  const manifest = post ? routeManifestEntryForLocale(post, locale) : undefined
  const description = post ? post.data.description || excerptFor(post) : undefined
  const authorName = post ? resolveAuthorName(post.data.author, config.site.author) : undefined
  const postImage = post
    ? (post.data.cover ? publicAssetPath(post.data.cover) : (config.seo.autoOgImage ? logicalAssetPath(ogCardPathForPost(post, locale)) : undefined))
    : undefined
  const jsonLd = post && manifest ? {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.data.title,
    description,
    url: new URL(sitePath(manifest.canonicalPath), siteOrigin || config.site.url).toString(),
    datePublished: post.data.date.toISOString(),
    ...(post.data.updated ? { dateModified: post.data.updated.toISOString() } : {}),
    author: { '@type': 'Person', name: authorName },
    ...(postImage ? { image: publicAssetPath(postImage) } : {}),
  } : undefined

  const defaultCurrentPath = localePath(path, locale)
  let resolvedLinks = buildStaticLocaleLinks(path, false)
  if (post) {
    resolvedLinks = buildPostLocaleLinks(allPublicPosts, post, locale)
  } else if (tag) {
    resolvedLinks = buildTagLocaleLinks(allPublicPosts, tag.slug, locale)
  } else if (category) {
    resolvedLinks = buildCategoryLocaleLinks(allPublicPosts, category.slug, locale)
  } else if (authorProfile) {
    resolvedLinks = buildAuthorLocaleLinks(allPublicPosts, authorProfile.slug, locale)
  } else if (pageEntry) {
    resolvedLinks = buildCustomPageLocaleLinks(publicPages, pageEntry, locale)
  } else if (isSearch || isTags || isCategories || isAbout || isLinks || isMoments) {
    resolvedLinks = buildStaticLocaleLinks(path, true)
  } else if (isNotFound) {
    resolvedLinks = buildStaticLocaleLinks('/404/', false)
  }

  const ordered = selectHomePosts(posts, config.theme.feature).posts
  const navigation = post ? previousNext(ordered, post) : {}

  return {
    path,
    defaultCurrentPath,
    posts,
    tags,
    categories,
    authors,
    tag,
    category,
    authorProfile,
    isSearch,
    isTags,
    isCategories,
    isAbout,
    isLinks,
    isMoments,
    isNotFound,
    aboutPage,
    linksPage,
    pageEntry,
    post,
    isAlias,
    manifest,
    description,
    jsonLd,
    localeLinks: resolvedLinks.localeLinks,
    alternateLocaleLinks: resolvedLinks.alternateLocaleLinks,
    navigation,
  }
}
