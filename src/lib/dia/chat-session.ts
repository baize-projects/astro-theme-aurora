import type { AuroraLocale } from '../i18n.ts'
import {
  buildDiaSystemPrompt,
  extractPageContext,
  streamDiaCompletion,
  type ChatHistoryMessage,
} from './ai-client.ts'
import type { AiSettings, ChatTurn, MascotCopy } from './copy-types.ts'

export interface ValueBox<T> {
  value: T
}

export const DEFAULT_DIA_ENDPOINT = 'https://ai-gateway.kilo.ai/api/v1/chat/completions'
export const DEFAULT_DIA_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free'

export function selectRouteScopedHistory(
  turns: readonly ChatTurn[],
  pathname: string,
  maxTurns = 6,
): ChatHistoryMessage[] {
  return turns
    .filter((item) => !item.isGreeting && item.pathname === pathname && item.content.trim().length > 0)
    .slice(-maxTurns)
    .map((item) => ({ role: item.role, content: item.content }))
}

export function readStoredRiceCount(defaultCount = 3): number {
  try {
    const storedRice = Number.parseInt(localStorage.getItem('aurora-whale-rice') || '', 10)
    if (Number.isFinite(storedRice) && storedRice >= 0) return storedRice
  } catch {
    // Ignore storage errors.
  }
  return defaultCount
}

export function persistRiceCount(count: number): void {
  try {
    localStorage.setItem('aurora-whale-rice', String(count))
  } catch {
    // Ignore storage errors.
  }
}

export interface DiaChatSessionDeps {
  turns: ValueBox<ChatTurn[]>
  isGenerating: ValueBox<boolean>
  getLocale: () => AuroraLocale
  getCopy: () => MascotCopy
  getConfiguredTips: () => readonly string[]
  getAiSettings: () => AiSettings | undefined
  isAiOnline: () => boolean
  getDocument: () => Document
  onSelectExpression: (id: string) => void
  onRewardRice: () => void
  onScrollToBottom: () => Promise<void> | void
}

export interface DiaChatSession {
  ensureInitialGreeting: (pathname: string) => void
  syncRouteAndGreeting: (previousPathname: string, nextPathname: string) => void
  stopGeneration: () => void
  clearChat: (pathname: string) => void
  sendPrompt: (rawText: string, pathname: string) => Promise<void>
}

export function createDiaChatSession(deps: DiaChatSessionDeps): DiaChatSession {
  let turnIdCounter = 0
  let activeAbort: AbortController | null = null

  const stopGeneration = () => {
    if (activeAbort) {
      activeAbort.abort()
      activeAbort = null
    }
    deps.isGenerating.value = false
  }

  const ensureInitialGreeting = (pathname: string) => {
    if (deps.turns.value.length === 0) {
      const tips = deps.getConfiguredTips()
      deps.turns.value.push({
        id: ++turnIdCounter,
        role: 'assistant',
        content: tips[0] || deps.getCopy().welcome,
        pathname,
        isGreeting: true,
      })
    }
  }

  const syncRouteAndGreeting = (previousPathname: string, nextPathname: string) => {
    if (previousPathname && previousPathname !== nextPathname && deps.isGenerating.value) {
      stopGeneration()
    }
    if (
      deps.turns.value.length === 1
      && deps.turns.value[0].isGreeting
      && deps.getConfiguredTips().length === 0
    ) {
      deps.turns.value[0].content = deps.getCopy().welcome
    }
  }

  const clearChat = (pathname: string) => {
    stopGeneration()
    deps.turns.value = [{
      id: ++turnIdCounter,
      role: 'assistant',
      content: deps.getCopy().welcome,
      pathname,
      isGreeting: true,
    }]
  }

  const sendPrompt = async (rawText: string, routeAtSend: string) => {
    const promptText = rawText.trim()
    if (!promptText || deps.isGenerating.value) return
    const copy = deps.getCopy()

    deps.turns.value.push({
      id: ++turnIdCounter,
      role: 'user',
      content: promptText,
      pathname: routeAtSend,
    })

    if (!deps.isAiOnline()) {
      deps.turns.value.push({
        id: ++turnIdCounter,
        role: 'assistant',
        content: copy.offlineNotice,
        pathname: routeAtSend,
      })
      await deps.onScrollToBottom()
      return
    }

    const historyPayload = selectRouteScopedHistory(deps.turns.value, routeAtSend, 6)

    deps.turns.value.push({
      id: ++turnIdCounter,
      role: 'assistant',
      content: '',
      reasoning: '',
      pending: true,
      pathname: routeAtSend,
    })
    const reactiveTurn = deps.turns.value[deps.turns.value.length - 1]
    const controller = new AbortController()
    activeAbort = controller
    deps.isGenerating.value = true
    deps.onSelectExpression('loading')

    try {
      await deps.onScrollToBottom()
      if (controller.signal.aborted) return
      const locale = deps.getLocale()
      const ai = deps.getAiSettings()
      const context = extractPageContext(deps.getDocument(), locale)
      await streamDiaCompletion({
        endpoint: ai?.endpoint || DEFAULT_DIA_ENDPOINT,
        model: ai?.model || DEFAULT_DIA_MODEL,
        systemPrompt: buildDiaSystemPrompt(context, locale),
        history: historyPayload,
        signal: controller.signal,
        onChunk: ({ reasoning, content }) => {
          if (reasoning) reactiveTurn.reasoning = (reactiveTurn.reasoning || '') + reasoning
          if (content) reactiveTurn.content += content
          void deps.onScrollToBottom()
        },
      })

      if (!reactiveTurn.content.trim()) {
        reactiveTurn.content = reactiveTurn.reasoning?.trim() || deps.getCopy().errorReply
      }
      deps.onRewardRice()
      deps.onSelectExpression('blush')
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        reactiveTurn.content = reactiveTurn.content || deps.getCopy().errorReply
        deps.onSelectExpression('pout')
      }
    } finally {
      reactiveTurn.pending = false
      if (controller.signal.aborted && !reactiveTurn.content.trim() && !reactiveTurn.reasoning?.trim()) {
        const idx = deps.turns.value.indexOf(reactiveTurn)
        if (idx !== -1) deps.turns.value.splice(idx, 1)
      }
      if (activeAbort === controller) {
        deps.isGenerating.value = false
        activeAbort = null
      }
      await deps.onScrollToBottom()
    }
  }

  return {
    ensureInitialGreeting,
    syncRouteAndGreeting,
    stopGeneration,
    clearChat,
    sendPrompt,
  }
}
