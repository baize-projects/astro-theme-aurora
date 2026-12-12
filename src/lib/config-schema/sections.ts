import { z } from 'zod'
import {
  assetReference,
  basePath,
  color,
  configDate,
  fieldList,
  httpUrl,
  locale,
  safeExternalHref,
  siteUrl,
} from './primitives.ts'

export const siteSchema = z.object({
  title: z.string().trim().min(1).max(120).default('My Aurora Blog'),
  subtitle: z.string().trim().max(240).default(''),
  author: z.string().trim().min(1).max(120).default('Author'),
  description: z.string().trim().max(500).default(''),
  avatar: assetReference.default(''),
  logo: assetReference.default('/favicon.svg'),
  language: locale.default('en'),
  started_date: configDate.default(''),
  url: siteUrl.default('https://example.com'),
  base: basePath.default('/'),
}).strict().default({})

export const siteMetaSchema = z.object({ cdn: z.enum(['en', 'cn']).default('en') }).strict().default({})

export const themeSchema = z.object({
  feature: z.boolean().default(true),
  dark_mode: z.boolean().default(true),
  profile_shape: z.enum(['circle', 'diamond', 'rounded']).default('diamond'),
  gradient: z.object({
    color_1: color.default('#24c6dc'),
    color_2: color.default('#5433ff'),
    color_3: color.default('#ff0099'),
  }).strict().default({}),
}).strict().default({})

export const menuSchema = z.object({
  home: z.boolean().default(true),
  tags: z.boolean().default(true),
  categories: z.boolean().default(true),
  archives: z.boolean().default(true),
  about: z.boolean().default(true),
  links: z.boolean().default(false),
}).strict().default({})

export const socialsSchema = z.array(z.object({
  label: z.string().trim().min(1).max(40),
  href: safeExternalHref,
  icon: z.enum(['github', 'link']).default('link'),
}).strict()).max(32).default([])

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
  lang: z.enum(['auto', 'en', 'zh-CN']).default('auto'),
  loading: z.enum(['eager', 'lazy']).default('eager'),
}).strict().default({})

export const valineSchema = z.object({
  app_id: z.string().trim().max(256).default(''),
  app_key: z.string().trim().max(256).default(''),
  avatar: z.enum(['mp', 'identicon', 'monsterid', 'wavatar', 'retro', 'robohash', 'blank', 'mm']).default('mp'),
  placeholder: z.string().trim().max(500).default('Leave your thoughts behind~'),
  visitor: z.boolean().default(false),
  avatar_force: z.boolean().default(false),
  language: z.enum(['auto', 'en', 'zh-CN']).default('auto'),
  meta: fieldList.default(['nick', 'mail']),
  required_fields: fieldList.default(['nick']),
}).strict().default({})

export const twikooSchema = z.object({
  env_id: z.string().trim().max(500).default(''),
  region: z.string().trim().max(80).default(''),
  language: z.enum(['auto', 'en', 'zh-CN']).default('auto'),
}).strict().default({})

export const walineSchema = z.object({
  server_url: httpUrl.or(z.literal('')).default(''),
  language: z.enum(['auto', 'en', 'zh-CN']).default('auto'),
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

export const diaSchema = z.object({
  enabled: z.boolean().default(false),
  locale: z.enum(['auto', 'en', 'zh-CN']).default('auto'),
  tips: z.array(z.string().trim().min(1).max(240)).max(20).default([]),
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

export const linksSchema = z.array(z.object({
  name: z.string().trim().min(1).max(100),
  url: httpUrl,
  avatar: assetReference.default(''),
  description: z.string().trim().max(500).default(''),
  category: z.string().trim().min(1).max(80).default('Friends'),
  color: color.default('#5433ff'),
}).strict()).max(200).default([])

export const inputSchema = z.object({
  site: siteSchema,
  site_meta: siteMetaSchema,
  i18n: z.object({
    default_locale: z.literal('en').default('en'),
    locales: z.tuple([z.literal('en'), z.literal('zh-CN')]).default(['en', 'zh-CN']),
  }).strict().default({}),
  theme: themeSchema,
  menu: menuSchema,
  socials: socialsSchema,
  comments: commentsSchema,
  dia: diaSchema,
  footer: footerSchema,
  links: linksSchema,
  seo: z.object({ keywords: z.array(z.string().trim().min(1).max(80)).max(40).default([]) }).strict().default({}),
}).strict()
