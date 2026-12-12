import { z } from 'zod'
import {
  assetReference,
  basePath,
  color,
  configDate,
  fieldList,
  httpUrl,
  localAssetPath,
  locale,
  localizedLabel,
  safeExternalHref,
  safeNavigationHref,
  siteUrl,
  socialIconNames,
} from './primitives.ts'

export const shikiThemes = [
  'github-dark',
  'github-light',
  'dracula',
  'nord',
  'one-dark-pro',
  'monokai',
  'vitesse-dark',
  'catppuccin-mocha',
] as const

const ianaTimezone = z.string().trim().min(1).max(80).refine((tz) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}, 'site.timezone must be a valid IANA timezone identifier')

export const siteSchema = z.object({
  title: z.string().trim().min(1).max(120).default('My Aurora Blog'),
  subtitle: z.string().trim().max(240).default(''),
  author: z.string().trim().min(1).max(120).default('Author'),
  description: z.string().trim().max(500).default(''),
  avatar: assetReference.default(''),
  logo: assetReference.default('/favicon.svg'),
  language: locale.default('en'),
  multi_language: z.boolean().default(true),
  timezone: ianaTimezone.default('UTC'),
  started_date: configDate.default(''),
  url: siteUrl.default('https://example.com'),
  base: basePath.default('/'),
}).strict().default({})

export const siteMetaSchema = z.object({ cdn: z.enum(['en', 'cn']).default('en') }).strict().default({})

export const themeSchema = z.object({
  feature: z.boolean().default(true),
  dark_mode: z.boolean().default(true),
  view_transitions: z.boolean().default(true),
  profile_shape: z.enum(['circle', 'diamond', 'rounded']).default('diamond'),
  gradient: z.object({
    color_1: color.default('#24c6dc'),
    color_2: color.default('#5433ff'),
    color_3: color.default('#ff0099'),
  }).strict().default({}),
}).strict().default({})

export const customMenuChildSchema = z.object({
  label: localizedLabel,
  href: safeNavigationHref,
  external: z.boolean().optional(),
}).strict()

export const customMenuItemSchema = z.object({
  label: localizedLabel,
  href: safeNavigationHref.or(z.literal('')).default(''),
  external: z.boolean().optional(),
  children: z.array(customMenuChildSchema).max(16).default([]),
}).strict().refine(
  (item) => Boolean(item.href) || item.children.length > 0,
  'menu custom items must define either href or non-empty children',
)

export const menuSchema = z.object({
  home: z.boolean().default(true),
  tags: z.boolean().default(true),
  categories: z.boolean().default(true),
  archives: z.boolean().default(true),
  about: z.boolean().default(true),
  links: z.boolean().default(false),
  moments: z.boolean().default(false),
  custom: z.array(customMenuItemSchema).max(20).default([]),
}).strict().default({})

export const socialsSchema = z.array(z.object({
  label: z.string().trim().min(1).max(40),
  href: safeExternalHref,
  icon: z.enum(socialIconNames).default('link'),
}).strict()).max(32).default([])

export const authorProfileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(80).default(''),
  avatar: assetReference.default(''),
  description: z.string().trim().max(500).default(''),
  link: safeNavigationHref.or(z.literal('')).default(''),
  socials: socialsSchema,
}).strict()

export const authorsSchema = z.record(z.string().trim().min(1).max(60), authorProfileSchema).default({})

export const giscusSchema = z.object({
  repo: z.string().trim().default(''),
  repo_id: z.string().trim().default(''),
  category: z.string().trim().default(''),
  category_id: z.string().trim().default(''),
  mapping: z.enum(['pathname', 'url', 'title', 'og:title', 'specific', 'number']).default('pathname'),
  term: z.string().trim().max(500).default(''),
  strict: z.boolean().default(false),
  reactions_enabled: z.boolean().default(true),
  emit_metadata: z.boolean().default(false),
  input_position: z.enum(['top', 'bottom']).default('bottom'),
  theme: z.enum(['auto', 'light', 'dark', 'dark_dimmed']).default('auto'),
  lang: z.enum(['auto', 'en', 'zh-CN', 'zh-TW']).default('auto'),
  loading: z.enum(['eager', 'lazy']).default('eager'),
}).strict().default({})

export const valineSchema = z.object({
  app_id: z.string().trim().max(256).default(''),
  app_key: z.string().trim().max(256).default(''),
  avatar: z.enum(['mp', 'identicon', 'monsterid', 'wavatar', 'retro', 'robohash', 'blank', 'mm']).default('mp'),
  placeholder: z.string().trim().max(500).default('Leave your thoughts behind~'),
  visitor: z.boolean().default(false),
  avatar_force: z.boolean().default(false),
  language: z.enum(['auto', 'en', 'zh-CN', 'zh-TW']).default('auto'),
  meta: fieldList.default(['nick', 'mail']),
  required_fields: fieldList.default(['nick']),
}).strict().default({})

