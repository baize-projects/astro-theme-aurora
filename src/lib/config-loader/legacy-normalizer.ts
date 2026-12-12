import { shikiThemes } from '../config-schema.ts'
import { isRecord, normalizeLegacyLocale, own, setIfMissing } from './helpers.ts'
import { normalizeLegacyComments, normalizeLegacyDia } from './legacy-comments-dia.ts'
import {
  normalizeAuthors,
  normalizeCopyProtection,
  normalizeFooterLinks,
  normalizeLegacyMenu,
  normalizeSocialsMap,
} from './legacy-menu-socials.ts'

export { normalizeLegacyComments, normalizeLegacyDia } from './legacy-comments-dia.ts'
export {
  normalizeAuthors,
  normalizeCopyProtection,
  normalizeFooterLinks,
  normalizeLegacyMenu,
  normalizeLocalizedText,
  normalizeSocialsMap,
} from './legacy-menu-socials.ts'

export function normalizeLegacyConfig(input: unknown, warn: (message: string) => void): unknown {
  if (!isRecord(input)) return input ?? {}
  const raw = { ...input }
  // Discard legacy credentials before any early return for malformed sections.
  // Only the presence of the old section is relevant to migration guidance.
  if (own(raw, 'gitalk')) {
    delete raw.gitalk
    warn('Legacy Aurora 2 Gitalk configuration detected and ignored. Migrate GitHub Issues to Discussions and configure giscus; see MIGRATION.md.')
  }
  // Do not coerce malformed canonical sections to empty objects during legacy normalization.
  // Preserve them so Zod can report the original field path instead of silently defaulting.
  for (const key of ['site', 'i18n', 'theme', 'menu', 'comments', 'dia', 'footer', 'seo', 'copy_protection', 'busuanzi', 'shiki', 'injects', 'article', 'sponsor', 'analytics']) {
    if (own(raw, key) && !isRecord(raw[key])) return raw
  }
  if (own(raw, 'moments') && !Array.isArray(raw.moments)) return raw
  if (own(raw, 'socials') && !Array.isArray(raw.socials) && !isRecord(raw.socials)) return raw
  if (own(raw, 'authors') && !isRecord(raw.authors)) return raw
  if (own(raw, 'footer_links') && !Array.isArray(raw.footer_links) && !isRecord(raw.footer_links)) return raw
  if (own(raw, 'links') && !Array.isArray(raw.links)) return raw
  if (isRecord(raw.theme) && own(raw.theme, 'gradient') && !isRecord(raw.theme.gradient)) return raw
  if (isRecord(raw.footer)) {
    for (const key of ['statistics', 'beian']) if (own(raw.footer, key) && !isRecord(raw.footer[key])) return raw
  }
  if (isRecord(raw.comments)) {
    for (const key of ['recent_comments', 'giscus', 'valine', 'twikoo', 'waline']) {
      if (own(raw.comments, key) && !isRecord(raw.comments[key])) return raw
    }
  }
  const site = isRecord(raw.site) ? { ...raw.site } : {}
  if (own(site, 'startedDate')) {
    setIfMissing(site, 'started_date', site.startedDate)
    delete site.startedDate
  }
  if (own(site, 'multiLanguage')) {
    setIfMissing(site, 'multi_language', site.multiLanguage)
    delete site.multiLanguage
  }
  for (const key of ['nick', 'link', 'pathSlug']) {
    if (own(site, key)) {
      delete site[key]
      warn(`Aurora 2 site.${key} has no equivalent Aurora 3 setting and was not imported.`)
    }
  }
  site.language = normalizeLegacyLocale(site.language)

  if (isRecord(raw.i18n) && Array.isArray(raw.i18n.locales)) {
    raw.i18n = {
      ...raw.i18n,
      locales: raw.i18n.locales.map((item) => normalizeLegacyLocale(item)),
    }
  }

  const theme = isRecord(raw.theme) ? { ...raw.theme } : {}
  const menu = normalizeLegacyMenu(isRecord(raw.menu) ? raw.menu : {})

  const oldSocials = raw.socials
  let socials: unknown = oldSocials
  if (isRecord(oldSocials)) {
    socials = normalizeSocialsMap(oldSocials)
    warn('Aurora 2 `socials` object was normalized to Aurora 3 social links; custom icon markup is not migrated.')
  }

  if (own(raw, 'authors')) {
    raw.authors = normalizeAuthors(raw.authors)
  }

  if (isRecord(raw.plugins)) {
    const plugins = { ...raw.plugins }
    if (isRecord(plugins.copy_protection)) {
      setIfMissing(raw, 'copy_protection', plugins.copy_protection)
      delete plugins.copy_protection
    }
    if (isRecord(plugins.busuanzi)) {
      setIfMissing(raw, 'busuanzi', plugins.busuanzi)
      delete plugins.busuanzi
    }
    delete raw.plugins
  }

  if (own(raw, 'copy_protection')) {
    raw.copy_protection = normalizeCopyProtection(raw.copy_protection)
  }

  if (isRecord(raw.busuanzi)) {
    const busuanzi = { ...raw.busuanzi }
    if (own(busuanzi, 'enable')) {
      setIfMissing(busuanzi, 'enabled', busuanzi.enable)
      delete busuanzi.enable
    }
    raw.busuanzi = busuanzi
  }

  if (own(raw, 'footer_links')) {
    raw.footer_links = normalizeFooterLinks(raw.footer_links)
  }

  if (isRecord(raw.shiki)) {
    const requestedTheme = typeof raw.shiki.theme === 'string' ? raw.shiki.theme.trim() : undefined
    const supportedThemes = new Set<string>(shikiThemes)
    if (requestedTheme && !supportedThemes.has(requestedTheme)) {
      warn(`Aurora 2 shiki.theme "${requestedTheme}" is not in the bundled Shiki theme list; falling back to github-dark.`)
      raw.shiki = { theme: 'github-dark' }
    } else {
      raw.shiki = requestedTheme ? { theme: requestedTheme } : {}
    }
  }

  if (isRecord(raw.injects)) {
    const injects = { ...raw.injects }
    if (own(injects, 'headCss')) { setIfMissing(injects, 'head_css', injects.headCss); delete injects.headCss }
    if (own(injects, 'style')) {
      setIfMissing(injects, 'head_css', Array.isArray(injects.style) ? injects.style : [injects.style])
      delete injects.style
    }
    if (own(injects, 'script')) {
      setIfMissing(injects, 'scripts', Array.isArray(injects.script) ? injects.script : [injects.script])
      delete injects.script
    }
    raw.injects = injects
  }

  const footer = isRecord(raw.footer) ? { ...raw.footer } : {}
  const siteBeian = isRecord(site.beian) ? site.beian : undefined
  const sitePoliceBeian = isRecord(site.police_beian) ? site.police_beian : undefined
  const beian = isRecord(footer.beian) ? { ...footer.beian } : {}
  if (siteBeian) {
    setIfMissing(beian, 'number', siteBeian.number)
    setIfMissing(beian, 'link', siteBeian.link)
    setIfMissing(beian, 'police_number', siteBeian.police_number ?? siteBeian.policeNumber)
    setIfMissing(beian, 'police_link', siteBeian.police_link ?? siteBeian.policeLink)
    delete site.beian
    warn('Aurora 2 `site.beian` was moved to `footer.beian`.')
  }
  if (sitePoliceBeian) {
    setIfMissing(beian, 'police_number', sitePoliceBeian.number)
    setIfMissing(beian, 'police_link', sitePoliceBeian.link)
    delete site.police_beian
    warn('Aurora 2 `site.police_beian` was moved to `footer.beian.police_number` and `footer.beian.police_link`.')
  }
  if (isRecord(raw.site_meta)) {
    const meta = { ...raw.site_meta }
    const hasLegacyMetadata = ['description', 'favicon', 'author', 'keywords'].some((key) => own(meta, key))
    setIfMissing(site, 'description', meta.description)
    if (typeof meta.favicon === 'string' && meta.favicon.trim()) setIfMissing(site, 'logo', meta.favicon)
    if (typeof meta.author === 'string' && meta.author.trim()) setIfMissing(site, 'author', meta.author)
    if (typeof meta.keywords === 'string' && meta.keywords.trim()) {
      const seo = isRecord(raw.seo) ? { ...raw.seo } : {}
      setIfMissing(seo, 'keywords', meta.keywords.split(',').map((keyword) => keyword.trim()).filter(Boolean))
      raw.seo = seo
    }
    for (const key of ['description', 'favicon', 'author', 'keywords']) delete meta[key]
    raw.site_meta = meta
    if (hasLegacyMetadata) warn('Aurora 2 `site_meta` metadata fields were mapped to site/SEO fields; `cdn` remains the asset delivery setting.')
  }

  const legacyPoliceBeian = isRecord(raw.police_beian) ? raw.police_beian : undefined
  if (legacyPoliceBeian) {
    setIfMissing(beian, 'police_number', legacyPoliceBeian.number)
    setIfMissing(beian, 'police_link', legacyPoliceBeian.link)
    delete raw.police_beian
    warn('Aurora 2 `police_beian` was moved to `footer.beian.police_number` and `footer.beian.police_link`.')
  }

  const dia = normalizeLegacyDia(raw, warn)
  const comments = normalizeLegacyComments(raw, warn)

  raw.site = site
  raw.theme = theme
  raw.menu = menu
  raw.socials = socials ?? []
  raw.footer = { ...footer, ...(Object.keys(beian).length ? { beian } : {}) }
  raw.dia = dia
  raw.comments = comments

  return raw
}
