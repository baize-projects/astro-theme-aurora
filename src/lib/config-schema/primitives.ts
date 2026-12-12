import { z } from 'zod'

export const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
  } catch { return false }
}

export const httpUrl = z.string().trim().url().refine(isHttpUrl, 'must be an absolute http(s) URL')

export const safeExternalHref = z.string().trim().min(1).refine((value) =>
  isHttpUrl(value) || /^(?:mailto|tel):[^\s]+$/i.test(value),
  'must use http, https, mailto, or tel',
)

export const assetReference = z.string().trim().refine((value) => {
  if (!value) return true
  if (/^(?:https?:\/\/)/i.test(value)) return isHttpUrl(value)
  return value.startsWith('/') && !value.startsWith('//') && !/[\u0000-\u001f]/.test(value)
}, 'must be a site-relative path or an absolute http(s) URL')

export const color = z.string().regex(/^#[\da-f]{3,4}(?:[\da-f]{2}){0,2}$/i, 'must be a supported hexadecimal color')

export const locale = z.enum(['en', 'zh-CN'])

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
