/**
 * Zero-dependency build-time SVG renderer for common Mermaid blog diagrams
 * (`flowchart` / `graph` in LR/RL/TD/TB and `sequenceDiagram`).
 *
 * Uses standard SVG presentation attributes and Aurora CSS variables only
 * (no `<style>` elements or inline `style` attributes), so output passes
 * `rehypeSecurity`, adapts automatically to dark/light themes, and works
 * offline in `site_meta.cdn: cn` and no-JS environments.
 */

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function hashId(input: string): string {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

const CJK_CHAR = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/

export function measureSvgText(text: string, fontSize = 13): number {
  let width = 0
  for (const ch of text) {
    if (CJK_CHAR.test(ch)) width += fontSize * 1.06
    else if (ch >= 'A' && ch <= 'Z') width += fontSize * 0.68
    else if (ch === ' ') width += fontSize * 0.34
    else width += fontSize * 0.58
  }
  return Math.ceil(width)
}

type NodeShape = 'rect' | 'round' | 'stadium' | 'diamond' | 'circle'

interface FlowNode {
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

interface FlowEdge {
  from: string
  to: string
  label: string
  style: 'solid' | 'dotted' | 'thick'
}

function unquoteLabel(raw: string): string {
  const trimmed = raw.trim()
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

function parseNodeToken(token: string, nodes: Map<string, FlowNode>): string | undefined {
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

const EDGE_OPERATOR = /\s*(-\.-\s*>\s*\|[^|]*\||==>\s*\|[^|]*\||-->\s*\|[^|]*\||--\s+[^-\n]+?\s+-->|-\.\s+[^.\n]+?\s+\.->|==\s+[^=\n]+?\s+==>|<-->|-\.->|==>|-->|---)\s*/g

function parseEdgeOp(op: string): { style: 'solid' | 'dotted' | 'thick'; label: string } | undefined {
  if (op.includes('<-->')) return undefined
  let style: 'solid' | 'dotted' | 'thick' = 'solid'
  if (op.startsWith('-.')) style = 'dotted'
  else if (op.startsWith('==')) style = 'thick'

  const pipeMatch = /\|([^|]*)\|\s*$/.exec(op)
  if (pipeMatch) return { style, label: unquoteLabel(pipeMatch[1]) }

  const inlineSolid = /^--\s+(.+?)\s+-->$/.exec(op.trim())
  if (inlineSolid) return { style: 'solid', label: unquoteLabel(inlineSolid[1]) }

  const inlineDotted = /^-\.\s+(.+?)\s+\.->$/.exec(op.trim())
  if (inlineDotted) return { style: 'dotted', label: unquoteLabel(inlineDotted[1]) }

  const inlineThick = /^==\s+(.+?)\s+==>$/.exec(op.trim())
  if (inlineThick) return { style: 'thick', label: unquoteLabel(inlineThick[1]) }

  return { style, label: '' }
}

function renderFlowchartSvg(lines: string[], headerMatch: RegExpExecArray, source: string): string | undefined {
  const dirRaw = (headerMatch[2] || 'TD').toUpperCase()
  const direction: 'LR' | 'RL' | 'TD' = dirRaw === 'LR' ? 'LR' : dirRaw === 'RL' ? 'RL' : 'TD'
  const nodes = new Map<string, FlowNode>()
  const edges: FlowEdge[] = []

  for (const rawLine of lines.slice(1)) {
    const line = rawLine.trim().replace(/;$/, '').trim()
    if (!line || line.startsWith('%%')) continue
    // Bail out to full client Mermaid on subgraphs or custom classDefs
    if (/^(?:subgraph|end|classDef|class|style|linkStyle|click|direction)\b/i.test(line)) return undefined

    EDGE_OPERATOR.lastIndex = 0
    const ops: Array<{ start: number; end: number; raw: string }> = []
    let match: RegExpExecArray | null
    while ((match = EDGE_OPERATOR.exec(line)) !== null) {
      ops.push({ start: match.index, end: match.index + match[0].length, raw: match[1] })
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
      edges.push({ from: ids[i], to: ids[i + 1], label: parsedOp.label, style: parsedOp.style })
    }
  }

  if (nodes.size === 0) return undefined

  // Compute DAG ranks via longest-path relaxation (capped to prevent cycle hang)
  const nodeList = [...nodes.values()]
  for (let pass = 0; pass < nodeList.length; pass += 1) {
    let changed = false
    for (const edge of edges) {
      if (edge.from === edge.to) continue
      const u = nodes.get(edge.from)!
      const v = nodes.get(edge.to)!
      if (v.rank < u.rank + 1 && u.rank + 1 < nodeList.length) {
        v.rank = u.rank + 1
        changed = true
      }
    }
    if (!changed) break
  }

  const ranks = new Map<number, FlowNode[]>()
  let maxRank = 0
  for (const node of nodeList) {
    maxRank = Math.max(maxRank, node.rank)
    const bucket = ranks.get(node.rank) || []
    bucket.push(node)
    ranks.set(node.rank, bucket)
  }

  const isHorizontal = direction === 'LR' || direction === 'RL'
  const padX = 24
  const padY = 24
  const rankGap = isHorizontal ? 66 : 58
  const siblingGap = isHorizontal ? 26 : 30

  // Compute dimensions per rank
  const orderedRanks: FlowNode[][] = []
  for (let r = 0; r <= maxRank; r += 1) {
    const group = (ranks.get(r) || []).sort((a, b) => a.order - b.order)
    if (group.length > 0) orderedRanks.push(group)
  }
  if (direction === 'RL') orderedRanks.reverse()

  let totalWidth = 0
  let totalHeight = 0

  if (isHorizontal) {
    const colWidths = orderedRanks.map((group) => Math.max(...group.map((n) => n.width)))
    const colHeights = orderedRanks.map((group) => group.reduce((acc, n) => acc + n.height, 0) + Math.max(0, group.length - 1) * siblingGap)
    const maxColHeight = Math.max(...colHeights, 44)
    let curX = padX
    orderedRanks.forEach((group, idx) => {
      const colW = colWidths[idx]
      const colH = colHeights[idx]
      let curY = padY + (maxColHeight - colH) / 2
      for (const node of group) {
        node.x = curX + (colW - node.width) / 2
        node.y = curY
        curY += node.height + siblingGap
      }
      // Extra gap if edges leaving this rank carry labels
      const maxEdgeLabel = edges
        .filter((e) => group.some((n) => n.id === e.from) && e.label)
        .reduce((max, e) => Math.max(max, measureSvgText(e.label, 11) + 28), 0)
      curX += colW + Math.max(rankGap, maxEdgeLabel)
    })
    totalWidth = curX - rankGap + padX
    totalHeight = maxColHeight + padY * 2
  } else {
    const rowHeights = orderedRanks.map((group) => Math.max(...group.map((n) => n.height)))
    const rowWidths = orderedRanks.map((group) => group.reduce((acc, n) => acc + n.width, 0) + Math.max(0, group.length - 1) * siblingGap)
    const maxRowWidth = Math.max(...rowWidths, 120)
    let curY = padY
    orderedRanks.forEach((group, idx) => {
      const rowH = rowHeights[idx]
      const rowW = rowWidths[idx]
      let curX = padX + (maxRowWidth - rowW) / 2
      for (const node of group) {
        node.x = curX
        node.y = curY + (rowH - node.height) / 2
        curX += node.width + siblingGap
      }
      curY += rowH + rankGap
    })
    totalWidth = maxRowWidth + padX * 2
    totalHeight = curY - rankGap + padY
  }

  // Ensure totalWidth accommodates edge labels cleanly
  totalWidth = Math.max(160, Math.ceil(totalWidth))
  totalHeight = Math.max(80, Math.ceil(totalHeight))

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

    if (isHorizontal) {
      const forward = v.x >= u.x
      x1 = forward ? u.x + u.width : u.x
      x2 = forward ? v.x - 2 : v.x + v.width + 2
      const dx = Math.max(24, Math.abs(x2 - x1) * 0.45)
      const cx1 = forward ? x1 + dx : x1 - dx
      const cx2 = forward ? x2 - dx : x2 + dx
      pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${y1.toFixed(1)}, ${cx2.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
    } else {
      const downward = v.y >= u.y
      y1 = downward ? u.y + u.height : u.y
      y2 = downward ? v.y - 2 : v.y + v.height + 2
      const dy = Math.max(22, Math.abs(y2 - y1) * 0.45)
      const cy1 = downward ? y1 + dy : y1 - dy
      const cy2 = downward ? y2 - dy : y2 + dy
      pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${cy1.toFixed(1)}, ${x2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
    }

    const dashAttr = edge.style === 'dotted' ? ' stroke-dasharray="5 4"' : ''
    const strokeW = edge.style === 'thick' ? '2.6' : '1.75'
    parts.push(`<path d="${pathD}" fill="none" stroke="var(--text-accent)" stroke-width="${strokeW}"${dashAttr} marker-end="url(#${markerId})" />`)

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

interface SeqParticipant {
  id: string
  label: string
  boxWidth: number
  x: number
}

interface SeqMessage {
  from: string
  to: string
  text: string
  dashed: boolean
  arrow: boolean
}

function renderSequenceSvg(lines: string[], source: string): string | undefined {
  const participants = new Map<string, SeqParticipant>()
  const messages: SeqMessage[] = []

  const ensureParticipant = (id: string, customLabel?: string) => {
    const existing = participants.get(id)
    if (existing) {
      if (customLabel) {
        existing.label = customLabel
        existing.boxWidth = Math.max(92, measureSvgText(customLabel, 13) + 32)
      }
      return existing
    }
    const label = customLabel || id
    const created: SeqParticipant = {
      id,
      label,
      boxWidth: Math.max(92, measureSvgText(label, 13) + 32),
      x: 0,
    }
    participants.set(id, created)
    return created
  }

  for (const rawLine of lines.slice(1)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('%%')) continue
    if (/^(?:loop|alt|else|opt|par|and|critical|break|rect|note|activate|deactivate|autonumber|box|end)\b/i.test(line)) {
      return undefined
    }

    const partMatch = /^(?:participant|actor)\s+([A-Za-z0-9_.-]+)(?:\s+as\s+(.+))?$/i.exec(line)
    if (partMatch) {
      ensureParticipant(partMatch[1], partMatch[2] ? unquoteLabel(partMatch[2]) : undefined)
      continue
    }

    const msgMatch = /^([A-Za-z0-9_.]+(?:-[A-Za-z0-9_.]+)*)\s*(-->>|->>|-->|->)\s*([A-Za-z0-9_.]+(?:-[A-Za-z0-9_.]+)*)\s*:\s*(.*)$/.exec(line)
    if (msgMatch) {
      const [, from, op, to, text] = msgMatch
      ensureParticipant(from)
      ensureParticipant(to)
      messages.push({
        from,
        to,
        text: text.trim(),
        dashed: op.startsWith('--'),
        arrow: op.endsWith('>>'),
      })
      continue
    }

    return undefined
  }

  if (participants.size === 0 || messages.length === 0) return undefined

  const pList = [...participants.values()]
  const indexMap = new Map<string, number>()
  pList.forEach((p, idx) => indexMap.set(p.id, idx))

  // Compute minimum horizontal gap between adjacent lifelines
  const gaps = new Array<number>(Math.max(0, pList.length - 1)).fill(150)
  for (let i = 0; i < gaps.length; i += 1) {
    gaps[i] = Math.max(150, (pList[i].boxWidth + pList[i + 1].boxWidth) / 2 + 38)
  }
  for (const msg of messages) {
    const i1 = indexMap.get(msg.from)!
    const i2 = indexMap.get(msg.to)!
    if (i1 === i2) continue
    const lo = Math.min(i1, i2)
    const hi = Math.max(i1, i2)
    const needed = measureSvgText(msg.text, 12) + 48
    const currentSpan = gaps.slice(lo, hi).reduce((a, b) => a + b, 0)
    if (needed > currentSpan) {
      const extraPerGap = Math.ceil((needed - currentSpan) / (hi - lo))
      for (let g = lo; g < hi; g += 1) gaps[g] += extraPerGap
    }
  }

  const padX = 24
  const padY = 20
  const boxH = 38
  let curX = padX + pList[0].boxWidth / 2
  pList[0].x = curX
  for (let i = 1; i < pList.length; i += 1) {
    curX += gaps[i - 1]
    pList[i].x = curX
  }

  const maxSelfLabel = messages
    .filter((m) => m.from === m.to)
    .reduce((max, m) => Math.max(max, measureSvgText(m.text, 12) + 64), 0)
  const rightEdge = pList[pList.length - 1].x + Math.max(pList[pList.length - 1].boxWidth / 2, maxSelfLabel) + padX
  const rowStep = 52
  const topBoxesBottom = padY + boxH
  const messagesHeight = messages.length * rowStep + 22
  const bottomBoxesTop = topBoxesBottom + messagesHeight
  const totalWidth = Math.ceil(rightEdge)
  const totalHeight = Math.ceil(bottomBoxesTop + boxH + padY)

  const markerId = `aurora-seq-arrow-${hashId(source)}`
  const parts: string[] = [
    `<svg class="aurora-mermaid__static-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}" role="img" aria-label="Sequence diagram">`,
    `<defs>`,
    `<marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">`,
    `<path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--text-accent)" />`,
    `</marker>`,
    `</defs>`,
  ]

  // Lifelines + top/bottom participant boxes
  for (const p of pList) {
    parts.push(
      `<line x1="${p.x.toFixed(1)}" y1="${topBoxesBottom}" x2="${p.x.toFixed(1)}" y2="${bottomBoxesTop}" stroke="var(--card-border-hover)" stroke-width="1.4" stroke-dasharray="5 5" />`,
      `<rect x="${(p.x - p.boxWidth / 2).toFixed(1)}" y="${padY}" width="${p.boxWidth}" height="${boxH}" rx="9" ry="9" fill="var(--background-secondary)" stroke="var(--card-border-hover)" stroke-width="1.6" />`,
      `<text x="${p.x.toFixed(1)}" y="${(padY + boxH / 2).toFixed(1)}" fill="var(--text-bright)" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="central">${escapeXml(p.label)}</text>`,
      `<rect x="${(p.x - p.boxWidth / 2).toFixed(1)}" y="${bottomBoxesTop}" width="${p.boxWidth}" height="${boxH}" rx="9" ry="9" fill="var(--background-secondary)" stroke="var(--card-border-hover)" stroke-width="1.6" />`,
      `<text x="${p.x.toFixed(1)}" y="${(bottomBoxesTop + boxH / 2).toFixed(1)}" fill="var(--text-bright)" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="central">${escapeXml(p.label)}</text>`,
    )
  }

  // Messages
  messages.forEach((msg, idx) => {
    const y = topBoxesBottom + 36 + idx * rowStep
    const x1 = participants.get(msg.from)!.x
    const x2 = participants.get(msg.to)!.x
    const dashAttr = msg.dashed ? ' stroke-dasharray="6 4"' : ''
    const markerAttr = msg.arrow ? ` marker-end="url(#${markerId})"` : ''

    if (msg.from === msg.to) {
      const loopW = 34
      const loopH = 20
      parts.push(
        `<path d="M ${x1} ${y - 6} L ${x1 + loopW} ${y - 6} L ${x1 + loopW} ${y + loopH - 6} L ${x1 + 3} ${y + loopH - 6}" fill="none" stroke="var(--text-accent)" stroke-width="1.65"${dashAttr}${markerAttr} />`,
      )
      if (msg.text) {
        parts.push(
          `<text x="${x1 + loopW + 8}" y="${y + 4}" fill="var(--text-normal)" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" text-anchor="start" dominant-baseline="central">${escapeXml(msg.text)}</text>`,
        )
      }
    } else {
      const dir = x2 > x1 ? -3 : 3
      parts.push(
        `<line x1="${x1.toFixed(1)}" y1="${y}" x2="${(x2 + dir).toFixed(1)}" y2="${y}" stroke="var(--text-accent)" stroke-width="1.7"${dashAttr}${markerAttr} />`,
      )
      if (msg.text) {
        const mx = (x1 + x2) / 2
        parts.push(
          `<text x="${mx.toFixed(1)}" y="${y - 12}" fill="var(--text-normal)" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" text-anchor="middle" dominant-baseline="central">${escapeXml(msg.text)}</text>`,
        )
      }
    }
  })

  parts.push(`</svg>`)
  return parts.join('')
}

export function renderStaticMermaidSvg(rawSource: string): string | undefined {
  const source = rawSource.trim()
  if (!source) return undefined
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
