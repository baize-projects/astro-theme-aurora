export interface AuthorData {
  name: string
  slug: string
  avatar: string
  link: string
  description: string
  socials: Record<string, string | Record<string, string>>
}

export interface PageNavbarItem {
  label: string
  href: string
}

export interface NormalizedPostData {
  title: string
  date: Date
  updated?: Date
  tags: string[]
  categories: string[]
  cover?: string
  description?: string
  excerpt?: string
  keywords: string[]
  author: AuthorData
  feature: boolean
  pinned: boolean
  slug?: string
  permalink?: string
  permalinkMode: 'slug' | 'uid' | 'explicit'
  uid: string
  legacyUid: string
  legacyPermalinks: string[]
  photos: string[]
  navbar: PageNavbarItem[]
  series?: string
  seriesOrder?: number
  outdatedNotice?: boolean
  toc: boolean | string
  comments: boolean
  commentId?: string
  commentPath?: string
  lang: string
  translationKey?: string
  hidden: boolean
  published: boolean
  draft: boolean
  rawHtml: boolean
  demo: boolean
  rss: boolean
  sitemap: boolean
  preview?: number
  extras: Record<string, unknown>
}

export const KNOWN_FIELDS = new Set([
  'title', 'date', 'updated', 'tags', 'categories', 'cover', 'description', 'excerpt',
  'abstracts', 'preview', 'keywords', 'author', 'feature', 'sticky', 'pinned', 'slug',
  'permalink', 'permalinkMode', 'uid', 'legacyUid', 'legacyPermalink', 'legacyPermalinks',
  'aliases', 'photos', 'navbar', 'series', 'seriesOrder', 'series_order', 'outdatedNotice', 'outdated_notice',
  'toc', 'comment', 'comments', 'commentId', 'commentPath',
  'lang', 'translationKey', 'hidden', 'published', 'draft', 'rawHtml', 'allowHtml',
  'type', 'categoryMode', 'data', 'demo', 'rss', 'sitemap',
])
