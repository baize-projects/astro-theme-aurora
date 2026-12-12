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

export function hasMermaidBlocks(body: string): boolean {
  return /^[ \t]{0,3}(?:`{3,}|~{3,})[ \t]*mermaid\b/im.test(body)
}

export function hasMathBlocks(body: string): boolean {
  if (!body) return false
  // Strip fenced code blocks and inline code spans so shell variables like `$1` and `$HOME` do not false-positive
  const stripped = body
    .replace(/^[ \t]{0,3}`{3,}[\s\S]*?^[ \t]{0,3}`{3,}[ \t]*$/gm, ' ')
    .replace(/^[ \t]{0,3}~{3,}[\s\S]*?^[ \t]{0,3}~{3,}[ \t]*$/gm, ' ')
    .replace(/`+[^`\n]*`+/g, ' ')
  if (!stripped.includes('$') && !stripped.includes('\\(') && !stripped.includes('\\[')) return false
  if (/\$\$[\s\S]+?\$\$/.test(stripped)) return true
  if (/\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/.test(stripped)) return true
  return /(?:^|[^\\$])\$(?!\s)(?:[^$\n\\]|\\.)*?(?<!\s|\\)\$/.test(stripped)
}

export interface SanitizeMarkdownOptions {
  origin?: string | URL
  baseUrl?: string
}

function normalizeExportTargetUrl(rawUrl: string, options: SanitizeMarkdownOptions): string {
  const unwrapped = rawUrl.startsWith('<') && rawUrl.endsWith('>') ? rawUrl.slice(1, -1).trim() : rawUrl.trim()
  const controlStripped = unwrapped.replace(/[\u0000-\u0020\u007f]+/g, '')
  if (!controlStripped) return rawUrl
  if (/^[a-z][a-z\d+.-]*:/i.test(controlStripped)) {
    if (!/^(?:https?:|mailto:|tel:)/i.test(controlStripped)) {
      return rawUrl.startsWith('<') ? '<#>' : '#'
    }
    return rawUrl
  }
  if (controlStripped.startsWith('/') && !controlStripped.startsWith('//') && options.origin) {
    const cleanBase = options.baseUrl && options.baseUrl !== '/'
      ? `/${options.baseUrl.replace(/^\/+|\/+$/g, '')}`
      : ''
    const alreadyPrefixed = cleanBase && (unwrapped === cleanBase || unwrapped.startsWith(`${cleanBase}/`))
    const withBase = alreadyPrefixed ? unwrapped : `${cleanBase}${unwrapped}`
    try {
      const resolved = new URL(withBase, options.origin).toString()
      return rawUrl.startsWith('<') ? `<${resolved}>` : resolved
    } catch {
      return rawUrl
    }
  }
  return rawUrl
}

function sanitizeProseSegment(segment: string, options: SanitizeMarkdownOptions): string {
  const withoutDangerousBlocks = segment
    .replace(/<(script|style|iframe|object|form|frameset|applet)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(?:script|style|iframe|object|embed|link|meta|base|form|input|textarea|frame|frameset|applet|portal)\b[^>]*\/?>/gi, '')

  // Sanitize remaining raw HTML opening tags
  const cleanedHtmlTags = withoutDangerousBlocks.replace(/<([a-z][a-z0-9-]*)(\s[^>]*?)?(\/?)>/gi, (_full, tag: string, attrs: string | undefined, selfClose: string) => {
    if (!attrs) return `<${tag}${selfClose}>`
    const cleanedAttrs = attrs
      .replace(/\s+(?:on[a-z]+|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(\s+(?:href|src|poster|action|formaction|cite)\s*=\s*)(["'])([^"']*)\2/gi, (_m, prefix: string, quote: string, urlVal: string) => {
        return `${prefix}${quote}${normalizeExportTargetUrl(urlVal, options)}${quote}`
      })
      .replace(/(\s+(?:href|src|poster|action|formaction|cite)\s*=\s*)([^\s"'>]+)/gi, (_m, prefix: string, urlVal: string) => {
        return `${prefix}"${normalizeExportTargetUrl(urlVal, options)}"`
      })
    return `<${tag}${cleanedAttrs}${selfClose}>`
  })

  // Sanitize Markdown inline links/images: [label](url "title")
  const cleanedInlineLinks = cleanedHtmlTags.replace(
    /(!?\[(?:[^\]\\]|\\.)*\])\(\s*(<[^>]*>|[^)\s]+)([^)]*)\)/g,
    (_m, label: string, target: string, rest: string) => `${label}(${normalizeExportTargetUrl(target, options)}${rest})`,
  )

  // Sanitize Markdown reference link definitions: [id]: url "title"
  return cleanedInlineLinks.replace(
    /^([ \t]{0,3}\[[^\]\n]+\]:[ \t]*)(<[^>]+>|\S+)(.*)$/gm,
    (_m, prefix: string, target: string, rest: string) => `${prefix}${normalizeExportTargetUrl(target, options)}${rest}`,
  )
}

