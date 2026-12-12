/**
 * Zero-dependency build-time SVG renderer for common Mermaid blog diagrams
 * (`flowchart` / `graph` in LR/RL/TD/TB and `sequenceDiagram`).
 *
 * Uses standard SVG presentation attributes and Aurora CSS variables only
 * (no `<style>` elements or inline `style` attributes), so output passes
 * `rehypeSecurity`, adapts automatically to dark/light themes, and works
 * offline in `site_meta.cdn: cn` and no-JS environments.
 */

import { renderFlowchartSvg } from './flowchart.ts'
import { renderSequenceSvg } from './sequence.ts'
import { MAX_DIAGRAM_LENGTH } from './shared.ts'

export { measureSvgText } from './shared.ts'
export { EDGE_OPERATOR, renderFlowchartSvg } from './flowchart.ts'
export { renderSequenceSvg } from './sequence.ts'

export function renderStaticMermaidSvg(rawSource: string): string | undefined {
  const source = rawSource.trim()
  if (!source || source.length > MAX_DIAGRAM_LENGTH) return undefined
  const lines = source.split(/\r?\n/)
  const firstContentIndex = lines.findIndex((line) => {
    const trimmed = line.trim()
    return Boolean(trimmed) && !trimmed.startsWith('%%')
  })
  if (firstContentIndex === -1) return undefined
  const activeLines = lines.slice(firstContentIndex)
  const header = activeLines[0].trim()

  const flowHeader = /^(flowchart|graph)(?:\s+(TB|TD|BT|RL|LR))?\s*$/i.exec(header)
  if (flowHeader && (flowHeader[2] || 'TD').toUpperCase() !== 'BT') {
    return renderFlowchartSvg(activeLines, flowHeader, source)
  }

  if (/^sequenceDiagram\s*$/i.test(header)) {
    return renderSequenceSvg(activeLines, source)
  }

  return undefined
}
