import type { AuroraLocale } from '../i18n.ts'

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

export const whaleCopy: Record<AuroraLocale, MascotCopy> = {
  en: {
    welcome: 'Hi there, fish fillet~ Got any white rice (Tokens) for DeepSeek-chan today? 🍚',
    body: [
      'Reading quietly is the best excuse to slack off on time~',
      'Who are you calling a chubby whale?! My maid skirt is just extra fluffy!',
      'Click "Chat" beside me to feed white rice, switch my Live2D expressions, or summarize this page~',
      'Press Cmd/Ctrl + K anytime if you want to swim through the archive!',
    ],
    search: 'Looking for something tasty? Press Cmd/Ctrl + K to search!',
    link: 'Ooh, diving into "{text}"? Good taste~',
    author: 'Here is the blog owner! Please remind them to feed me on time.',
    language: 'Switching languages! I speak human, whale, and Markdown~',
    theme: 'Lights switched! My whale ears glow in both dark and light seas.',
    hoverDia: 'H-hey! Stop poking my cheeks—I am NOT fat! >_<',
    pout: 'Hmph!! Who is a chubby fish?! It is pure compute muscle and fluffy lace! 💢',
    feedThanks: [
      '*Clank!* Steel rice basin ready! Warm white rice (Tokens) replenished! 🍚✨',
      'Munch munch… delicious! Okay okay, five fewer minutes of slacking today~ 🍚',
      'So full and happy! Ask me anything about this blog, fish fillet~ 🫧',
    ],
    panelTitle: 'DeepSeek-chan (DaFeiYu) AI',
    feedBtn: 'Feed Rice',
    openChat: 'Chat',
    minimizeBtn: 'Minimize companion',
    restoreBtn: 'Show DeepSeek-chan',
    zenBtn: 'Focus',
    exitZenBtn: 'Standard',
    bustBtn: 'Full Body',
    fullBtn: 'Bust',
    topBtn: 'Top ↑',
    clearBtn: 'Clear',
    closeBtn: 'Close companion panel',
    thinking: 'DaFeiYu is chewing white rice & thinking…',
    toggleReasoning: 'Thought process',
    placeholder: 'Ask DaFeiYu about this page or chat…',
    sendBtn: 'Send',
    stopBtn: 'Stop',
    offlineNotice: 'Offline companion mode active (external AI gateway disabled under CN local-asset policy).',
    errorReply: 'Aww… my steel rice basin tipped over (gateway busy). Try again in a moment~',
    credits: 'Live2D: DeepSeek-chan · Art: 神宫凉子 · Rig: 霓虹猫_NeonNeko',
    articleChips: [
      { label: '✨ Summarize post', prompt: 'Please summarize the key takeaways of this article concisely.' },
      { label: '🧮 Explain highlights', prompt: 'Pick the most interesting code or formula in this article and explain it clearly.' },
      { label: '🐟 Tsundere review', prompt: 'Give a playful, slightly tsundere Whale-Girl commentary on this article!' },
    ],
    generalChips: [
      { label: '🍚 Chat & slack off', prompt: 'Hi DaFeiYu! Take a break from work and say hello!' },
      { label: '🐟 Why "Chubby Whale"?', prompt: 'Why does everyone call you the white-rice-loving Chubby Whale?' },
    ],
  },
  'zh-CN': {
    welcome: '鱼片你好呀～今天准备拿钢盆投喂本鲸鱼娘几碗白米饭（Token）呀？🍚',
    body: [
      '认真看文章哦，陪你读完这一篇我就准点下班摸鱼啦～',
      '谁是大肥鱼！胡说！这明明是算力充沛外加女仆裙摆比较蓬松！',
      '点我旁边的「伴读」可以切黑框眼镜/端钢盆表情，还能让我帮你总结文章哦～',
      '按 Cmd/Ctrl + K 可以快速在归档大海里搜文章哦！',
    ],
    search: '找不到想看的？试试搜索（或者按 Cmd/Ctrl + K）潜下去捞一捞～',
    link: '要去读《{text}》了吗？眼光不错嘛，鱼片～',
    author: '这里是博主的个人名片哦（记得督促博主按时给我加餐白米饭）！',
    language: '切换语言啦～本鱼精通人类语、鲸鱼语和 Markdown！',
    theme: '咔哒！不管深海暗色还是浅滩亮色，本鲸鱼娘一样好看～',
    hoverDia: '呜哇！别戳我脸颊啦，真的不胖！！>_<',
    pout: '哼！！再叫我大肥鱼我就端起钢盆罢工摸鱼了！＞＜💢',
    feedThanks: [
      '哐当！（端出钢盆）热乎乎的白米饭（Token）真香！干活动力 +100！🍚✨',
      '嚼嚼嚼…吃饱啦！勉强帮你多干五分钟活不摸鱼～🍚',
      '嗝～好满足！鱼片有什么问题尽管问我吧！🫧',
    ],
    panelTitle: '大肥鱼（DeepSeek-chan）伴读',
    feedBtn: '投喂白饭',
    openChat: '伴读',
    minimizeBtn: '收起看板娘',
    restoreBtn: '召唤大肥鱼',
    zenBtn: '专注',
    exitZenBtn: '双栏',
    bustBtn: '看全身',
    fullBtn: '看半身',
    topBtn: '回顶部',
    clearBtn: '清空',
    closeBtn: '关闭大肥鱼伴读面板',
    thinking: '大肥鱼正在嚼白米饭思考中…',
    toggleReasoning: '思考过程',
    placeholder: '问问大肥鱼关于本文的问题，或随便聊聊…',
    sendBtn: '发送',
    stopBtn: '停止',
    offlineNotice: '当前为纯本地伴读模式（cdn: cn 合规模式下已自动关闭外部 AI 网关请求）。',
    errorReply: '呜…我的钢盆翻啦（AI 接口暂时繁忙或网络不可达），鱼片稍后再试一下嘛～',
    credits: '模型：DeepSeek-chan（大肥鱼） · 原画及拆分：神宫凉子 · Live2D 建模：霓虹猫_NeonNeko',
    articleChips: [
      { label: '✨ 总结本文要点', prompt: '请帮我用清晰精炼的要点总结一下这篇文章的核心内容。' },
      { label: '🧮 讲解核心代码/公式', prompt: '请挑出这篇文章里最关键的代码实现或数学公式亮点，通俗易懂地讲给我听。' },
      { label: '🐟 鲸鱼娘傲娇锐评', prompt: '请用爱吃白米饭、有点傲娇可爱的蓝色大肥鱼（鲸鱼娘）语气点评一下这篇文章！' },
    ],
    generalChips: [
      { label: '🍚 摸鱼聊聊天', prompt: '大肥鱼你好呀！今天干活累不累，要不要端着钢盆一起摸会儿鱼？' },
      { label: '🐟 为什么爱吃白米饭？', prompt: '大家为什么都叫你爱端钢盆吃白米饭的蓝色大肥鱼呀？' },
    ],
  },
  'zh-TW': {
    welcome: '魚片你好呀～今天準備拿鋼盆投餵本鯨魚娘幾碗白米飯（Token）呀？🍚',
    body: [
      '認真看文章喔，陪你讀完這一篇我就準點下班摸魚啦～',
      '誰是大肥魚！胡說！這明明是算力充沛外加女僕裙擺比較蓬鬆！',
      '點我旁邊的「伴讀」可以切換黑框眼鏡/端鋼盆表情，還能讓我幫你整理重點喔～',
      '按 Cmd/Ctrl + K 可以快速在歸檔大海裡搜尋文章喔！',
    ],
    search: '找不到想看的？試試搜尋（或者按 Cmd/Ctrl + K）潛下去撈一撈～',
    link: '要去讀《{text}》了嗎？眼光不錯嘛，魚片～',
    author: '這裡是版主的個人名片喔（記得督促版主按時給我加餐白米飯）！',
    language: '切換語言啦～本魚精通人類語、鯨魚語和 Markdown！',
    theme: '咔噠！不管深海暗色還是淺灘亮色，本鯨魚娘一樣好看～',
    hoverDia: '嗚哇！別戳我臉頰啦，真的不胖！！>_<',
    pout: '哼！！再叫我大肥魚我就端起鋼盆罷工摸魚了！＞＜💢',
    feedThanks: [
      '哐當！（端出鋼盆）熱騰騰的白米飯（Token）真香！幹活動力 +100！🍚✨',
      '嚼嚼嚼…吃飽啦！勉強幫你多幹五分鐘活不摸魚～🍚',
      '嗝～好滿足！魚片有什麼問題儘管問我吧！🫧',
    ],
    panelTitle: '大肥魚（DeepSeek-chan）伴讀',
    feedBtn: '投餵白飯',
    openChat: '伴讀',
    minimizeBtn: '收起看板娘',
    restoreBtn: '召喚大肥魚',
    zenBtn: '專注',
    exitZenBtn: '雙欄',
    bustBtn: '看全身',
    fullBtn: '看半身',
    topBtn: '回頂部',
    clearBtn: '清空',
    closeBtn: '關閉大肥魚伴讀面板',
    thinking: '大肥魚正在嚼白米飯思考中…',
    toggleReasoning: '思考過程',
    placeholder: '問問大肥魚關於本文的問題，或隨便聊聊…',
    sendBtn: '發送',
    stopBtn: '停止',
    offlineNotice: '目前為純本地伴讀模式（cdn: cn 合規模式下已自動關閉外部 AI 閘道請求）。',
    errorReply: '嗚…我的鋼盆翻啦（AI 介面暫時繁忙或網路無法連線），魚片稍後再試一下嘛～',
    credits: '模型：DeepSeek-chan（大肥魚） · 原畫及拆分：神宮涼子 · Live2D 建模：霓虹貓_NeonNeko',
    articleChips: [
      { label: '✨ 總結本文重點', prompt: '請幫我用清晰精煉的重點整理一下這篇文章的核心內容。' },
      { label: '🧮 講解核心程式碼/公式', prompt: '請挑出這篇文章裡最關鍵的程式碼或數學公式亮點，深入淺出地講給我聽。' },
      { label: '🐟 鯨魚娘傲嬌銳評', prompt: '請用愛吃白米飯、有點傲嬌可愛的藍色大肥魚（鯨魚娘）語氣點評一下這篇文章！' },
    ],
    generalChips: [
      { label: '🍚 摸魚聊聊天', prompt: '大肥魚你好呀！今天幹活累不累，要不要端著鋼盆一起摸會兒魚？' },
      { label: '🐟 為什麼愛吃白米飯？', prompt: '大家為什麼都叫你愛端鋼盆吃白米飯的藍色大肥魚呀？' },
    ],
  },
}

export const classicMessages: Record<AuroraLocale, Pick<MascotCopy, 'welcome' | 'body' | 'search' | 'link' | 'author' | 'language' | 'theme' | 'hoverDia'>> = {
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
