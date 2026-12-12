import type { AuroraLocale, AuroraMessages } from './types.ts'
import { defaultLocale, localeSegments, messages } from './messages.ts'

export function normalizeLocale(value: string | undefined): AuroraLocale {
  const normalized = value?.trim().toLowerCase().replace(/_/g, '-')
  return normalized === 'zh-cn' || normalized === 'cn' || normalized === 'zh' || normalized?.startsWith('zh-hans')
    ? 'zh-CN'
    : defaultLocale
}

export function messagesFor(locale: AuroraLocale): AuroraMessages { return messages[locale] }

export function t(locale: AuroraLocale, key: keyof AuroraMessages): string {
  return messagesFor(locale)[key]
}

export function localeFromSegment(segment: string | undefined): AuroraLocale | undefined {
  if (segment === undefined) return undefined
  if (segment === '') return 'en'
  return segment.toLowerCase() === localeSegments['zh-CN'] ? 'zh-CN' : undefined
}
