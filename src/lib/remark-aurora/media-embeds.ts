import type { MarkdownNode, ParsedMediaEmbed } from './types.ts'

export function parseMediaEmbed(kind: 'youtube' | 'bilibili' | 'codepen', rawArg: string): ParsedMediaEmbed | undefined {
  const trimmed = rawArg.replace(/:::\s*$/, '').trim()
  if (!trimmed) return undefined
  const [targetToken = '', ...titleParts] = trimmed.split(/\s+/)
  const customTitle = titleParts.join(' ').trim()

  if (kind === 'youtube') {
    const idMatch = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|^)([A-Za-z0-9_-]{11})(?:$|[?&/])/.exec(targetToken)
    if (!idMatch) return undefined
    const id = idMatch[1]
    return {
      provider: 'youtube',
      providerLabel: 'YouTube',
      embedSrc: `https://www.youtube-nocookie.com/embed/${id}`,
      externalHref: `https://www.youtube.com/watch?v=${id}`,
      title: customTitle || `YouTube video (${id})`,
    }
  }

  if (kind === 'bilibili') {
    const bvMatch = /(?:bilibili\.com\/video\/|^)(BV[A-Za-z0-9]{10})(?:$|[/?&#])/i.exec(targetToken)
    if (!bvMatch) return undefined
    const bvid = bvMatch[1]
    return {
      provider: 'bilibili',
      providerLabel: 'Bilibili',
      embedSrc: `https://player.bilibili.com/player.html?bvid=${bvid}&high_quality=1&autoplay=0`,
      externalHref: `https://www.bilibili.com/video/${bvid}/`,
      title: customTitle || `Bilibili (${bvid})`,
    }
  }

  const penMatch = /(?:codepen\.io\/|^)([A-Za-z0-9_-]+)\/(?:pen|embed)\/([A-Za-z0-9_-]+)/i.exec(targetToken)
  if (!penMatch) return undefined
  const [, user, slug] = penMatch
  return {
    provider: 'codepen',
    providerLabel: 'CodePen',
    embedSrc: `https://codepen.io/${user}/embed/${slug}?default-tab=result`,
    externalHref: `https://codepen.io/${user}/pen/${slug}`,
    title: customTitle || `CodePen (${user}/${slug})`,
  }
}

export function buildEmbedNode(embed: ParsedMediaEmbed): MarkdownNode {
  return {
    type: 'auroraEmbed',
    data: {
      hName: 'div',
      hProperties: {
        className: ['aurora-embed', `aurora-embed--${embed.provider}`],
        'data-embed-provider': embed.provider,
        'data-embed-src': embed.embedSrc,
        'data-embed-title': embed.title,
      },
    },
    children: [
      {
        type: 'auroraEmbedHeader',
        data: { hName: 'div', hProperties: { className: ['aurora-embed__header'] } },
        children: [
          {
            type: 'auroraEmbedBadge',
            data: { hName: 'span', hProperties: { className: ['aurora-embed__badge'] } },
            children: [{ type: 'text', value: embed.providerLabel }],
          },
          {
            type: 'auroraEmbedTitle',
            data: { hName: 'strong', hProperties: { className: ['aurora-embed__title'] } },
            children: [{ type: 'text', value: embed.title }],
          },
          {
            type: 'link',
            url: embed.externalHref,
            data: {
              hProperties: {
                className: ['aurora-embed__external'],
                target: '_blank',
                rel: 'noopener noreferrer',
              },
            },
            children: [{ type: 'text', value: '↗' }],
          },
        ],
      },
      {
        type: 'auroraEmbedStage',
        data: { hName: 'div', hProperties: { className: ['aurora-embed__stage'] } },
        children: [
          {
            type: 'paragraph',
            data: { hProperties: { className: ['aurora-embed__fallback'] } },
            children: [
              {
                type: 'link',
                url: embed.externalHref,
                data: { hProperties: { target: '_blank', rel: 'noopener noreferrer' } },
                children: [{ type: 'text', value: `${embed.providerLabel}: ${embed.title}` }],
              },
            ],
          },
        ],
      },
    ],
  }
}
