interface HNode {
  type?: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HNode[]
}

const removedTags = new Set(['base', 'embed', 'form', 'iframe', 'input', 'meta', 'object', 'script', 'style', 'textarea'])
const urlProperties = new Set(['action', 'cite', 'formaction', 'href', 'poster', 'src', 'xlinkHref', 'xlink:href'])
const safeStyleDeclaration = /^(?:color|background-color|font-style|font-weight|text-decoration|overflow-x)\s*:\s*(?:#[0-9a-f]{3,8}|italic|normal|bold|[1-9]00|underline|line-through|none|auto)$/i

export function safeUrl(value: string): boolean {
  const cleaned = value.replace(/[\u0000-\u0020\u007f]+/g, '')
  if (!cleaned) return true
  if (cleaned.startsWith('/') || cleaned.startsWith('#') || cleaned.startsWith('?')) return true
  if (/^[a-z][a-z\d+.-]*:/i.test(cleaned)) {
    return /^(?:https?:|mailto:|tel:)/i.test(cleaned)
  }
  return !cleaned.includes(':')
}

function isShikiPre(node: HNode): boolean {
  if (node.type !== 'element' || node.tagName !== 'pre' || !node.properties) return false
  const rawClass = node.properties.className ?? node.properties.class
  const classes = Array.isArray(rawClass)
    ? rawClass.flatMap((item) => String(item).split(/\s+/))
    : typeof rawClass === 'string'
      ? rawClass.split(/\s+/)
      : []
  return classes.includes('astro-code') || classes.includes('shiki')
}

function safeShikiStyle(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return false
  const declarations = value.split(';').map((part) => part.trim()).filter(Boolean)
  return declarations.length > 0 && declarations.every((decl) => safeStyleDeclaration.test(decl))
}

function visit(nodes: HNode[], inShikiPre = false): HNode[] {
  const kept: HNode[] = []
  for (const node of nodes) {
    if (node.type === 'element' && node.tagName && removedTags.has(node.tagName.toLowerCase())) continue
    const allowCodeStyle = inShikiPre || isShikiPre(node)
    if (node.type === 'element' && node.properties) {
      for (const key of Object.keys(node.properties)) {
        const normalized = key.replace(/[-:]/g, '').toLowerCase()
        const value = node.properties[key]
        if (normalized.startsWith('on') || normalized === 'srcdoc') {
          delete node.properties[key]
        } else if (normalized === 'style') {
          if (!allowCodeStyle || !safeShikiStyle(value)) delete node.properties[key]
        } else if (urlProperties.has(key) && typeof value === 'string' && !safeUrl(value)) {
          delete node.properties[key]
        }
      }
      if (node.properties.target === '_blank') {
        const rel = typeof node.properties.rel === 'string' ? node.properties.rel.split(/\s+/) : []
        node.properties.rel = [...new Set([...rel, 'noopener', 'noreferrer'])].join(' ')
      }
    }
    if (node.children) node.children = visit(node.children, allowCodeStyle)
    kept.push(node)
  }
  return kept
}

/** Keep useful Markdown media and details while removing executable raw HTML. */
export function rehypeSecurity() {
  return (tree: HNode) => {
    if (tree.children) tree.children = visit(tree.children)
  }
}
