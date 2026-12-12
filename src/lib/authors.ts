import type { CollectionEntry } from 'astro:content'
import { isAllowedCnResourceUrl } from './cn-policy.ts'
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

const postWordMemo = new WeakMap<object, number>()

export function cachedPostWordCount(post: CollectionEntry<'posts'>): number {
  const cached = postWordMemo.get(post)
  if (cached !== undefined) return cached
  const computed = countWords(post.body || '')
  postWordMemo.set(post, computed)
  return computed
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

interface AuthorDescriptor {
  name: string
  slug: string
  avatar: string
  description: string
  href: string
  externalHref: boolean
  socials: ResolvedSocialLink[]
}

function describeAuthor(author: AuthorData, locale: AuroraLocale): AuthorDescriptor {
  const matched = findConfiguredAuthor(author)
  const isDefaultFallback = !matched && author.slug === 'blog-author' && author.name === 'Aurora'
  const name = matched?.entry.name || (isDefaultFallback ? config.site.author : (author.name || config.site.author))
  const slug = slugify(matched?.entry.slug || (!isDefaultFallback ? author.slug : '') || matched?.key || name) || 'blog-author'
  const avatarCandidates = [matched?.entry.avatar, author.avatar, config.site.avatar, config.site.logo]
  const permittedAvatar = avatarCandidates.find((candidate) => {
    const trimmed = candidate?.trim()
    if (!trimmed) return false
    return config.siteMeta.cdn !== 'cn' || isAllowedCnResourceUrl(trimmed, config.site.url)
  })
  const avatar = permittedAvatar || '/favicon.svg'
  const description = matched?.entry.description || author.description || config.site.description
  const socials = matched
    ? normalizeSocialList(author.socials, matched.entry.socials)
    : isDefaultFallback
      ? normalizeSocialList(author.socials, config.socials)
      : normalizeSocialList(author.socials, Object.keys(author.socials || {}).length > 0 ? [] : config.socials)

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
  }
}

function buildAuthorProfile(
  descriptor: AuthorDescriptor,
  authorPosts: CollectionEntry<'posts'>[],
): ResolvedAuthorProfile {
  const words = authorPosts.reduce((sum, post) => sum + cachedPostWordCount(post), 0)
  const categoriesCount = authorPosts.length > 0 ? collectCategories(authorPosts).length : 0
  const tagsCount = authorPosts.length > 0 ? collectTags(authorPosts).length : 0
  return {
    ...descriptor,
    posts: authorPosts,
    words,
    categoriesCount,
    tagsCount,
  }
}

const authorsListMemo = new WeakMap<CollectionEntry<'posts'>[], Map<AuroraLocale, ResolvedAuthorProfile[]>>()

export function collectAuthors(
  allLocalePosts: CollectionEntry<'posts'>[],
  locale: AuroraLocale,
): ResolvedAuthorProfile[] {
  let byLocale = authorsListMemo.get(allLocalePosts)
  if (!byLocale) {
    byLocale = new Map<AuroraLocale, ResolvedAuthorProfile[]>()
    authorsListMemo.set(allLocalePosts, byLocale)
  }
  const existing = byLocale.get(locale)
  if (existing) return existing

  const descriptors = new Map<string, AuthorDescriptor>()
  const groupedPosts = new Map<string, CollectionEntry<'posts'>[]>()

  for (const post of allLocalePosts) {
    const desc = describeAuthor(post.data.author, locale)
    if (!descriptors.has(desc.slug)) descriptors.set(desc.slug, desc)
    const bucket = groupedPosts.get(desc.slug)
    if (bucket) bucket.push(post)
    else groupedPosts.set(desc.slug, [post])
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
    const desc = describeAuthor(synthetic, locale)
    if (!descriptors.has(desc.slug)) descriptors.set(desc.slug, desc)
    if (!groupedPosts.has(desc.slug)) groupedPosts.set(desc.slug, [])
  }

  const profiles = [...descriptors.entries()].map(([slug, desc]) =>
    buildAuthorProfile(desc, groupedPosts.get(slug) || []),
  )
  byLocale.set(locale, profiles)
  return profiles
}

export function resolvePostAuthor(
  author: AuthorData,
  allLocalePosts: CollectionEntry<'posts'>[],
  locale: AuroraLocale,
): ResolvedAuthorProfile {
  const desc = describeAuthor(author, locale)
  const collected = collectAuthors(allLocalePosts, locale)
  const found = collected.find((item) => item.slug === desc.slug)
  if (found) {
    // Preserve per-post custom social overrides if any were set on this post's frontmatter
    if (desc.socials.length > 0 && found.socials.length === 0) {
      return { ...found, socials: desc.socials }
    }
    return found
  }
  return buildAuthorProfile(desc, [])
}
