import { categorySlug, slugify } from '../content.ts'
import { defaultLocale } from '../i18n.ts'
import { localizedSitePath } from './paths.ts'

export function tagPath(name: string, locale = defaultLocale): string {
  return localizedSitePath(`/tags/${slugify(name)}/`, locale)
}

export function categoryPath(name: string, locale = defaultLocale): string {
  return localizedSitePath(`/categories/${categorySlug(name)}/`, locale)
}

export function authorPath(slugOrName: string, locale = defaultLocale): string {
  return localizedSitePath(`/authors/${slugify(slugOrName)}/`, locale)
}

export function pagePath(page: number, locale = defaultLocale): string {
  return localizedSitePath(page <= 1 ? '/' : `/page/${page}/`, locale)
}

export function customPagePath(slug: string, locale = defaultLocale): string {
  return localizedSitePath(`/page/${slug}/`, locale)
}

export function archivePath(page = 1, locale = defaultLocale): string {
  return localizedSitePath(page <= 1 ? '/archives/' : `/archives/${page}/`, locale)
}
