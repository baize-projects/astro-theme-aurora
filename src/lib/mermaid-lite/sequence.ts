import { MAX_LINE_LENGTH, escapeXml, hashId, measureSvgText, unquoteLabel } from './shared.ts'

export interface SeqParticipant {
  id: string
  label: string
  boxWidth: number
  x: number
}

export interface SeqMessage {
  from: string
  to: string
  text: string
  dashed: boolean
  arrow: boolean
}

export function renderSequenceSvg(lines: string[], source: string): string | undefined {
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
    if (rawLine.length > MAX_LINE_LENGTH) return undefined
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
