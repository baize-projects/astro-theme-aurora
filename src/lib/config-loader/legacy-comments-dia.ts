import { camelToSnakeKeys, isRecord, normalizeLegacyLocale, own, setIfMissing } from './helpers.ts'
import type { RecordValue } from './types.ts'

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

export function normalizeLegacyDia(raw: RecordValue, warn: (message: string) => void): RecordValue {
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
  return dia
}

export function normalizeLegacyComments(raw: RecordValue, warn: (message: string) => void): RecordValue {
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
  return comments
}
