export interface SponsorMethodItem {
  name: string
  qr: string
  url: string
  color: string
}

export interface ShareLabels {
  shareArticle: string
  copy: string
  copyLink: string
  linkCopied: string
  copyMarkdown: string
  markdownCopied: string
  aiSummary: string
  aiPromptCopied: string
  qrCode: string
  scanToRead: string
  systemShare: string
  sponsor: string
  sponsorMessage: string
}

export interface AiSummaryServiceLink {
  name: string
  href: string
}

export function decodeUtf8Base64(encoded: string): string {
  if (!encoded) return ''
  try {
    const binary = globalThis.atob(encoded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return new TextDecoder().decode(bytes)
  } catch {
    return ''
  }
}

export function buildSocialShareLinks(title: string, canonicalUrl: string): { x: string; weibo: string } {
  const url = encodeURIComponent(canonicalUrl)
  const text = encodeURIComponent(title)
  return {
    x: `https://x.com/intent/tweet?text=${text}&url=${url}`,
    weibo: `https://service.weibo.com/share/share.php?title=${text}&url=${url}`,
  }
}

export function buildAiSummaryServices(title: string, canonicalUrl: string): AiSummaryServiceLink[] {
  const prompt = encodeURIComponent(`Please summarize the key points of this article "${title}": ${canonicalUrl}`)
  return [
    { name: 'ChatGPT', href: `https://chatgpt.com/?q=${prompt}` },
    { name: 'Claude', href: `https://claude.ai/new?q=${prompt}` },
    { name: 'Perplexity', href: `https://www.perplexity.ai/search?q=${prompt}` },
  ]
}

export function buildMarkdownSharePayload(title: string, canonicalUrl: string, encodedMarkdown: string): string {
  const body = decodeUtf8Base64(encodedMarkdown).trim()
  return `# ${title}\n\nSource: ${canonicalUrl}\n\n${body}\n`
}

export function buildAiSummaryPromptPayload(title: string, canonicalUrl: string, encodedMarkdown: string): string {
  const body = decodeUtf8Base64(encodedMarkdown).trim()
  return `Please summarize the core takeaways, architecture/technical details, and actionable conclusions of the following article:\n\n# ${title}\nURL: ${canonicalUrl}\n\n${body}\n`
}
