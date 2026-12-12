interface HElement {
  type?: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HElement[]
}

interface RehypeOptions { base?: string }

function isLogicalRootRelativeUrl(path: string, base: string): boolean {
  if (!base) return false
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\')
}

function prefixLogicalUrl(path: string, base: string): string {
  if (!isLogicalRootRelativeUrl(path, base)) return path
  return `${base}${path === '/' ? '/' : path}`
}

export function rewriteSrcset(raw: string, base: string): string {
  if (!base || !raw.trim()) return raw
  const candidates: string[] = []
  let rest = raw.trim()
  while (rest.length > 0) {
    rest = rest.replace(/^[\s,]+/, '')
    if (!rest) break
    const urlMatch = /^([^\s]+)(.*)$/s.exec(rest)
    if (!urlMatch) break
    let url = urlMatch[1]
    rest = urlMatch[2]
    let descriptor = ''
    if (url.endsWith(',')) {
      url = url.slice(0, -1)
    } else {
      const descMatch = /^(\s+[^,]*?)(?:,(.*)|$)/s.exec(rest)
      if (descMatch) {
        descriptor = descMatch[1].trim()
        rest = descMatch[2] ?? ''
      }
    }
    const rewrittenUrl = prefixLogicalUrl(url, base)
    candidates.push(descriptor ? `${rewrittenUrl} ${descriptor}` : rewrittenUrl)
  }
  return candidates.length > 0 ? candidates.join(', ') : raw
}

function prefixRawAssetUrls(value: string, base: string): string {
  if (!base) return value
  const withSingleAttrs = value.replace(/(\b(?:href|src|poster)\s*=\s*["'])(\/[^"']*)/gi, (match, prefix: string, path: string) => {
    if (!isLogicalRootRelativeUrl(path, base)) return match
    return `${prefix}${prefixLogicalUrl(path, base)}`
  })
  return withSingleAttrs.replace(/(\b(?:srcset|imagesrcset)\s*=\s*)(["'])([^"']*)\2/gi, (_match, prefix: string, quote: string, candidates: string) => {
    return `${prefix}${quote}${rewriteSrcset(candidates, base)}${quote}`
  })
}

function visit(nodes: HElement[], base: string): void {
  for (const node of nodes) {
    if (node.type === 'raw' && typeof node.value === 'string') node.value = prefixRawAssetUrls(node.value, base)
    if (node.type === 'element' && node.properties) {
      for (const key of ['href', 'src', 'poster']) {
        const value = node.properties[key]
        if (typeof value === 'string' && isLogicalRootRelativeUrl(value, base)) {
          node.properties[key] = prefixLogicalUrl(value, base)
        }
      }
      for (const key of ['srcSet', 'srcset', 'imageSrcSet', 'imagesrcset']) {
        const value = node.properties[key]
        if (typeof value === 'string') {
          node.properties[key] = rewriteSrcset(value, base)
        } else if (Array.isArray(value)) {
          node.properties[key] = rewriteSrcset(value.map(String).join(', '), base).split(', ')
        }
      }
    }
    if (node.children) visit(node.children, base)
  }
}

export function rehypeBasePath(options: RehypeOptions = {}) {
  const base = options.base && options.base !== '/' ? options.base.replace(/\/$/, '') : ''
  return (tree: HElement) => { if (tree.children) visit(tree.children, base) }
}
