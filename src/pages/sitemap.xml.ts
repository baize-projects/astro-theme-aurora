import { getCollection, type CollectionEntry } from 'astro:content'
import { isLocale, isPublicPost, isSitemapPost } from '../lib/content'
import { isAboutPage, isLinksPage, pageSlug } from '../lib/localized-route'
import { collectCategories, collectTags } from '../lib/taxonomy'
import { archivePosts, selectHomePosts } from '../lib/posts'
import { activeLocales, config } from '../lib/config'
import { archivePath, categoryPath, customPagePath, localePath, pagePath, routeManifestEntry, routeManifestEntryForLocale, sitePath, tagPath } from '../lib/routing'
import type { AuroraLocale } from '../lib/i18n'

export const prerender = true
const escapeXml = (value: string) => value.replace(/[<>&'\"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char] || char)

export async function GET({ site }: { site?: URL }) {
  const publicPosts = (await getCollection('posts')).filter(isPublicPost)
  const allPosts = publicPosts.filter(isSitemapPost)
  const sitemapPages = (await getCollection('pages')).filter(isPublicPost).filter(isSitemapPost).filter((entry) => !isAboutPage(entry) && !isLinksPage(entry))
  const urls = new Set<string>()
  const addPagination = (posts: CollectionEntry<'posts'>[], locale: AuroraLocale) => {
    const selection = selectHomePosts(posts, config.theme.feature)
    const pageSize = selection.mode === 'feature' ? 12 : 13
    const pageCount = Math.ceil(selection.posts.length / pageSize)
    for (let page = 2; page <= pageCount; page += 1) urls.add(pagePath(page, locale))
  }
  const addArchivePagination = (posts: CollectionEntry<'posts'>[], locale: AuroraLocale) => {
    const pageCount = Math.ceil(posts.length / 12)
    for (let page = 2; page <= pageCount; page += 1) urls.add(archivePath(page, locale))
  }

  for (const locale of activeLocales()) {
    for (const baseRoute of ['/', '/about/', '/links/', '/tags/', '/categories/', '/archives/', '/search/']) {
      urls.add(localePath(baseRoute, locale))
    }
    const localePosts = archivePosts(publicPosts.filter((post) => isLocale(post, locale)))
    const localeSitemapSet = new Set(archivePosts(allPosts.filter((post) => isLocale(post, locale))).map((post) => post.id))
    addPagination(localePosts, locale)
    addArchivePagination(localePosts, locale)
    for (const post of localePosts) {
      if (localeSitemapSet.has(post.id)) {
        urls.add(locale === 'en' ? routeManifestEntry(post).canonicalPath : routeManifestEntryForLocale(post, locale).canonicalPath)
      }
    }
    for (const tag of collectTags(localePosts)) urls.add(tagPath(tag.name, locale))
    for (const category of collectCategories(localePosts)) urls.add(categoryPath(category.name, locale))
    for (const page of sitemapPages.filter((entry) => isLocale(entry, locale))) urls.add(customPagePath(pageSlug(page), locale))
  }

  const origin = site?.toString() || 'https://example.com/'
  const body = [...urls].map((path) => `<url><loc>${escapeXml(new URL(sitePath(path), origin).toString())}</loc></url>`).join('')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
