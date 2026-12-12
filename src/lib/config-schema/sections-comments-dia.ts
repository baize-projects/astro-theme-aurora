import { z } from 'zod'
import {
  assetReference,
  fieldList,
  httpUrl,
  localAssetPath,
  safeExternalHref,
} from './primitives.ts'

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
  server_url: httpUrl.or(localAssetPath).or(z.literal('')).default(''),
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
