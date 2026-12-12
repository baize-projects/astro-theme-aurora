import { MAX_LINE_LENGTH, measureSvgText, unquoteLabel } from './shared.ts'

export type NodeShape = 'rect' | 'round' | 'stadium' | 'diamond' | 'circle'
export type FlowDirection = 'LR' | 'RL' | 'TD'

export interface FlowNode {
  id: string
  label: string
  shape: NodeShape
  width: number
  height: number
  rank: number
  order: number
  x: number
  y: number
}

export interface FlowEdge {
  from: string
  to: string
  label: string
  style: 'solid' | 'dotted' | 'thick'
  arrow: boolean
}

export function parseNodeToken(token: string, nodes: Map<string, FlowNode>): string | undefined {
  const trimmed = token.trim()
  if (!trimmed) return undefined

  const patterns: Array<{ regex: RegExp; shape: NodeShape }> = [
    { regex: /^([A-Za-z0-9_.-]+)\(\(([\s\S]+)\)\)$/, shape: 'circle' },
    { regex: /^([A-Za-z0-9_.-]+)\(\[([\s\S]+)\]\)$/, shape: 'stadium' },
    { regex: /^([A-Za-z0-9_.-]+)\{([\s\S]+)\}$/, shape: 'diamond' },
    { regex: /^([A-Za-z0-9_.-]+)\(([\s\S]+)\)$/, shape: 'round' },
    { regex: /^([A-Za-z0-9_.-]+)\[([\s\S]+)\]$/, shape: 'rect' },
  ]

  for (const { regex, shape } of patterns) {
    const match = regex.exec(trimmed)
    if (match) {
      const id = match[1]
      const label = unquoteLabel(match[2])
      if (/[[\]{}]/.test(label) && !match[2].trim().startsWith('"')) return undefined
      const textWidth = measureSvgText(label, 13)
      const width = shape === 'diamond' ? Math.max(96, textWidth + 54) : shape === 'circle' ? Math.max(56, textWidth + 28) : Math.max(88, textWidth + 34)
      const height = shape === 'diamond' ? 54 : shape === 'circle' ? Math.max(56, width) : 40
      nodes.set(id, { id, label, shape, width, height, rank: 0, order: nodes.size, x: 0, y: 0 })
      return id
    }
  }

  if (/^[A-Za-z0-9_.-]+$/.test(trimmed)) {
    if (!nodes.has(trimmed)) {
      const textWidth = measureSvgText(trimmed, 13)
      nodes.set(trimmed, {
        id: trimmed,
        label: trimmed,
        shape: 'round',
        width: Math.max(76, textWidth + 32),
        height: 40,
        rank: 0,
        order: nodes.size,
        x: 0,
        y: 0,
      })
    }
    return trimmed
  }

  return undefined
}

/**
 * Linear-time edge operator matcher (no leading/trailing `\s*` and no overlapping
 * whitespace quantifiers, preventing polynomial ReDoS on unclosed edge dashes).
 */
export const EDGE_OPERATOR = /-\.-[ \t]*>[ \t]*\|[^|\n]*\||==>[ \t]*\|[^|\n]*\||-->[ \t]*\|[^|\n]*\||---[ \t]*\|[^|\n]*\||--[ \t]+[^-\s][^-\n]*[ \t]-->|-\.[ \t]+[^.\s][^.\n]*[ \t]\.->|==[ \t]+[^=\s][^=\n]*[ \t]==>|<-->|-\.->|==>|-->|---/g

export function parseEdgeOp(op: string): { style: 'solid' | 'dotted' | 'thick'; label: string; arrow: boolean } | undefined {
  const trimmed = op.trim()
  if (trimmed.includes('<-->')) return undefined
  let style: 'solid' | 'dotted' | 'thick' = 'solid'
  if (trimmed.startsWith('-.')) style = 'dotted'
  else if (trimmed.startsWith('==')) style = 'thick'

  const baseHead = trimmed.replace(/\|[^|]*\|\s*$/, '').trim()
  const arrow = baseHead.endsWith('>')

  const pipeMatch = /\|([^|]*)\|\s*$/.exec(trimmed)
  if (pipeMatch) return { style, label: unquoteLabel(pipeMatch[1]), arrow }

  const inlineSolid = /^--[ \t]+(.+?)[ \t]+-->$/.exec(trimmed)
  if (inlineSolid) return { style: 'solid', label: unquoteLabel(inlineSolid[1]), arrow: true }

  const inlineDotted = /^-\.[ \t]+(.+?)[ \t]+\.->$/.exec(trimmed)
  if (inlineDotted) return { style: 'dotted', label: unquoteLabel(inlineDotted[1]), arrow: true }

  const inlineThick = /^==[ \t]+(.+?)[ \t]+==>$/.exec(trimmed)
  if (inlineThick) return { style: 'thick', label: unquoteLabel(inlineThick[1]), arrow: true }

  return { style, label: '', arrow }
}

export function parseFlowchartGraph(
  lines: string[],
  headerMatch: RegExpExecArray,
): { direction: FlowDirection; nodes: Map<string, FlowNode>; edges: FlowEdge[] } | undefined {
  const dirRaw = (headerMatch[2] || 'TD').toUpperCase()
  const direction: FlowDirection = dirRaw === 'LR' ? 'LR' : dirRaw === 'RL' ? 'RL' : 'TD'
  const nodes = new Map<string, FlowNode>()
  const edges: FlowEdge[] = []

  for (const rawLine of lines.slice(1)) {
    if (rawLine.length > MAX_LINE_LENGTH) return undefined
    const line = rawLine.trim().replace(/;$/, '').trim()
    if (!line || line.startsWith('%%')) continue
    // Bail out to full client Mermaid on subgraphs or custom classDefs
    if (/^(?:subgraph|end|classDef|class|style|linkStyle|click|direction)\b/i.test(line)) return undefined

    EDGE_OPERATOR.lastIndex = 0
    const ops: Array<{ start: number; end: number; raw: string }> = []
    let match: RegExpExecArray | null
    while ((match = EDGE_OPERATOR.exec(line)) !== null) {
      ops.push({ start: match.index, end: match.index + match[0].length, raw: match[0] })
    }

    if (ops.length === 0) {
      const solo = parseNodeToken(line, nodes)
      if (!solo) return undefined
      continue
    }

    const segments: string[] = []
    let cursor = 0
    for (const op of ops) {
      segments.push(line.slice(cursor, op.start))
      cursor = op.end
    }
    segments.push(line.slice(cursor))

    const ids: string[] = []
    for (const seg of segments) {
      const id = parseNodeToken(seg, nodes)
      if (!id) return undefined
      ids.push(id)
    }

    for (let i = 0; i < ops.length; i += 1) {
      const parsedOp = parseEdgeOp(ops[i].raw)
      if (!parsedOp) return undefined
      edges.push({
        from: ids[i],
        to: ids[i + 1],
        label: parsedOp.label,
        style: parsedOp.style,
        arrow: parsedOp.arrow,
      })
    }
  }

  if (nodes.size === 0) return undefined
  return { direction, nodes, edges }
}
