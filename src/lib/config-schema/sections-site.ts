import { z } from 'zod'
import {
  assetReference,
  basePath,
  color,
  configDate,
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

export const shikiSchema = z.object({
  theme: z.enum(shikiThemes).default('github-dark'),
}).strict().default({})

export const injectsSchema = z.object({
  head_css: z.array(localAssetPath).max(10).default([]),
  scripts: z.array(localAssetPath).max(10).default([]),
}).strict().default({})

export const seoSchema = z.object({
  keywords: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  auto_og_image: z.boolean().default(true),
  llms_txt: z.boolean().default(true),
}).strict().default({})
