import { renderStaticMermaidSvg } from './mermaid-lite.ts'
import { rewriteSrcset } from './rehype-base-path.ts'

interface MarkdownNode {
  type?: string
  lang?: string | null
  value?: string
  meta?: string | null
  children?: MarkdownNode[]
  data?: Record<string, unknown>
  properties?: Record<string, unknown>
}

interface RemarkFile {
  data?: {
    astro?: {
      frontmatter?: Record<string, unknown>
    }
    [key: string]: unknown
  }
}

interface RemarkOptions { base?: string }

interface VisitState {
  hasMath: boolean
}

const openFenceLinePattern = /^[ \t]*:::[ \t]*(tip|warning|danger|details|code-group|youtube|bilibili|codepen)(?:[ \t]+(.*))?$/i
const closeFenceLinePattern = /^[ \t]*:::[ \t]*$/
const githubAlertLinePattern = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+(.*))?$/i

const alertLabels: Record<string, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
}

function needsBasePrefix(path: string, base: string): boolean {
  if (!base) return false
  if (!path.startsWith('/') || path.startsWith('//')) return false
  return path !== base && !path.startsWith(`${base}/`)
}

function fenceMetadata(meta: string): Record<string, string> {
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

function prefixRawAssetUrls(value: string, base: string): string {
  if (!base) return value
  const withSingleAttrs = value.replace(/(\b(?:href|src|poster)\s*=\s*["'])(\/[^"']*)/gi, (match, prefix: string, path: string) => {
    if (!needsBasePrefix(path, base)) return match
    return `${prefix}${base}${path}`
  })
  return withSingleAttrs.replace(/(\b(?:srcset|imagesrcset)\s*=\s*)(["'])([^"']*)\2/gi, (_match, prefix: string, quote: string, candidates: string) => {
    return `${prefix}${quote}${rewriteSrcset(candidates, base)}${quote}`
  })
}

function cloneInlineNode(node: MarkdownNode): MarkdownNode {
  return {
    ...node,
    ...(node.children ? { children: node.children.map(cloneInlineNode) } : {}),
  }
}

function extractInlinePlainText(nodes?: MarkdownNode[]): string {
  if (!nodes?.length) return ''
  return nodes
    .map((child) => {
      if (typeof child.value === 'string') return child.value
      return extractInlinePlainText(child.children)
    })
    .join('')
}

function hasNonEmptyInlineContent(children: MarkdownNode[]): boolean {
  return children.some((child) => child.type !== 'text' || Boolean(child.value?.trim()))
}

function trimInlineEdges(children: MarkdownNode[]): MarkdownNode[] {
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
function splitParagraphLines(children?: MarkdownNode[]): MarkdownNode[][] {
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

function joinInlineLines(lines: MarkdownNode[][]): MarkdownNode[] {
  const combined: MarkdownNode[] = []
  lines.forEach((line, idx) => {
    if (idx > 0) combined.push({ type: 'text', value: '\n' })
    for (const node of line) combined.push(cloneInlineNode(node))
  })
  return trimInlineEdges(combined)
}

interface ParsedOpenFence {
  kind: string
  titleNodes: MarkdownNode[]
  titleText: string
  selfClosedSingleLine: boolean
}

function parseOpenFenceLine(line: MarkdownNode[]): ParsedOpenFence | null {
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

function isCloseFenceLine(line: MarkdownNode[]): boolean {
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
function normalizeFenceBoundaries(nodes: MarkdownNode[]): MarkdownNode[] {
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

interface ParsedMediaEmbed {
  provider: 'youtube' | 'bilibili' | 'codepen'
  providerLabel: string
  embedSrc: string
  externalHref: string
  title: string
}

function parseMediaEmbed(kind: 'youtube' | 'bilibili' | 'codepen', rawArg: string): ParsedMediaEmbed | undefined {
  const trimmed = rawArg.replace(/:::\s*$/, '').trim()
  if (!trimmed) return undefined
  const [targetToken = '', ...titleParts] = trimmed.split(/\s+/)
  const customTitle = titleParts.join(' ').trim()

  if (kind === 'youtube') {
    const idMatch = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|^)([A-Za-z0-9_-]{11})(?:$|[?&/])/.exec(targetToken)
    if (!idMatch) return undefined
    const id = idMatch[1]
    return {
      provider: 'youtube',
      providerLabel: 'YouTube',
      embedSrc: `https://www.youtube-nocookie.com/embed/${id}`,
      externalHref: `https://www.youtube.com/watch?v=${id}`,
      title: customTitle || `YouTube video (${id})`,
    }
  }

  if (kind === 'bilibili') {
    const bvMatch = /(?:bilibili\.com\/video\/|^)(BV[A-Za-z0-9]{10})(?:$|[/?&#])/i.exec(targetToken)
    if (!bvMatch) return undefined
    const bvid = bvMatch[1]
    return {
      provider: 'bilibili',
      providerLabel: 'Bilibili',
      embedSrc: `https://player.bilibili.com/player.html?bvid=${bvid}&high_quality=1&autoplay=0`,
      externalHref: `https://www.bilibili.com/video/${bvid}/`,
      title: customTitle || `Bilibili (${bvid})`,
    }
  }

  const penMatch = /(?:codepen\.io\/|^)([A-Za-z0-9_-]+)\/(?:pen|embed)\/([A-Za-z0-9_-]+)/i.exec(targetToken)
  if (!penMatch) return undefined
  const [, user, slug] = penMatch
  return {
    provider: 'codepen',
    providerLabel: 'CodePen',
    embedSrc: `https://codepen.io/${user}/embed/${slug}?default-tab=result`,
    externalHref: `https://codepen.io/${user}/pen/${slug}`,
    title: customTitle || `CodePen (${user}/${slug})`,
  }
}

function buildEmbedNode(embed: ParsedMediaEmbed): MarkdownNode {
  return {
    type: 'auroraEmbed',
    data: {
      hName: 'div',
      hProperties: {
        className: ['aurora-embed', `aurora-embed--${embed.provider}`],
        'data-embed-provider': embed.provider,
        'data-embed-src': embed.embedSrc,
        'data-embed-title': embed.title,
      },
    },
    children: [
      {
        type: 'auroraEmbedHeader',
        data: { hName: 'div', hProperties: { className: ['aurora-embed__header'] } },
        children: [
          {
            type: 'auroraEmbedBadge',
            data: { hName: 'span', hProperties: { className: ['aurora-embed__badge'] } },
            children: [{ type: 'text', value: embed.providerLabel }],
          },
          {
            type: 'auroraEmbedTitle',
            data: { hName: 'strong', hProperties: { className: ['aurora-embed__title'] } },
            children: [{ type: 'text', value: embed.title }],
          },
          {
            type: 'link',
            url: embed.externalHref,
            data: {
              hProperties: {
                className: ['aurora-embed__external'],
                target: '_blank',
                rel: 'noopener noreferrer',
              },
            },
            children: [{ type: 'text', value: '↗' }],
          } as MarkdownNode,
        ],
      },
      {
        type: 'auroraEmbedStage',
        data: { hName: 'div', hProperties: { className: ['aurora-embed__stage'] } },
        children: [
          {
            type: 'paragraph',
            data: { hProperties: { className: ['aurora-embed__fallback'] } },
            children: [
              {
                type: 'link',
                url: embed.externalHref,
                data: { hProperties: { target: '_blank', rel: 'noopener noreferrer' } },
                children: [{ type: 'text', value: `${embed.providerLabel}: ${embed.title}` }],
              } as MarkdownNode,
            ],
          },
        ],
      },
    ],
  }
}

function buildContainerNode(
  kind: string,
  titleText: string,
  titleNodes: MarkdownNode[],
  bodyBlocks: MarkdownNode[],
): MarkdownNode | undefined {
  if (kind === 'youtube' || kind === 'bilibili' || kind === 'codepen') {
    const inlineText = extractInlinePlainText(bodyBlocks[0]?.children).trim()
    const combined = [titleText, inlineText].filter(Boolean).join(' ')
    const embed = parseMediaEmbed(kind, combined)
    return embed ? buildEmbedNode(embed) : undefined
  }
  if (kind === 'code-group') {
    const codeBlocks = bodyBlocks.filter((block) => block.type === 'code')
    if (codeBlocks.length === 0) return undefined
    const tabs: MarkdownNode[] = codeBlocks.map((codeNode, idx) => {
      const metaProps = codeNode.meta ? fenceMetadata(codeNode.meta) : {}
      const label = metaProps['data-code-title'] || (codeNode.lang ? codeNode.lang.toUpperCase() : `Code ${idx + 1}`)
      return {
        type: 'auroraCodeGroupTab',
        data: {
          hName: 'button',
          hProperties: {
            type: 'button',
            className: idx === 0 ? ['aurora-code-group__tab', 'active'] : ['aurora-code-group__tab'],
            role: 'tab',
            'aria-selected': idx === 0 ? 'true' : 'false',
            'data-code-tab': String(idx),
          },
        },
        children: [{ type: 'text', value: label }],
      }
    })
    const panels: MarkdownNode[] = codeBlocks.map((codeNode, idx) => ({
      type: 'auroraCodeGroupPanel',
      data: {
        hName: 'div',
        hProperties: {
          className: idx === 0 ? ['aurora-code-group__panel', 'active'] : ['aurora-code-group__panel'],
          role: 'tabpanel',
          'data-code-panel': String(idx),
        },
      },
      children: [codeNode],
    }))
    return {
      type: 'auroraCodeGroup',
      data: {
        hName: 'div',
        hProperties: {
          className: ['aurora-code-group'],
          'data-code-group': '',
        },
      },
      children: [
        {
          type: 'auroraCodeGroupTabs',
          data: {
            hName: 'div',
            hProperties: {
              className: ['aurora-code-group__tabs'],
              role: 'tablist',
              ...(titleText ? { 'aria-label': titleText } : {}),
            },
          },
          children: tabs,
        },
        {
          type: 'auroraCodeGroupPanels',
          data: {
            hName: 'div',
            hProperties: { className: ['aurora-code-group__panels'] },
          },
          children: panels,
        },
      ],
    }
  }
  if (kind === 'details') {
    const summaryChildren = titleNodes.length > 0 ? titleNodes : [{ type: 'text', value: 'Details' }]
    const summary: MarkdownNode = {
      type: 'paragraph',
      children: summaryChildren,
      data: { hName: 'summary', hProperties: { className: ['aurora-details__summary'] } },
    }
    return {
      type: 'auroraDetails',
      children: [summary, ...bodyBlocks],
      data: { hName: 'details', hProperties: { className: ['aurora-container', 'aurora-details'] } },
    }
  }
  const children: MarkdownNode[] = []
  if (titleNodes.length > 0) {
    children.push({ type: 'paragraph', children: [{ type: 'strong', children: titleNodes }] })
  }
  children.push(...bodyBlocks)
  return {
    type: 'blockquote',
    children,
    data: { hProperties: { className: ['aurora-container', `aurora-${kind}`] } },
  }
}

function transformGithubAlert(node: MarkdownNode): MarkdownNode {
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

function parseStandaloneOpenParagraph(node: MarkdownNode): ParsedOpenFence | null {
  if (node.type !== 'paragraph' || !node.children?.length) return null
  const lines = splitParagraphLines(node.children)
  if (lines.length !== 1) return null
  return parseOpenFenceLine(lines[0])
}

function isStandaloneCloseParagraph(node: MarkdownNode): boolean {
  if (node.type !== 'paragraph' || !node.children?.length) return false
  const lines = splitParagraphLines(node.children)
  return lines.length === 1 && isCloseFenceLine(lines[0])
}

function transformContainers(rawNodes: MarkdownNode[]): MarkdownNode[] {
  const nodes = normalizeFenceBoundaries(rawNodes)
  const output: MarkdownNode[] = []
  let index = 0

  while (index < nodes.length) {
    const node = nodes[index]
    const opened = parseStandaloneOpenParagraph(node)
    if (!opened) {
      output.push(node)
      index += 1
      continue
    }

    if (opened.selfClosedSingleLine) {
      const builtSingle = buildContainerNode(opened.kind, opened.titleText, opened.titleNodes, [])
      output.push(builtSingle || node)
      index += 1
      continue
    }

    let depth = 1
    let closeIndex = -1
    for (let cursor = index + 1; cursor < nodes.length; cursor += 1) {
      const innerOpen = parseStandaloneOpenParagraph(nodes[cursor])
      if (innerOpen) {
        if (!innerOpen.selfClosedSingleLine) depth += 1
        continue
      }
      if (isStandaloneCloseParagraph(nodes[cursor])) {
        depth -= 1
        if (depth === 0) {
          closeIndex = cursor
          break
        }
      }
    }

    if (closeIndex === -1) {
      output.push(node)
      index += 1
      continue
    }

    const innerBlocks = nodes.slice(index + 1, closeIndex)
    output.push(buildContainerNode(opened.kind, opened.titleText, opened.titleNodes, innerBlocks) || node)
    index = closeIndex + 1
  }

  return output
}

function visit(nodes: MarkdownNode[], base: string, state: VisitState): MarkdownNode[] {
  const transformed = transformContainers(nodes).map((item) => transformGithubAlert(item))
  for (let i = 0; i < transformed.length; i += 1) {
    const node = transformed[i]
    if (node.type === 'math' || node.type === 'inlineMath') {
      state.hasMath = true
    }
    if (node.type === 'code' && node.lang?.toLowerCase() === 'mermaid') {
      const rawDiagram = node.value || ''
      const staticSvg = renderStaticMermaidSvg(rawDiagram)
      const diagramChildren: MarkdownNode[] = []
      if (staticSvg) {
        diagramChildren.push({
          type: 'html',
          value: `<div class="aurora-mermaid__diagram">${staticSvg}</div>`,
        })
      }
      diagramChildren.push({
        type: 'auroraMermaidCode',
        data: { hName: 'code', hProperties: { className: ['aurora-mermaid__source'] } },
        children: [{ type: 'text', value: rawDiagram }],
      })
      transformed[i] = {
        type: 'auroraMermaid',
        data: {
          hName: 'div',
          hProperties: {
            className: staticSvg ? ['aurora-mermaid', 'is-rendered'] : ['aurora-mermaid'],
            'data-mermaid': rawDiagram,
            ...(staticSvg ? { 'data-mermaid-static': 'true' } : {}),
          },
        },
        children: diagramChildren,
      }
      continue
    }
    if (node.type === 'code' && node.meta) {
      const properties = fenceMetadata(node.meta)
      if (Object.keys(properties).length > 0) {
        node.data = { ...(node.data || {}), hProperties: { metastring: node.meta } }
        delete node.meta
      }
    }
    const url = (node as MarkdownNode & { url?: unknown }).url
    if ((node.type === 'link' || node.type === 'image') && typeof url === 'string' && needsBasePrefix(url, base)) {
      ;(node as MarkdownNode & { url: string }).url = `${base}${url}`
    }
    const properties = node.properties
    if (properties) {
      for (const key of ['href', 'src']) {
        const value = properties[key]
        if (typeof value === 'string' && needsBasePrefix(value, base)) {
          properties[key] = `${base}${value}`
        }
      }
    }
    if (node.type === 'html' && typeof node.value === 'string') {
      node.value = prefixRawAssetUrls(node.value, base)
    }
    if (node.type === 'html' && /<\s*script(?:\s|>|\/)/i.test(node.value || '')) {
      node.type = 'text'; node.value = '[script removed from Markdown]'; delete node.children; continue
    }
    if (node.children) node.children = visit(node.children, base, state)
  }
  return transformed
}

export function remarkAurora(options: RemarkOptions = {}) {
  const base = options.base && options.base !== '/' ? options.base.replace(/\/$/, '') : ''
  return (tree: MarkdownNode, file?: RemarkFile) => {
    const state: VisitState = { hasMath: false }
    if (tree.children) tree.children = visit(tree.children, base, state)
    if (file) {
      file.data ||= {}
      file.data.astro ||= {}
      file.data.astro.frontmatter ||= {}
      file.data.astro.frontmatter.hasMath = state.hasMath
    }
  }
}
