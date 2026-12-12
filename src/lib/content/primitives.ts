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

function stripInlineCodeSpans(text: string): string {
  const parts: string[] = []
  let cursor = 0
  while (cursor < text.length) {
    const tickStart = text.indexOf('`', cursor)
    if (tickStart === -1) {
      parts.push(text.slice(cursor))
      break
    }
    if (tickStart > cursor) {
      parts.push(text.slice(cursor, tickStart))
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
      parts.push(ticks)
      cursor = tickEnd
    } else {
      parts.push(' ')
      cursor = matchedClose
    }
  }
  return parts.join('')
}

function paragraphHasDollarMath(paragraph: string): boolean {
  const clean = stripInlineCodeSpans(paragraph)
  if (!clean.includes('$')) return false
  let i = 0
  while (i < clean.length) {
    const ch = clean[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch !== '$') {
      i += 1
      continue
    }
    let runEnd = i
    while (runEnd < clean.length && clean[runEnd] === '$') runEnd += 1
    const runLen = runEnd - i
    // Search for a matching unescaped dollar run of equal length in the same paragraph (remark-math@6 / micromark-extension-math rule)
    let j = runEnd
    let contentChars = 0
    while (j < clean.length) {
      if (clean[j] === '\\') {
        contentChars += 2
        j += 2
        continue
      }
      if (clean[j] === '$') {
        let closeEnd = j
        while (closeEnd < clean.length && clean[closeEnd] === '$') closeEnd += 1
        const closeLen = closeEnd - j
        if (closeLen === runLen && (runLen >= 2 || contentChars > 0)) {
          return true
        }
        contentChars += closeLen
        j = closeEnd
        continue
      }
      contentChars += 1
      j += 1
    }
    i = runEnd
  }
  return false
}

export function hasMathBlocks(body: string): boolean {
  if (!body || !body.includes('$')) return false
  const lines = body.split(/\r?\n/)
  const proseParagraphs: string[][] = [[]]
  let activeFenceChar = ''
  let activeFenceLen = 0
  let inFlowMath = false
  let prevLineBlankOrIndentedCode = true

  for (const rawLine of lines) {
    const unquoted = rawLine.replace(/^(?:[ \t]{0,3}>[ \t]?)+/, '')
    if (activeFenceChar) {
      const closePattern = new RegExp(`^[ \\t]{0,3}${activeFenceChar}{${activeFenceLen},}[ \\t]*$`)
      if (closePattern.test(unquoted)) {
        activeFenceChar = ''
        activeFenceLen = 0
      }
      continue
    }

    const openFence = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/.exec(unquoted)
    if (openFence && !(openFence[1][0] === '`' && openFence[2].includes('`'))) {
      activeFenceChar = openFence[1][0]
      activeFenceLen = openFence[1].length
      prevLineBlankOrIndentedCode = false
      continue
    }

    if (/^[ \t]*$/.test(unquoted)) {
      if (proseParagraphs[proseParagraphs.length - 1].length > 0) {
        proseParagraphs.push([])
      }
      prevLineBlankOrIndentedCode = true
      continue
    }

    if (prevLineBlankOrIndentedCode && /^(?: {4}|\t)/.test(unquoted)) {
      continue
    }
    prevLineBlankOrIndentedCode = false

    const flowMathFence = /^[ \t]{0,3}\$\$/.exec(unquoted)
    if (flowMathFence) {
      if (inFlowMath) return true
      // Single-line `$$ ... $$`
      const trimmed = unquoted.trim()
      if (trimmed.length > 4 && trimmed.startsWith('$$') && trimmed.endsWith('$$')) return true
      inFlowMath = true
      continue
    }
    if (inFlowMath) continue

    proseParagraphs[proseParagraphs.length - 1].push(unquoted)
  }

  return proseParagraphs.some((linesInPara) => linesInPara.length > 0 && paragraphHasDollarMath(linesInPara.join('\n')))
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
