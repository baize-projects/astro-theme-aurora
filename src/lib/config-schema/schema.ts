import { z } from 'zod'
import { isAllowedCnResourceUrl, resolvePermittedCommentEndpoint } from '../cn-policy.ts'
import type { locale } from './primitives.ts'
import { commentsSchema, inputSchema, themeSchema } from './sections.ts'

export const AuroraConfigSchema = inputSchema.superRefine((value, context) => {
  if (value.site_meta.cdn !== 'cn') return
  const siteOrigin = value.site.url
  const provider = value.comments.provider

  const checkCnAsset = (asset: string, path: (string | number)[]) => {
    if (asset && !isAllowedCnResourceUrl(asset, siteOrigin)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'must be same-origin with site.url (or a local /... asset path) when site_meta.cdn is cn',
      })
    }
  }

  checkCnAsset(value.site.avatar, ['site', 'avatar'])
  checkCnAsset(value.site.logo, ['site', 'logo'])
  checkCnAsset(value.dia.avatar, ['dia', 'avatar'])
  checkCnAsset(value.dia.live2d_url, ['dia', 'live2d_url'])
  for (const [authorKey, authorEntry] of Object.entries(value.authors)) {
    checkCnAsset(authorEntry.avatar, ['authors', authorKey, 'avatar'])
  }
  value.sponsor.methods.forEach((method, idx) => {
    checkCnAsset(method.qr, ['sponsor', 'methods', idx, 'qr'])
  })
  value.links.forEach((link, idx) => {
    checkCnAsset(link.avatar, ['links', idx, 'avatar'])
  })
  value.moments.forEach((moment, mIdx) => {
    moment.images.forEach((img, iIdx) => {
      checkCnAsset(img, ['moments', mIdx, 'images', iIdx])
    })
  })

  if (provider === 'giscus' || provider === 'valine') {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['comments', 'provider'],
      message: `${provider} is unavailable when site_meta.cdn is cn because it requires third-party external services`,
    })
  }

  if (provider === 'waline') {
    if (!resolvePermittedCommentEndpoint(value.comments.waline.server_url, 'cn', siteOrigin)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['comments', 'waline', 'server_url'],
        message: 'must be a same-origin URL matching site.url (or a site-relative /... path) when site_meta.cdn is cn',
      })
    }
  } else if (
    value.comments.waline.server_url
    && !resolvePermittedCommentEndpoint(value.comments.waline.server_url, 'cn', siteOrigin)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['comments', 'waline', 'server_url'],
      message: 'must be same-origin with site.url when site_meta.cdn is cn',
    })
  }

  if (provider === 'twikoo') {
    if (!resolvePermittedCommentEndpoint(value.comments.twikoo.env_id, 'cn', siteOrigin)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['comments', 'twikoo', 'env_id'],
        message: 'must be a same-origin self-hosted URL matching site.url (or a site-relative /... path) when site_meta.cdn is cn',
      })
    }
  } else if (
    value.comments.twikoo.env_id
    && !resolvePermittedCommentEndpoint(value.comments.twikoo.env_id, 'cn', siteOrigin)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['comments', 'twikoo', 'env_id'],
      message: 'must be same-origin with site.url when site_meta.cdn is cn',
    })
  }
}).transform((value) => ({
  siteMeta: { cdn: value.site_meta.cdn },
  site: {
    title: value.site.title,
    subtitle: value.site.subtitle,
    author: value.site.author,
    description: value.site.description,
    avatar: value.site.avatar,
    logo: value.site.logo,
    language: value.site.language,
    multiLanguage: value.site.multi_language,
    timezone: value.site.timezone,
    startedDate: value.site.started_date,
    url: value.site.url,
    base: value.site.base,
  },
  i18n: { defaultLocale: value.i18n.default_locale, locales: value.i18n.locales },
  theme: {
    feature: value.theme.feature,
    darkMode: value.theme.dark_mode,
    viewTransitions: value.theme.view_transitions,
    profileShape: value.theme.profile_shape,
    gradient: [value.theme.gradient.color_1, value.theme.gradient.color_2, value.theme.gradient.color_3] as const,
  },
  menu: value.menu,
  socials: value.socials,
  authors: value.authors,
  article: {
    relatedPosts: value.article.related_posts,
    outdatedNotice: value.article.outdated_notice,
    share: {
      enabled: value.article.share.enabled,
      copyMarkdown: value.article.share.copy_markdown,
      aiSummary: value.article.share.ai_summary,
      qrcode: value.article.share.qrcode,
    },
    code: {
      collapseLines: value.article.code.collapse_lines,
    },
    zenMode: value.article.zen_mode,
  },
  sponsor: value.sponsor,
  analytics: {
    umami: {
      enabled: value.analytics.umami.enabled,
      scriptUrl: value.analytics.umami.script_url,
      websiteId: value.analytics.umami.website_id,
    },
    plausible: {
      enabled: value.analytics.plausible.enabled,
      scriptUrl: value.analytics.plausible.script_url,
      domain: value.analytics.plausible.domain,
    },
    cloudflare: value.analytics.cloudflare,
  },
  moments: value.moments,
  comments: {
    provider: value.comments.provider,
    enabled: value.comments.provider !== 'none',
    recentComments: value.comments.recent_comments,
    giscus: {
      repo: value.comments.giscus.repo, repoId: value.comments.giscus.repo_id,
      category: value.comments.giscus.category, categoryId: value.comments.giscus.category_id,
      mapping: value.comments.giscus.mapping, term: value.comments.giscus.term,
      strict: value.comments.giscus.strict, reactionsEnabled: value.comments.giscus.reactions_enabled,
      emitMetadata: value.comments.giscus.emit_metadata, inputPosition: value.comments.giscus.input_position,
      theme: value.comments.giscus.theme, lang: value.comments.giscus.lang, loading: value.comments.giscus.loading,
    },
    valine: {
      appId: value.comments.valine.app_id, appKey: value.comments.valine.app_key, avatar: value.comments.valine.avatar,
      placeholder: value.comments.valine.placeholder, visitor: value.comments.valine.visitor,
      avatarForce: value.comments.valine.avatar_force, language: value.comments.valine.language,
      meta: value.comments.valine.meta, requiredFields: value.comments.valine.required_fields,
    },
    twikoo: { envId: value.comments.twikoo.env_id, region: value.comments.twikoo.region, language: value.comments.twikoo.language },
    waline: {
      serverUrl: value.comments.waline.server_url, language: value.comments.waline.language,
      reaction: value.comments.waline.reaction, login: value.comments.waline.login,
      meta: value.comments.waline.meta, requiredMeta: value.comments.waline.required_meta,
      commentSorting: value.comments.waline.comment_sorting, wordLimit: value.comments.waline.word_limit,
      pageSize: value.comments.waline.page_size,
    },
  },
  dia: value.dia,
  footer: {
    showVersion: value.footer.show_version,
    showAvatar: value.footer.show_avatar,
    statistics: { pageViews: value.footer.statistics.page_views, uniqueVisitors: value.footer.statistics.unique_visitors },
    beian: {
      number: value.footer.beian.number, link: value.footer.beian.link,
      policeNumber: value.footer.beian.police_number, policeLink: value.footer.beian.police_link,
    },
  },
  footerLinks: value.footer_links,
  copyProtection: {
    enabled: value.copy_protection.enabled,
    author: value.copy_protection.author,
    link: value.copy_protection.link,
    license: value.copy_protection.license,
  },
  busuanzi: value.busuanzi,
  shiki: value.shiki,
  injects: {
    headCss: value.injects.head_css,
    scripts: value.injects.scripts,
  },
  links: value.links,
  seo: {
    keywords: value.seo.keywords,
    autoOgImage: value.seo.auto_og_image,
    llmsTxt: value.seo.llms_txt,
  },
}))

export type AuroraConfigValue = z.infer<typeof AuroraConfigSchema>
export type AuroraLocaleConfig = z.infer<typeof locale>
export type ProfileShape = z.infer<typeof themeSchema>['profile_shape']
export type AuroraCommentProvider = z.infer<typeof commentsSchema>['provider']
