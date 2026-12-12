export function asStringList(value: unknown): string[] {
  if (value == null || value === '') return []
  const values = Array.isArray(value) ? value : [value]
  return values.flatMap((item) => (Array.isArray(item) ? item : [item]))
    .map((item) => String(item).trim()).filter(Boolean)
}

export function asBoolean(value: unknown, fallback: boolean): boolean {
  if (value == null || value === '') return fallback
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    if (/^(false|no|off|0)$/i.test(value.trim())) return false
    if (/^(true|yes|on|1)$/i.test(value.trim())) return true
  }
  return Boolean(value)
}

export function slugify(value: string): string {
  return value.normalize('NFKC').trim().toLocaleLowerCase()
    .replace(/\+\+/g, '-plus-plus').replace(/#/g, '-sharp')
    .replace(/[\s_/]+/g, '-').replace(/[^\p{L}\p{N}\-]+/gu, '')
    .replace(/-+/g, '-').replace(/^-|-$/g, '')
}

export function categorySlug(value: string): string {
  return value.split('/').map((part) => slugify(part)).filter(Boolean).join('/')
}

export function excerptFromBody(body: string, limit = 160): string {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/<(script|style|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^[ \t]*:::(?:[a-z]+(?:[ \t]+[^\n]*)?)?[ \t]*$/gim, ' ')
    .replace(/^[ \t]*\|?(?:[ \t]*:?-+:?[ \t]*\|)+[ \t]*:?-+:?[ \t]*\|?[ \t]*$/gm, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi, ' ')
    .replace(/[#>*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > limit ? `${text.slice(0, limit).trimEnd()}…` : text
}

const CJK_PATTERN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu

export function countWords(body: string): number {
  if (!body) return 0
  const stripped = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/<(script|style|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi, ' ')
    .replace(/[#>*_`~|]/g, ' ')
  const cjk = stripped.match(CJK_PATTERN)?.length ?? 0
  const nonCjk = stripped.replace(CJK_PATTERN, ' ').trim()
  const words = nonCjk ? nonCjk.split(/\s+/).filter(Boolean).length : 0
  return cjk + words
}

export function readingMinutes(body: string): number {
  return Math.max(1, Math.ceil(Math.max(1, countWords(body)) / 260))
}

export function hasCodeBlocks(body: string): boolean {
  return /```|~~~|<pre\b|^(?: {4}|\t)\S/m.test(body)
}

export function sanitizeMarkdownForShare(body: string): string {
  if (!body) return ''
  return body
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe\s*>/gi, '')
    .replace(/<iframe\b[^>]*\/?>/gi, '')
    .replace(/<object\b[\s\S]*?<\/object\s*>/gi, '')
    .replace(/<embed\b[^>]*\/?>/gi, '')
    .replace(/\s+\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:javascript|vbscript)\s*:[^\s"')>]*/gi, '#')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
