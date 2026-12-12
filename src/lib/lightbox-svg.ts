export interface GalleryItem {
  src: string
  alt: string
  vectorLike: boolean
}

export function resolveCssVariablesInAttribute(rawValue: string, rootStyle: CSSStyleDeclaration): string {
  if (!rawValue.includes('var(')) return rawValue
  return rawValue.replace(/var\(\s*(--[A-Za-z0-9_-]+)(?:\s*,\s*([^)]+))?\)/g, (_m, varName: string, fallback?: string) => {
    const val = rootStyle.getPropertyValue(varName).trim()
    return val || (fallback ? fallback.trim() : '#94a3b8')
  })
}

export function serializeSvgForLightbox(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  // Defense-in-depth: strip any script/foreignObject elements and inline event attributes before serialization
  clone.querySelectorAll('script, foreignObject').forEach((el) => el.remove())

  const rootStyle = getComputedStyle(document.documentElement)
  const elements = [clone, ...clone.querySelectorAll('*')]
  for (const el of elements) {
    for (const attr of [...el.attributes]) {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name)
      } else if (attr.value.includes('var(')) {
        el.setAttribute(attr.name, resolveCssVariablesInAttribute(attr.value, rootStyle))
      }
    }
  }

  const viewBox = clone.getAttribute('viewBox')
  if (viewBox) {
    const [minX, minY, vw, vh] = viewBox.trim().split(/[\s,]+/).map(Number)
    const widthAttr = (clone.getAttribute('width') || '').trim()
    const heightAttr = (clone.getAttribute('height') || '').trim()
    if (Number.isFinite(vw) && vw > 0 && (!widthAttr || widthAttr.endsWith('%'))) {
      clone.setAttribute('width', String(vw))
    }
    if (Number.isFinite(vh) && vh > 0 && (!heightAttr || heightAttr.endsWith('%'))) {
      clone.setAttribute('height', String(vh))
    }
    // Prepend theme-accurate background plate matching exact viewBox origin (including negative minX/minY)
    const bgPlate = rootStyle.getPropertyValue('--background-primary').trim() || '#10131c'
    const plate = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    plate.setAttribute('x', String(Number.isFinite(minX) ? minX : 0))
    plate.setAttribute('y', String(Number.isFinite(minY) ? minY : 0))
    plate.setAttribute('width', String(Number.isFinite(vw) && vw > 0 ? vw : '100%'))
    plate.setAttribute('height', String(Number.isFinite(vh) && vh > 0 ? vh : '100%'))
    plate.setAttribute('rx', '12')
    plate.setAttribute('fill', bgPlate)
    clone.insertBefore(plate, clone.firstChild)
  }

  const resolvedXml = new XMLSerializer().serializeToString(clone)
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(resolvedXml)}`
}

export function collectLightboxTargets(root: ParentNode = document): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('.post-html img, .post-html .aurora-mermaid.is-rendered .aurora-mermaid__diagram')]
}

export function buildLightboxGallery(elements: HTMLElement[], fallbackDiagramAlt = 'Diagram'): GalleryItem[] {
  return elements.flatMap((element) => {
    if (element instanceof HTMLImageElement) {
      const source = element.currentSrc || element.src
      return [{
        src: source,
        alt: element.alt,
        vectorLike: !element.naturalWidth || /\.svg(?:$|[?#])/i.test(source),
      }]
    }
    const svg = element.querySelector('svg')
    if (!svg) return []
    return [{
      src: serializeSvgForLightbox(svg),
      alt: svg.getAttribute('aria-label') || fallbackDiagramAlt,
      vectorLike: true,
    }]
  })
}
