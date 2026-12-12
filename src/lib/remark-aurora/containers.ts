import {
  fenceMetadata,
  isStandaloneCloseParagraph,
  normalizeFenceBoundaries,
  parseStandaloneOpenParagraph,
} from './fence-normalizer.ts'
import { extractInlinePlainText } from './inline-lines.ts'
import { buildEmbedNode, parseMediaEmbed } from './media-embeds.ts'
import type { MarkdownNode } from './types.ts'

export function buildContainerNode(
  kind: string,
  titleText: string,
  titleNodes: MarkdownNode[],
  bodyBlocks: MarkdownNode[],
): MarkdownNode | undefined {
  if (kind === 'youtube' || kind === 'bilibili' || kind === 'codepen') {
    const inlineText = extractInlinePlainText(bodyBlocks[0]?.children).trim()
    const combined = [titleText, inlineText].filter(Boolean).join(' ')
    const embed = parseMediaEmbed(kind, combined)
    return embed ? buildEmbedNode(embed) : undefined
  }
  if (kind === 'code-group') {
    const codeBlocks = bodyBlocks.filter((block) => block.type === 'code')
    if (codeBlocks.length === 0) return undefined
    const tabs: MarkdownNode[] = codeBlocks.map((codeNode, idx) => {
      const metaProps = codeNode.meta ? fenceMetadata(codeNode.meta) : {}
      const label = metaProps['data-code-title'] || (codeNode.lang ? codeNode.lang.toUpperCase() : `Code ${idx + 1}`)
      return {
        type: 'auroraCodeGroupTab',
        data: {
          hName: 'button',
          hProperties: {
            type: 'button',
            className: idx === 0 ? ['aurora-code-group__tab', 'active'] : ['aurora-code-group__tab'],
            role: 'tab',
            'aria-selected': idx === 0 ? 'true' : 'false',
            'data-code-tab': String(idx),
          },
        },
        children: [{ type: 'text', value: label }],
      }
    })
    const panels: MarkdownNode[] = codeBlocks.map((codeNode, idx) => ({
      type: 'auroraCodeGroupPanel',
      data: {
        hName: 'div',
        hProperties: {
          className: idx === 0 ? ['aurora-code-group__panel', 'active'] : ['aurora-code-group__panel'],
          role: 'tabpanel',
          'data-code-panel': String(idx),
        },
      },
      children: [codeNode],
    }))
    return {
      type: 'auroraCodeGroup',
      data: {
        hName: 'div',
        hProperties: {
          className: ['aurora-code-group'],
          'data-code-group': '',
        },
      },
      children: [
        {
          type: 'auroraCodeGroupTabs',
          data: {
            hName: 'div',
            hProperties: {
              className: ['aurora-code-group__tabs'],
              role: 'tablist',
              ...(titleText ? { 'aria-label': titleText } : {}),
            },
          },
          children: tabs,
        },
        {
          type: 'auroraCodeGroupPanels',
          data: {
            hName: 'div',
            hProperties: { className: ['aurora-code-group__panels'] },
          },
          children: panels,
        },
      ],
    }
  }
  if (kind === 'details') {
    const summaryChildren = titleNodes.length > 0 ? titleNodes : [{ type: 'text', value: 'Details' }]
    const summary: MarkdownNode = {
      type: 'paragraph',
      children: summaryChildren,
      data: { hName: 'summary', hProperties: { className: ['aurora-details__summary'] } },
    }
    return {
      type: 'auroraDetails',
      children: [summary, ...bodyBlocks],
      data: { hName: 'details', hProperties: { className: ['aurora-container', 'aurora-details'] } },
    }
  }
  const children: MarkdownNode[] = []
  if (titleNodes.length > 0) {
    children.push({ type: 'paragraph', children: [{ type: 'strong', children: titleNodes }] })
  }
  children.push(...bodyBlocks)
  return {
    type: 'blockquote',
    children,
    data: { hProperties: { className: ['aurora-container', `aurora-${kind}`] } },
  }
}

export function transformContainers(rawNodes: MarkdownNode[]): MarkdownNode[] {
  const nodes = normalizeFenceBoundaries(rawNodes)
  const output: MarkdownNode[] = []
  let index = 0

  while (index < nodes.length) {
    const node = nodes[index]
    const opened = parseStandaloneOpenParagraph(node)
    if (!opened) {
      output.push(node)
      index += 1
      continue
    }

    if (opened.selfClosedSingleLine) {
      const builtSingle = buildContainerNode(opened.kind, opened.titleText, opened.titleNodes, [])
      output.push(builtSingle || node)
      index += 1
      continue
    }

    let depth = 1
    let closeIndex = -1
    for (let cursor = index + 1; cursor < nodes.length; cursor += 1) {
      const innerOpen = parseStandaloneOpenParagraph(nodes[cursor])
      if (innerOpen) {
        if (!innerOpen.selfClosedSingleLine) depth += 1
        continue
      }
      if (isStandaloneCloseParagraph(nodes[cursor])) {
        depth -= 1
        if (depth === 0) {
          closeIndex = cursor
          break
        }
      }
    }

    if (closeIndex === -1) {
      output.push(node)
      index += 1
      continue
    }

    const innerBlocks = nodes.slice(index + 1, closeIndex)
    output.push(buildContainerNode(opened.kind, opened.titleText, opened.titleNodes, innerBlocks) || node)
    index = closeIndex + 1
  }

  return output
}
