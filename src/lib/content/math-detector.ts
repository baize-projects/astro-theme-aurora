function stripInlineCodeSpans(text: string): string {
  const parts: string[] = []
  let cursor = 0
  while (cursor < text.length) {
    const tickStart = text.indexOf('`', cursor)
    if (tickStart === -1) {
      parts.push(text.slice(cursor))
      break
    }
    if (tickStart > cursor) {
      parts.push(text.slice(cursor, tickStart))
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
      parts.push(ticks)
      cursor = tickEnd
    } else {
      parts.push(' ')
      cursor = matchedClose
    }
  }
  return parts.join('')
}

function paragraphHasDollarMath(paragraph: string): boolean {
  const clean = stripInlineCodeSpans(paragraph)
  if (!clean.includes('$')) return false
  let i = 0
  while (i < clean.length) {
    const ch = clean[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch !== '$') {
      i += 1
      continue
    }
    let runEnd = i
    while (runEnd < clean.length && clean[runEnd] === '$') runEnd += 1
    const runLen = runEnd - i
    // Search for a matching unescaped dollar run of equal length in the same paragraph (remark-math@6 / micromark-extension-math rule)
    let j = runEnd
    let contentChars = 0
    while (j < clean.length) {
      if (clean[j] === '\\') {
        contentChars += 2
        j += 2
        continue
      }
      if (clean[j] === '$') {
        let closeEnd = j
        while (closeEnd < clean.length && clean[closeEnd] === '$') closeEnd += 1
        const closeLen = closeEnd - j
        if (closeLen === runLen && (runLen >= 2 || contentChars > 0)) {
          return true
        }
        contentChars += closeLen
        j = closeEnd
        continue
      }
      contentChars += 1
      j += 1
    }
    i = runEnd
  }
  return false
}

export function hasMathBlocks(body: string): boolean {
  if (!body || !body.includes('$')) return false
  const lines = body.split(/\r?\n/)
  const proseParagraphs: string[][] = [[]]
  let activeFenceChar = ''
  let activeFenceLen = 0
  let inFlowMath = false
  let prevLineBlankOrIndentedCode = true

  for (const rawLine of lines) {
    const unquoted = rawLine.replace(/^(?:[ \t]{0,3}>[ \t]?)+/, '')
    if (activeFenceChar) {
      const closePattern = new RegExp(`^[ \\t]{0,3}${activeFenceChar}{${activeFenceLen},}[ \\t]*$`)
      if (closePattern.test(unquoted)) {
        activeFenceChar = ''
        activeFenceLen = 0
      }
      continue
    }

    const openFence = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/.exec(unquoted)
    if (openFence && !(openFence[1][0] === '`' && openFence[2].includes('`'))) {
      activeFenceChar = openFence[1][0]
      activeFenceLen = openFence[1].length
      prevLineBlankOrIndentedCode = false
      continue
    }

    if (/^[ \t]*$/.test(unquoted)) {
      if (proseParagraphs[proseParagraphs.length - 1].length > 0) {
        proseParagraphs.push([])
      }
      prevLineBlankOrIndentedCode = true
      continue
    }

    if (prevLineBlankOrIndentedCode && /^(?: {4}|\t)/.test(unquoted)) {
      continue
    }
    prevLineBlankOrIndentedCode = false

    const flowMathFence = /^[ \t]{0,3}\$\$/.exec(unquoted)
    if (flowMathFence) {
      if (inFlowMath) return true
      // Single-line `$$ ... $$`
      const trimmed = unquoted.trim()
      if (trimmed.length > 4 && trimmed.startsWith('$$') && trimmed.endsWith('$$')) return true
      inFlowMath = true
      continue
    }
    if (inFlowMath) continue

    proseParagraphs[proseParagraphs.length - 1].push(unquoted)
  }

  return proseParagraphs.some((linesInPara) => linesInPara.length > 0 && paragraphHasDollarMath(linesInPara.join('\n')))
}
