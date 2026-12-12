import type { ValueBox } from './chat-session.ts'
import type { ClassicTipCopy, MascotCopy } from './copy-types.ts'

export function chooseRandomItem(values: readonly string[]): string {
  return values[Math.floor(Math.random() * values.length)] || ''
}

export function stripHtmlTags(rawText: string): string {
  return rawText.replace(/<[^>]*>/g, '')
}

export interface DiaTipsControllerOptions {
  visible: ValueBox<boolean>
  active: ValueBox<boolean>
  message: ValueBox<string>
  isWhale: () => boolean
  isMinimized: () => boolean
  getConfiguredTips: () => readonly string[]
  getTipsCopy: () => ClassicTipCopy
  getWhaleCopy: () => MascotCopy
  onSelectExpression: (id: string) => void
  onTapRandom: () => void
}

export interface DiaTipsController {
  show: (text: string, duration?: number) => void
  scheduleInitialReveal: () => void
  toggleMascot: () => void
  showFeedThanks: () => void
  dispose: () => void
}

export function createDiaTipsController(options: DiaTipsControllerOptions): DiaTipsController {
  let tipCursor = 0
  let pokeStreak = 0
  let lastPokeAt = 0
  let revealTimer: ReturnType<typeof setTimeout> | undefined
  let hideTimer: ReturnType<typeof setTimeout> | undefined

  const nextTip = (): string => {
    const configured = options.getConfiguredTips()
    if (configured.length > 0) {
      tipCursor = (tipCursor + 1) % configured.length
      return configured[tipCursor]
    }
    return chooseRandomItem(options.getTipsCopy().body)
  }

  const show = (text: string, duration = 5200) => {
    options.message.value = stripHtmlTags(text)
    options.visible.value = true
    if (hideTimer) clearTimeout(hideTimer)
    hideTimer = setTimeout(() => { options.visible.value = false }, duration)
  }

  const scheduleInitialReveal = () => {
    revealTimer = setTimeout(() => {
      if (options.isMinimized()) return
      const configured = options.getConfiguredTips()
      options.message.value = stripHtmlTags(configured[0] || options.getTipsCopy().welcome)
      options.visible.value = true
    }, 900)
  }

  const toggleMascot = () => {
    const now = Date.now()
    if (now - lastPokeAt < 1200) pokeStreak += 1
    else pokeStreak = 1
    lastPokeAt = now

    if (options.isWhale() && pokeStreak >= 3) {
      pokeStreak = 0
      options.onSelectExpression('pout')
      options.active.value = true
      show(options.getWhaleCopy().pout, 5200)
      return
    }

    options.onTapRandom()
    options.active.value = !options.active.value
    const configured = options.getConfiguredTips()
    show(options.active.value ? nextTip() : (configured[0] || options.getTipsCopy().welcome))
  }

  const showFeedThanks = () => {
    show(chooseRandomItem(options.getWhaleCopy().feedThanks), 4800)
  }

  const dispose = () => {
    if (revealTimer) clearTimeout(revealTimer)
    if (hideTimer) clearTimeout(hideTimer)
  }

  return { show, scheduleInitialReveal, toggleMascot, showFeedThanks, dispose }
}
