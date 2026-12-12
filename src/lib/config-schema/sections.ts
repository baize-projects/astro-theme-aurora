import { z } from 'zod'
import { locale } from './primitives.ts'
import { commentsSchema, diaSchema } from './sections-comments-dia.ts'
import {
  analyticsSchema,
  articleFeaturesSchema,
  busuanziSchema,
  copyProtectionSchema,
  linksSchema,
  momentsSchema,
  sponsorSchema,
} from './sections-content.ts'
import {
  authorsSchema,
  footerLinksSchema,
  footerSchema,
  injectsSchema,
  menuSchema,
  seoSchema,
  shikiSchema,
  siteMetaSchema,
  siteSchema,
  socialsSchema,
  themeSchema,
} from './sections-site.ts'

export * from './sections-comments-dia.ts'
export * from './sections-content.ts'
export * from './sections-site.ts'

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
