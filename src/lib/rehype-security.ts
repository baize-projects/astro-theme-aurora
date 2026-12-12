interface HNode {
  type?: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HNode[]
}

export interface RehypeSecurityOptions {
  cdnMode?: 'en' | 'cn'
}

const removedTags = new Set([
  'animate',
  'animatemotion',
  'animatetransform',
  'applet',
  'base',
  'button',
  'embed',
  'foreignobject',
  'form',
  'frame',
  'frameset',
  'iframe',
  'input',
  'link',
  'meta',
  'noscript',
  'object',
  'option',
  'portal',
  'script',
  'select',
  'set',
  'style',
  'textarea',
])

const urlProperties = new Set(['action', 'cite', 'formaction', 'href', 'poster', 'src', 'xlinkhref'])
const autoLoadUrlProperties = new Set(['poster', 'src', 'srcset', 'imagesrcset'])
const forbiddenProperties = new Set([
  'srcdoc',
  'ping',
  'form',
  'formaction',
  'formmethod',
  'formenctype',
  'formtarget',
  'formnovalidate',
])
const restrictedPublicCdnHost = /(?:^|\.)(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|esm\.sh|fonts\.googleapis\.com|fonts\.gstatic\.com)$/i
const safeStyleDeclaration = /^(?:color|background-color|font-style|font-weight|text-decoration|overflow-x|--shiki-(?:dark|light)(?:-(?:bg|font-style|font-weight|text-decoration))?)\s*:\s*(?:#[0-9a-f]{3,8}|italic|normal|bold|[1-9]00|underline|line-through|none|auto)$/i

export function safeUrl(value: string): boolean {
  const cleaned = value.replace(/[\u0000-\u0020\u007f]+/g, '')
  if (!cleaned) return true
  if (cleaned.startsWith('//') || cleaned.startsWith('/\\')) return false
  if (cleaned.startsWith('/') || cleaned.startsWith('#') || cleaned.startsWith('?')) return true
  if (/^[a-z][a-z\d+.-]*:/i.test(cleaned)) {
    return /^(?:https?:|mailto:|tel:)/i.test(cleaned)
  }
  return !cleaned.includes(':')
}

function isRestrictedPublicCdnUrl(raw: string): boolean {
  const cleaned = raw.trim()
  if (!cleaned) return false
  try {
    const parsed = new URL(cleaned.startsWith('//') ? `https:${cleaned}` : cleaned)
    return restrictedPublicCdnHost.test(parsed.hostname)
  } catch {
    return false
  }
}

function sanitizeSrcsetProperty(raw: string, blockPublicCdn: boolean): string | undefined {
  const parts = raw.split(',').map((item) => item.trim()).filter(Boolean)
  const allowed = parts.filter((candidate) => {
    const url = candidate.split(/\s+/, 1)[0] || ''
    if (!safeUrl(url)) return false
    if (blockPublicCdn && isRestrictedPublicCdnUrl(url)) return false
    return true
  })
  return allowed.length > 0 ? allowed.join(', ') : undefined
}

function getElementClasses(node: HNode): string[] {
  if (!node.properties) return []
  const rawClass = node.properties.className ?? node.properties.class
  return Array.isArray(rawClass)
    ? rawClass.flatMap((item) => String(item).split(/\s+/)).filter(Boolean)
    : typeof rawClass === 'string'
      ? rawClass.split(/\s+/).filter(Boolean)
      : []
}

function isShikiPre(node: HNode): boolean {
  if (node.type !== 'element' || node.tagName !== 'pre') return false
  const classes = getElementClasses(node)
  return classes.includes('astro-code') || classes.includes('shiki')
}

function safeShikiStyle(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return false
  const declarations = value.split(';').map((part) => part.trim()).filter(Boolean)
  return declarations.length > 0 && declarations.every((decl) => safeStyleDeclaration.test(decl))
}

function isSafeTaskCheckbox(node: HNode): boolean {
  if (node.type !== 'element' || node.tagName?.toLowerCase() !== 'input' || !node.properties) return false
  const inputType = String(node.properties.type || '').toLowerCase()
  const disabled = node.properties.disabled
  return inputType === 'checkbox' && (disabled === true || disabled === '' || disabled === 'disabled')
}

function isSafeCodeGroupTab(node: HNode): boolean {
  if (node.type !== 'element' || node.tagName?.toLowerCase() !== 'button' || !node.properties) return false
  const classes = getElementClasses(node)
  return (
    classes.includes('aurora-code-group__tab')
    && String(node.properties.type || '').toLowerCase() === 'button'
    && String(node.properties.role || '').toLowerCase() === 'tab'
  )
}

function extractPlainText(nodes?: HNode[]): string {
  if (!nodes?.length) return ''
  return nodes
    .map((child) => (child.type === 'text' ? child.value || '' : extractPlainText(child.children)))
    .join('')
}

function visit(nodes: HNode[], blockPublicCdn: boolean, inShikiPre = false, inForeign = false): HNode[] {
  const kept: HNode[] = []
  for (const node of nodes) {
    if (node.type === 'element' && node.tagName) {
      const lowerTag = node.tagName.toLowerCase()
      if (!inForeign && lowerTag === 'input' && isSafeTaskCheckbox(node) && node.properties) {
        const checked = node.properties.checked
        const isChecked = checked === true || checked === '' || checked === 'checked'
        node.properties = isChecked
          ? { type: 'checkbox', disabled: true, checked: true }
          : { type: 'checkbox', disabled: true }
        node.children = []
        kept.push(node)
        continue
      }
      if (!inForeign && lowerTag === 'button' && isSafeCodeGroupTab(node) && node.properties) {
        const classes = getElementClasses(node)
        const isActive = classes.includes('active')
        const rawTabIdx = String(node.properties['data-code-tab'] ?? node.properties.dataCodeTab ?? '0')
        const safeTabIdx = /^\d+$/.test(rawTabIdx) ? rawTabIdx : '0'
        node.properties = {
          type: 'button',
          className: isActive ? ['aurora-code-group__tab', 'active'] : ['aurora-code-group__tab'],
          role: 'tab',
          'aria-selected': isActive ? 'true' : 'false',
          'data-code-tab': safeTabIdx,
        }
        node.children = [{ type: 'text', value: extractPlainText(node.children) }]
        kept.push(node)
        continue
      }
      if (removedTags.has(lowerTag)) continue
    }
    const allowCodeStyle = inShikiPre || isShikiPre(node)
    const nextForeign = inForeign || (node.type === 'element' && /^(?:svg|math)$/i.test(node.tagName || ''))
    if (node.type === 'element' && node.properties) {
      for (const key of Object.keys(node.properties)) {
        const normalized = key.replace(/[-:]/g, '').toLowerCase()
        const value = node.properties[key]
        if (normalized.startsWith('on') || forbiddenProperties.has(normalized)) {
          delete node.properties[key]
        } else if (normalized === 'style') {
          if (!allowCodeStyle || !safeShikiStyle(value)) delete node.properties[key]
        } else if (normalized === 'srcset' || normalized === 'imagesrcset') {
          const textValue = Array.isArray(value) ? value.map(String).join(', ') : typeof value === 'string' ? value : ''
          const cleaned = sanitizeSrcsetProperty(textValue, blockPublicCdn)
          if (!cleaned) delete node.properties[key]
          else node.properties[key] = Array.isArray(value) ? cleaned.split(', ') : cleaned
        } else if (urlProperties.has(normalized)) {
          const isAutoLoad = autoLoadUrlProperties.has(normalized)
            || ((normalized === 'href' || normalized === 'xlinkhref') && /^(?:image|feimage|use)$/i.test(node.tagName || ''))
          if (
            typeof value !== 'string'
            || !safeUrl(value)
            || (blockPublicCdn && isAutoLoad && isRestrictedPublicCdnUrl(value))
          ) {
            delete node.properties[key]
          }
        }
      }
      if (node.properties.target === '_blank') {
        const rel = typeof node.properties.rel === 'string' ? node.properties.rel.split(/\s+/) : []
        node.properties.rel = [...new Set([...rel, 'noopener', 'noreferrer'])].join(' ')
      }
    }
    if (node.children) node.children = visit(node.children, blockPublicCdn, allowCodeStyle, nextForeign)
    kept.push(node)
  }
  return kept
}

/** Keep useful Markdown media and details while removing executable or policy-violating raw HTML. */
export function rehypeSecurity(options: RehypeSecurityOptions = {}) {
  const blockPublicCdn = options.cdnMode === 'cn'
  return (tree: HNode) => {
    if (tree.children) tree.children = visit(tree.children, blockPublicCdn)
  }
}
