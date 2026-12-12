import { getCollection, type CollectionEntry } from 'astro:content'
import { activeLocales, config } from '../lib/config'
import { categorySlug, isLocale, isPublicPost, isSitemapPost, slugify } from '../lib/content'
import type { AuroraLocale } from '../lib/i18n'
import { isAboutPage, isLinksPage, pageSlug } from '../lib/localized-route'
import { archivePosts, selectHomePosts } from '../lib/posts'
import { localePath, routeManifestEntryForLocale, sitePath } from '../lib/routing'
import { collectCategories, collectTags } from '../lib/taxonomy'

export const prerender = true
const escapeXml = (value: string) =>
  value.replace(/[<>&'\"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char] || char)

export async function GET({ site }: { site?: URL }) {
  const publicPosts = (await getCollection('posts')).filter(isPublicPost)
  const allPosts = publicPosts.filter(isSitemapPost)
  const sitemapPages = (await getCollection('pages'))
    .filter(isPublicPost)
    .filter(isSitemapPost)
    .filter((entry) => !isAboutPage(entry) && !isLinksPage(entry))
  const logicalUrls = new Set<string>()

  const addPagination = (posts: CollectionEntry<'posts'>[], locale: AuroraLocale) => {
    const selection = selectHomePosts(posts, config.theme.feature)
    const pageSize = selection.mode === 'feature' ? 12 : 13
    const pageCount = Math.ceil(selection.posts.length / pageSize)
    for (let page = 2; page <= pageCount; page += 1) logicalUrls.add(localePath(`/page/${page}/`, locale))
  }
  const addArchivePagination = (posts: CollectionEntry<'posts'>[], locale: AuroraLocale) => {
    const pageCount = Math.ceil(posts.length / 12)
    for (let page = 2; page <= pageCount; page += 1) logicalUrls.add(localePath(`/archives/${page}/`, locale))
  }

  for (const locale of activeLocales()) {
    for (const baseRoute of ['/', '/about/', '/links/', '/tags/', '/categories/', '/archives/', '/search/']) {
      logicalUrls.add(localePath(baseRoute, locale))
    }
    const localePosts = archivePosts(publicPosts.filter((post) => isLocale(post, locale)))
    const localeSitemapSet = new Set(archivePosts(allPosts.filter((post) => isLocale(post, locale))).map((post) => post.id))
    addPagination(localePosts, locale)
    addArchivePagination(localePosts, locale)
    for (const post of localePosts) {
      if (localeSitemapSet.has(post.id)) {
        logicalUrls.add(routeManifestEntryForLocale(post, locale).canonicalPath)
      }
    }
    for (const tag of collectTags(localePosts)) logicalUrls.add(localePath(`/tags/${slugify(tag.name)}/`, locale))
    for (const category of collectCategories(localePosts)) logicalUrls.add(localePath(`/categories/${categorySlug(category.name)}/`, locale))
    for (const page of sitemapPages.filter((entry) => isLocale(entry, locale))) {
      logicalUrls.add(localePath(`/page/${pageSlug(page)}/`, locale))
    }
  }

  const origin = site?.toString() || config.site.url || 'https://example.com/'
  const body = [...logicalUrls]
    .map((logicalPath) => `<url><loc>${escapeXml(new URL(sitePath(logicalPath), origin).toString())}</loc></url>`)
    .join('')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
