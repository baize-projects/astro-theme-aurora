import type { MarkdownNode } from './types.ts'

export function cloneInlineNode(node: MarkdownNode): MarkdownNode {
  return {
    ...node,
    ...(node.children ? { children: node.children.map(cloneInlineNode) } : {}),
  }
}

export function extractInlinePlainText(nodes?: MarkdownNode[]): string {
  if (!nodes?.length) return ''
  return nodes
    .map((child) => {
      if (typeof child.value === 'string') return child.value
      return extractInlinePlainText(child.children)
    })
    .join('')
}

export function hasNonEmptyInlineContent(children: MarkdownNode[]): boolean {
  return children.some((child) => child.type !== 'text' || Boolean(child.value?.trim()))
}

export function trimInlineEdges(children: MarkdownNode[]): MarkdownNode[] {
  const result = children.map(cloneInlineNode)
  while (result.length > 0 && result[0].type === 'text' && !result[0].value) result.shift()
  while (result.length > 0 && result[result.length - 1].type === 'text' && !result[result.length - 1].value) result.pop()
  const first = result[0]
  if (first?.type === 'text' && typeof first.value === 'string') {
    result[0] = { ...first, value: first.value.replace(/^[ \t\r\n]+/, '') }
  }
  const last = result[result.length - 1]
  if (last?.type === 'text' && typeof last.value === 'string') {
    result[result.length - 1] = { ...last, value: last.value.replace(/[ \t\r\n]+$/, '') }
  }
  return result.filter((child) => child.type !== 'text' || Boolean(child.value))
}

/**
 * Splits a paragraph's inline AST children across `\n` boundaries in `text` nodes
 * while preserving inline formatting nodes (`inlineCode`, `strong`, `emphasis`, `link`, `inlineMath`).
 */
export function splitParagraphLines(children?: MarkdownNode[]): MarkdownNode[][] {
  if (!children?.length) return []
  const lines: MarkdownNode[][] = [[]]
  for (const child of children) {
    if (child.type === 'text' && typeof child.value === 'string' && child.value.includes('\n')) {
      const segments = child.value.split(/\r?\n/)
      segments.forEach((seg, idx) => {
        if (idx > 0) lines.push([])
        if (seg.length > 0) lines[lines.length - 1].push({ ...child, value: seg })
      })
    } else if (child.type === 'break') {
      lines.push([])
    } else {
      lines[lines.length - 1].push(cloneInlineNode(child))
    }
  }
  return lines
}

export function joinInlineLines(lines: MarkdownNode[][]): MarkdownNode[] {
  const combined: MarkdownNode[] = []
  lines.forEach((line, idx) => {
    if (idx > 0) combined.push({ type: 'text', value: '\n' })
    for (const node of line) combined.push(cloneInlineNode(node))
  })
  return trimInlineEdges(combined)
}
