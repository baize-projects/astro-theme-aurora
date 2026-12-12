import { getCollection } from 'astro:content'
import { activeLocales, config } from '../lib/config'
import { isFeedPost, isLocale, resolveAuthorName, sanitizeMarkdownForShare } from '../lib/content'
import { formatCivilDateIso } from '../lib/dates'
import { archivePosts } from '../lib/posts'
import { currentBaseUrl, routeManifestEntryForLocale, sitePath } from '../lib/routing'

export const prerender = true

function sanitizeHeaderField(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

export async function GET({ site }: { site?: URL }) {
  const origin = site || new URL(config.site.url)
  const baseUrl = currentBaseUrl()
  const toAbs = (path: string) => new URL(sitePath(path), origin).toString()

  const sections: string[] = [
    `# ${sanitizeHeaderField(config.site.title)} — Full Content Corpus`,
    '',
    `> ${sanitizeHeaderField(config.site.description || config.site.subtitle || 'Static-first multilingual blog powered by Aurora 3.')}`,
  ]

  if (config.seo.llmsTxt) {
    const allFeedPosts = (await getCollection('posts')).filter(isFeedPost)
    for (const locale of activeLocales()) {
      const posts = archivePosts(allFeedPosts.filter((post) => isLocale(post, locale)))
      for (const post of posts) {
        const entry = routeManifestEntryForLocale(post, locale)
        const author = sanitizeHeaderField(resolveAuthorName(post.data.author, config.site.author))
        const title = sanitizeHeaderField(post.data.title)
        const tags = post.data.tags.map(sanitizeHeaderField).filter(Boolean)
        sections.push(
          '',
          '---',
          '',
          `## ${title}`,
          '',
          `- URL: ${toAbs(entry.canonicalPath)}`,
          `- Locale: ${locale}`,
          `- Author: ${author}`,
          `- Date: ${formatCivilDateIso(post.data.date)}`,
          ...(tags.length > 0 ? [`- Tags: ${tags.join(', ')}`] : []),
          '',
          sanitizeMarkdownForShare(post.body || '', { origin, baseUrl }),
        )
      }
    }
  }

  return new Response(`${sections.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
