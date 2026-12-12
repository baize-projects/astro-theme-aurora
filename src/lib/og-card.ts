import type { CollectionEntry } from 'astro:content'
import { config } from './config.ts'
import { resolveAuthorName } from './content.ts'
import { formatDisplayDate } from './dates.ts'
import { localeSegments, type AuroraLocale } from './i18n.ts'
import { postSlug } from './routing.ts'

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[char] || char)
}

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

function splitGraphemes(text: string): string[] {
  return [...graphemeSegmenter.segment(text)].map((item) => item.segment)
}

function graphemeVisualWidth(grapheme: string): number {
  if (/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(grapheme)) return 1.9
  if (/\p{Extended_Pictographic}/u.test(grapheme)) return 1.9
  if (/^[MW@%]$/.test(grapheme)) return 1.4
  if (/^[A-Z]$/.test(grapheme)) return 1.15
  return 1
}

function visualLength(text: string): number {
  let total = 0
  for (const g of splitGraphemes(text)) total += graphemeVisualWidth(g)
  return total
}

function truncateLineWithEllipsis(line: string, maxUnits: number): string {
  const graphemes = splitGraphemes(line.trimEnd())
  const budget = Math.max(2, maxUnits - 1.4)
  let acc = 0
  const kept: string[] = []
  for (const g of graphemes) {
    const w = graphemeVisualWidth(g)
    if (kept.length > 0 && acc + w > budget) break
    kept.push(g)
    acc += w
  }
  return `${kept.join('')}…`
}

export function wrapOgTitleLines(title: string, maxUnits = 26, maxLines = 3): string[] {
  const normalized = title.replace(/\s+/g, ' ').trim()
  if (!normalized) return ['Aurora']

  const rawTokens = normalized.match(/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]|\S+\s*/g) || [normalized]
  // Break any overlong unbroken token into bounded grapheme chunks so single words never overflow 1200px.
  const tokens: string[] = []
  for (const token of rawTokens) {
    if (visualLength(token) <= maxUnits) {
      tokens.push(token)
      continue
    }
    let chunk = ''
    let chunkUnits = 0
    for (const g of splitGraphemes(token)) {
      const w = graphemeVisualWidth(g)
      if (chunk && chunkUnits + w > maxUnits) {
        tokens.push(chunk)
        chunk = g
        chunkUnits = w
      } else {
        chunk += g
        chunkUnits += w
      }
    }
    if (chunk) tokens.push(chunk)
  }

  const lines: string[] = []
  let current = ''
  let currentUnits = 0

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    const units = visualLength(token)
    if (current && currentUnits + units > maxUnits) {
      if (lines.length === maxLines - 1) {
        lines.push(truncateLineWithEllipsis(current, maxUnits))
        return lines
      }
      lines.push(current.trimEnd())
      current = token.trimStart()
      currentUnits = visualLength(current)
    } else {
      current += token
      currentUnits += units
    }
  }

  if (current.trim()) {
    if (lines.length >= maxLines) {
      lines[maxLines - 1] = truncateLineWithEllipsis(lines[maxLines - 1], maxUnits)
    } else {
      lines.push(current.trim())
    }
  }

  return lines.length > 0 ? lines : [truncateLineWithEllipsis(normalized, maxUnits)]
}

export function ogCardSlugForPost(post: CollectionEntry<'posts'>, locale: AuroraLocale): string {
  const segment = localeSegments[locale]
  const slug = postSlug(post)
  return segment ? `${segment}/${slug}` : slug
}

export function ogCardPathForPost(post: CollectionEntry<'posts'>, locale: AuroraLocale): string {
  return `/og/${ogCardSlugForPost(post, locale)}.svg`
}

export function renderOgCardSvg(post: CollectionEntry<'posts'>, locale: AuroraLocale): string {
  const [c1, c2, c3] = config.theme.gradient
  const category = (post.data.categories[0] || 'AURORA').toUpperCase()
  const tags = post.data.tags.slice(0, 4).map((tag) => `#${tag}`).join('   ')
  const titleLines = wrapOgTitleLines(post.data.title)
  const author = resolveAuthorName(post.data.author, config.site.author)
  const date = formatDisplayDate(post.data.date, locale, { year: 'numeric', month: 'short', day: 'numeric' })
  const siteTitle = config.site.title

  const titleStartY = titleLines.length === 1 ? 305 : titleLines.length === 2 ? 275 : 248
  const titleSvg = titleLines
    .map((line, index) => `<text x="88" y="${titleStartY + index * 70}" fill="#ffffff" font-size="54" font-weight="800" font-family="PingFang SC, Microsoft YaHei, system-ui, -apple-system, sans-serif">${escapeXml(line)}</text>`)
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${escapeXml(post.data.title)}">
  <defs>
    <linearGradient id="aurora-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${escapeXml(c1)}" />
      <stop offset="48%" stop-color="${escapeXml(c2)}" />
      <stop offset="100%" stop-color="${escapeXml(c3)}" />
    </linearGradient>
    <radialGradient id="orb-a" cx="18%" cy="16%" r="55%">
      <stop offset="0%" stop-color="${escapeXml(c1)}" stop-opacity="0.42" />
      <stop offset="100%" stop-color="${escapeXml(c1)}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="orb-b" cx="86%" cy="82%" r="58%">
      <stop offset="0%" stop-color="${escapeXml(c3)}" stop-opacity="0.38" />
      <stop offset="100%" stop-color="${escapeXml(c3)}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#0d0b12" />
  <rect width="1200" height="630" fill="url(#orb-a)" />
  <rect width="1200" height="630" fill="url(#orb-b)" />
  <rect x="38" y="38" width="1124" height="554" rx="28" fill="none" stroke="url(#aurora-grad)" stroke-width="4" />
  <rect x="42" y="42" width="1116" height="546" rx="25" fill="#171622" fill-opacity="0.86" />
  <rect x="88" y="96" width="120" height="6" rx="3" fill="url(#aurora-grad)" />
  <text x="88" y="152" fill="${escapeXml(c1)}" font-size="22" font-weight="800" letter-spacing="2" font-family="PingFang SC, Microsoft YaHei, system-ui, sans-serif">${escapeXml(category)}</text>
  ${titleSvg}
  ${tags ? `<text x="88" y="472" fill="#a7b0c0" font-size="23" font-weight="600" font-family="PingFang SC, Microsoft YaHei, system-ui, sans-serif">${escapeXml(tags)}</text>` : ''}
  <line x1="88" y1="504" x2="1112" y2="504" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1.5" />
  <circle cx="102" cy="544" r="14" fill="url(#aurora-grad)" />
  <text x="128" y="552" fill="#ffffff" font-size="23" font-weight="700" font-family="PingFang SC, Microsoft YaHei, system-ui, sans-serif">${escapeXml(author)}</text>
  <text x="1112" y="552" text-anchor="end" fill="#9ca3af" font-size="22" font-weight="600" font-family="PingFang SC, Microsoft YaHei, system-ui, sans-serif">${escapeXml(`${siteTitle} · ${date}`)}</text>
</svg>`
}
