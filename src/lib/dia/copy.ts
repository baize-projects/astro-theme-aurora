import type { AuroraLocale } from '../i18n.ts'
import type { ClassicTipCopy } from './copy-types.ts'

export {
  live2dExpressions,
  type AiSettings,
  type ChatTurn,
  type ClassicTipCopy,
  type MascotCopy,
} from './copy-types.ts'
export { whaleCopy } from './whale-copy.ts'

export function normalizePageLang(rawLang?: string): AuroraLocale {
  const lower = (rawLang || '').trim().toLowerCase()
  if (lower === 'zh-tw' || lower === 'zh-hk' || lower === 'zh-mo' || lower === 'tw') return 'zh-TW'
  if (lower.startsWith('zh') || lower === 'cn') return 'zh-CN'
  return 'en'
}

export function resolveDiaLocale(
  localeMode: string | undefined,
  pageLang: string | undefined,
  mascot: 'whale' | 'classic' | undefined,
): AuroraLocale {
  if (localeMode === 'en') return 'en'
  if (localeMode === 'zh-TW') return 'zh-TW'
  if (localeMode === 'zh-CN') return 'zh-CN'
  const normalizedPage = normalizePageLang(pageLang)
  if (mascot === 'classic') return normalizedPage
  return normalizedPage === 'zh-TW' ? 'zh-TW' : 'zh-CN'
}

export const classicMessages: Record<AuroraLocale, ClassicTipCopy> = {
  en: {
    welcome: 'Hi, I am Dia. I am here to help you~',
    body: ['Take your time and enjoy the aurora glow.', 'A static page can still feel alive.', 'The archive is waiting for you.'],
    search: 'Try the search (or press Cmd/Ctrl + K) when you know what you are looking for!',
    link: 'Enjoy reading: {text}',
    author: 'Here is a short profile of the author.',
    language: 'This blog speaks more than one language.',
    theme: 'Click here to switch between light and dark mode.',
    hoverDia: 'Waaaaaaaa... what are you doing? O.O',
  },
  'zh-CN': {
    welcome: '你好，我是 Dia，很高兴遇见你～',
    body: ['慢慢阅读，享受 Aurora 的光芒吧。', '静态页面也可以拥有鲜活的细节。', '归档正在等你探索。'],
    search: '没有找到文章时，可以试试搜索（或按 Cmd/Ctrl + K）哦～',
    link: '希望你会喜欢这篇文章：{text}',
    author: '这里是作者简介卡片哦。',
    language: 'Aurora 支持不止一种语言。',
    theme: '点击这里就可以切换明暗主题啦。',
    hoverDia: '哇，你想干嘛呢？O.O',
  },
  'zh-TW': {
    welcome: '你好，我是 Dia，很高興遇見你～',
    body: ['慢慢閱讀，享受 Aurora 的光芒吧。', '靜態頁面也可以擁有鮮活的細節。', '歸檔正在等你探索。'],
    search: '找不到文章時，可以試試搜尋（或按 Cmd/Ctrl + K）喔～',
    link: '希望你會喜歡這篇文章：{text}',
    author: '這裡是作者簡介卡片喔。',
    language: 'Aurora 支援不只一種語言。',
    theme: '點擊這裡就可以切換明暗主題啦。',
    hoverDia: '哇，你想幹嘛呢？O.O',
  },
}
