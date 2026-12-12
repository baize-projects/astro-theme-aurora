import {
  cloneInlineNode,
  extractInlinePlainText,
  hasNonEmptyInlineContent,
  joinInlineLines,
  splitParagraphLines,
  trimInlineEdges,
} from './inline-lines.ts'
import type { MarkdownNode, ParsedOpenFence } from './types.ts'

const openFenceLinePattern = /^[ \t]*:::[ \t]*(tip|warning|danger|details|code-group|youtube|bilibili|codepen)(?:[ \t]+(.*))?$/i
const closeFenceLinePattern = /^[ \t]*:::[ \t]*$/

export function fenceMetadata(meta: string): Record<string, string> {
  const result: Record<string, string> = {}
  const quoted = /(?:title|filename|file)=(?:"([^"]+)"|'([^']+)'|([^\s]+))/gi
  for (const match of meta.matchAll(quoted)) result['data-code-title'] = match[1] || match[2] || match[3]
  if (/\b(?:line-numbers|lineNumbers|ln)\b/i.test(meta)) result['data-line-numbers'] = ''
  if (/\bexpand\b/i.test(meta)) result['data-code-expand'] = ''
  const collapse = /\bcollapse(?:=(\d{1,4}))?\b/i.exec(meta)
  if (collapse) result['data-code-collapse'] = collapse[1] || ''
  const highlight = meta.match(/\{([\d, -]+)\}/)
  if (highlight) result['data-highlight-lines'] = highlight[1].replace(/\s+/g, '')
  return result
}

export function parseOpenFenceLine(line: MarkdownNode[]): ParsedOpenFence | null {
  if (line.length === 0) return null
  const first = line[0]
  if (first.type !== 'text' || typeof first.value !== 'string') return null
  const match = openFenceLinePattern.exec(first.value)
  if (!match) return null

  const kind = match[1].toLowerCase()
  const restFirst = (match[2] ?? '').replace(/^[ \t]+/, '')
  const rawTitleNodes: MarkdownNode[] = []
  if (restFirst) rawTitleNodes.push({ ...first, value: restFirst })
  for (let i = 1; i < line.length; i += 1) rawTitleNodes.push(cloneInlineNode(line[i]))

  let selfClosedSingleLine = false
  if (rawTitleNodes.length > 0) {
    const tail = rawTitleNodes[rawTitleNodes.length - 1]
    if (tail.type === 'text' && typeof tail.value === 'string' && /(?:^|[ \t]):::[ \t]*$/.test(tail.value)) {
      selfClosedSingleLine = true
      rawTitleNodes[rawTitleNodes.length - 1] = {
        ...tail,
        value: tail.value.replace(/[ \t]*:::[ \t]*$/, ''),
      }
    }
  }

  const titleNodes = trimInlineEdges(rawTitleNodes)
  const titleText = extractInlinePlainText(titleNodes).trim()
  return { kind, titleNodes, titleText, selfClosedSingleLine }
}

export function isCloseFenceLine(line: MarkdownNode[]): boolean {
  if (line.length !== 1) return false
  const only = line[0]
  return only.type === 'text' && typeof only.value === 'string' && closeFenceLinePattern.test(only.value)
}

function countNetOpenFencesInTree(nodes?: MarkdownNode[]): number {
  if (!nodes?.length) return 0
  let net = 0
  for (const node of nodes) {
    if (node.type === 'paragraph') {
      const lines = splitParagraphLines(node.children)
      for (const line of lines) {
        const opened = parseOpenFenceLine(line)
        if (opened) {
          if (!opened.selfClosedSingleLine) net += 1
        } else if (isCloseFenceLine(line)) {
          net = Math.max(0, net - 1)
        }
      }
    } else if (node.children?.length) {
      net += countNetOpenFencesInTree(node.children)
    }
  }
  return net
}

function isTrailingCloseFenceTableRow(row: MarkdownNode): boolean {
  if (row.type !== 'tableRow' || !row.children?.length) return false
  const firstCellText = extractInlinePlainText(row.children[0].children).trim()
  if (!closeFenceLinePattern.test(firstCellText)) return false
  for (let i = 1; i < row.children.length; i += 1) {
    if (extractInlinePlainText(row.children[i].children).trim() !== '') return false
  }
  return true
}

/**
 * Peels trailing `:::` close-fence lines absorbed into GFM tables, lists, or
 * lazy-continuation blockquotes (when the inner block itself has no unclosed container).
 */
