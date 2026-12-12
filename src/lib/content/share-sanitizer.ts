export interface SanitizeMarkdownOptions {
  origin?: string | URL
  baseUrl?: string
}

const REMOVED_PAIRED_TAGS = new Set([
  'applet',
  'button',
  'foreignobject',
  'form',
  'frameset',
  'iframe',
  'object',
  'option',
  'script',
  'select',
  'style',
  'textarea',
])

const REMOVED_STANDALONE_TAGS = new Set([
  ...REMOVED_PAIRED_TAGS,
  'animate',
  'animatemotion',
  'animatetransform',
  'base',
  'embed',
  'frame',
  'input',
  'link',
  'meta',
  'portal',
  'set',
])

const FORBIDDEN_EXPORT_ATTRS = new Set([
  'srcdoc',
  'ping',
  'form',
  'formaction',
  'formmethod',
  'formenctype',
  'formtarget',
  'formnovalidate',
])

const URL_EXPORT_ATTRS = new Set([
  'action',
  'cite',
  'href',
  'poster',
  'src',
  'xlinkhref',
])

function normalizeExportTargetUrl(rawUrl: string, options: SanitizeMarkdownOptions): string {
  const unwrapped = rawUrl.startsWith('<') && rawUrl.endsWith('>') ? rawUrl.slice(1, -1).trim() : rawUrl.trim()
  const controlStripped = unwrapped.replace(/[\u0000-\u0020\u007f]+/g, '')
  if (!controlStripped) return rawUrl
  if (controlStripped.startsWith('//') || controlStripped.startsWith('/\\')) {
    return rawUrl.startsWith('<') ? '<#>' : '#'
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(controlStripped)) {
    if (!/^(?:https?:|mailto:|tel:)/i.test(controlStripped)) {
      return rawUrl.startsWith('<') ? '<#>' : '#'
    }
    return rawUrl
  }
  if (controlStripped.startsWith('/') && options.origin) {
    const cleanBase = options.baseUrl && options.baseUrl !== '/'
      ? `/${options.baseUrl.replace(/^\/+|\/+$/g, '')}`
      : ''
    const alreadyPrefixed = cleanBase && (unwrapped === cleanBase || unwrapped.startsWith(`${cleanBase}/`))
    const withBase = alreadyPrefixed ? unwrapped : `${cleanBase}${unwrapped}`
    try {
      const resolved = new URL(withBase, options.origin).toString()
      return rawUrl.startsWith('<') ? `<${resolved}>` : resolved
    } catch {
      return rawUrl
    }
  }
  return rawUrl
}

