import { layoutFlowchartDag } from './flowchart-layout.ts'
import { parseFlowchartGraph } from './flowchart-parser.ts'
import { escapeXml, hashId, measureSvgText } from './shared.ts'

export { layoutFlowchartDag, type FlowchartLayoutResult } from './flowchart-layout.ts'
export {
  EDGE_OPERATOR,
  parseEdgeOp,
  parseFlowchartGraph,
  parseNodeToken,
  type FlowDirection,
  type FlowEdge,
  type FlowNode,
  type NodeShape,
} from './flowchart-parser.ts'

export function renderFlowchartSvg(lines: string[], headerMatch: RegExpExecArray, source: string): string | undefined {
  const parsed = parseFlowchartGraph(lines, headerMatch)
  if (!parsed) return undefined

  const { direction, nodes, edges } = parsed
  const { nodeList, totalWidth, totalHeight, isHorizontal } = layoutFlowchartDag(direction, nodes, edges)

  const markerId = `aurora-flow-arrow-${hashId(source)}`
  const parts: string[] = [
    `<svg class="aurora-mermaid__static-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}" role="img" aria-label="Flowchart diagram">`,
    `<defs>`,
    `<marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">`,
    `<path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--text-accent)" />`,
    `</marker>`,
    `</defs>`,
  ]

  // Render edges first (underneath nodes)
  for (const edge of edges) {
    const u = nodes.get(edge.from)!
    const v = nodes.get(edge.to)!
    let x1 = u.x + u.width / 2
    let y1 = u.y + u.height / 2
    let x2 = v.x + v.width / 2
    let y2 = v.y + v.height / 2
    let pathD = ''
    const padEnd = edge.arrow ? 2 : 0

    if (isHorizontal) {
      const forward = v.x >= u.x
      x1 = forward ? u.x + u.width : u.x
      x2 = forward ? v.x - padEnd : v.x + v.width + padEnd
      const dx = Math.max(24, Math.abs(x2 - x1) * 0.45)
      const cx1 = forward ? x1 + dx : x1 - dx
      const cx2 = forward ? x2 - dx : x2 + dx
      pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${y1.toFixed(1)}, ${cx2.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
    } else {
      const downward = v.y >= u.y
      y1 = downward ? u.y + u.height : u.y
      y2 = downward ? v.y - padEnd : v.y + v.height + padEnd
      const dy = Math.max(22, Math.abs(y2 - y1) * 0.45)
      const cy1 = downward ? y1 + dy : y1 - dy
      const cy2 = downward ? y2 - dy : y2 + dy
      pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${cy1.toFixed(1)}, ${x2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
    }

    const dashAttr = edge.style === 'dotted' ? ' stroke-dasharray="5 4"' : ''
    const strokeW = edge.style === 'thick' ? '2.6' : '1.75'
    const markerAttr = edge.arrow ? ` marker-end="url(#${markerId})"` : ''
    parts.push(`<path d="${pathD}" fill="none" stroke="var(--text-accent)" stroke-width="${strokeW}"${dashAttr}${markerAttr} />`)

    if (edge.label) {
      const mx = (x1 + x2) / 2
      const my = (y1 + y2) / 2
      const lw = measureSvgText(edge.label, 11) + 14
      parts.push(
        `<rect x="${(mx - lw / 2).toFixed(1)}" y="${(my - 10).toFixed(1)}" width="${lw}" height="20" rx="6" ry="6" fill="var(--background-primary)" stroke="var(--card-border-hover)" stroke-width="1" />`,
        `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" fill="var(--text-normal)" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" text-anchor="middle" dominant-baseline="central">${escapeXml(edge.label)}</text>`,
      )
    }
  }

  // Render nodes
  for (const node of nodeList) {
    const cx = node.x + node.width / 2
    const cy = node.y + node.height / 2
    if (node.shape === 'diamond') {
      const pts = `${cx.toFixed(1)},${node.y.toFixed(1)} ${(node.x + node.width).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(node.y + node.height).toFixed(1)} ${node.x.toFixed(1)},${cy.toFixed(1)}`
      parts.push(`<polygon points="${pts}" fill="var(--background-secondary)" stroke="var(--card-border-hover)" stroke-width="1.6" />`)
    } else if (node.shape === 'circle') {
      const r = Math.min(node.width, node.height) / 2
      parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="var(--background-secondary)" stroke="var(--card-border-hover)" stroke-width="1.6" />`)
    } else {
      const rx = node.shape === 'stadium' ? 20 : node.shape === 'round' ? 10 : 6
      parts.push(`<rect x="${node.x.toFixed(1)}" y="${node.y.toFixed(1)}" width="${node.width}" height="${node.height}" rx="${rx}" ry="${rx}" fill="var(--background-secondary)" stroke="var(--card-border-hover)" stroke-width="1.6" />`)
    }
    parts.push(
      `<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" fill="var(--text-bright)" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" text-anchor="middle" dominant-baseline="central">${escapeXml(node.label)}</text>`,
    )
  }

  parts.push(`</svg>`)
  return parts.join('')
}
