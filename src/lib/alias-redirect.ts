import type { CollectionEntry } from 'astro:content'
import { activeLocales, config } from './config.ts'
import { isLocale } from './content.ts'
import type { AuroraLocale } from './i18n.ts'
import { assertNoRouteCollisions, postAliasesForLocale, postPath } from './routing.ts'

export type PostCollectionEntry = CollectionEntry<'posts'>

export function collectHtmlExtensionAliases(
  allPosts: PostCollectionEntry[],
  extension: '.html' | '.htm',
): Array<{ params: { alias: string }; props: { post: PostCollectionEntry; locale: AuroraLocale } }> {
  const locales = activeLocales()
  const routes = new Map<string, { post: PostCollectionEntry; locale: AuroraLocale }>()
  const extPattern = extension === '.html' ? /\.html$/ : /\.htm$/

  for (const locale of locales) {
    const entries = allPosts.filter((post) => isLocale(post, locale))
    assertNoRouteCollisions(entries, locale)
    for (const post of entries) {
      for (const alias of postAliasesForLocale(post, locale)) {
        if (!alias.endsWith(extension)) continue
        // Directory routes emit `.../index.html` automatically, whereas `.../index.htm` requires an explicit `.htm` file.
        if (extension === '.html' && (alias.endsWith('/index.html') || alias === '/index.html')) continue
        const param = alias.replace(/^\//, '').replace(extPattern, '')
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

export function renderHtmlAliasRedirectResponse(
  post: PostCollectionEntry,
  locale: AuroraLocale,
  site?: URL,
): Response {
  const origin = site || new URL(config.site.url)
  const destination = new URL(postPath(post, { locale }), origin).toString()
  const escape = (value: string) =>
    value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char)
  const movedText = locale === 'zh-TW' ? '文章已移動。' : locale === 'zh-CN' ? '文章已移动。' : 'This article moved.'
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${escape(destination)}"><link rel="canonical" href="${escape(destination)}"><title>Moved · ${escape(post.data.title)}</title></head><body><p>${movedText} <a href="${escape(destination)}">${escape(post.data.title)}</a></p></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