function peelTrailingCloseFences(node: MarkdownNode): { node?: MarkdownNode; closeCount: number } {
  if (node.type === 'table' && node.children?.length) {
    let closeCount = 0
    let end = node.children.length
    while (end > 1 && isTrailingCloseFenceTableRow(node.children[end - 1])) {
      closeCount += 1
      end -= 1
    }
    if (closeCount > 0) {
      return {
        node: { ...node, children: node.children.slice(0, end) },
        closeCount,
      }
    }
    return { node, closeCount: 0 }
  }

  if (node.type === 'paragraph' && node.children?.length) {
    const lines = splitParagraphLines(node.children)
    let closeCount = 0
    while (lines.length > 0 && isCloseFenceLine(lines[lines.length - 1])) {
      lines.pop()
      closeCount += 1
    }
    if (closeCount === 0) return { node, closeCount: 0 }
    const remaining = joinInlineLines(lines)
    return {
      node: hasNonEmptyInlineContent(remaining) ? { ...node, children: remaining } : undefined,
      closeCount,
    }
  }

  if ((node.type === 'list' || node.type === 'listItem' || node.type === 'blockquote') && node.children?.length) {
    if (countNetOpenFencesInTree(node.children) > 0) {
      return { node, closeCount: 0 }
    }
    const nextChildren = [...node.children]
    let totalClosed = 0
    while (nextChildren.length > 0) {
      const lastIdx = nextChildren.length - 1
      const peeled = peelTrailingCloseFences(nextChildren[lastIdx])
      if (peeled.closeCount === 0) break
      totalClosed += peeled.closeCount
      if (peeled.node) {
        nextChildren[lastIdx] = peeled.node
        break
      } else {
        nextChildren.pop()
      }
    }
    if (totalClosed > 0) {
      return {
        node: nextChildren.length > 0 ? { ...node, children: nextChildren } : undefined,
        closeCount: totalClosed,
      }
    }
  }

  return { node, closeCount: 0 }
}

/**
 * Normalizes multi-line paragraphs containing container fence lines (`:::kind` / `:::`)
 * and trailing table/list/blockquote close fences into standalone block nodes so
 * arbitrarily nested containers resolve cleanly with exact depth tracking.
 */
export function normalizeFenceBoundaries(nodes: MarkdownNode[]): MarkdownNode[] {
  const normalized: MarkdownNode[] = []

  for (const node of nodes) {
    if (node.type === 'paragraph' && node.children?.length) {
      const lines = splitParagraphLines(node.children)
      const hasFenceLine = lines.some((line) => Boolean(parseOpenFenceLine(line)) || isCloseFenceLine(line))
      if (!hasFenceLine || lines.length <= 1) {
        normalized.push(node)
        continue
      }

      let proseAccumulator: MarkdownNode[][] = []
      const flushProse = () => {
        if (proseAccumulator.length === 0) return
        const joined = joinInlineLines(proseAccumulator)
        if (hasNonEmptyInlineContent(joined)) {
          normalized.push({ type: 'paragraph', children: joined })
        }
        proseAccumulator = []
      }

      for (const line of lines) {
        if (parseOpenFenceLine(line) || isCloseFenceLine(line)) {
          flushProse()
          normalized.push({ type: 'paragraph', children: line })
        } else {
          proseAccumulator.push(line)
        }
      }
      flushProse()
      continue
    }

    if (node.type === 'table' || node.type === 'list' || node.type === 'blockquote') {
      const peeled = peelTrailingCloseFences(node)
      if (peeled.closeCount > 0) {
        if (peeled.node) normalized.push(peeled.node)
        for (let c = 0; c < peeled.closeCount; c += 1) {
          normalized.push({ type: 'paragraph', children: [{ type: 'text', value: ':::' }] })
        }
        continue
      }
    }

    normalized.push(node)
  }

  return normalized
}

export function parseStandaloneOpenParagraph(node: MarkdownNode): ParsedOpenFence | null {
  if (node.type !== 'paragraph' || !node.children?.length) return null
  const lines = splitParagraphLines(node.children)
  if (lines.length !== 1) return null
  return parseOpenFenceLine(lines[0])
}

export function isStandaloneCloseParagraph(node: MarkdownNode): boolean {
  if (node.type !== 'paragraph' || !node.children?.length) return false
  const lines = splitParagraphLines(node.children)
  return lines.length === 1 && isCloseFenceLine(lines[0])
}
