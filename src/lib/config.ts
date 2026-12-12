import { messagesFor, type AuroraLocale } from './i18n.ts'
import {
  localizedSitePath,
  logicalAssetPath,
  resolveInternalHref,
  resolvePostCover,
  resolveRuntimeAsset,
} from './routing.ts'
import { loadAuroraConfig, type AuroraConfig } from './config-loader.ts'
import { demoProfile } from './showcase.ts'

export type { AuroraConfig } from './config-loader.ts'

/** Parsed once per build process; Astro components only consume normalized values. */
const loadedConfig = loadAuroraConfig()
const isDemoBuild = process.env.ASTRO_DEMO_BUILD === 'true'
export const config: AuroraConfig = isDemoBuild
  ? Object.freeze({
      ...loadedConfig,
      site: Object.freeze({
        ...loadedConfig.site,
        title: 'Aurora 3.0',
        subtitle: 'AURORA 3.0',
        author: demoProfile.en.name,
        description: 'A static-first Aurora theme showcase.',
        avatar: demoProfile.en.avatar,
      }),
      menu: Object.freeze({ ...loadedConfig.menu, links: true }),
      comments: Object.freeze({
        ...loadedConfig.comments,
        provider: 'none',
        enabled: false,
        recentComments: Object.freeze({ ...loadedConfig.comments.recentComments, enabled: false }),
      }),
    }) as AuroraConfig
  : loadedConfig

export interface ResolvedMenuChild {
  label: string
  href: string
  external: boolean
}

export interface ResolvedMenuItem {
  label: string
  href: string
  external: boolean
  children: ResolvedMenuChild[]
}

const routeKeys = ['home', 'tags', 'categories', 'archives', 'about', 'links', 'moments'] as const
const paths = {
  home: '/', tags: '/tags/', categories: '/categories/', archives: '/archives/', about: '/about/', links: '/links/', moments: '/moments/',
} as const

export function resolveLocalizedLabel(
  label: string | { readonly en: string; readonly 'zh-CN'?: string; readonly 'zh-TW'?: string },
  locale: AuroraLocale,
): string {
  if (typeof label === 'string') return label
  return label[locale] || (locale === 'zh-TW' ? label['zh-CN'] : undefined) || label.en
}

function resolveNavHref(href: string, locale: AuroraLocale, explicitExternal?: boolean): { href: string; external: boolean } {
  if (!href) return { href: '', external: false }
  const isExternal = explicitExternal ?? /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)
  if (isExternal) return { href, external: true }
  return { href: resolveInternalHref(href, locale), external: false }
}

export function menuFor(locale: AuroraLocale): ResolvedMenuItem[] {
  const labels = messagesFor(locale)
  const builtins: ResolvedMenuItem[] = routeKeys.flatMap((key) => config.menu[key]
    ? [{ label: labels[key], href: localizedSitePath(paths[key], locale), external: false, children: [] }]
    : [])
  const custom: ResolvedMenuItem[] = config.menu.custom.map((item) => {
    const resolved = resolveNavHref(item.href, locale, item.external)
    const children: ResolvedMenuChild[] = item.children.map((child) => {
      const childResolved = resolveNavHref(child.href, locale, child.external)
      return {
        label: resolveLocalizedLabel(child.label, locale),
        href: childResolved.href,
        external: childResolved.external,
      }
    })
    return {
      label: resolveLocalizedLabel(item.label, locale),
      href: resolved.href,
      external: resolved.external,
      children,
    }
  })
  return [...builtins, ...custom]
}

export function footerLinksFor(locale: AuroraLocale) {
  return config.footerLinks.map((column) => ({
    title: resolveLocalizedLabel(column.title, locale),
    links: column.links.map((item) => {
      const resolved = resolveNavHref(item.href, locale, item.external)
      return {
        label: resolveLocalizedLabel(item.label, locale),
        href: resolved.href,
        external: resolved.external,
      }
    }),
  }))
}

export function activeLocales(): AuroraLocale[] {
  if (!config.site.multiLanguage) return ['en']
  return [...config.i18n.locales]
}

export function nonDefaultLocales(): Exclude<AuroraLocale, 'en'>[] {
  if (!config.site.multiLanguage) return []
  return config.i18n.locales.filter((item): item is Exclude<AuroraLocale, 'en'> => item !== 'en')
}

export function profileShapeClass(): string {
  return config.theme.profileShape === 'diamond' ? 'diamond-avatar' : `profile-shape-${config.theme.profileShape}`
}

export function siteAsset(value: string | undefined, fallback = '/favicon.svg'): string {
  return resolveRuntimeAsset(value, {
    fallback,
    cdnMode: config.siteMeta.cdn,
    siteOrigin: config.site.url,
  })
}

export function optionalSiteAsset(value: string | undefined): string {
  return resolveRuntimeAsset(value, {
    fallback: '',
    cdnMode: config.siteMeta.cdn,
    siteOrigin: config.site.url,
  })
}

export function sitePostCover(cover: string | undefined): string {
  return resolvePostCover(cover, {
    cdnMode: config.siteMeta.cdn,
    siteOrigin: config.site.url,
  })
}

export function siteAuthorAvatar(authorAvatar?: string): string {
  return optionalSiteAsset(authorAvatar)
    || optionalSiteAsset(config.site.avatar)
    || optionalSiteAsset(config.site.logo)
    || logicalAssetPath('/favicon.svg')
}

export function sitePostSeoImage(
  cover: string | undefined,
  autoOgLogicalPath?: string,
  defaultLogicalCover?: string,
): string | undefined {
  const permittedCover = optionalSiteAsset(cover)
  if (permittedCover) return permittedCover
  if (autoOgLogicalPath) return logicalAssetPath(autoOgLogicalPath)
  if (defaultLogicalCover) return logicalAssetPath(defaultLogicalCover)
  return undefined
}

// Compile-time check (P2-04): DeepReadonly preserves 3-tuple arity on theme.gradient.
const _gradientTupleCheck: readonly [string, string, string] = config.theme.gradient
void _gradientTupleCheck
