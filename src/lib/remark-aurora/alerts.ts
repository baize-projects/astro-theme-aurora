import {
  cloneInlineNode,
  hasNonEmptyInlineContent,
  joinInlineLines,
  splitParagraphLines,
  trimInlineEdges,
} from './inline-lines.ts'
import type { MarkdownNode } from './types.ts'

const githubAlertLinePattern = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+(.*))?$/i

const alertLabels: Record<string, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
}

export function transformGithubAlert(node: MarkdownNode): MarkdownNode {
  if (node.type !== 'blockquote' || !node.children?.length) return node
  const firstBlock = node.children[0]
  if (firstBlock?.type !== 'paragraph' || !firstBlock.children?.length) return node

  const lines = splitParagraphLines(firstBlock.children)
  if (lines.length === 0 || lines[0].length === 0) return node
  const firstInline = lines[0][0]
  if (firstInline.type !== 'text' || typeof firstInline.value !== 'string') return node

  const match = githubAlertLinePattern.exec(firstInline.value)
  if (!match) return node

  const kind = match[1].toLowerCase()
  const restFirst = (match[2] ?? '').replace(/^[ \t]+/, '')
  const rawTitleNodes: MarkdownNode[] = []
  if (restFirst) rawTitleNodes.push({ ...firstInline, value: restFirst })
  for (let i = 1; i < lines[0].length; i += 1) rawTitleNodes.push(cloneInlineNode(lines[0][i]))
  const cleanedTitleNodes = trimInlineEdges(rawTitleNodes)
  const titleChildren: MarkdownNode[] = cleanedTitleNodes.length > 0
    ? cleanedTitleNodes
    : [{ type: 'text', value: alertLabels[kind] || kind.toUpperCase() }]

  const remainingBodyLines = lines.slice(1)
  const cleanedFirstBody = joinInlineLines(remainingBodyLines)

  const titleParagraph: MarkdownNode = {
    type: 'paragraph',
    data: { hProperties: { className: ['aurora-alert__title'] } },
    children: [{ type: 'strong', children: titleChildren }],
  }
  const nextChildren: MarkdownNode[] = [titleParagraph]
  if (hasNonEmptyInlineContent(cleanedFirstBody)) {
    nextChildren.push({ type: 'paragraph', children: cleanedFirstBody })
  }
  nextChildren.push(...node.children.slice(1))
  return {
    ...node,
    children: nextChildren,
    data: {
      ...(node.data || {}),
      hProperties: { className: ['aurora-container', 'aurora-alert', `aurora-alert--${kind}`] },
    },
  }
}
