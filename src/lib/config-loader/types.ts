import type { AuroraConfigValue } from '../config-schema.ts'

export type DeepReadonly<T> = T extends (...args: never[]) => unknown ? T
  : T extends readonly (infer U)[] ? readonly DeepReadonly<U>[]
    : T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T

export type AuroraConfig = DeepReadonly<AuroraConfigValue>
export type RecordValue = Record<string, unknown>

export type LoaderOptions = {
  cwd?: string
  configPath?: string
  env?: NodeJS.ProcessEnv
  onWarning?: (message: string) => void
}
