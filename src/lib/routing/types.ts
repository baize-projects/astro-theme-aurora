import type { CollectionEntry } from 'astro:content'
import type { AuroraLocale } from '../i18n.ts'

export type PostEntry = CollectionEntry<'posts'>
export type RouteMode = 'slug' | 'uid' | 'explicit'

export interface RouteOptions {
  mode?: RouteMode
  base?: string
  htmlExtension?: boolean
  locale?: AuroraLocale
}

export interface RouteManifestEntry {
  id: string
  title: string
  canonicalPath: string
  canonicalUrlPath: string
  aliases: string[]
  legacyUid: string
  commentId: string
  commentPath: string
  locale: AuroraLocale
  translationKey?: string
}
