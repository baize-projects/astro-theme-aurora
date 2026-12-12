import type { AuroraLocale, AuroraMessages } from './types.ts'
import { defaultLocale, localeSegments, messages } from './messages.ts'

export function normalizeLocale(value: string | undefined): AuroraLocale {
  const normalized = value?.trim().toLowerCase().replace(/_/g, '-')
  if (
    normalized === 'zh-tw'
    || normalized === 'tw'
    || normalized === 'zh-hk'
    || normalized === 'zh-mo'
    || normalized?.startsWith('zh-hant')
  ) {
    return 'zh-TW'
  }
  if (
    normalized === 'zh-cn'
    || normalized === 'cn'
    || normalized === 'zh'
    || normalized === 'zh-sg'
    || normalized?.startsWith('zh-hans')
  ) {
    return 'zh-CN'
  }
  return defaultLocale
}

export function messagesFor(locale: AuroraLocale): AuroraMessages { return messages[locale] }

export function t(locale: AuroraLocale, key: keyof AuroraMessages): string {
  return messagesFor(locale)[key]
}

export function localeFromSegment(segment: string | undefined): AuroraLocale | undefined {
  if (segment === undefined) return undefined
  if (segment === '') return 'en'
  const lower = segment.toLowerCase()
  if (lower === localeSegments['zh-CN']) return 'zh-CN'
  if (lower === localeSegments['zh-TW']) return 'zh-TW'
  return undefined
}