function sanitizeOutsideInlineCode(text: string, options: SanitizeMarkdownOptions): string {
  const parts: string[] = []
  let cursor = 0
  while (cursor < text.length) {
    const tickStart = text.indexOf('`', cursor)
    if (tickStart === -1) {
      parts.push(sanitizeProseSegment(text.slice(cursor), options))
      break
    }
    if (tickStart > cursor) {
      parts.push(sanitizeProseSegment(text.slice(cursor, tickStart), options))
    }
    let tickEnd = tickStart
    while (tickEnd < text.length && text[tickEnd] === '`') tickEnd += 1
    const tickLen = tickEnd - tickStart
    const ticks = '`'.repeat(tickLen)
    let searchFrom = tickEnd
    let matchedClose = -1
    while (searchFrom < text.length) {
      const candidate = text.indexOf(ticks, searchFrom)
      if (candidate === -1) break
      const beforeOk = candidate === 0 || text[candidate - 1] !== '`'
      const afterIdx = candidate + tickLen
      const afterOk = afterIdx >= text.length || text[afterIdx] !== '`'
      if (beforeOk && afterOk) {
        matchedClose = afterIdx
        break
      }
      searchFrom = candidate + 1
    }
    if (matchedClose === -1) {
      // Unmatched backtick run: treat the backticks literally and continue
      parts.push(ticks)
      cursor = tickEnd
    } else {
      // Preserve inline code span 100% verbatim!
      parts.push(text.slice(tickStart, matchedClose))
      cursor = matchedClose
    }
  }
  return parts.join('')
}

/**
 * Cleans Markdown for reader export (`Copy Markdown`, `AI Summary`, `llms-full.txt`)
 * while preserving fenced code blocks and inline code spans verbatim.
 */
export function sanitizeMarkdownForShare(body: string, options: SanitizeMarkdownOptions = {}): string {
  if (!body) return ''
  const lines = body.split('\n')
  const output: string[] = []
  let proseBuffer: string[] = []
  let activeFenceChar = ''
  let activeFenceLen = 0

  const flushProse = () => {
    if (proseBuffer.length === 0) return
    output.push(sanitizeOutsideInlineCode(proseBuffer.join('\n'), options))
    proseBuffer = []
  }

  for (const line of lines) {
    if (!activeFenceChar) {
      const openMatch = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/.exec(line)
      if (openMatch && !(openMatch[1][0] === '`' && openMatch[2].includes('`'))) {
        flushProse()
        activeFenceChar = openMatch[1][0]
        activeFenceLen = openMatch[1].length
        output.push(line)
        continue
      }
      proseBuffer.push(line)
    } else {
      output.push(line)
      const closePattern = new RegExp(`^[ \\t]{0,3}${activeFenceChar}{${activeFenceLen},}[ \\t]*$`)
      if (closePattern.test(line)) {
        activeFenceChar = ''
        activeFenceLen = 0
      }
    }
  }
  flushProse()

  return output.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}
