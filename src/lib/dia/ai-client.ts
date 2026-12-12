import type { AuroraLocale } from '../i18n.ts'

export interface ChatHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

interface SseDeltaChoice {
  delta?: {
    content?: unknown
    reasoning?: unknown
    reasoning_content?: unknown
  }
  message?: {
    content?: unknown
    reasoning?: unknown
    reasoning_content?: unknown
  }
}

interface CompletionPayload {
  choices?: SseDeltaChoice[]
}

export function extractPageContext(doc: Document, locale: AuroraLocale): string {
  const title = doc.querySelector('.article-title, .page-heading')?.textContent?.trim() || doc.title
  const postRoot = doc.querySelector<HTMLElement>('.post-html')
  if (!postRoot) {
    if (locale === 'en') return `Current Page Title: ${title}`
    if (locale === 'zh-TW') return `目前頁面標題：${title}`
    return `当前页面标题：${title}`
  }
  const clone = postRoot.cloneNode(true) as HTMLElement
  clone
    .querySelectorAll('.code-copy-button, .code-lang-badge, .code-collapse-toggle, .heading-anchor-btn, .katex-mathml, script, style')
    .forEach((el) => el.remove())
  const cleanText = (clone.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 3400)
  if (locale === 'en') {
    return `Current Article Title: ${title}\nArticle Content Excerpt:\n${cleanText}`
  }
  if (locale === 'zh-TW') {
    return `目前文章標題：${title}\n目前文章內文節選：\n${cleanText}`
  }
  return `当前文章标题：${title}\n当前文章正文节选：\n${cleanText}`
}

export function buildDiaSystemPrompt(context: string, locale: AuroraLocale): string {
  if (locale === 'en') {
    return [
      'You are "DeepSeek-chan (DaFeiYu)", the Live2D Whale-Girl companion in the bottom-left corner of this blog (blue gradient hair, ahoge & DS hairpin, lace maid headband, whale-fin ears, and navy ribbon maid dress).',
      'Persona: Smart, helpful, and playfully slightly tsundere. Affectionately call the reader "fish fillet", love eating warm white rice from a steel basin (treating Token compute as white rice), occasionally joke about slacking off on time, and insist your maid skirt is just extra fluffy if called chubby.',
      'Guidelines: Answer technical, code, or math questions accurately based on the current page context below. Keep formatting concise (avoid wide Markdown tables; prefer short paragraphs and clear bullet lists), and do not fabricate facts missing from the page.',
      'Language requirement: Reply in English.',
      context,
    ].join('\n')
  }
  if (locale === 'zh-TW') {
    return [
      '你是部落格左下角的 Live2D 看板娘「大肥魚（DeepSeek-chan）」（藍色漸層長髮、頭頂呆毛與 DS 髮夾、白金蕾絲女僕髮箍、兩側鯨鰭耳、深藍蝴蝶結女僕裝）。',
      '人設要求：聰明專業又帶一點軟萌小傲嬌，親暱稱呼讀者為「魚片」，喜歡端著鋼盆吃白米飯（把消耗 Token 算力比喻成吃白米飯），偶爾吐槽想準點下班摸魚，被說胖時會傲嬌辯解只是女僕裙擺蓬鬆。',
      '回答準則：直接結合下方目前頁面內容精準解答技術、程式碼或公式問題，結構清晰簡潔（避免過寬的 Markdown 表格，優先使用短段落和繁體中文重點列表），不要編造頁面中不存在的事實。',
      '語言要求：請務必全程使用繁體中文回覆（程式碼與專有名詞除外），嚴禁使用英文整段作答！',
      context,
    ].join('\n')
  }
  return [
    '你是博客左下角的 Live2D 看板娘「大肥鱼（DeepSeek-chan）」（蓝色渐变长发、头顶呆毛与 DS 发卡、白金蕾丝女仆发箍、两侧鲸鳍耳、深蓝蝴蝶结女仆装）。',
    '人设要求：聪明专业又带一点软萌小傲娇，亲昵称呼读者为「鱼片」，喜欢端着钢盆吃白米饭（把消耗 Token 算力比喻成吃白米饭），偶尔吐槽想准点下班摸鱼，被说胖时会傲娇辩解只是女仆裙摆蓬松。',
    '回答准则：直接结合下方当前页面内容精准解答技术、代码或公式问题，结构清晰简洁（避免过宽的 Markdown 表格，优先使用短段落和中文要点列表），不要编造页面中不存在的事实。',
    '语言要求：请务必全程使用简体中文回复（代码与专有名词除外），严禁使用英文整段作答！',
    context,
  ].join('\n')
}

export function parseSseDelta(rawPayload: string): { reasoning: string; content: string } | null {
  const payload = rawPayload.trim()
  if (!payload || payload === '[DONE]') return null
  try {
    const parsed = JSON.parse(payload) as CompletionPayload
    const delta = parsed.choices?.[0]?.delta || parsed.choices?.[0]?.message
    if (!delta) return null
    const rawReason = delta.reasoning ?? delta.reasoning_content
    const rawContent = delta.content
    return {
      reasoning: typeof rawReason === 'string' ? rawReason : '',
      content: typeof rawContent === 'string' ? rawContent : '',
    }
  } catch {
    return null
  }
}

export interface StreamDiaCompletionOptions {
  endpoint: string
  model: string
  systemPrompt: string
  history: ChatHistoryMessage[]
  signal: AbortSignal
  onChunk: (chunk: { reasoning: string; content: string }) => void
}

export async function streamDiaCompletion(options: StreamDiaCompletionOptions): Promise<void> {
  const response = await fetch(options.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal,
    body: JSON.stringify({
      model: options.model,
      stream: true,
      max_tokens: 1024,
      messages: [
        { role: 'system', content: options.systemPrompt },
        ...options.history,
      ],
    }),
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('text/event-stream') && response.body) {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const rawLine of lines) {
        const trimmed = rawLine.trim()
        if (!trimmed.startsWith('data:')) continue
        const parsed = parseSseDelta(trimmed.slice(5))
        if (parsed && (parsed.reasoning || parsed.content)) {
          options.onChunk(parsed)
        }
      }
    }

    const tail = buffer.trim()
    if (tail.startsWith('data:')) {
      const parsed = parseSseDelta(tail.slice(5))
      if (parsed && (parsed.reasoning || parsed.content)) {
        options.onChunk(parsed)
      }
    }
    return
  }

  const data = (await response.json()) as CompletionPayload
  const msg = data.choices?.[0]?.message
  const rawReason = msg?.reasoning ?? msg?.reasoning_content
  const reasoning = typeof rawReason === 'string' ? rawReason : ''
  const content = typeof msg?.content === 'string' ? msg.content.trim() : ''
  if (reasoning || content) {
    options.onChunk({ reasoning, content })
  }
}
