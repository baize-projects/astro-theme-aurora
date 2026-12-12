import rss from '@astrojs/rss'
import { getCollection } from 'astro:content'
import { config, nonDefaultLocales } from '../../lib/config'
import { excerptFromBody, isFeedPost, isLocale, resolveAuthorName } from '../../lib/content'
import { localeLabels, localeSegments, type AuroraLocale } from '../../lib/i18n'
import { archivePosts } from '../../lib/posts'
import { routeManifestEntryForLocale, sitePath } from '../../lib/routing'

export const prerender = true

export function getStaticPaths() {
  return nonDefaultLocales().map((locale) => ({
    params: { locale: localeSegments[locale] },
    props: { locale },
  }))
}

function uniqueFeedPosts<T extends { id: string; data: { translationKey?: string } }>(posts: T[]): T[] {
  const seen = new Set<string>()
  return posts.filter((post) => {
    const key = post.data.translationKey ? `translation:${post.data.translationKey}` : `entry:${post.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export async function GET({ site, props }: { site?: URL; props: { locale: AuroraLocale } }) {
  const locale = props.locale || 'zh-CN'
  const segment = localeSegments[locale]
  const posts = uniqueFeedPosts(archivePosts((await getCollection('posts'))
    .filter(isFeedPost)
    .filter((post) => isLocale(post, locale))))
  const origin = site || new URL(config.site.url)
  return rss({
    title: `${config.site.title} · ${localeLabels[locale]}`,
    description: config.site.description,
    site: new URL(sitePath(`/${segment}/`), origin),
    customData: `<language>${locale}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: excerptFromBody(post.data.description || post.body || '', post.data.preview || 240),
      pubDate: post.data.date,
      link: new URL(sitePath(routeManifestEntryForLocale(post, locale).canonicalPath), origin).toString(),
      categories: post.data.categories,
      author: resolveAuthorName(post.data.author, config.site.author),
    })),
  })
}
