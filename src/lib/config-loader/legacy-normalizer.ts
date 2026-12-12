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
  for (const key of ['site', 'i18n', 'theme', 'menu', 'comments', 'dia', 'footer', 'seo']) {
    if (own(raw, key) && !isRecord(raw[key])) return raw
  }
  if (own(raw, 'socials') && !Array.isArray(raw.socials) && !isRecord(raw.socials)) return raw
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
  for (const key of ['nick', 'link', 'multi_language', 'pathSlug']) {
    if (own(site, key)) {
      delete site[key]
      warn(`Aurora 2 site.${key} has no equivalent Aurora 3 setting and was not imported.`)
    }
  }
  site.language = normalizeLegacyLocale(site.language)

  const theme = isRecord(raw.theme) ? { ...raw.theme } : {}
  const menu = isRecord(raw.menu) ? { ...raw.menu } : {}
  for (const [legacy, canonical] of Object.entries({ Home: 'home', Tags: 'tags', Categories: 'categories', Archives: 'archives', About: 'about', Friends: 'links' })) {
    if (own(menu, legacy)) {
      setIfMissing(menu, canonical, menu[legacy])
      delete menu[legacy]
    }
  }

  const oldSocials = raw.socials
  let socials: unknown = oldSocials
  if (isRecord(oldSocials)) {
    const values = isRecord(oldSocials.customs) ? { ...oldSocials, ...oldSocials.customs } : { ...oldSocials }
    delete (values as RecordValue).customs
    socials = Object.entries(values).flatMap(([label, value]) => {
      const href = typeof value === 'string' ? value : isRecord(value) ? firstDefined(value.href, value.link) : undefined
      if (typeof href !== 'string' || !href.trim()) return []
      const icon = label.toLowerCase() === 'github' ? 'github' : 'link'
      return [{ label, href, icon }]
    })
    warn('Aurora 2 `socials` object was normalized to Aurora 3 social links; custom icon markup is not migrated.')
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
  if (isRecord(raw.busuanzi)) {
    warn('Aurora 2 `busuanzi` is not migrated: Aurora 3 has no analytics backend. Footer statistics accept manual display values only.')
    delete raw.busuanzi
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
    if (own(dia, 'bot_type')) {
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

  for (const unsupported of ['authors', 'copy_protection', 'injects', 'footer_links']) {
    if (own(raw, unsupported)) {
      delete raw[unsupported]
      warn(`Aurora 2 \`${unsupported}\` is not implemented in Aurora 3 and was not imported.`)
    }
  }
  if (isRecord(raw.shiki)) {
    delete raw.shiki
    warn('Aurora 2 `shiki` settings are not migrated; Aurora 3 uses build-time Shiki with a fixed theme.')
  }

  return raw
}
