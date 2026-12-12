import type { ShikiConfig } from 'astro'

function parseHighlightSet(spec: string): Set<number> {
  const lines = new Set<number>()
  for (const part of spec.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const range = /^(\d+)-(\d+)$/.exec(trimmed)
    if (range) {
      const start = Number(range[1])
      const end = Math.min(Number(range[2]), start + 500)
      for (let current = start; current <= end; current += 1) lines.add(current)
    } else if (/^\d+$/.test(trimmed)) {
      lines.add(Number(trimmed))
    }
  }
  return lines
}

function metadata(raw: string): {
  properties: Record<string, unknown>
  hasLineNumbers: boolean
  highlightedLines: Set<number>
} {
  const properties: Record<string, unknown> = {}
  const quoted = /(?:title|filename|file)=(?:"([^"]+)"|'([^']+)'|([^\s]+))/i.exec(raw)
  if (quoted) properties['data-code-title'] = quoted[1] || quoted[2] || quoted[3]
  const hasLineNumbers = /\b(?:line-numbers|lineNumbers|ln)\b/i.test(raw)
  if (hasLineNumbers) properties['data-line-numbers'] = ''
  const highlight = /\{([\d, -]+)\}/.exec(raw)
  const spec = highlight ? highlight[1].replace(/\s+/g, '') : ''
  if (spec) properties['data-highlight-lines'] = spec
  return { properties, hasLineNumbers, highlightedLines: spec ? parseHighlightSet(spec) : new Set<number>() }
}

/** Preserve the most common legacy fence metadata while keeping Shiki as the sole highlighter. */
export const shikiAuroraTransformer: NonNullable<ShikiConfig['transformers']>[number] = {
  name: 'aurora-fence-metadata',
  pre(node) {
    const raw = this.options.meta?.__raw
    if (typeof raw === 'string') Object.assign(node.properties, metadata(raw).properties)
  },
  line(node, lineNumber) {
    const raw = this.options.meta?.__raw
    if (typeof raw !== 'string') return
    const { hasLineNumbers, highlightedLines } = metadata(raw)
    if (hasLineNumbers) node.properties['data-line'] = String(lineNumber)
    if (highlightedLines.has(lineNumber)) {
      const existing = node.properties.class
      node.properties.class = Array.isArray(existing)
        ? [...existing, 'highlighted-line']
        : typeof existing === 'string' && existing
          ? `${existing} highlighted-line`
          : 'line highlighted-line'
    }
  },
}
