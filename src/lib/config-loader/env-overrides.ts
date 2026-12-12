import { isRecord, normalizeLegacyLocale, own } from './helpers.ts'

export function envBoolean(value: string, name: string): boolean {
  if (/^(?:true|1|yes|on)$/i.test(value.trim())) return true
  if (/^(?:false|0|no|off)$/i.test(value.trim())) return false
  throw new Error(`Aurora configuration error\nEnvironment variable ${name} must be true or false; received ${JSON.stringify(value)}.`)
}

export function applyEnvironmentOverrides(raw: unknown, env: NodeJS.ProcessEnv, warn: (message: string) => void): unknown {
  if (Object.keys(env).some((key) => key.startsWith('PUBLIC_GITALK_') || key.startsWith('GITALK_'))) {
    warn('Obsolete Gitalk environment settings were ignored. Configure giscus in _config.yml; no values were read or serialized.')
  }
  if (!isRecord(raw)) return raw
  const root = raw
  for (const key of ['site', 'footer', 'comments', 'dia']) {
    if (own(root, key) && !isRecord(root[key])) return root
  }
  if (isRecord(root.footer)) {
    for (const key of ['statistics', 'beian']) if (own(root.footer, key) && !isRecord(root.footer[key])) return root
  }
  if (isRecord(root.comments)) {
    for (const key of ['recent_comments', 'giscus', 'valine', 'twikoo', 'waline']) {
      if (own(root.comments, key) && !isRecord(root.comments[key])) return root
    }
  }
  const site = isRecord(root.site) ? { ...root.site } : {}
  const footer = isRecord(root.footer) ? { ...root.footer } : {}
  const statistics = isRecord(footer.statistics) ? { ...footer.statistics } : {}
  const beian = isRecord(footer.beian) ? { ...footer.beian } : {}
  const comments = isRecord(root.comments) ? { ...root.comments } : {}
  const dia = isRecord(root.dia) ? { ...root.dia } : {}
  const providerKeys: Record<string, Record<string, string>> = {
    valine: { app_id: 'PUBLIC_VALINE_APP_ID', app_key: 'PUBLIC_VALINE_APP_KEY' },
    twikoo: { env_id: 'PUBLIC_TWIKOO_ENV_ID', region: 'PUBLIC_TWIKOO_REGION' },
    waline: { server_url: 'PUBLIC_WALINE_SERVER_URL' },
  }
  for (const [key, value] of Object.entries({
    title: env.PUBLIC_AURORA_TITLE, subtitle: env.PUBLIC_AURORA_SUBTITLE, author: env.PUBLIC_AURORA_AUTHOR,
    description: env.PUBLIC_AURORA_DESCRIPTION, avatar: env.PUBLIC_AURORA_AVATAR, logo: env.PUBLIC_AURORA_LOGO,
    language: env.PUBLIC_AURORA_LOCALE ? normalizeLegacyLocale(env.PUBLIC_AURORA_LOCALE) : undefined,
    started_date: env.PUBLIC_AURORA_STARTED_DATE,
    url: env.ASTRO_SITE, base: env.ASTRO_BASE,
  })) if (value !== undefined && value !== '') site[key] = value
  if (env.PUBLIC_AURORA_DIA !== undefined && env.PUBLIC_AURORA_DIA !== '') dia.enabled = envBoolean(env.PUBLIC_AURORA_DIA, 'PUBLIC_AURORA_DIA')
  if (env.PUBLIC_COMMENT_PROVIDER !== undefined && env.PUBLIC_COMMENT_PROVIDER !== '') comments.provider = env.PUBLIC_COMMENT_PROVIDER
  for (const [key, variable] of Object.entries({ page_views: 'PUBLIC_AURORA_PAGE_VIEWS', unique_visitors: 'PUBLIC_AURORA_UNIQUE_VISITORS' })) {
    if (env[variable] !== undefined && env[variable] !== '') statistics[key] = env[variable]
  }
  for (const [key, variable] of Object.entries({
    number: 'PUBLIC_AURORA_BEIAN_NUMBER', link: 'PUBLIC_AURORA_BEIAN_LINK',
    police_number: 'PUBLIC_AURORA_POLICE_BEIAN_NUMBER', police_link: 'PUBLIC_AURORA_POLICE_BEIAN_LINK',
  })) if (env[variable] !== undefined && env[variable] !== '') beian[key] = env[variable]
  for (const [provider, keys] of Object.entries(providerKeys)) {
    const section = isRecord(comments[provider]) ? { ...comments[provider] } : {}
    for (const [key, variable] of Object.entries(keys)) if (env[variable] !== undefined && env[variable] !== '') section[key] = env[variable]
    comments[provider] = section
  }
  return { ...root, site, footer: { ...footer, statistics, beian }, comments, dia }
}
