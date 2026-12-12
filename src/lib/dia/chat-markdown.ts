export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function formatInlineMarkdown(escapedLine: string): string {
  return escapedLine
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
}

export function renderChatMarkdown(rawText: string): string {
  const safe = escapeHtml(rawText)
  const codeBlocks: string[] = []
  const withPlaceholders = safe.replace(/```[^\n]*\r?\n([\s\S]*?)```/g, (_m, code: string) => {
    const token = `@@CODEBLOCK_${codeBlocks.length}@@`
    codeBlocks.push(`<pre class="dia-md-pre"><code>${code.replace(/\r\n/g, '\n').trimEnd()}</code></pre>`)
    return `\n${token}\n`
  })

  const lines = withPlaceholders.split(/\r?\n/)
  const htmlParts: string[] = []
  let inList = false

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>')
      inList = false
    }
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      closeList()
      continue
    }
    if (/^@@CODEBLOCK_\d+@@$/.test(trimmed)) {
      closeList()
      htmlParts.push(trimmed)
      continue
    }
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      closeList()
      htmlParts.push(`<strong class="dia-md-heading">${formatInlineMarkdown(headingMatch[2])}</strong>`)
      continue
    }
    const bulletMatch = /^(?:[-*]|\d+\.)\s+(.+)$/.exec(trimmed)
    if (bulletMatch) {
      if (!inList) {
        htmlParts.push('<ul class="dia-md-list">')
        inList = true
      }
      htmlParts.push(`<li>${formatInlineMarkdown(bulletMatch[1])}</li>`)
      continue
    }
    closeList()
    htmlParts.push(`<p>${formatInlineMarkdown(trimmed)}</p>`)
  }
  closeList()

  let combined = htmlParts.join('')
  codeBlocks.forEach((block, idx) => {
    combined = combined.replace(`@@CODEBLOCK_${idx}@@`, () => block)
  })
  return combined
}
