import type { FlowDirection, FlowEdge, FlowNode } from './flowchart-parser.ts'
import { measureSvgText } from './shared.ts'

export interface FlowchartLayoutResult {
  nodeList: FlowNode[]
  totalWidth: number
  totalHeight: number
  isHorizontal: boolean
}

export function layoutFlowchartDag(
  direction: FlowDirection,
  nodes: Map<string, FlowNode>,
  edges: FlowEdge[],
): FlowchartLayoutResult {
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
      if (idx < orderedRanks.length - 1) {
        const nextGroup = orderedRanks[idx + 1]
        const leftIds = new Set(group.map((n) => n.id))
        const rightIds = new Set(nextGroup.map((n) => n.id))
        const maxSpanLabel = edges
          .filter((e) => e.label && ((leftIds.has(e.from) && rightIds.has(e.to)) || (rightIds.has(e.from) && leftIds.has(e.to))))
          .reduce((max, e) => Math.max(max, measureSvgText(e.label, 11) + 28), 0)
        curX += colW + Math.max(rankGap, maxSpanLabel)
      } else {
        curX += colW
      }
    })
    totalWidth = curX + padX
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
      if (idx < orderedRanks.length - 1) {
        curY += rowH + rankGap
      } else {
        curY += rowH
      }
    })
    totalWidth = maxRowWidth + padX * 2
    totalHeight = curY + padY
  }

  return {
    nodeList,
    totalWidth: Math.max(160, Math.ceil(totalWidth)),
    totalHeight: Math.max(80, Math.ceil(totalHeight)),
    isHorizontal,
  }
}
