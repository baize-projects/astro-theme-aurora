import { getCollection } from 'astro:content'
import { activeLocales, config } from '../lib/config'
import { isFeedPost, isLocale, resolveAuthorName, sanitizeMarkdownForShare } from '../lib/content'
import { archivePosts } from '../lib/posts'
import { routeManifestEntryForLocale, sitePath } from '../lib/routing'

export const prerender = true

export async function GET({ site }: { site?: URL }) {
  const origin = site || new URL(config.site.url)
  const toAbs = (path: string) => new URL(sitePath(path), origin).toString()

  const sections: string[] = [
    `# ${config.site.title} — Full Content Corpus`,
    '',
    `> ${config.site.description || config.site.subtitle || 'Static-first multilingual blog powered by Aurora 3.'}`,
  ]

  if (config.seo.llmsTxt) {
    const allFeedPosts = (await getCollection('posts')).filter(isFeedPost)
    for (const locale of activeLocales()) {
      const posts = archivePosts(allFeedPosts.filter((post) => isLocale(post, locale)))
      for (const post of posts) {
        const entry = routeManifestEntryForLocale(post, locale)
        const author = resolveAuthorName(post.data.author, config.site.author)
        sections.push(
          '',
          '---',
          '',
          `## ${post.data.title}`,
          '',
          `- URL: ${toAbs(entry.canonicalPath)}`,
          `- Locale: ${locale}`,
          `- Author: ${author}`,
          `- Date: ${post.data.date.toISOString().slice(0, 10)}`,
          ...(post.data.tags.length > 0 ? [`- Tags: ${post.data.tags.join(', ')}`] : []),
          '',
          sanitizeMarkdownForShare(post.body || ''),
        )
      }
    }
  }

  return new Response(`${sections.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
