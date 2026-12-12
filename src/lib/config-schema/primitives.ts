import { z } from 'zod'

export const socialIconNames = [
  'github', 'twitter', 'weibo', 'zhihu', 'juejin', 'bilibili', 'csdn',
  'qq', 'wechat', 'telegram', 'discord', 'youtube', 'instagram',
  'linkedin', 'mastodon', 'rss', 'mail', 'link',
] as const

export type SocialIconName = typeof socialIconNames[number]

export function detectSocialIcon(label: string, href = ''): SocialIconName {
  const source = `${label} ${href}`.toLowerCase()
  if (source.includes('github')) return 'github'
  if (/\b(?:twitter|x\.com)\b/.test(source) || label.toLowerCase() === 'x') return 'twitter'
  if (source.includes('weibo')) return 'weibo'
  if (source.includes('zhihu')) return 'zhihu'
  if (source.includes('juejin')) return 'juejin'
  if (source.includes('bilibili') || source.includes('b23.tv')) return 'bilibili'
  if (source.includes('csdn')) return 'csdn'
  if (source.includes('wechat') || source.includes('weixin')) return 'wechat'
  if (/\bqq\b/.test(source) || source.includes('tencent')) return 'qq'
  if (source.includes('telegram') || source.includes('t.me/')) return 'telegram'
  if (source.includes('discord')) return 'discord'
  if (source.includes('youtube') || source.includes('youtu.be')) return 'youtube'
  if (source.includes('instagram')) return 'instagram'
  if (source.includes('linkedin')) return 'linkedin'
  if (source.includes('mastodon')) return 'mastodon'
  if (source.includes('rss') || source.includes('atom') || source.endsWith('.xml')) return 'rss'
  if (source.includes('mailto:') || /\b(?:mail|email)\b/.test(source)) return 'mail'
  return 'link'
}

export const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
  } catch { return false }
}

export const isSafeInternalPath = (value: string) => {
  if (!value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return false
  const pathPart = value.split(/[?#]/, 1)[0] || '/'
  return pathPart.split('/').every((segment) => {
    if (!segment) return true
    try {
      const decoded = decodeURIComponent(segment)
      return decoded !== '.' && decoded !== '..' && !decoded.includes('/') && !decoded.includes('\\')
    } catch { return false }
  })
}

export const httpUrl = z.string().trim().url().refine(isHttpUrl, 'must be an absolute http(s) URL')

export const safeExternalHref = z.string().trim().min(1).refine((value) =>
  isHttpUrl(value) || /^(?:mailto|tel):[^\s]+$/i.test(value),
  'must use http, https, mailto, or tel',
)

export const safeNavigationHref = z.string().trim().min(1).refine((value) =>
  isSafeInternalPath(value) || isHttpUrl(value) || /^(?:mailto|tel):[^\s]+$/i.test(value),
  'must be a safe site-relative path or an http, https, mailto, or tel URL',
)

export const localAssetPath = z.string().trim().min(1).refine(
  isSafeInternalPath,
  'must be a safe site-relative path starting with /',
)

export const assetReference = z.string().trim().refine((value) => {
  if (!value) return true
  if (/^(?:https?:\/\/)/i.test(value)) return isHttpUrl(value)
  return isSafeInternalPath(value)
}, 'must be a site-relative path or an absolute http(s) URL')

export const color = z.string().regex(/^#[\da-f]{3,4}(?:[\da-f]{2}){0,2}$/i, 'must be a supported hexadecimal color')

export const locale = z.enum(['en', 'zh-CN', 'zh-TW'])

export const localizedLabel = z.union([
  z.string().trim().min(1).max(60),
  z.object({
    en: z.string().trim().min(1).max(60),
    'zh-CN': z.string().trim().max(60).optional(),
    'zh-TW': z.string().trim().max(60).optional(),
  }).strict(),
])

export const configDate = z.string().refine((value) => {
  if (!value) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}, 'must be a real calendar date in YYYY-MM-DD format')

export const siteUrl = httpUrl.refine((value) => {
  const url = new URL(value)
  return url.pathname === '/' && !url.search && !url.hash
}, 'must be an origin without a path, query, or fragment')

export const basePath = z.string().refine((value) => {
  if (value === '/') return true
  if (!value.startsWith('/') || !value.endsWith('/') || value.includes('//') || /[?#\\\u0000-\u0020]/.test(value)) return false
  return value.slice(1, -1).split('/').every((segment) => {
    if (!segment) return false
    try {
      const decoded = decodeURIComponent(segment)
      return decoded !== '.' && decoded !== '..' && !decoded.includes('/') && !decoded.includes('\\')
    } catch { return false }
  })
}, 'must be a safe absolute base path ending in /')

export const fieldList = z.array(z.enum(['nick', 'mail', 'link'])).max(3)
