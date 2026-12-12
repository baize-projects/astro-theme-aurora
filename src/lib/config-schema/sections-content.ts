import { z } from 'zod'
import {
  assetReference,
  color,
  configDate,
  httpUrl,
  locale,
  safeExternalHref,
} from './primitives.ts'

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
