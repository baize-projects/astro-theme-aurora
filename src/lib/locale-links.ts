import type { CollectionEntry } from 'astro:content'
import { collectAuthors } from './authors.ts'
import { activeLocales, config } from './config.ts'
import { isLocale, isPublicPost, translationFor } from './content.ts'
import type { AuroraLocale } from './i18n.ts'
import { archivePosts, selectHomePosts } from './posts.ts'
import {
  archivePath,
  authorPath,
  customPagePath,
  localizedSitePath,
  postPath,
  routeManifestEntryForLocale,
  sitePath,
} from './routing.ts'
import { collectCategories, collectTags } from './taxonomy.ts'

type Post = CollectionEntry<'posts'>
type Page = CollectionEntry<'pages'>

export interface LocaleLinkSet {
  localeLinks: Partial<Record<AuroraLocale, string>>
  alternateLocaleLinks: Partial<Record<AuroraLocale, string>>
}

function finalizeAlternates(matched: Partial<Record<AuroraLocale, string>>): Partial<Record<AuroraLocale, string>> {
  return Object.keys(matched).length > 1 ? matched : {}
}

export function buildStaticLocaleLinks(logicalPath: string, includeAlternates = true): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  for (const loc of locales) {
    localeLinks[loc] = localizedSitePath(logicalPath, loc)
  }
  return {
    localeLinks,
    alternateLocaleLinks: includeAlternates && locales.length > 1 ? { ...localeLinks } : {},
  }
}

export function buildPostLocaleLinks(allPublicPosts: Post[], post: Post, currentLocale: AuroraLocale): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    if (loc === currentLocale) {
      const selfUrl = sitePath(routeManifestEntryForLocale(post, currentLocale).canonicalPath)
      localeLinks[loc] = selfUrl
      matched[loc] = selfUrl
    } else {
      const counterpart = translationFor(allPublicPosts, post, loc)
      if (counterpart) {
        const targetUrl = postPath(counterpart, { locale: loc })
        localeLinks[loc] = targetUrl
        matched[loc] = targetUrl
      } else {
        localeLinks[loc] = localizedSitePath('/', loc)
      }
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}

function pageSlugOf(page: Page): string {
  const normalized = page.id.replace(/\\/g, '/').replace(/\.md$/i, '')
  const base = normalized.split('/').filter(Boolean).pop() || normalized
  return page.data.slug || base
}

function findCounterpartPage(allPublicPages: Page[], page: Page, targetLocale: AuroraLocale): Page | undefined {
  const byKey = translationFor(allPublicPages, page, targetLocale)
  if (byKey) return byKey
  const slug = pageSlugOf(page)
  return allPublicPages.find((candidate) =>
    candidate !== page
    && isPublicPost(candidate)
    && isLocale(candidate, targetLocale)
    && pageSlugOf(candidate) === slug,
  )
}

export function buildCustomPageLocaleLinks(allPublicPages: Page[], page: Page, currentLocale: AuroraLocale): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    if (loc === currentLocale) {
      const selfUrl = customPagePath(pageSlugOf(page), currentLocale)
      localeLinks[loc] = selfUrl
      matched[loc] = selfUrl
    } else {
      const counterpart = findCounterpartPage(allPublicPages, page, loc)
      if (counterpart) {
        const targetUrl = customPagePath(pageSlugOf(counterpart), loc)
        localeLinks[loc] = targetUrl
        matched[loc] = targetUrl
      } else {
        localeLinks[loc] = localizedSitePath('/', loc)
      }
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}

export function buildTagLocaleLinks(allPublicPosts: Post[], tagSlug: string, currentLocale: AuroraLocale): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    const locPosts = allPublicPosts.filter((entry) => isLocale(entry, loc))
    const exists = loc === currentLocale || collectTags(locPosts).some((item) => item.slug === tagSlug)
    if (exists) {
      const url = localizedSitePath(`/tags/${tagSlug}/`, loc)
      localeLinks[loc] = url
      matched[loc] = url
    } else {
      localeLinks[loc] = localizedSitePath('/tags/', loc)
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}

export function buildCategoryLocaleLinks(allPublicPosts: Post[], catSlug: string, currentLocale: AuroraLocale): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    const locPosts = allPublicPosts.filter((entry) => isLocale(entry, loc))
    const exists = loc === currentLocale || collectCategories(locPosts).some((item) => item.slug === catSlug)
    if (exists) {
      const url = localizedSitePath(`/categories/${catSlug}/`, loc)
      localeLinks[loc] = url
      matched[loc] = url
    } else {
      localeLinks[loc] = localizedSitePath('/categories/', loc)
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}

export function buildAuthorLocaleLinks(allPublicPosts: Post[], authorSlug: string, currentLocale: AuroraLocale): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    const locPosts = allPublicPosts.filter((entry) => isLocale(entry, loc))
    const exists = loc === currentLocale || collectAuthors(locPosts, loc).some((item) => item.slug === authorSlug)
    if (exists) {
      const url = authorPath(authorSlug, loc)
      localeLinks[loc] = url
      matched[loc] = url
    } else {
      localeLinks[loc] = localizedSitePath('/', loc)
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}

export function buildPaginatedHomeLocaleLinks(allPublicPosts: Post[], pageNumber: number): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    const locPosts = allPublicPosts.filter((entry) => isLocale(entry, loc))
    const selection = selectHomePosts(locPosts, config.theme.feature)
    const pageSize = selection.mode === 'feature' ? 12 : 13
    const count = Math.ceil(selection.posts.length / pageSize)
    if (pageNumber <= count) {
      const url = localizedSitePath(`/page/${pageNumber}/`, loc)
      localeLinks[loc] = url
      matched[loc] = url
    } else {
      localeLinks[loc] = localizedSitePath('/', loc)
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}

export function buildPaginatedArchiveLocaleLinks(allPublicPosts: Post[], pageNumber: number, pageSize = 12): LocaleLinkSet {
  const locales = activeLocales()
  const localeLinks: Partial<Record<AuroraLocale, string>> = {}
  const matched: Partial<Record<AuroraLocale, string>> = {}

  for (const loc of locales) {
    const locPosts = archivePosts(allPublicPosts.filter((entry) => isLocale(entry, loc)))
    const count = Math.ceil(locPosts.length / pageSize)
    if (pageNumber <= count) {
      const url = archivePath(pageNumber, loc)
      localeLinks[loc] = url
      matched[loc] = url
    } else {
      localeLinks[loc] = localizedSitePath('/archives/', loc)
    }
  }

  return {
    localeLinks,
    alternateLocaleLinks: finalizeAlternates(matched),
  }
}
