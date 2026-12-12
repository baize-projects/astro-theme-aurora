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
  const highlight = /\{([\d, -]+)\}/.exec(raw)
  const spec = highlight ? highlight[1].replace(/\s+/g, '') : ''
  if (spec) properties['data-highlight-lines'] = spec
  return {
    properties,
    hasLineNumbers,
    highlightedLines: spec ? parseHighlightSet(spec, totalLines) : new Set<number>(),
  }
}

const contextCache = new WeakMap<object, ParsedFenceMetadata | null>()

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

/** Preserve the most common legacy fence metadata while keeping Shiki as the sole highlighter. */
export const shikiAuroraTransformer: NonNullable<ShikiConfig['transformers']>[number] = {
  name: 'aurora-fence-metadata',
  pre(node) {
    const parsed = resolveContextMeta(this)
    if (parsed) Object.assign(node.properties, parsed.properties)
  },
  line(node, lineNumber) {
    const parsed = resolveContextMeta(this)
    if (!parsed) return
    if (parsed.hasLineNumbers) node.properties['data-line'] = String(lineNumber)
    if (parsed.highlightedLines.has(lineNumber)) {
      const existing = node.properties.class
      node.properties.class = Array.isArray(existing)
        ? [...existing, 'highlighted-line']
        : typeof existing === 'string' && existing
          ? `${existing} highlighted-line`
          : 'line highlighted-line'
    }
  },
}
