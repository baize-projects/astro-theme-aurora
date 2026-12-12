interface MarkdownNode {
  type?: string
  value?: string
  meta?: string | null
  children?: MarkdownNode[]
  data?: Record<string, unknown>
  properties?: Record<string, unknown>
}

interface RemarkOptions { base?: string }

const openFencePattern = /^[ \t]*:::[ \t]*(tip|warning|danger|details)(?:[ \t]+([^\n]*))?(?:\n|$)/i
const closeFencePattern = /(?:^|\n)[ \t]*:::[ \t]*$/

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
  return value.replace(/(\b(?:href|src)\s*=\s*["'])(\/[^"']*)/gi, (match, prefix: string, path: string) => {
    if (!needsBasePrefix(path, base)) return match
    return `${prefix}${base}${path}`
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
    const title = (openMatch[2] || '').trim()
    const strippedFirst = cloneParagraphChildren(node)
    strippedFirst[0] = { ...strippedFirst[0], value: (strippedFirst[0].value || '').slice(openMatch[0].length) }
    const lastInSame = strippedFirst[strippedFirst.length - 1]
    if (lastInSame?.type === 'text' && typeof lastInSame.value === 'string' && closeFencePattern.test(lastInSame.value)) {
      strippedFirst[strippedFirst.length - 1] = {
        ...lastInSame,
        value: lastInSame.value.replace(closeFencePattern, ''),
      }
      const cleaned = trimEmptyTextEdges(strippedFirst)
      const children: MarkdownNode[] = []
      if (title) children.push({ type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: title }] }] })
      if (hasNonEmptyInlineContent(cleaned)) children.push({ type: 'paragraph', children: cleaned })
      output.push({
        type: 'blockquote',
        children,
        data: { hProperties: { className: ['aurora-container', `aurora-${kind}`] } },
      })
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
    if (title) innerBlocks.push({ type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: title }] }] })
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
    output.push({
      type: 'blockquote',
      children: innerBlocks,
      data: { hProperties: { className: ['aurora-container', `aurora-${kind}`] } },
    })
    index = closeIndex + 1
  }
  return output
}

function visit(nodes: MarkdownNode[], base: string): MarkdownNode[] {
  const transformed = transformContainers(nodes)
  for (const node of transformed) {
    if (node.type === 'code' && node.meta) {
      const properties = fenceMetadata(node.meta)
      if (Object.keys(properties).length > 0) {
        // Keep the original meta string on the HAST code node. Astro wraps it
        // for Shiki; the Aurora Shiki transformer parses it and adds the
        // compatibility attributes to the generated <pre>.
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
