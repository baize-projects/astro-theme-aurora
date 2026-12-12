import { renderStaticMermaidSvg } from '../mermaid-lite.ts'
import { rewriteSrcset } from '../rehype-base-path.ts'
import { transformGithubAlert } from './alerts.ts'
import { transformContainers } from './containers.ts'
import { fenceMetadata } from './fence-normalizer.ts'
import type { MarkdownNode, RemarkFile, RemarkOptions, VisitState } from './types.ts'

export type {
  MarkdownNode,
  ParsedMediaEmbed,
  ParsedOpenFence,
  RemarkFile,
  RemarkOptions,
  VisitState,
} from './types.ts'

function isLogicalRootRelativeUrl(path: string, base: string): boolean {
  if (!base) return false
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\')
}

function prefixLogicalUrl(path: string, base: string): string {
  if (!isLogicalRootRelativeUrl(path, base)) return path
  return `${base}${path === '/' ? '/' : path}`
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
    const url = node.url
    if ((node.type === 'link' || node.type === 'image') && typeof url === 'string' && isLogicalRootRelativeUrl(url, base)) {
      node.url = prefixLogicalUrl(url, base)
    }
    const properties = node.properties
    if (properties) {
      for (const key of ['href', 'src']) {
        const value = properties[key]
        if (typeof value === 'string' && isLogicalRootRelativeUrl(value, base)) {
          properties[key] = prefixLogicalUrl(value, base)
        }
      }
    }
    if (node.type === 'html' && typeof node.value === 'string') {
      node.value = prefixRawAssetUrls(node.value, base)
    }
    if (node.type === 'html' && /<\s*script(?:\s|>|\/)/i.test(node.value || '')) {
      node.type = 'text'
      node.value = '[script removed from Markdown]'
      delete node.children
      continue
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