function findTagEndRespectingQuotes(source: string, fromIndex: number): number {
  let quote = ''
  for (let i = fromIndex; i < source.length; i += 1) {
    const ch = source[i]
    if (quote) {
      if (ch === quote) quote = ''
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (ch === '>') {
      return i
    }
  }
  return -1
}

function stripDangerousPairedBlocks(segment: string): string {
  const out: string[] = []
  let cursor = 0

  while (cursor < segment.length) {
    const lt = segment.indexOf('<', cursor)
    if (lt === -1) {
      out.push(segment.slice(cursor))
      break
    }
    const nameMatch = /^<([A-Za-z][A-Za-z0-9:-]*)(?=[\s/>])/.exec(segment.slice(lt))
    if (!nameMatch) {
      out.push(segment.slice(cursor, lt + 1))
      cursor = lt + 1
      continue
    }
    const tagLower = nameMatch[1].toLowerCase()
    if (!REMOVED_PAIRED_TAGS.has(tagLower)) {
      out.push(segment.slice(cursor, lt + 1))
      cursor = lt + 1
      continue
    }
    const openEnd = findTagEndRespectingQuotes(segment, lt + 1 + nameMatch[1].length)
    if (openEnd === -1) {
      out.push(segment.slice(cursor))
      break
    }
    out.push(segment.slice(cursor, lt))
    const selfClosed = /\/\s*>$/.test(segment.slice(lt, openEnd + 1))
    if (selfClosed) {
      cursor = openEnd + 1
      continue
    }
    const closeRegex = new RegExp(`<\\/${tagLower}\\s*>`, 'gi')
    closeRegex.lastIndex = openEnd + 1
    const closeMatch = closeRegex.exec(segment)
    cursor = closeMatch ? closeMatch.index + closeMatch[0].length : openEnd + 1
  }

  return out.join('')
}

function sanitizeTagAttributes(rawAttrs: string, options: SanitizeMarkdownOptions): string {
  const parts: string[] = []
  let i = 0
  const len = rawAttrs.length

  while (i < len) {
    while (i < len && /\s/.test(rawAttrs[i])) i += 1
    if (i >= len) break

    const nameStart = i
    while (i < len && !/[\s"'=<>`/]/.test(rawAttrs[i])) i += 1
    if (i === nameStart) {
      i += 1
      continue
    }
    const attrName = rawAttrs.slice(nameStart, i)
    const normalizedKey = attrName.replace(/[-:]/g, '').toLowerCase()

    let lookahead = i
    while (lookahead < len && /\s/.test(rawAttrs[lookahead])) lookahead += 1

    let hasValue = false
    let quote = '"'
    let attrVal = ''

    if (lookahead < len && rawAttrs[lookahead] === '=') {
      hasValue = true
      i = lookahead + 1
      while (i < len && /\s/.test(rawAttrs[i])) i += 1
      if (i < len && (rawAttrs[i] === '"' || rawAttrs[i] === "'")) {
        quote = rawAttrs[i]
        i += 1
        const valStart = i
        while (i < len && rawAttrs[i] !== quote) i += 1
        attrVal = rawAttrs.slice(valStart, i)
        if (i < len && rawAttrs[i] === quote) i += 1
      } else {
        const valStart = i
        while (i < len && !/[\s"'=<>`]/.test(rawAttrs[i])) i += 1
        attrVal = rawAttrs.slice(valStart, i)
      }
    }

    if (normalizedKey.startsWith('on') || FORBIDDEN_EXPORT_ATTRS.has(normalizedKey)) {
      continue
    }

    if (URL_EXPORT_ATTRS.has(normalizedKey)) {
      const safeVal = hasValue ? normalizeExportTargetUrl(attrVal, options) : '#'
      parts.push(` ${attrName}=${quote}${safeVal}${quote}`)
    } else if (hasValue) {
      parts.push(` ${attrName}=${quote}${attrVal}${quote}`)
    } else {
      parts.push(` ${attrName}`)
    }
  }

  return parts.join('')
}

function sanitizeRemainingHtmlTags(segment: string, options: SanitizeMarkdownOptions): string {
  const out: string[] = []
  let cursor = 0

  while (cursor < segment.length) {
    const lt = segment.indexOf('<', cursor)
    if (lt === -1) {
      out.push(segment.slice(cursor))
      break
    }
    const headMatch = /^<(\/?)([A-Za-z][A-Za-z0-9:-]*)(?=[\s/>])/.exec(segment.slice(lt))
    if (!headMatch) {
      out.push(segment.slice(cursor, lt + 1))
      cursor = lt + 1
      continue
    }

    const isClosing = headMatch[1] === '/'
    const tagName = headMatch[2]
    const tagLower = tagName.toLowerCase()
    const afterNameIdx = lt + headMatch[0].length
    const gt = findTagEndRespectingQuotes(segment, afterNameIdx)
    if (gt === -1) {
      out.push(segment.slice(cursor))
      break
    }

    out.push(segment.slice(cursor, lt))
    cursor = gt + 1

    if (REMOVED_STANDALONE_TAGS.has(tagLower)) {
      continue
    }
    if (isClosing) {
      out.push(`</${tagName}>`)
      continue
    }

    let innerSlice = segment.slice(afterNameIdx, gt)
    let selfClose = ''
    let inQuote = ''
    let lastNonSpaceIdx = -1
    for (let k = 0; k < innerSlice.length; k += 1) {
      const ch = innerSlice[k]
      if (inQuote) {
        if (ch === inQuote) inQuote = ''
      } else if (ch === '"' || ch === "'") {
        inQuote = ch
      } else if (!/\s/.test(ch)) {
        lastNonSpaceIdx = k
      }
    }
    if (lastNonSpaceIdx !== -1 && innerSlice[lastNonSpaceIdx] === '/') {
      selfClose = '/'
      innerSlice = innerSlice.slice(0, lastNonSpaceIdx)
    }

    const cleanedAttrs = sanitizeTagAttributes(innerSlice, options)
    out.push(`<${tagName}${cleanedAttrs}${selfClose}>`)
  }

  return out.join('')
}

function sanitizeProseSegment(segment: string, options: SanitizeMarkdownOptions): string {
  const withoutDangerousBlocks = stripDangerousPairedBlocks(segment)
  const cleanedHtmlTags = sanitizeRemainingHtmlTags(withoutDangerousBlocks, options)

  // Sanitize Markdown inline links/images: [label](url "title")
  const cleanedInlineLinks = cleanedHtmlTags.replace(
    /(!?\[(?:[^\]\\]|\\.)*\])\(\s*(<[^>]*>|[^)\s]+)([^)]*)\)/g,
    (_m, label: string, target: string, rest: string) => `${label}(${normalizeExportTargetUrl(target, options)}${rest})`,
  )

  // Sanitize Markdown reference link definitions: [id]: url "title"
  return cleanedInlineLinks.replace(
    /^([ \t]{0,3}\[[^\]\n]+\]:[ \t]*)(<[^>]+>|\S+)(.*)$/gm,
    (_m, prefix: string, target: string, rest: string) => `${prefix}${normalizeExportTargetUrl(target, options)}${rest}`,
  )
}

function sanitizeOutsideInlineCode(text: string, options: SanitizeMarkdownOptions): string {
  const parts: string[] = []
  let cursor = 0
  while (cursor < text.length) {
    const tickStart = text.indexOf('`', cursor)
    if (tickStart === -1) {
      parts.push(sanitizeProseSegment(text.slice(cursor), options))
      break
    }
    if (tickStart > cursor) {
      parts.push(sanitizeProseSegment(text.slice(cursor, tickStart), options))
    }
    let tickEnd = tickStart
    while (tickEnd < text.length && text[tickEnd] === '`') tickEnd += 1
    const tickLen = tickEnd - tickStart
    const ticks = '`'.repeat(tickLen)
    let searchFrom = tickEnd
    let matchedClose = -1
    while (searchFrom < text.length) {
      const candidate = text.indexOf(ticks, searchFrom)
      if (candidate === -1) break
      const beforeOk = candidate === 0 || text[candidate - 1] !== '`'
      const afterIdx = candidate + tickLen
      const afterOk = afterIdx >= text.length || text[afterIdx] !== '`'
      if (beforeOk && afterOk) {
        matchedClose = afterIdx
        break
      }
      searchFrom = candidate + 1
    }
    if (matchedClose === -1) {
      // Unmatched backtick run: treat the backticks literally and continue
      parts.push(ticks)
      cursor = tickEnd
    } else {
      // Preserve inline code span 100% verbatim!
      parts.push(text.slice(tickStart, matchedClose))
      cursor = matchedClose
    }
  }
  return parts.join('')
}

/**
 * Cleans Markdown for reader export (`Copy Markdown`, `AI Summary`, `llms-full.txt`)
 * while preserving fenced code blocks and inline code spans verbatim.
 */
export function sanitizeMarkdownForShare(body: string, options: SanitizeMarkdownOptions = {}): string {
  if (!body) return ''
  const lines = body.split('\n')
  const output: string[] = []
  let proseBuffer: string[] = []
  let activeFenceChar = ''
  let activeFenceLen = 0

  const flushProse = () => {
    if (proseBuffer.length === 0) return
    output.push(sanitizeOutsideInlineCode(proseBuffer.join('\n'), options))
    proseBuffer = []
  }

  for (const line of lines) {
    if (!activeFenceChar) {
      const openMatch = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/.exec(line)
      if (openMatch && !(openMatch[1][0] === '`' && openMatch[2].includes('`'))) {
        flushProse()
        activeFenceChar = openMatch[1][0]
        activeFenceLen = openMatch[1].length
        output.push(line)
        continue
      }
      proseBuffer.push(line)
    } else {
      output.push(line)
      const closePattern = new RegExp(`^[ \\t]{0,3}${activeFenceChar}{${activeFenceLen},}[ \\t]*$`)
      if (closePattern.test(line)) {
        activeFenceChar = ''
        activeFenceLen = 0
      }
    }
  }
  flushProse()

  return output.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}
