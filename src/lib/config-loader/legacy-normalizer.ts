import { detectSocialIcon, shikiThemes } from '../config-schema.ts'
import type { RecordValue } from './types.ts'
import { camelToSnakeKeys, firstDefined, isRecord, normalizeLegacyLocale, own, setIfMissing } from './helpers.ts'

function warnUnsupportedProviderFields(provider: string, settings: RecordValue, warn: (message: string) => void) {
  const unsupported: Record<string, string[]> = {
    valine: ['admin'],
    twikoo: [],
    waline: ['imageUploader', 'image_uploader'],
  }
  for (const key of unsupported[provider] || []) {
    if (own(settings, key)) {
      delete settings[key]
      warn(`Aurora 2 ${provider}.${key} is not supported by the static Aurora 3 client and was not imported.`)
    }
  }
}

function normalizeSocialsMap(rawSocials: unknown): unknown {
  if (!isRecord(rawSocials)) return rawSocials
  const values = isRecord(rawSocials.customs) ? { ...rawSocials, ...rawSocials.customs } : { ...rawSocials }
  delete (values as RecordValue).customs
  return Object.entries(values).flatMap(([label, value]) => {
    const href = typeof value === 'string' ? value : isRecord(value) ? firstDefined(value.href, value.link, value.url) : undefined
    if (typeof href !== 'string' || !href.trim()) return []
    const explicitIcon = isRecord(value) && typeof value.icon === 'string' ? value.icon : undefined
    const icon = explicitIcon ? detectSocialIcon(explicitIcon, href) : detectSocialIcon(label, href)
    return [{ label, href, icon }]
  })
}

function normalizeLocalizedText(rawLabel: unknown, fallback: string): unknown {
  if (typeof rawLabel === 'string' && rawLabel.trim()) return rawLabel.trim()
  if (isRecord(rawLabel)) {
    const en = firstDefined(rawLabel.en, rawLabel.name, fallback)
    const cn = firstDefined(rawLabel['zh-CN'], rawLabel.cn, rawLabel.zh)
    const tw = firstDefined(rawLabel['zh-TW'], rawLabel.tw)
    if (typeof en === 'string' && en.trim()) {
      const result: RecordValue = { en: en.trim() }
      if (typeof cn === 'string' && cn.trim()) result['zh-CN'] = cn.trim()
      if (typeof tw === 'string' && tw.trim()) result['zh-TW'] = tw.trim()
      return result
    }
  }
  return fallback
}

function normalizeLegacyMenu(menuInput: RecordValue): RecordValue {
  const menu = { ...menuInput }
  const builtinMap: Record<string, string> = {
    Home: 'home', Tags: 'tags', Categories: 'categories', Archives: 'archives', About: 'about', Friends: 'links', Moments: 'moments',
  }
  for (const [legacy, canonical] of Object.entries(builtinMap)) {
    if (own(menu, legacy) && typeof menu[legacy] === 'boolean') {
      setIfMissing(menu, canonical, menu[legacy])
      delete menu[legacy]
    }
  }
  const canonicalKeys = new Set(['home', 'tags', 'categories', 'archives', 'about', 'links', 'moments', 'custom'])
  const customItems: unknown[] = Array.isArray(menu.custom) ? [...menu.custom] : []
  for (const [key, value] of Object.entries(menu)) {
    if (canonicalKeys.has(key)) continue
    if (typeof value === 'string' && value.trim()) {
      customItems.push({ label: key, href: value.trim() })
      delete menu[key]
    } else if (isRecord(value)) {
      const href = firstDefined(value.href, value.path, value.url, value.link)
      const label = normalizeLocalizedText(firstDefined(value.i18n, value.label, value.name), key)
      const rawChildren = Array.isArray(value.children) ? value.children : Array.isArray(value.submenu) ? value.submenu : []
      const children = rawChildren.flatMap((child) => {
        if (!isRecord(child)) return []
        const childHref = firstDefined(child.href, child.path, child.url, child.link)
        if (typeof childHref !== 'string' || !childHref.trim()) return []
        const childFallback = typeof child.name === 'string' ? child.name : typeof child.label === 'string' ? child.label : childHref
        return [{
          label: normalizeLocalizedText(firstDefined(child.i18n, child.label, child.name), childFallback),
          href: childHref.trim(),
          ...(typeof child.external === 'boolean' ? { external: child.external } : {}),
        }]
      })
      if ((typeof href === 'string' && href.trim()) || children.length > 0) {
        customItems.push({
          label,
          ...(typeof href === 'string' && href.trim() ? { href: href.trim() } : {}),
          ...(typeof value.external === 'boolean' ? { external: value.external } : {}),
          ...(children.length > 0 ? { children } : {}),
        })
        delete menu[key]
      }
    }
  }
  if (customItems.length > 0 || own(menuInput, 'custom')) menu.custom = customItems
  return menu
}

function normalizeAuthors(rawAuthors: unknown): unknown {
  if (!isRecord(rawAuthors)) return rawAuthors
  const normalized: RecordValue = {}
  for (const [key, entry] of Object.entries(rawAuthors)) {
    if (!isRecord(entry)) {
      normalized[key] = entry
      continue
    }
    const name = firstDefined(entry.name, entry.nick, key)
    const link = firstDefined(entry.link, entry.url, '')
    normalized[key] = {
      name: typeof name === 'string' ? name : key,
      ...(typeof entry.slug === 'string' ? { slug: entry.slug } : {}),
      ...(typeof entry.avatar === 'string' ? { avatar: entry.avatar } : {}),
      ...(typeof entry.description === 'string' ? { description: entry.description } : {}),
      ...(typeof link === 'string' ? { link } : {}),
      ...(entry.socials !== undefined ? { socials: Array.isArray(entry.socials) ? entry.socials : normalizeSocialsMap(entry.socials) } : {}),
    }
  }
  return normalized
}

