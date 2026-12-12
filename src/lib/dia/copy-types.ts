export interface AiSettings {
  enabled?: boolean
  endpoint?: string
  model?: string
}

export interface ChatTurn {
  id: number
  role: 'user' | 'assistant'
  content: string
  pathname: string
  isGreeting?: boolean
  reasoning?: string
  pending?: boolean
}

export const live2dExpressions = [
  { id: 'default', label: '😊 默认' },
  { id: 'basin', label: '🍚 钢盆' },
  { id: 'heart', label: '💖 爱心眼' },
  { id: 'blush', label: '😳 脸红' },
  { id: 'glasses', label: '🤓 眼镜' },
  { id: 'smug', label: '😒 屑屑眼' },
  { id: 'dizzy', label: '😵 圈圈眼' },
  { id: 'pout', label: '＞＜' },
  { id: 'tailgrass', label: '🌾 狗尾草' },
] as const

export interface MascotCopy {
  welcome: string
  body: string[]
  search: string
  link: string
  author: string
  language: string
  theme: string
  hoverDia: string
  pout: string
  feedThanks: string[]
  panelTitle: string
  feedBtn: string
  openChat: string
  minimizeBtn: string
  restoreBtn: string
  zenBtn: string
  exitZenBtn: string
  bustBtn: string
  fullBtn: string
  topBtn: string
  clearBtn: string
  closeBtn: string
  thinking: string
  toggleReasoning: string
  placeholder: string
  sendBtn: string
  stopBtn: string
  offlineNotice: string
  errorReply: string
  credits: string
  articleChips: Array<{ label: string; prompt: string }>
  generalChips: Array<{ label: string; prompt: string }>
}

export type ClassicTipCopy = Pick<
  MascotCopy,
  'welcome' | 'body' | 'search' | 'link' | 'author' | 'language' | 'theme' | 'hoverDia'
>
