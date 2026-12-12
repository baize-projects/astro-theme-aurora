import type { DeepReadonly, RecordValue } from './types.ts'

export const isRecord = (value: unknown): value is RecordValue =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export const own = (object: RecordValue, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key)

export const firstDefined = (...values: unknown[]) =>
  values.find((value) => value !== undefined && value !== null)

export function setIfMissing(target: RecordValue, key: string, value: unknown) {
  if (!own(target, key) && value !== undefined) target[key] = value
}

export function camelToSnakeKeys(value: RecordValue, pairs: Record<string, string>): RecordValue {
  const result = { ...value }
  for (const [oldKey, newKey] of Object.entries(pairs)) {
    if (own(result, oldKey)) {
      setIfMissing(result, newKey, result[oldKey])
      delete result[oldKey]
    }
  }
  return result
}

export function normalizeLegacyLocale(value: unknown) {
  if (typeof value !== 'string') return value
  const normalized = value.trim().toLowerCase().replace(/_/g, '-')
  if (
    normalized === 'zh-tw'
    || normalized === 'tw'
    || normalized === 'zh-hk'
    || normalized === 'zh-mo'
    || normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW'
  }
  if (
    normalized === 'zh'
    || normalized === 'cn'
    || normalized === 'zh-cn'
    || normalized === 'zh-sg'
    || normalized.startsWith('zh-hans')
  ) {
    return 'zh-CN'
  }
  return value
}

export function deepFreeze<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child)
  }
  return value as DeepReadonly<T>
}
