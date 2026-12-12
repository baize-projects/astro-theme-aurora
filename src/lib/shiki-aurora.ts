import type { ShikiConfig } from 'astro'

const MAX_SUPPORTED_LINE = 50_000
const MAX_RANGE_SPAN = 500

export function parseHighlightSet(spec: string, maxLine = MAX_SUPPORTED_LINE): Set<number> {
  const lines = new Set<number>()
  const effectiveCap = Math.max(1, Math.min(maxLine, MAX_SUPPORTED_LINE))
  for (const part of spec.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const range = /^(\d+)-(\d+)$/.exec(trimmed)
    if (range) {
      if (range[1].length > 7 || range[2].length > 7) continue
      const start = Number(range[1])
      const end = Number(range[2])
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || start > effectiveCap) {
        continue
      }
      const clampedEnd = Math.min(end, effectiveCap, start + MAX_RANGE_SPAN)
      const span = clampedEnd - start
      for (let offset = 0; offset <= span; offset += 1) {
        lines.add(start + offset)
      }
    } else if (/^\d{1,7}$/.test(trimmed)) {
      const single = Number(trimmed)
      if (Number.isSafeInteger(single) && single >= 1 && single <= effectiveCap) {
        lines.add(single)
      }
    }
  }
  return lines
}

interface ParsedFenceMetadata {
  properties: Record<string, unknown>
  hasLineNumbers: boolean
  highlightedLines: Set<number>
}

export function parseFenceMetadata(raw: string, totalLines = MAX_SUPPORTED_LINE): ParsedFenceMetadata {
  const properties: Record<string, unknown> = {}
  const quoted = /(?:title|filename|file)=(?:"([^"]+)"|'([^']+)'|([^\s]+))/i.exec(raw)
  if (quoted) properties['data-code-title'] = quoted[1] || quoted[2] || quoted[3]
  const hasLineNumbers = /\b(?:line-numbers|lineNumbers|ln)\b/i.test(raw)
  if (hasLineNumbers) properties['data-line-numbers'] = ''
  if (/\bexpand\b/i.test(raw)) properties['data-code-expand'] = ''
  const collapse = /\bcollapse(?:=(\d{1,4}))?\b/i.exec(raw)
  if (collapse) properties['data-code-collapse'] = collapse[1] || ''
  const highlight = /\{([\d, -]+)\}/.exec(raw)
  const spec = highlight ? highlight[1].replace(/\s+/g, '') : ''
  if (spec) properties['data-highlight-lines'] = spec
  return {
    properties,
    hasLineNumbers,
    highlightedLines: spec ? parseHighlightSet(spec, totalLines) : new Set<number>(),
  }
}

export interface ExtractedCodeDirectives {
  cleanedCode: string
  lineClasses: Map<number, string[]>
  hasFocusedLines: boolean
}

const TRAILING_DIRECTIVE_COMMENT = /[ \t]*(?:(?:\/\/|#|--)[ \t]*((?:\[!code[ \t]+(?:\+\+|--|focus|warning|error)\][ \t]*)+)|\/\*[ \t]*((?:\[!code[ \t]+(?:\+\+|--|focus|warning|error)\][ \t]*)+)\*\/|<!--[ \t]*((?:\[!code[ \t]+(?:\+\+|--|focus|warning|error)\][ \t]*)+)-->)[ \t]*\r?$/i
const SINGLE_DIRECTIVE_TOKEN = /\[!code[ \t]+(\+\+|--|focus|warning|error)\]/gi

const DIRECTIVE_CLASS_MAP: Record<string, string> = {
  '++': 'diff-add',
  '--': 'diff-remove',
  focus: 'focused-line',
  warning: 'warning-line',
  error: 'error-line',
}

export function extractCodeDirectives(source: string): ExtractedCodeDirectives {
  const rawLines = source.split('\n')
  const lineClasses = new Map<number, string[]>()
  let hasFocusedLines = false

  const cleanedLines = rawLines.map((line, index) => {
    const match = TRAILING_DIRECTIVE_COMMENT.exec(line)
    if (!match) return line
    const payload = match[1] || match[2] || match[3] || ''
    const classes: string[] = []
    SINGLE_DIRECTIVE_TOKEN.lastIndex = 0
    let tokenMatch: RegExpExecArray | null
    while ((tokenMatch = SINGLE_DIRECTIVE_TOKEN.exec(payload)) !== null) {
      const key = tokenMatch[1].toLowerCase()
      const cls = DIRECTIVE_CLASS_MAP[key]
      if (cls && !classes.includes(cls)) classes.push(cls)
      if (key === 'focus') hasFocusedLines = true
    }
    if (classes.length > 0) lineClasses.set(index + 1, classes)
    const trailingCr = line.endsWith('\r') ? '\r' : ''
    return `${line.slice(0, match.index)}${trailingCr}`
  })

  return {
    cleanedCode: cleanedLines.join('\n'),
    lineClasses,
    hasFocusedLines,
  }
}

const contextCache = new WeakMap<object, ParsedFenceMetadata | null>()
const directiveCache = new WeakMap<object, ExtractedCodeDirectives>()

function appendClass(properties: Record<string, unknown>, extraClasses: readonly string[]) {
  if (extraClasses.length === 0) return
  const existing = properties.class
  const current = Array.isArray(existing)
    ? existing.map(String)
    : typeof existing === 'string' && existing
      ? existing.split(/\s+/)
      : []
  for (const cls of extraClasses) {
    if (!current.includes(cls)) current.push(cls)
  }
  properties.class = current.join(' ')
}

function resolveContextMeta(ctx: { options: { meta?: { __raw?: string } }; source?: string }): ParsedFenceMetadata | null {
  if (contextCache.has(ctx)) return contextCache.get(ctx) ?? null
  const raw = ctx.options.meta?.__raw
  if (typeof raw !== 'string' || !raw.trim()) {
    contextCache.set(ctx, null)
    return null
  }
  const lineCount = typeof ctx.source === 'string' ? ctx.source.split('\n').length : MAX_SUPPORTED_LINE
  const parsed = parseFenceMetadata(raw, lineCount)
  contextCache.set(ctx, parsed)
  return parsed
}

/** Preserve legacy fence metadata and line-level `[!code ++/--/focus]` directives with Shiki. */
export const shikiAuroraTransformer: NonNullable<ShikiConfig['transformers']>[number] = {
  name: 'aurora-fence-metadata',
  preprocess(code) {
    if (!code.includes('[!code')) return code
    const extracted = extractCodeDirectives(code)
    directiveCache.set(this.meta || this, extracted)
    return extracted.cleanedCode
  },
  pre(node) {
    const parsed = resolveContextMeta(this)
    if (parsed) Object.assign(node.properties, parsed.properties)
    const directives = directiveCache.get(this.meta || this)
    if (directives?.hasFocusedLines) {
      appendClass(node.properties, ['has-focused-lines'])
    }
  },
  line(node, lineNumber) {
    const parsed = resolveContextMeta(this)
    const directives = directiveCache.get(this.meta || this)
    const extraClasses: string[] = []
    if (parsed?.hasLineNumbers) node.properties['data-line'] = String(lineNumber)
    if (parsed?.highlightedLines.has(lineNumber)) extraClasses.push('highlighted-line')
    const lineDirs = directives?.lineClasses.get(lineNumber)
    if (lineDirs) extraClasses.push(...lineDirs)
    if (extraClasses.length > 0) {
      if (!node.properties.class) node.properties.class = 'line'
      appendClass(node.properties, extraClasses)
    }
  },
}