function normalizeFooterLinks(rawFooterLinks: unknown): unknown {
  const list = isRecord(rawFooterLinks) && Array.isArray(rawFooterLinks.data)
    ? rawFooterLinks.data
    : Array.isArray(rawFooterLinks)
      ? rawFooterLinks
      : undefined
  if (!list) return rawFooterLinks
  return list.flatMap((group) => {
    if (!isRecord(group)) return [group]
    const title = firstDefined(group.title, group.name)
    const rawLinks = Array.isArray(group.links) ? group.links : []
    const links = rawLinks.map((item) => {
      if (!isRecord(item)) return item
      const label = firstDefined(item.label, item.name, item.title)
      const href = firstDefined(item.href, item.url, item.link)
      return {
        ...(label !== undefined ? { label } : {}),
        ...(href !== undefined ? { href } : {}),
        ...(typeof item.external === 'boolean' ? { external: item.external } : {}),
      }
    })
    return [{ ...(title !== undefined ? { title } : {}), links }]
  })
}

function normalizeCopyProtection(rawCopy: unknown): unknown {
  if (!isRecord(rawCopy)) return rawCopy
  const next = { ...rawCopy }
  if (own(next, 'enable')) {
    setIfMissing(next, 'enabled', next.enable)
    delete next.enable
  }
  return next
}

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

  const diaLegacy = isRecord(raw.aurora_bot) ? raw.aurora_bot : undefined
  const dia = isRecord(raw.dia) ? { ...raw.dia } : {}
  if (diaLegacy) {
    if (!own(dia, 'enabled') && !own(dia, 'enable')) dia.enabled = diaLegacy.enable ?? diaLegacy.enabled
    if (!own(dia, 'locale')) dia.locale = normalizeLegacyLocale(diaLegacy.locale)
    if (!own(dia, 'tips') && Array.isArray(diaLegacy.tips)) dia.tips = diaLegacy.tips
    if (own(dia, 'enable')) { setIfMissing(dia, 'enabled', dia.enable); delete dia.enable }
    if (own(dia, 'bot_type') || own(diaLegacy, 'bot_type')) {
      delete dia.bot_type
      warn('Aurora 2 aurora_bot.bot_type is not configurable; Aurora 3 includes the Dia character only.')
    }
    delete raw.aurora_bot
    warn('Aurora 2 `aurora_bot` is deprecated; it was normalized to `dia`.')
  }
  if (own(dia, 'locale')) dia.locale = normalizeLegacyLocale(dia.locale)

  const comments = isRecord(raw.comments) ? { ...raw.comments } : {}
  const enabledLegacyProviders = ['waline', 'twikoo', 'valine'].filter((provider) =>
    isRecord(raw[provider]) && ((raw[provider] as RecordValue).enable === true || (raw[provider] as RecordValue).enabled === true),
  )
  const providerConfigs: Record<string, RecordValue> = {}
  for (const provider of ['valine', 'twikoo', 'waline']) {
    const current = isRecord(comments[provider]) ? { ...comments[provider] } : {}
    const legacy = isRecord(raw[provider]) ? { ...raw[provider] } : undefined
    const merged = { ...(legacy || {}), ...current }
    const aliases: Record<string, string> = provider === 'valine' ? {
      appId: 'app_id', appKey: 'app_key', avatarForce: 'avatar_force', requiredFields: 'required_fields',
    } : provider === 'twikoo' ? {
      envId: 'env_id', region: 'region',
    } : {
      serverURL: 'server_url', serverUrl: 'server_url', requiredMeta: 'required_meta', commentSorting: 'comment_sorting',
      pageSize: 'page_size', wordLimit: 'word_limit',
    }
    const normalized = camelToSnakeKeys(merged, { ...aliases, recentComment: 'recent_comment' })
    warnUnsupportedProviderFields(provider, normalized, warn)
    if (normalized.lang !== undefined && normalized.language === undefined) normalized.language = normalizeLegacyLocale(normalized.lang)
    else if (normalized.language !== undefined) normalized.language = normalizeLegacyLocale(normalized.language)
    delete normalized.lang
    providerConfigs[provider] = normalized
    if (legacy) delete raw[provider]
  }

  if (isRecord(comments.giscus) && comments.giscus.lang !== undefined) {
    comments.giscus = { ...comments.giscus, lang: normalizeLegacyLocale(comments.giscus.lang) }
  }

  if (comments.provider === undefined && enabledLegacyProviders.length > 0) {
    comments.provider = enabledLegacyProviders[0]
    if (enabledLegacyProviders.length > 1) warn(`Multiple Aurora 2 comment providers are enabled; using ${enabledLegacyProviders[0]}.`)
  }
  if (comments.provider === undefined) comments.provider = 'none'
  for (const [provider, settings] of Object.entries(providerConfigs)) {
    if (Object.keys(settings).length > 0) comments[provider] = settings
    if (settings.recent_comment !== undefined) {
      const currentRecent = isRecord(comments.recent_comments) ? { ...comments.recent_comments } : {}
      if (currentRecent.enabled === undefined) currentRecent.enabled = settings.recent_comment
      comments.recent_comments = currentRecent
      delete settings.recent_comment
    }
    delete settings.enable
    delete settings.enabled
  }
  raw.site = site
  raw.theme = theme
  raw.menu = menu
  raw.socials = socials ?? []
  raw.footer = { ...footer, ...(Object.keys(beian).length ? { beian } : {}) }
  raw.dia = dia
  raw.comments = comments

  return raw
}
