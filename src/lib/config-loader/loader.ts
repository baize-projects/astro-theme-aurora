import { readFileSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { AuroraConfigSchema } from '../config-schema.ts'
import type { AuroraConfig, LoaderOptions } from './types.ts'
import { deepFreeze, isRecord } from './helpers.ts'
import { normalizeLegacyConfig } from './legacy-normalizer.ts'
import { applyEnvironmentOverrides } from './env-overrides.ts'

function configError(error: unknown): string {
  if (error instanceof Error && 'issues' in error && Array.isArray((error as { issues?: unknown }).issues)) {
    const issues = (error as { issues: Array<{ path?: (string | number)[]; message?: string; code?: string; keys?: string[] }> }).issues
    return `Aurora configuration error:\n${issues.map((issue) => {
      const path = issue.path?.length ? issue.path.join('.') : '<root>'
      const message = issue.code === 'unrecognized_keys'
        ? `unknown key${(issue.keys?.length || 0) > 1 ? 's' : ''}: ${(issue.keys || []).join(', ')}`
        : issue.message || 'invalid value'
      return `  ${path}: ${message}`
    }).join('\n')}`
  }
  return error instanceof Error ? error.message : String(error)
}

export function loadAuroraConfig(options: LoaderOptions = {}): AuroraConfig {
  const cwd = options.cwd || process.cwd()
  const env = options.env || process.env
  const configuredPath = options.configPath || env.ASTRO_CONFIG_FILE || '_config.yml'
  const configPath = isAbsolute(configuredPath) ? configuredPath : resolve(cwd, configuredPath)
  let text: string | undefined
  try { text = readFileSync(configPath, 'utf8') } catch (error) {
    if (!isRecord(error) || error.code !== 'ENOENT') throw error
  }
  let parsed: unknown = {}
  if (text !== undefined) {
    try { parsed = parseYaml(text, { uniqueKeys: true, maxAliasCount: 20 }) ?? {} } catch (error) {
      const location = isRecord(error) && Array.isArray(error.linePos) && isRecord(error.linePos[0])
        ? ` (line ${error.linePos[0].line}, column ${error.linePos[0].col})` : ''
      // YAML parser messages include source excerpts. Never echo configuration
      // text here because a malformed legacy file may contain OAuth secrets.
      throw new Error(`Aurora configuration error\nUnable to parse ${configPath}${location}: invalid YAML syntax.`)
    }
  }
  const warn = (message: string) => (options.onWarning || console.warn)(`Aurora configuration warning: ${message}`)
  const compatible = normalizeLegacyConfig(parsed, warn)
  const overridden = applyEnvironmentOverrides(compatible, env, warn)
  const requestedProvider = isRecord(overridden) && isRecord(overridden.comments) ? overridden.comments.provider : undefined
  if (requestedProvider === 'gitalk') {
    const site = isRecord(overridden) && isRecord(overridden.site) ? overridden.site : {}
    const chinese = site.language === 'zh-CN'
    const message = chinese
      ? 'Aurora 配置错误：\ncomments.provider: gitalk 已不受 Aurora 3 支持。上游浏览器运行时依赖 Aurora 不会暴露的 OAuth 客户端密钥。GitHub 评论请迁移到 giscus；也可使用 Waline、Twikoo 或 Valine。参见 MIGRATION.md。'
      : 'Aurora configuration error:\ncomments.provider: gitalk is no longer supported in Aurora 3. Its upstream browser runtime requires an OAuth client secret that Aurora does not expose. For GitHub-hosted comments, migrate to giscus; Waline, Twikoo, and Valine are also available. See MIGRATION.md.'
    throw new Error(message)
  }
  const result = AuroraConfigSchema.safeParse(overridden)
  if (!result.success) throw new Error(configError(result.error))
  if (result.data.siteMeta.cdn === 'cn' && result.data.comments.waline.reaction) {
    warn('comments.waline.reaction: true is unavailable with site_meta.cdn: cn; Waline reaction is disabled because its default images load from a public static CDN.')
    result.data.comments.waline.reaction = false
  }
  return deepFreeze(result.data)
}
