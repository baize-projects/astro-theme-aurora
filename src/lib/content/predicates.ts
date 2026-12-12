import { normalizeLocale, type AuroraLocale } from '../i18n.ts'
import type { NormalizedPostData } from './types.ts'

export function isPublicPost(post: { data: Pick<NormalizedPostData, 'hidden' | 'published' | 'draft' | 'demo'> }): boolean {
  const demoBuild = process.env.ASTRO_DEMO_BUILD === 'true'
  const demo = post.data.demo
  // Demo content is an explicit fixture set. Keeping it out of ordinary
  // builds prevents a theme consumer from publishing Aurora's showcase data
  // or its deterministic profile/statistics by accident.
  return post.data.published && !post.data.hidden && !post.data.draft && (demoBuild ? demo : !demo)
}

export function isFeedPost<T extends { data: Pick<NormalizedPostData, 'hidden' | 'published' | 'draft' | 'demo' | 'rss'> }>(post: T): boolean {
  return isPublicPost(post) && post.data.rss
}

export function isSitemapPost<T extends { data: Pick<NormalizedPostData, 'hidden' | 'published' | 'draft' | 'demo' | 'sitemap'> }>(post: T): boolean {
  return isPublicPost(post) && post.data.sitemap
}

export function isLocale<T extends { data: { lang: string } }>(post: T, locale: AuroraLocale): boolean {
  return normalizeLocale(post.data.lang) === locale
}

export function translationFor<T extends { data: { lang: string; translationKey?: string } }>(
  entries: T[], post: T, locale: AuroraLocale,
): T | undefined {
  if (!post.data.translationKey) return undefined
  return entries.find((entry) => entry !== post
    && entry.data.translationKey === post.data.translationKey && isLocale(entry, locale))
}
