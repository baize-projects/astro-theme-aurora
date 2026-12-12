import { config } from './config.ts'

export interface CivilDateParts {
  year: number
  month: number
  day: number
}

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function getPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  const existing = formatterCache.get(timeZone)
  if (existing) return existing
  const created = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  formatterCache.set(timeZone, created)
  return created
}

export function civilDateParts(date: Date, timeZone = config.site.timezone): CivilDateParts {
  const parts = getPartsFormatter(timeZone).formatToParts(date)
  let year = date.getUTCFullYear()
  let month = date.getUTCMonth() + 1
  let day = date.getUTCDate()
  for (const part of parts) {
    if (part.type === 'year') year = Number(part.value)
    else if (part.type === 'month') month = Number(part.value)
    else if (part.type === 'day') day = Number(part.value)
  }
  return { year, month, day }
}

export function formatCivilDateIso(date: Date, timeZone = config.site.timezone): string {
  const { year, month, day } = civilDateParts(date, timeZone)
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function civilDateUtcEpoch(date: Date, timeZone = config.site.timezone): number {
  const { year, month, day } = civilDateParts(date, timeZone)
  return Date.UTC(year, month - 1, day)
}

export function formatDisplayDate(
  date: Date,
  locale: string,
  options: Intl.DateTimeFormatOptions = {},
  timeZone = config.site.timezone,
): string {
  return date.toLocaleDateString(locale, { timeZone, ...options })
}
