import type { CollectionEntry } from 'astro:content'
import { config } from './config.ts'
import { detectSocialIcon, type SocialIconName } from './config-schema.ts'
import { countWords, slugify, type AuthorData } from './content.ts'
import type { AuroraLocale } from './i18n.ts'
import { authorPath } from './routing.ts'
import { collectCategories, collectTags } from './taxonomy.ts'
import { safeExternalUrl } from './urls.ts'

export interface ResolvedSocialLink {
  label: string
  href: string
  icon: SocialIconName
}

export interface ResolvedAuthorProfile {
  name: string
  slug: string
  avatar: string
  description: string
  href: string
  externalHref: boolean
  socials: ResolvedSocialLink[]
  posts: CollectionEntry<'posts'>[]
  words: number
  categoriesCount: number
  tagsCount: number
}

function normalizeSocialList(
  postSocials: AuthorData['socials'],
  configuredSocials: readonly { readonly label: string; readonly href: string; readonly icon: SocialIconName }[],
): ResolvedSocialLink[] {
  if (configuredSocials.length > 0) {
    return configuredSocials.flatMap((item) => {
      const href = safeExternalUrl(item.href)
      return href ? [{ label: item.label, href, icon: item.icon }] : []
    })
  }
  return Object.entries(postSocials || {}).flatMap(([label, value]) => {
    const rawHref = typeof value === 'string' ? value : (value?.href || value?.link || value?.url)
    const href = safeExternalUrl(rawHref)
    return href ? [{ label, href, icon: detectSocialIcon(label, href) }] : []
  })
}

function findConfiguredAuthor(author: AuthorData) {
  const entries = Object.entries(config.authors)
  if (entries.length === 0) return undefined
  const targetSlug = author.slug.toLowerCase()
  const targetName = author.name.toLowerCase()
  for (const [key, entry] of entries) {
    const keySlug = slugify(entry.slug || key || entry.name).toLowerCase()
    if (
      key.toLowerCase() === targetSlug
      || key.toLowerCase() === targetName
      || keySlug === targetSlug
      || entry.name.toLowerCase() === targetName
    ) {
      return { key, entry }
    }
  }
  return undefined
}

export function resolvePostAuthor(
  author: AuthorData,
  allLocalePosts: CollectionEntry<'posts'>[],
  locale: AuroraLocale,
): ResolvedAuthorProfile {
  const matched = findConfiguredAuthor(author)
  const isDefaultFallback = !matched && author.slug === 'blog-author' && author.name === 'Aurora'
  const name = matched?.entry.name || (isDefaultFallback ? config.site.author : (author.name || config.site.author))
  const slug = slugify(matched?.entry.slug || (!isDefaultFallback ? author.slug : '') || matched?.key || name) || 'blog-author'
  const avatar = matched?.entry.avatar || author.avatar || config.site.avatar || config.site.logo || '/favicon.svg'
  const description = matched?.entry.description || author.description || config.site.description
  const socials = matched
    ? normalizeSocialList(author.socials, matched.entry.socials)
    : isDefaultFallback
      ? normalizeSocialList(author.socials, config.socials)
      : normalizeSocialList(author.socials, Object.keys(author.socials || {}).length > 0 ? [] : config.socials)

  const authorPosts = allLocalePosts.filter((post) => {
    const postMatched = findConfiguredAuthor(post.data.author)
    const postDefault = !postMatched && post.data.author.slug === 'blog-author' && post.data.author.name === 'Aurora'
    const postName = postMatched?.entry.name || (postDefault ? config.site.author : (post.data.author.name || config.site.author))
    const postSlug = slugify(postMatched?.entry.slug || (!postDefault ? post.data.author.slug : '') || postMatched?.key || postName) || 'blog-author'
    return postSlug === slug
  })

  const scopedPosts = authorPosts.length > 0 ? authorPosts : allLocalePosts
  const words = scopedPosts.reduce((sum, post) => sum + countWords(post.body || ''), 0)
  const categoriesCount = collectCategories(scopedPosts).length
  const tagsCount = collectTags(scopedPosts).length

  const configuredLink = matched?.entry.link || (author.link && author.link !== '/' ? author.link : '')
  const externalLink = configuredLink ? safeExternalUrl(configuredLink) : undefined
  const href = externalLink || authorPath(slug, locale)

  return {
    name,
    slug,
    avatar,
    description,
    href,
    externalHref: Boolean(externalLink),
    socials,
    posts: authorPosts,
    words,
    categoriesCount,
    tagsCount,
  }
}

export function collectAuthors(
  allLocalePosts: CollectionEntry<'posts'>[],
  locale: AuroraLocale,
): ResolvedAuthorProfile[] {
  const bySlug = new Map<string, ResolvedAuthorProfile>()
  for (const post of allLocalePosts) {
    const profile = resolvePostAuthor(post.data.author, allLocalePosts, locale)
    if (!bySlug.has(profile.slug)) bySlug.set(profile.slug, profile)
  }
  for (const [key, entry] of Object.entries(config.authors)) {
    const synthetic: AuthorData = {
      name: entry.name,
      slug: entry.slug || slugify(key || entry.name) || 'author',
      avatar: entry.avatar,
      link: entry.link,
      description: entry.description,
      socials: {},
    }
    const profile = resolvePostAuthor(synthetic, allLocalePosts, locale)
    if (!bySlug.has(profile.slug)) bySlug.set(profile.slug, profile)
  }
  return [...bySlug.values()]
}