export const twikooSchema = z.object({
  env_id: z.string().trim().max(500).default(''),
  region: z.string().trim().max(80).default(''),
  language: z.enum(['auto', 'en', 'zh-CN', 'zh-TW']).default('auto'),
}).strict().default({})

export const walineSchema = z.object({
  server_url: httpUrl.or(z.literal('')).default(''),
  language: z.enum(['auto', 'en', 'zh-CN', 'zh-TW']).default('auto'),
  reaction: z.boolean().default(false),
  login: z.enum(['enable', 'disable', 'force']).default('disable'),
  meta: fieldList.default(['nick', 'mail']),
  required_meta: fieldList.default(['nick']),
  comment_sorting: z.enum(['latest', 'oldest', 'hottest']).default('latest'),
  word_limit: z.number().int().min(0).max(10000).default(0),
  page_size: z.number().int().min(1).max(100).default(10),
}).strict().default({})

export const commentsSchema = z.object({
  provider: z.enum(['giscus', 'valine', 'twikoo', 'waline', 'none']).default('none'),
  recent_comments: z.object({
    enabled: z.boolean().default(true),
    count: z.number().int().min(1).max(20).default(5),
  }).strict().default({}),
  giscus: giscusSchema,
  valine: valineSchema,
  twikoo: twikooSchema,
  waline: walineSchema,
}).strict().superRefine((comments, context) => {
  if (comments.provider !== 'giscus') return
  const settings = comments.giscus
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/.test(settings.repo)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['giscus', 'repo'], message: 'must be a GitHub owner/repository identifier' })
  }
  if (!settings.repo_id) context.addIssue({ code: z.ZodIssueCode.custom, path: ['giscus', 'repo_id'], message: 'is required for giscus' })
  if (settings.mapping !== 'number' && !settings.category_id) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['giscus', 'category_id'], message: 'is required to create discussions' })
  }
  if (settings.mapping === 'specific' && !settings.term) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['giscus', 'term'], message: 'is required when mapping is specific' })
  }
  if (settings.mapping === 'number' && !/^[1-9]\d*$/.test(settings.term)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['giscus', 'term'], message: 'must be a positive discussion number when mapping is number' })
  }
}).default({})

export const diaAiSchema = z.object({
  enabled: z.boolean().default(true),
  endpoint: httpUrl.default('https://ai-gateway.kilo.ai/api/v1/chat/completions'),
  model: z.string().trim().min(1).max(160).default('nvidia/nemotron-3-ultra-550b-a55b:free'),
}).strict().default({})

export const diaSchema = z.object({
  enabled: z.boolean().default(false),
  mascot: z.enum(['whale', 'classic']).default('whale'),
  avatar: assetReference.default(''),
  live2d_url: safeExternalHref.or(localAssetPath).or(z.literal('')).default(''),
  locale: z.enum(['auto', 'en', 'zh-CN', 'zh-TW']).default('auto'),
  tips: z.array(z.string().trim().min(1).max(240)).max(20).default([]),
  ai: diaAiSchema,
}).strict().default({})

export const beianSchema = z.object({
  number: z.string().trim().max(100).default(''),
  link: httpUrl.or(z.literal('')).default(''),
  police_number: z.string().trim().max(120).default(''),
  police_link: httpUrl.or(z.literal('')).default(''),
}).strict().default({})

export const footerSchema = z.object({
  show_version: z.boolean().default(true),
  show_avatar: z.boolean().default(true),
  statistics: z.object({
    page_views: z.string().trim().max(40).default(''),
    unique_visitors: z.string().trim().max(40).default(''),
  }).strict().default({}),
  beian: beianSchema,
}).strict().default({})

export const footerLinksSchema = z.array(z.object({
  title: localizedLabel,
  links: z.array(z.object({
    label: localizedLabel,
    href: safeNavigationHref,
    external: z.boolean().optional(),
  }).strict()).min(1).max(20),
}).strict()).max(8).default([])

