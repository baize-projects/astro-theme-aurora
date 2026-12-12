import { getCollection } from 'astro:content'
import { nonDefaultLocales } from '../../../lib/config'
import { isLocale, isPublicPost } from '../../../lib/content'
import { localeSegments, type AuroraLocale } from '../../../lib/i18n'
import { assertNoRouteCollisions, postAliasesForLocale, postPath } from '../../../lib/routing'

export const prerender = true

export async function getStaticPaths() {
  const allPosts = await getCollection('posts', isPublicPost)
  return nonDefaultLocales().flatMap((locale) => {
    const segment = localeSegments[locale]
    const prefix = `/${segment}/post/`
    const entries = allPosts.filter((post) => isLocale(post, locale))
    assertNoRouteCollisions(entries, locale)
    const paths = new Map<string, typeof entries[number]>()
    for (const post of entries) {
      for (const alias of postAliasesForLocale(post, locale).filter((value) => value.startsWith(prefix) && value.endsWith('.html'))) {
        paths.set(alias, post)
      }
    }
    return [...paths.entries()].map(([alias, post]) => ({
      params: { locale: segment, slug: alias.slice(prefix.length).replace(/\.html$/, '') },
      props: { post, locale },
    }))
  })
}

export function GET({
  props,
  site,
}: {
  props: { post: Awaited<ReturnType<typeof getCollection<'posts'>>>[number]; locale: AuroraLocale }
  site?: URL
}) {
  const { post, locale } = props
  const destination = new URL(postPath(post, { locale }), site || 'https://example.com/')
  const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char)
  const movedText = locale === 'zh-TW' ? '文章已移動。' : '文章已移动。'
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${escape(destination.toString())}"><link rel="canonical" href="${escape(destination.toString())}"><title>Moved · ${escape(post.data.title)}</title></head><body><p>${movedText} <a href="${escape(destination.toString())}">${escape(post.data.title)}</a></p></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
