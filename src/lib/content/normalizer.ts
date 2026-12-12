import { legacyUid } from '../legacy-identity.ts'
import { defaultLocale, normalizeLocale } from '../i18n.ts'
import { assertValidPermalinkPath } from '../permalink-utils.ts'
import { KNOWN_FIELDS, type AuthorData, type NormalizedPostData, type PageNavbarItem } from './types.ts'
import { asBoolean, asStringList, slugify } from './primitives.ts'

const DEFAULT_AUTHOR_NAME = 'Aurora'
const DEFAULT_AUTHOR_SLUG = 'blog-author'

function normalizeAuthor(value: unknown): AuthorData {
  const fallback: AuthorData = {
    name: DEFAULT_AUTHOR_NAME,
    slug: DEFAULT_AUTHOR_SLUG,
    avatar: '',
    link: '/',
    description: '',
    socials: {},
  }
  if (typeof value === 'string' && value.trim()) {
    return { ...fallback, name: value.trim(), slug: slugify(value) || fallback.slug }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback
  const author = value as Record<string, unknown>
  const name = String(author.name ?? fallback.name).trim() || fallback.name
  return {
    name,
    slug: String((author.slug ?? slugify(name)) || fallback.slug),
    avatar: String(author.avatar ?? fallback.avatar),
    link: String(author.link ?? fallback.link),
    description: String(author.description ?? fallback.description),
    socials: author.socials && typeof author.socials === 'object' && !Array.isArray(author.socials)
      ? (author.socials as Record<string, string | Record<string, string>>) : {},
  }
}

function normalizeNavbar(value: unknown): PageNavbarItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const item = entry as Record<string, unknown>
    const label = String(item.label ?? item.name ?? item.title ?? '').trim()
    const href = String(item.href ?? item.path ?? item.url ?? item.link ?? '').trim()
    return label && href ? [{ label, href }] : []
  })
}

export function resolveAuthorName(author: AuthorData, siteAuthor: string): string {
  return author.slug === DEFAULT_AUTHOR_SLUG && author.name === DEFAULT_AUTHOR_NAME && siteAuthor
    ? siteAuthor
    : author.name
}

export function resolveAuthorAvatar(author: AuthorData, siteAvatar: string, siteLogo = '/favicon.svg'): string {
  return author.avatar || siteAvatar || siteLogo || '/favicon.svg'
}

function firstString(value: unknown): string | undefined {
  return asStringList(value)[0]
}

export function normalizeLegacyData(
  raw: Record<string, unknown>, kind: 'post' | 'page' = 'post',
): NormalizedPostData {
  // Hexo hashes the title exactly as parsed. Do not trim or normalize it here:
  // whitespace and combining-character differences are part of the legacy key.
  const title = String(raw.title ?? '')
  const explicitUid = firstString(raw.legacyUid) ?? firstString(raw.uid)
  const uid = explicitUid || legacyUid(title, kind)
  const permalink = firstString(raw.permalink)
  if (permalink) assertValidPermalinkPath(permalink, title || kind)
  const rawMode = firstString(raw.permalinkMode)
  const permalinkMode: NormalizedPostData['permalinkMode'] = permalink || rawMode === 'explicit'
    ? 'explicit' : rawMode === 'uid' ? 'uid' : 'slug'
  const aliases = [
    ...asStringList(raw.legacyPermalink), ...asStringList(raw.legacyPermalinks), ...asStringList(raw.aliases),
  ]
  for (const alias of aliases) assertValidPermalinkPath(alias, title || kind)
  const extras = Object.fromEntries(Object.entries(raw).filter(([key]) => !KNOWN_FIELDS.has(key)))
  return {
    title,
    date: raw.date instanceof Date ? raw.date : new Date(String(raw.date)),
    updated: raw.updated == null ? undefined : new Date(String(raw.updated)),
    tags: asStringList(raw.tags), categories: asStringList(raw.categories), cover: firstString(raw.cover),
    description: firstString(raw.description), excerpt: firstString(raw.excerpt) ?? firstString(raw.abstracts),
    keywords: asStringList(raw.keywords), author: normalizeAuthor(raw.author),
    feature: asBoolean(raw.feature, false), pinned: asBoolean(raw.pinned ?? raw.sticky, false),
    slug: firstString(raw.slug), permalink, permalinkMode, uid, legacyUid: uid, legacyPermalinks: aliases,
    photos: asStringList(raw.photos),
    navbar: normalizeNavbar(raw.navbar),
    series: firstString(raw.series),
    seriesOrder: typeof (raw.seriesOrder ?? raw.series_order) === 'number'
      ? Number(raw.seriesOrder ?? raw.series_order)
      : undefined,
    outdatedNotice: raw.outdatedNotice !== undefined || raw.outdated_notice !== undefined
      ? asBoolean(raw.outdatedNotice ?? raw.outdated_notice, true)
      : undefined,
    toc: typeof raw.toc === 'string' || typeof raw.toc === 'boolean' ? raw.toc : false,
    comments: asBoolean(raw.comment ?? raw.comments, true), commentId: firstString(raw.commentId),
    commentPath: firstString(raw.commentPath), lang: normalizeLocale(firstString(raw.lang) || defaultLocale),
    translationKey: firstString(raw.translationKey),
    hidden: asBoolean(raw.hidden, false), published: asBoolean(raw.published, true),
    draft: asBoolean(raw.draft, false), rawHtml: asBoolean(raw.rawHtml ?? raw.allowHtml, true),
    demo: asBoolean(raw.demo, false), rss: asBoolean(raw.rss, true), sitemap: asBoolean(raw.sitemap, true),
    preview: typeof raw.preview === 'number' ? raw.preview : undefined, extras,
  }
}