export const copyProtectionSchema = z.object({
  enabled: z.boolean().default(false),
  author: z.object({
    en: z.string().trim().max(80).default('Author'),
    cn: z.string().trim().max(80).default('作者'),
    tw: z.string().trim().max(80).default('作者'),
  }).strict().default({}),
  link: z.object({
    en: z.string().trim().max(80).default('Link'),
    cn: z.string().trim().max(80).default('链接'),
    tw: z.string().trim().max(80).default('連結'),
  }).strict().default({}),
  license: z.object({
    en: z.string().trim().max(240).default('All articles in this blog are licensed under CC BY-NC-SA 4.0 unless stated otherwise.'),
    cn: z.string().trim().max(240).default('本博客所有文章除特别声明外，均采用 CC BY-NC-SA 4.0 许可协议。转载请注明出处！'),
    tw: z.string().trim().max(240).default('本部落格所有文章除特別聲明外，均採用 CC BY-NC-SA 4.0 授權條款。轉載請註明出處！'),
  }).strict().default({}),
}).strict().default({})

export const busuanziSchema = z.object({
  enabled: z.boolean().default(false),
}).strict().default({})

export const shikiSchema = z.object({
  theme: z.enum(shikiThemes).default('github-dark'),
}).strict().default({})

export const injectsSchema = z.object({
  head_css: z.array(localAssetPath).max(10).default([]),
  scripts: z.array(localAssetPath).max(10).default([]),
}).strict().default({})

export const articleFeaturesSchema = z.object({
  related_posts: z.object({
    enabled: z.boolean().default(true),
    count: z.number().int().min(1).max(6).default(3),
  }).strict().default({}),
  outdated_notice: z.object({
    enabled: z.boolean().default(true),
    days: z.number().int().min(30).max(3650).default(365),
  }).strict().default({}),
  share: z.object({
    enabled: z.boolean().default(true),
    copy_markdown: z.boolean().default(true),
    ai_summary: z.boolean().default(true),
    qrcode: z.boolean().default(true),
  }).strict().default({}),
  code: z.object({
    collapse_lines: z.number().int().min(0).max(500).default(28),
  }).strict().default({}),
  zen_mode: z.boolean().default(true),
}).strict().default({})

export const sponsorSchema = z.object({
  enabled: z.boolean().default(false),
  message: z.string().trim().max(240).default(''),
  methods: z.array(z.object({
    name: z.string().trim().min(1).max(60),
    qr: assetReference.default(''),
    url: safeExternalHref.or(z.literal('')).default(''),
    color: color.default('#0fb6d6'),
  }).strict().refine((method) => Boolean(method.qr) || Boolean(method.url), 'sponsor method must define qr or url')).max(8).default([]),
}).strict().default({})

export const analyticsSchema = z.object({
  umami: z.object({
    enabled: z.boolean().default(false),
    script_url: httpUrl.or(z.literal('')).default(''),
    website_id: z.string().trim().max(120).default(''),
  }).strict().default({}),
  plausible: z.object({
    enabled: z.boolean().default(false),
    script_url: httpUrl.or(z.literal('')).default(''),
    domain: z.string().trim().max(160).default(''),
  }).strict().default({}),
  cloudflare: z.object({
    enabled: z.boolean().default(false),
    token: z.string().trim().max(120).default(''),
  }).strict().default({}),
}).strict().default({})

export const momentsSchema = z.array(z.object({
  content: z.string().trim().min(1).max(1200),
  date: configDate,
  mood: z.string().trim().max(40).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  images: z.array(assetReference).max(9).default([]),
  lang: locale.optional(),
}).strict()).max(500).default([])

export const linksSchema = z.array(z.object({
  name: z.string().trim().min(1).max(100),
  url: httpUrl,
  avatar: assetReference.default(''),
  description: z.string().trim().max(500).default(''),
  category: z.string().trim().min(1).max(80).default('Friends'),
  color: color.default('#5433ff'),
}).strict()).max(200).default([])

export const seoSchema = z.object({
  keywords: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  auto_og_image: z.boolean().default(true),
  llms_txt: z.boolean().default(true),
}).strict().default({})

export const inputSchema = z.object({
  site: siteSchema,
  site_meta: siteMetaSchema,
  i18n: z.object({
    default_locale: z.literal('en').default('en'),
    locales: z.array(locale).min(1).max(3).refine(
      (items) => items.includes('en') && new Set(items).size === items.length,
      'must include en without duplicates',
    ).default(['en', 'zh-CN']),
  }).strict().default({}),
  theme: themeSchema,
  menu: menuSchema,
  socials: socialsSchema,
  authors: authorsSchema,
  article: articleFeaturesSchema,
  sponsor: sponsorSchema,
  analytics: analyticsSchema,
  moments: momentsSchema,
  comments: commentsSchema,
  dia: diaSchema,
  footer: footerSchema,
  footer_links: footerLinksSchema,
  copy_protection: copyProtectionSchema,
  busuanzi: busuanziSchema,
  shiki: shikiSchema,
  injects: injectsSchema,
  links: linksSchema,
  seo: seoSchema,
}).strict()
