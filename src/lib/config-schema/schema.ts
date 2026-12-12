import type { z } from 'zod'
import type { locale } from './primitives.ts'
import { commentsSchema, inputSchema, themeSchema } from './sections.ts'

export const AuroraConfigSchema = inputSchema.transform((value) => ({
  siteMeta: { cdn: value.site_meta.cdn },
  site: {
    title: value.site.title,
    subtitle: value.site.subtitle,
    author: value.site.author,
    description: value.site.description,
    avatar: value.site.avatar,
    logo: value.site.logo,
    language: value.site.language,
    startedDate: value.site.started_date,
    url: value.site.url,
    base: value.site.base,
  },
  i18n: { defaultLocale: value.i18n.default_locale, locales: value.i18n.locales },
  theme: {
    feature: value.theme.feature,
    darkMode: value.theme.dark_mode,
    profileShape: value.theme.profile_shape,
    gradient: [value.theme.gradient.color_1, value.theme.gradient.color_2, value.theme.gradient.color_3] as const,
  },
  menu: value.menu,
  socials: value.socials,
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
  links: value.links,
  seo: value.seo,
}))

export type AuroraConfigValue = z.infer<typeof AuroraConfigSchema>
export type AuroraLocaleConfig = z.infer<typeof locale>
export type ProfileShape = z.infer<typeof themeSchema>['profile_shape']
export type AuroraCommentProvider = z.infer<typeof commentsSchema>['provider']
