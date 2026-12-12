import { getCollection } from 'astro:content'
import { activeLocales, config } from '../lib/config'
import { excerptFromBody, isFeedPost, isLocale } from '../lib/content'
import { archivePosts } from '../lib/posts'
import { localizedSitePath, logicalAssetPath, routeManifestEntryForLocale, sitePath } from '../lib/routing'

export const prerender = true

export async function GET({ site }: { site?: URL }) {
  const origin = site || new URL(config.site.url)
  const toAbs = (path: string) => new URL(sitePath(path), origin).toString()

  if (!config.seo.llmsTxt) {
    return new Response(`# ${config.site.title}\n`, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  const allFeedPosts = (await getCollection('posts')).filter(isFeedPost)
  const lines: string[] = [
    `# ${config.site.title}`,
    '',
    `> ${config.site.description || config.site.subtitle || 'Static-first multilingual blog powered by Aurora 3.'}`,
    '',
    '## Navigation',
    `- [Home](${new URL(localizedSitePath('/', 'en'), origin).toString()})`,
    `- [Archives](${new URL(localizedSitePath('/archives/', 'en'), origin).toString()})`,
    `- [Tags](${new URL(localizedSitePath('/tags/', 'en'), origin).toString()})`,
    `- [Categories](${new URL(localizedSitePath('/categories/', 'en'), origin).toString()})`,
    `- [About](${new URL(localizedSitePath('/about/', 'en'), origin).toString()})`,
    `- [Full Markdown Corpus](${new URL(logicalAssetPath('/llms-full.txt'), origin).toString()})`,
  ]

  for (const locale of activeLocales()) {
    const posts = archivePosts(allFeedPosts.filter((post) => isLocale(post, locale)))
    if (posts.length === 0) continue
    lines.push('', `## Articles (${locale})`)
    for (const post of posts) {
      const entry = routeManifestEntryForLocale(post, locale)
      const summary = excerptFromBody(post.data.description || post.body || '', 160)
      lines.push(`- [${post.data.title}](${toAbs(entry.canonicalPath)})${summary ? `: ${summary}` : ''}`)
    }
  }

  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
