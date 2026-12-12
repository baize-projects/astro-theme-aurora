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

interface RemarkOptions { base?: string }

const openFencePattern = /^[ \t]*:::[ \t]*(tip|warning|danger|details|youtube|bilibili|codepen)(?:[ \t]+([^\n]*))?(?:\n|$)/i
const closeFencePattern = /(?:^|\n)[ \t]*:::[ \t]*$/
const githubAlertPattern = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n]*))?(?:\n|$)/i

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

function cloneParagraphChildren(node: MarkdownNode): MarkdownNode[] {
  return (node.children || []).map((child) => ({ ...child }))
}

function hasNonEmptyInlineContent(children: MarkdownNode[]): boolean {
  return children.some((child) => child.type !== 'text' || Boolean(child.value?.trim()))
}

function trimEmptyTextEdges(children: MarkdownNode[]): MarkdownNode[] {
  const result = [...children]
  while (result.length > 0 && result[0].type === 'text' && !result[0].value) result.shift()
  while (result.length > 0 && result[result.length - 1].type === 'text' && !result[result.length - 1].value) result.pop()
  const first = result[0]
  if (first?.type === 'text' && typeof first.value === 'string') {
    result[0] = { ...first, value: first.value.replace(/^\n+/, '') }
  }
  const last = result[result.length - 1]
  if (last?.type === 'text' && typeof last.value === 'string') {
    result[result.length - 1] = { ...last, value: last.value.replace(/\n+$/, '') }
  }
  return result.filter((child) => child.type !== 'text' || Boolean(child.value))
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

function buildContainerNode(kind: string, title: string, bodyBlocks: MarkdownNode[]): MarkdownNode | undefined {
  if (kind === 'youtube' || kind === 'bilibili' || kind === 'codepen') {
    const inlineText = bodyBlocks[0]?.children?.map((child) => child.value || '').join(' ').trim() || ''
    const combined = [title, inlineText].filter(Boolean).join(' ')
    const embed = parseMediaEmbed(kind, combined)
    return embed ? buildEmbedNode(embed) : undefined
  }
  if (kind === 'details') {
    const summary: MarkdownNode = {
      type: 'paragraph',
      children: [{ type: 'text', value: title || 'Details' }],
      data: { hName: 'summary', hProperties: { className: ['aurora-details__summary'] } },
    }
    return {
      type: 'auroraDetails',
      children: [summary, ...bodyBlocks],
      data: { hName: 'details', hProperties: { className: ['aurora-container', 'aurora-details'] } },
    }
  }
  const children: MarkdownNode[] = []
  if (title) children.push({ type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: title }] }] })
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
  const firstInline = firstBlock?.type === 'paragraph' ? firstBlock.children?.[0] : undefined
  if (firstInline?.type !== 'text' || typeof firstInline.value !== 'string') return node
  const match = githubAlertPattern.exec(firstInline.value)
  if (!match) return node
  const kind = match[1].toLowerCase()
  const customTitle = (match[2] || '').trim()
  const titleText = customTitle || alertLabels[kind] || kind.toUpperCase()

  const remainingFirst = cloneParagraphChildren(firstBlock)
  remainingFirst[0] = { ...remainingFirst[0], value: (remainingFirst[0].value || '').slice(match[0].length) }
  const cleanedFirst = trimEmptyTextEdges(remainingFirst)
  const titleParagraph: MarkdownNode = {
    type: 'paragraph',
    data: { hProperties: { className: ['aurora-alert__title'] } },
    children: [{ type: 'strong', children: [{ type: 'text', value: titleText }] }],
  }
  const nextChildren: MarkdownNode[] = [titleParagraph]
  if (hasNonEmptyInlineContent(cleanedFirst)) {
    nextChildren.push({ type: 'paragraph', children: cleanedFirst })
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

function transformContainers(nodes: MarkdownNode[]): MarkdownNode[] {
  const output: MarkdownNode[] = []
  let index = 0
  while (index < nodes.length) {
    const node = nodes[index]
    const firstChild = node.type === 'paragraph' ? node.children?.[0] : undefined
    const openMatch = firstChild?.type === 'text' && typeof firstChild.value === 'string'
      ? openFencePattern.exec(firstChild.value)
      : null
    if (!openMatch) {
      output.push(node)
      index += 1
      continue
    }
    const kind = openMatch[1].toLowerCase()
    const rawTitle = (openMatch[2] || '').trim()
    // Support single-line media embeds like `:::youtube dQw4w9WgXcQ Title :::`
    if ((kind === 'youtube' || kind === 'bilibili' || kind === 'codepen') && /:::\s*$/.test(rawTitle) && firstChild?.value?.trim().endsWith(':::')) {
      const builtSingle = buildContainerNode(kind, rawTitle.replace(/:::\s*$/, '').trim(), [])
      output.push(builtSingle || node)
      index += 1
      continue
    }
    const strippedFirst = cloneParagraphChildren(node)
    strippedFirst[0] = { ...strippedFirst[0], value: (strippedFirst[0].value || '').slice(openMatch[0].length) }
    const lastInSame = strippedFirst[strippedFirst.length - 1]
    if (lastInSame?.type === 'text' && typeof lastInSame.value === 'string' && closeFencePattern.test(lastInSame.value)) {
      strippedFirst[strippedFirst.length - 1] = {
        ...lastInSame,
        value: lastInSame.value.replace(closeFencePattern, ''),
      }
      const cleaned = trimEmptyTextEdges(strippedFirst)
      const bodyBlocks: MarkdownNode[] = []
      if (hasNonEmptyInlineContent(cleaned)) bodyBlocks.push({ type: 'paragraph', children: cleaned })
      output.push(buildContainerNode(kind, rawTitle, bodyBlocks) || node)
      index += 1
      continue
    }
    let closeIndex = -1
    for (let cursor = index + 1; cursor < nodes.length; cursor += 1) {
      const candidate = nodes[cursor]
      const lastChild = candidate.type === 'paragraph' ? candidate.children?.[candidate.children.length - 1] : undefined
      if (lastChild?.type === 'text' && typeof lastChild.value === 'string' && closeFencePattern.test(lastChild.value)) {
        closeIndex = cursor
        break
      }
    }
    if (closeIndex === -1) {
      output.push(node)
      index += 1
      continue
    }
    const innerBlocks: MarkdownNode[] = []
    const firstCleaned = trimEmptyTextEdges(strippedFirst)
    if (hasNonEmptyInlineContent(firstCleaned)) innerBlocks.push({ type: 'paragraph', children: firstCleaned })
    for (let cursor = index + 1; cursor < closeIndex; cursor += 1) innerBlocks.push(nodes[cursor])
    const closingChildren = cloneParagraphChildren(nodes[closeIndex])
    const closingLast = closingChildren[closingChildren.length - 1]
    closingChildren[closingChildren.length - 1] = {
      ...closingLast,
      value: (closingLast.value || '').replace(closeFencePattern, ''),
    }
    const lastCleaned = trimEmptyTextEdges(closingChildren)
    if (hasNonEmptyInlineContent(lastCleaned)) innerBlocks.push({ type: 'paragraph', children: lastCleaned })
    output.push(buildContainerNode(kind, rawTitle, innerBlocks) || node)
    index = closeIndex + 1
  }
  return output
}

function visit(nodes: MarkdownNode[], base: string): MarkdownNode[] {
  const transformed = transformContainers(nodes).map((item) => transformGithubAlert(item))
  for (let i = 0; i < transformed.length; i += 1) {
    const node = transformed[i]
    if (node.type === 'code' && node.lang?.toLowerCase() === 'mermaid') {
      transformed[i] = {
        type: 'auroraMermaid',
        data: {
          hName: 'div',
          hProperties: {
            className: ['aurora-mermaid'],
            'data-mermaid': node.value || '',
          },
        },
        children: [
          {
            type: 'auroraMermaidCode',
            data: { hName: 'code', hProperties: { className: ['aurora-mermaid__source'] } },
            children: [{ type: 'text', value: node.value || '' }],
          },
        ],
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
    if (node.children) node.children = visit(node.children, base)
  }
  return transformed
}

export function remarkAurora(options: RemarkOptions = {}) {
  const base = options.base && options.base !== '/' ? options.base.replace(/\/$/, '') : ''
  return (tree: MarkdownNode) => { if (tree.children) tree.children = visit(tree.children, base) }
}
