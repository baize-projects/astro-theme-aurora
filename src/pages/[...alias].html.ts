import { getCollection } from 'astro:content'
import { activeLocales, config } from '../lib/config'
import { isLocale, isPublicPost } from '../lib/content'
import type { AuroraLocale } from '../lib/i18n'
import { assertNoRouteCollisions, postAliasesForLocale, postPath } from '../lib/routing'

export const prerender = true

export async function getStaticPaths() {
  const allPosts = await getCollection('posts', isPublicPost)
  const locales = activeLocales()
  const routes = new Map<string, { post: (typeof allPosts)[number]; locale: AuroraLocale }>()

  for (const locale of locales) {
    const entries = allPosts.filter((post) => isLocale(post, locale))
    assertNoRouteCollisions(entries, locale)
    for (const post of entries) {
      for (const alias of postAliasesForLocale(post, locale)) {
        if (!alias.endsWith('.html') || alias.endsWith('/index.html') || alias === '/index.html') continue
        const param = alias.replace(/^\//, '').replace(/\.html$/i, '')
        if (!param) continue
        routes.set(param, { post, locale })
      }
    }
  }

  return [...routes.entries()].map(([alias, value]) => ({
    params: { alias },
    props: value,
  }))
}

export function GET({
  props,
  site,
}: {
  props: { post: Awaited<ReturnType<typeof getCollection<'posts'>>>[number]; locale: AuroraLocale }
  site?: URL
}) {
  const { post, locale } = props
  const origin = site || new URL(config.site.url)
  const destination = new URL(postPath(post, { locale }), origin).toString()
  const escape = (value: string) =>
    value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char)
  const movedText = locale === 'zh-TW' ? '文章已移動。' : locale === 'zh-CN' ? '文章已移动。' : 'This article moved.'
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${escape(destination)}"><link rel="canonical" href="${escape(destination)}"><title>Moved · ${escape(post.data.title)}</title></head><body><p>${movedText} <a href="${escape(destination)}">${escape(post.data.title)}</a></p></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
