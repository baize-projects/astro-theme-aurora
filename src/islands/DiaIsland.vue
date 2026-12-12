<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AuroraLocale } from '../lib/i18n'

interface AiSettings {
  enabled?: boolean
  endpoint?: string
  model?: string
}

interface ChatTurn {
  id: number
  role: 'user' | 'assistant'
  content: string
  reasoning?: string
  pending?: boolean
}

interface Props {
  locale?: string
  mascot?: 'whale' | 'classic'
  avatar?: string
  defaultPreview?: string
  live2dUrl?: string
  tip?: string
  tips?: readonly string[]
  cdnMode?: 'en' | 'cn'
  zenEnabled?: boolean
  ai?: AiSettings
}

const props = withDefaults(defineProps<Props>(), {
  locale: 'zh-CN',
  mascot: 'whale',
  avatar: '',
  defaultPreview: '/assets/deepseek-chan.png',
  live2dUrl: '',
  tip: '',
  tips: () => [],
  cdnMode: 'en',
  zenEnabled: true,
  ai: () => ({
    enabled: true,
    endpoint: 'https://ai-gateway.kilo.ai/api/v1/chat/completions',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  }),
})

interface Live2DModelInstance {
  x: number
  y: number
  scale: { set: (s: number) => void }
  focus: (x: number, y: number) => void
  expression: (name?: string | number) => Promise<boolean>
  motion: (group: string, index?: number) => Promise<boolean>
  destroy: (options?: Record<string, boolean>) => void
  internalModel?: {
    originalWidth?: number
    originalHeight?: number
    motionManager?: {
      expressionManager?: {
        resetExpression?: () => void
      }
    }
  }
}

interface PixiApplicationInstance {
  stage: { addChild: (child: unknown) => void; removeChildren: () => void }
  destroy: (removeView?: boolean, stageOptions?: Record<string, boolean>) => void
}

const DEEPSEEK_CHAN_REPO_CDN = 'https://cdn.jsdelivr.net/gh/YJackie-Li/DeepSeek-chan@main'
const CUBISM_CORE_SRC = 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js'
const PIXI_SRC = 'https://cdn.jsdelivr.net/npm/pixi.js@7.4.2/dist/pixi.min.js'
const PIXI_LIVE2D_SRC = 'https://cdn.jsdelivr.net/npm/pixi-live2d-display-lipsyncpatch@0.5.0-ls-8/dist/cubism4.min.js'

const STAGE_WIDTH = 176
const STAGE_HEIGHT = 204

const locale = computed<AuroraLocale>(() => {
  if (props.locale === 'zh-TW') return 'zh-TW'
  if (props.locale === 'en') return 'en'
  return 'zh-CN'
})
const isWhale = computed(() => props.mascot !== 'classic')
const aiOnline = computed(() => Boolean(props.ai?.enabled && props.cdnMode !== 'cn' && props.ai?.endpoint))
const previewImageSrc = computed(() => props.avatar || props.defaultPreview)

const visible = ref(false)
const active = ref(false)
const panelOpen = ref(false)
const live2dReady = ref(false)
const live2dLoading = ref(false)
const cameraFraming = ref<'bust' | 'full'>('bust')
const activeExpression = ref('default')
const message = ref('')
const riceCount = ref(3)
const isArticlePage = ref(false)
const isZen = ref(false)
const inputPrompt = ref('')
const isGenerating = ref(false)
const chatTurns = ref<ChatTurn[]>([])
const chatLogRef = ref<HTMLElement>()
const live2dCanvasRef = ref<HTMLCanvasElement>()
const eyesRef = ref<HTMLElement>()
const eyeStyle = ref<Record<string, string>>({})

let tipCursor = 0
let pokeStreak = 0
let turnIdCounter = 0
let lastPokeAt = 0
let revealTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined
let live2dBootTimer: ReturnType<typeof setTimeout> | undefined
let eyeRafId = 0
let reducedMotion = false
let unmounted = false
let activeAbort: AbortController | null = null
let pixiApp: PixiApplicationInstance | null = null
let live2dModel: Live2DModelInstance | null = null

const live2dExpressions = [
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

interface MascotCopy {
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

const whaleCopy: Record<AuroraLocale, MascotCopy> = {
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

const classicMessages: Record<AuroraLocale, Pick<MascotCopy, 'welcome' | 'body' | 'search' | 'link' | 'author' | 'language' | 'theme' | 'hoverDia'>> = {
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

const activeCopy = computed(() => whaleCopy[locale.value])
const activeTipsCopy = computed(() => (isWhale.value ? whaleCopy[locale.value] : classicMessages[locale.value]))
const configuredTips = computed(() => (props.tips.length > 0 ? [...props.tips] : props.tip ? [props.tip] : []))
const quickChips = computed(() => (isArticlePage.value ? activeCopy.value.articleChips : activeCopy.value.generalChips))

const scriptCache = new Map<string, Promise<boolean>>()

function loadExternalScript(src: string): Promise<boolean> {
  if (scriptCache.has(src)) return scriptCache.get(src)!
  const promise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
    if (existing && existing.dataset.loaded === 'true') {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.crossOrigin = 'anonymous'
    script.referrerPolicy = 'no-referrer'
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve(true)
    }
    script.onerror = () => {
      script.remove()
      scriptCache.delete(src)
      resolve(false)
    }
    document.head.append(script)
  })
  scriptCache.set(src, promise)
  return promise
}

function buildDeepSeekChanModelSettings() {
  if (props.live2dUrl) return props.live2dUrl
  return {
    url: `${DEEPSEEK_CHAN_REPO_CDN}/${encodeURIComponent('大肥鱼.model3.json')}`,
    Version: 3,
    FileReferences: {
      Moc: encodeURIComponent('大肥鱼.moc3'),
      Textures: [0, 1, 2, 3, 4].map((idx) => `${encodeURIComponent('大肥鱼.4096')}/texture_0${idx}.png`),
      Physics: encodeURIComponent('大肥鱼.physics3.json'),
      DisplayInfo: encodeURIComponent('大肥鱼.cdi3.json'),
      Expressions: [
        { Name: 'default', File: `Exp3/${encodeURIComponent('默认体型.exp3.json')}` },
        { Name: 'basin', File: `Exp3/${encodeURIComponent('钢盆.exp3.json')}` },
        { Name: 'heart', File: `Exp3/${encodeURIComponent('爱心眼.exp3.json')}` },
        { Name: 'blush', File: `Exp3/${encodeURIComponent('脸红.exp3.json')}` },
        { Name: 'pout', File: `Exp3/${encodeURIComponent('＞＜.exp3.json')}` },
        { Name: 'loading', File: `Exp3/${encodeURIComponent('加载.exp3.json')}` },
        { Name: 'glasses', File: `Exp3/${encodeURIComponent('黑框眼镜.exp3.json')}` },
        { Name: 'smug', File: `Exp3/${encodeURIComponent('屑屑眼.exp3.json')}` },
        { Name: 'dizzy', File: `Exp3/${encodeURIComponent('圈圈眼.exp3.json')}` },
      ],
      Motions: {
        Idle: [{ File: 'Animation/IDLE.motion3.json' }],
        Tap: [
          { File: `Animation/${encodeURIComponent('狗尾草切换出来.motion3.json')}` },
          { File: `Animation/${encodeURIComponent('默认手切举手.motion3.json')}` },
          { File: `Animation/${encodeURIComponent('竖手指切出来动画.motion3.json')}` },
        ],
      },
    },
    Groups: [
      { Target: 'Parameter', Name: 'EyeBlink', Ids: ['ParamEyeROpen', 'ParamEyeLOpen'] },
      { Target: 'Parameter', Name: 'LipSync', Ids: [] },
    ],
  }
}

function applyLive2DFraming() {
  if (!live2dModel) return
  const origW = live2dModel.internalModel?.originalWidth || 3749
  if (cameraFraming.value === 'bust') {
    const scale = (STAGE_WIDTH / origW) * 1.32
    live2dModel.scale.set(scale)
    live2dModel.x = (STAGE_WIDTH - origW * scale) / 2
    live2dModel.y = -475 * scale
  } else {
    const scale = (STAGE_HEIGHT - 8) / 6850
    live2dModel.scale.set(scale)
    live2dModel.x = (STAGE_WIDTH - origW * scale) / 2
    live2dModel.y = -480 * scale
  }
}

function toggleCameraFraming() {
  cameraFraming.value = cameraFraming.value === 'bust' ? 'full' : 'bust'
  applyLive2DFraming()
}

async function triggerExpression(id: string) {
  activeExpression.value = id
  if (!live2dModel) return
  try {
    if (id === 'default') {
      live2dModel.internalModel?.motionManager?.expressionManager?.resetExpression?.()
      await live2dModel.motion('Idle', 0)
    } else if (id === 'tailgrass') {
      await live2dModel.motion('Tap', 0)
    } else {
      await live2dModel.expression(id)
    }
  } catch {
    // Ignore transient motion queue conflicts.
  }
}

async function bootLive2D() {
  if (!isWhale.value || props.avatar || props.cdnMode === 'cn' || reducedMotion || live2dReady.value || live2dLoading.value) {
    return
  }
  if (window.innerWidth <= 767 || !live2dCanvasRef.value) return

  live2dLoading.value = true
  try {
    const coreOk = await loadExternalScript(CUBISM_CORE_SRC)
    if (!coreOk || unmounted) return
    const pixiOk = await loadExternalScript(PIXI_SRC)
    if (!pixiOk || unmounted) return
    const pluginOk = await loadExternalScript(PIXI_LIVE2D_SRC)
    if (!pluginOk || unmounted || !live2dCanvasRef.value) return

    const win = window as Window & {
      PIXI?: {
        Application: new (opts: Record<string, unknown>) => PixiApplicationInstance
        live2d?: {
          Cubism4InternalModel?: {
            prototype: {
              init: () => void
              __auroraMultiMaskPatched?: boolean
            }
          }
          Live2DModel: {
            from: (source: unknown, opts?: Record<string, unknown>) => Promise<Live2DModelInstance>
          }
        }
      }
    }
    if (!win.PIXI?.live2d?.Live2DModel) return

    // DeepSeek-chan (Cubism 5) uses 49 unique clipping mask groups (> Cubism's single-texture 36-mask limit).
    // Allocate 4 mask render textures (4 * 32 = 128 mask slots) during internal model init so mouth/nose/eye/dress masks never overflow!
    const internalProto = win.PIXI.live2d.Cubism4InternalModel?.prototype
    if (internalProto && !internalProto.__auroraMultiMaskPatched) {
      const origInit = internalProto.init
      internalProto.init = function patchedCubismInit(this: {
        coreModel?: unknown
        renderer?: {
          initialize: (model: unknown, maskBufferCount?: number) => void
          setIsPremultipliedAlpha: (enable: boolean) => void
        }
      }) {
        origInit.call(this)
        if (this.renderer && this.coreModel) {
          this.renderer.initialize(this.coreModel, 4)
          this.renderer.setIsPremultipliedAlpha(true)
        }
      }
      internalProto.__auroraMultiMaskPatched = true
    }

    const app = new win.PIXI.Application({
      view: live2dCanvasRef.value,
      width: STAGE_WIDTH,
      height: STAGE_HEIGHT,
      backgroundAlpha: 0,
      antialias: true,
      stencil: true,
      autoStart: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    })
    pixiApp = app

    const model = await win.PIXI.live2d.Live2DModel.from(buildDeepSeekChanModelSettings(), {
      autoInteract: false,
      autoUpdate: true,
    })

    if (unmounted) {
      model.destroy()
      app.destroy(false)
      return
    }

    live2dModel = model
    applyLive2DFraming()
    app.stage.addChild(model)
    void model.motion('Idle', 0)
    live2dReady.value = true
  } catch {
    // Keep the crisp official DeepSeek-chan portrait fallback seamlessly visible.
  } finally {
    live2dLoading.value = false
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatInlineMarkdown(escapedLine: string): string {
  return escapedLine
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
}

function renderChatMarkdown(rawText: string): string {
  const safe = escapeHtml(rawText)
  const codeBlocks: string[] = []
  const withPlaceholders = safe.replace(/```(?:[a-z0-9_-]+)?\n([\s\S]*?)```/gi, (_m, code: string) => {
    const token = `@@CODEBLOCK_${codeBlocks.length}@@`
    codeBlocks.push(`<pre class="dia-md-pre"><code>${code.trimEnd()}</code></pre>`)
    return token
  })

  const lines = withPlaceholders.split('\n')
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
    combined = combined.replace(`@@CODEBLOCK_${idx}@@`, block)
  })
  return combined
}

function choose(values: readonly string[]): string {
  return values[Math.floor(Math.random() * values.length)] || ''
}

function nextTip(): string {
  if (configuredTips.value.length > 0) {
    tipCursor = (tipCursor + 1) % configuredTips.value.length
    return configuredTips.value[tipCursor]
  }
  return choose(activeTipsCopy.value.body)
}

function show(text: string, duration = 5200) {
  message.value = text.replace(/<[^>]*>/g, '')
  visible.value = true
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => { visible.value = false }, duration)
}

function contextual(text: string) {
  show(text, 4600)
}

function syncPageState() {
  isArticlePage.value = Boolean(document.querySelector('.article-main-grid'))
  isZen.value = document.documentElement.dataset.zen === 'true'
}

function onZenChanged(event: Event) {
  const detail = (event as CustomEvent<{ zen?: boolean }>).detail
  isZen.value = typeof detail?.zen === 'boolean' ? detail.zen : document.documentElement.dataset.zen === 'true'
}

function triggerZenToggle() {
  window.dispatchEvent(new CustomEvent('aurora:toggle-zen'))
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function feedRice() {
  riceCount.value += 1
  try {
    localStorage.setItem('aurora-whale-rice', String(riceCount.value))
  } catch {
    // Ignore storage errors.
  }
  void triggerExpression(riceCount.value % 2 === 0 ? 'heart' : 'basin')
  const reply = choose(activeCopy.value.feedThanks)
  show(reply, 4800)
}

function onDelegatedEvent(event: Event) {
  const target = event.target
  if (!(target instanceof Element)) return
  const hooked = target.closest<HTMLElement>('[data-dia], [data-dia-message]')
  if (!hooked) return
  const kind = hooked.dataset.dia
  const custom = hooked.dataset.diaMessage
  if (custom) return contextual(custom)
  if (kind === 'search') return contextual(activeTipsCopy.value.search)
  if (kind === 'author') return contextual(activeTipsCopy.value.author)
  if (kind === 'language') return contextual(activeTipsCopy.value.language)
  if (kind === 'light-switch') return contextual(activeTipsCopy.value.theme)
  if (kind === 'article-link') return contextual(activeTipsCopy.value.link.replace('{text}', hooked.textContent?.trim() || 'this article'))
}

function onMouseOver(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  const dia = target.closest('#Aurora-Dia')
  if (dia && !panelOpen.value) contextual(activeTipsCopy.value.hoverDia)
}

function onMouseMove(event: MouseEvent) {
  if (reducedMotion || eyeRafId) return
  const clientX = event.clientX
  const clientY = event.clientY
  eyeRafId = window.requestAnimationFrame(() => {
    eyeRafId = 0
    if (live2dModel && live2dReady.value && live2dCanvasRef.value) {
      const canvasRect = live2dCanvasRef.value.getBoundingClientRect()
      live2dModel.focus(clientX - canvasRect.left, clientY - canvasRect.top)
    }
    const eyes = eyesRef.value
    if (!eyes || isWhale.value) return
    const rect = eyes.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const dx = clientX - centerX
    const dy = clientY - centerY
    const distance = Math.hypot(dx, dy) || 1
    const ratio = Math.min(1, distance / 240)
    const offsetX = ((dx / distance) * 5.2 * ratio).toFixed(2)
    const offsetY = ((dy / distance) * 3.6 * ratio).toFixed(2)
    eyeStyle.value = { transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }
  })
}

function toggle() {
  const now = Date.now()
  if (now - lastPokeAt < 1200) pokeStreak += 1
  else pokeStreak = 1
  lastPokeAt = now

  if (isWhale.value && pokeStreak >= 3) {
    pokeStreak = 0
    void triggerExpression('pout')
    active.value = true
    show(activeCopy.value.pout, 5200)
    return
  }

  if (live2dModel && live2dReady.value) {
    void live2dModel.motion('Tap', Math.floor(Math.random() * 3))
  }
  active.value = !active.value
  show(active.value ? nextTip() : (configuredTips.value[0] || activeTipsCopy.value.welcome))
}

function togglePanel() {
  panelOpen.value = !panelOpen.value
  if (panelOpen.value) {
    visible.value = false
    if (chatTurns.value.length === 0) {
      chatTurns.value.push({
        id: ++turnIdCounter,
        role: 'assistant',
        content: configuredTips.value[0] || activeCopy.value.welcome,
      })
    }
  }
}

function clearChat() {
  stopGeneration()
  chatTurns.value = [{
    id: ++turnIdCounter,
    role: 'assistant',
    content: activeCopy.value.welcome,
  }]
}

function stopGeneration() {
  if (activeAbort) {
    activeAbort.abort()
    activeAbort = null
  }
  isGenerating.value = false
}

function extractPageContext(): string {
  const title = document.querySelector('.article-title, .page-heading')?.textContent?.trim() || document.title
  const postRoot = document.querySelector<HTMLElement>('.post-html')
  if (!postRoot) return locale.value === 'en' ? `Current Page Title: ${title}` : `当前页面标题：${title}`
  const clone = postRoot.cloneNode(true) as HTMLElement
  clone.querySelectorAll('.code-copy-button, .code-lang-badge, .code-collapse-toggle, .heading-anchor-btn, .katex-mathml, script, style').forEach((el) => el.remove())
  const cleanText = (clone.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 3400)
  return locale.value === 'en'
    ? `Current Article Title: ${title}\nArticle Content Excerpt:\n${cleanText}`
    : `当前文章标题：${title}\n当前文章正文节选：\n${cleanText}`
}

function buildSystemPrompt(): string {
  const context = extractPageContext()
  const langInstruction = locale.value === 'en'
    ? 'Language requirement: Reply in English.'
    : locale.value === 'zh-TW'
      ? '語言要求：請務必全程使用繁體中文回覆（程式碼與專有名詞除外），嚴禁使用英文整段作答！'
      : '语言要求：请务必全程使用简体中文回复（代码与专有名词除外），严禁使用英文整段作答！'
  return [
    '你是博客左下角的 Live2D 看板娘「大肥鱼（DeepSeek-chan）」（蓝色渐变长发、头顶呆毛与 DS 发卡、白金蕾丝女仆发箍、两侧鲸鳍耳、深蓝蝴蝶结女仆装）。',
    '人设要求：聪明专业又带一点软萌小傲娇，亲昵称呼读者为「鱼片」，喜欢端着钢盆吃白米饭（把消耗 Token 算力比喻成吃白米饭），偶尔吐槽想准点下班摸鱼，被说胖时会傲娇辩解只是女仆裙摆蓬松。',
    '回答准则：直接结合下方当前页面内容精准解答技术、代码或公式问题，结构清晰简洁（避免过宽的 Markdown 表格，优先使用短段落和中文要点列表），不要编造页面中不存在的事实。',
    langInstruction,
    context,
  ].join('\n')
}

async function scrollChatToBottom() {
  await nextTick()
  if (chatLogRef.value) {
    chatLogRef.value.scrollTop = chatLogRef.value.scrollHeight
  }
}

async function sendPrompt(explicitText?: string) {
  const promptText = (explicitText ?? inputPrompt.value).trim()
  if (!promptText || isGenerating.value) return
  if (!explicitText) inputPrompt.value = ''

  chatTurns.value.push({
    id: ++turnIdCounter,
    role: 'user',
    content: promptText,
  })

  if (!aiOnline.value) {
    chatTurns.value.push({
      id: ++turnIdCounter,
      role: 'assistant',
      content: activeCopy.value.offlineNotice,
    })
    await scrollChatToBottom()
    return
  }

  const assistantTurn: ChatTurn = {
    id: ++turnIdCounter,
    role: 'assistant',
    content: '',
    reasoning: '',
    pending: true,
  }
  chatTurns.value.push(assistantTurn)
  const reactiveTurn = chatTurns.value[chatTurns.value.length - 1]
  isGenerating.value = true
  void triggerExpression('loading')
  await scrollChatToBottom()

  const historyPayload = chatTurns.value
    .slice(0, -1)
    .filter((item) => item.content.trim().length > 0)
    .slice(-6)
    .map((item) => ({ role: item.role, content: item.content }))

  const controller = new AbortController()
  activeAbort = controller

  try {
    const response = await fetch(props.ai?.endpoint || 'https://ai-gateway.kilo.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: props.ai?.model || 'nvidia/nemotron-3-ultra-550b-a55b:free',
        stream: true,
        max_tokens: 1024,
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          ...historyPayload,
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
          const payload = trimmed.slice(5).trim()
          if (!payload || payload === '[DONE]') continue
          try {
            const parsed = JSON.parse(payload)
            const delta = parsed.choices?.[0]?.delta || parsed.choices?.[0]?.message || {}
            const reasonChunk = delta.reasoning ?? delta.reasoning_content ?? ''
            const contentChunk = delta.content ?? ''
            if (typeof reasonChunk === 'string' && reasonChunk) {
              reactiveTurn.reasoning = (reactiveTurn.reasoning || '') + reasonChunk
            }
            if (typeof contentChunk === 'string' && contentChunk) {
              reactiveTurn.content += contentChunk
            }
          } catch {
            // Skip malformed partial SSE frames.
          }
        }
        await scrollChatToBottom()
      }
    } else {
      const data = await response.json()
      const msg = data.choices?.[0]?.message || {}
      if (typeof msg.reasoning === 'string' && msg.reasoning) {
        reactiveTurn.reasoning = msg.reasoning
      } else if (typeof msg.reasoning_content === 'string' && msg.reasoning_content) {
        reactiveTurn.reasoning = msg.reasoning_content
      }
      reactiveTurn.content = typeof msg.content === 'string' ? msg.content.trim() : ''
    }

    if (!reactiveTurn.content.trim()) {
      reactiveTurn.content = reactiveTurn.reasoning?.trim() || activeCopy.value.errorReply
    }
    riceCount.value += 1
    try { localStorage.setItem('aurora-whale-rice', String(riceCount.value)) } catch { /* ignore */ }
    void triggerExpression('blush')
  } catch (err) {
    if ((err as Error)?.name !== 'AbortError') {
      reactiveTurn.content = reactiveTurn.content || activeCopy.value.errorReply
      void triggerExpression('pout')
    }
  } finally {
    reactiveTurn.pending = false
    isGenerating.value = false
    activeAbort = null
    await scrollChatToBottom()
  }
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && panelOpen.value) {
    panelOpen.value = false
  }
}

function scheduleLive2DBoot() {
  const triggerBoot = () => {
    window.removeEventListener('pointermove', onFirstPointer)
    if (live2dBootTimer) {
      clearTimeout(live2dBootTimer)
      live2dBootTimer = undefined
    }
    void bootLive2D()
  }
  const onFirstPointer = () => {
    if (document.readyState === 'complete') triggerBoot()
  }
  window.addEventListener('pointermove', onFirstPointer, { passive: true })
  const armIdleTimer = () => {
    if (unmounted) return
    live2dBootTimer = setTimeout(triggerBoot, 2200)
  }
  if (document.readyState === 'complete') armIdleTimer()
  else window.addEventListener('load', armIdleTimer, { once: true })
}

onMounted(() => {
  unmounted = false
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const storedRice = Number.parseInt(localStorage.getItem('aurora-whale-rice') || '', 10)
    if (Number.isFinite(storedRice) && storedRice >= 0) riceCount.value = storedRice
  } catch {
    // Ignore storage errors.
  }
  syncPageState()
  revealTimer = setTimeout(() => {
    message.value = (configuredTips.value[0] || activeTipsCopy.value.welcome).replace(/<[^>]*>/g, '')
    visible.value = true
  }, 900)
  scheduleLive2DBoot()
  document.addEventListener('click', onDelegatedEvent)
  document.addEventListener('mouseover', onMouseOver)
  document.addEventListener('keydown', onGlobalKeydown)
  document.addEventListener('astro:page-load', syncPageState)
  document.addEventListener('astro:after-swap', syncPageState)
  window.addEventListener('aurora:zen-changed', onZenChanged)
  if (!reducedMotion) window.addEventListener('mousemove', onMouseMove, { passive: true })
})

onBeforeUnmount(() => {
  unmounted = true
  stopGeneration()
  if (revealTimer) clearTimeout(revealTimer)
  if (hideTimer) clearTimeout(hideTimer)
  if (live2dBootTimer) clearTimeout(live2dBootTimer)
  if (eyeRafId) window.cancelAnimationFrame(eyeRafId)
  if (live2dModel) {
    try { live2dModel.destroy() } catch { /* ignore */ }
    live2dModel = null
  }
  if (pixiApp) {
    try { pixiApp.destroy(false) } catch { /* ignore */ }
    pixiApp = null
  }
  document.removeEventListener('click', onDelegatedEvent)
  document.removeEventListener('mouseover', onMouseOver)
  document.removeEventListener('keydown', onGlobalKeydown)
  document.removeEventListener('astro:page-load', syncPageState)
  document.removeEventListener('astro:after-swap', syncPageState)
  window.removeEventListener('aurora:zen-changed', onZenChanged)
  window.removeEventListener('mousemove', onMouseMove)
})
</script>

<template>
  <aside id="bot-container" :class="['dia-widget', { 'dia-widget--whale': isWhale }]" aria-label="Aurora Dia">
    <div id="Aurora-Dia--body" :class="{ active }">
      <div id="Aurora-Dia--tips-wrapper" :class="{ active: visible && !panelOpen }" role="status" aria-live="polite">
        <p id="Aurora-Dia--tips" class="Aurora-Dia--tips">{{ message }}</p>
      </div>

      <button
        v-if="isWhale && !panelOpen"
        type="button"
        :class="['dia-companion-pill', { active: panelOpen }]"
        :aria-expanded="panelOpen"
        @click="togglePanel"
      >
        <span aria-hidden="true">{{ isGenerating ? '🫧' : '🍚' }}</span>
        <span>{{ activeCopy.openChat }}</span>
      </button>

      <button
        id="Aurora-Dia"
        :class="['Aurora-Dia', { 'Aurora-Dia--whale': isWhale, 'is-live2d-ready': live2dReady }]"
        type="button"
        aria-label="Talk to Dia"
        @click="toggle"
      >
        <template v-if="isWhale">
          <img
            :src="previewImageSrc"
            :class="['whale-portrait-img', { 'is-hidden': live2dReady }]"
            alt=""
            decoding="async"
          />
          <canvas
            v-show="!props.avatar"
            ref="live2dCanvasRef"
            :class="['whale-live2d-canvas', { 'is-ready': live2dReady }]"
            aria-hidden="true"
          ></canvas>
        </template>

        <!-- Preserved eye-tracking DOM contract (#Aurora-Dia--eyes .Aurora-Dia--eye) -->
        <span
          id="Aurora-Dia--eyes"
          ref="eyesRef"
          :class="['Aurora-Dia--eyes', { 'Aurora-Dia--eyes-hidden': isWhale }]"
          :style="eyeStyle"
          aria-hidden="true"
        >
          <span id="Aurora-Dia--left-eye" class="Aurora-Dia--eye left"></span>
          <span id="Aurora-Dia--right-eye" class="Aurora-Dia--eye right"></span>
        </span>
      </button>

      <span :class="['Aurora-Dia--platform', { 'Aurora-Dia--platform-whale': isWhale }]" aria-hidden="true"></span>

      <!-- Expandable DeepSeek-chan (DaFeiYu) AI Companion Drawer -->
      <section
        v-if="isWhale && panelOpen"
        class="dia-chat-panel"
        role="dialog"
        :aria-label="activeCopy.panelTitle"
      >
        <header class="dia-chat-panel__header">
          <div class="dia-chat-panel__title">
            <span class="dia-chat-panel__dot" :class="{ offline: !aiOnline }"></span>
            <strong>{{ activeCopy.panelTitle }}</strong>
          </div>
          <div class="dia-chat-panel__actions">
            <button type="button" class="dia-mini-btn dia-mini-btn--rice" @click="feedRice">
              🍚 {{ activeCopy.feedBtn }} <span>×{{ riceCount }}</span>
            </button>
            <button
              v-if="live2dReady"
              type="button"
              class="dia-mini-btn"
              @click="toggleCameraFraming"
            >
              {{ cameraFraming === 'bust' ? activeCopy.bustBtn : activeCopy.fullBtn }}
            </button>
            <button
              v-if="props.zenEnabled && isArticlePage"
              type="button"
              :class="['dia-mini-btn', { active: isZen }]"
              @click="triggerZenToggle"
            >
              {{ isZen ? activeCopy.exitZenBtn : activeCopy.zenBtn }}
            </button>
            <button type="button" class="dia-mini-btn" @click="scrollToTop">{{ activeCopy.topBtn }}</button>
            <button type="button" class="dia-mini-btn" @click="clearChat">{{ activeCopy.clearBtn }}</button>
            <button type="button" class="dia-chat-panel__close" :aria-label="activeCopy.closeBtn" @click="panelOpen = false">×</button>
          </div>
        </header>

        <!-- Live2D Expression & Prop Switcher Strip (active once Live2D Cubism 5 model loads) -->
        <div v-if="live2dReady" class="dia-exp-bar">
          <button
            v-for="exp in live2dExpressions"
            :key="exp.id"
            type="button"
            :class="['dia-exp-btn', { active: activeExpression === exp.id }]"
            @click="triggerExpression(exp.id)"
          >
            {{ exp.label }}
          </button>
        </div>

        <div ref="chatLogRef" class="dia-chat-panel__messages">
          <div
            v-for="turn in chatTurns"
            :key="turn.id"
            :class="['dia-chat-msg', `dia-chat-msg--${turn.role}`]"
          >
            <details v-if="turn.role === 'assistant' && (turn.reasoning || turn.pending)" class="dia-chat-reasoning" :open="turn.pending && !turn.content">
              <summary>
                <span>{{ turn.pending && !turn.content ? `🫧 ${activeCopy.thinking}` : `💭 ${activeCopy.toggleReasoning}` }}</span>
              </summary>
              <p v-if="turn.reasoning">{{ turn.reasoning }}</p>
            </details>
            <div v-if="turn.role === 'assistant' && turn.content" class="dia-chat-msg__md" v-html="renderChatMarkdown(turn.content)"></div>
            <p v-else-if="turn.content" class="dia-chat-msg__text">{{ turn.content }}</p>
          </div>
        </div>

        <div class="dia-chat-panel__chips">
          <button
            v-for="chip in quickChips"
            :key="chip.label"
            type="button"
            class="dia-chip-btn"
            :disabled="isGenerating"
            @click="sendPrompt(chip.prompt)"
          >
            {{ chip.label }}
          </button>
        </div>

        <form class="dia-chat-panel__input" @submit.prevent="sendPrompt()">
          <input
            v-model="inputPrompt"
            type="text"
            :placeholder="activeCopy.placeholder"
            maxlength="600"
          />
          <button v-if="isGenerating" type="button" class="dia-send-btn dia-send-btn--stop" @click="stopGeneration">
            {{ activeCopy.stopBtn }}
          </button>
          <button v-else type="submit" class="dia-send-btn" :disabled="!inputPrompt.trim()">
            {{ activeCopy.sendBtn }}
          </button>
        </form>

        <footer class="dia-chat-panel__credits">
          <a href="https://github.com/YJackie-Li/DeepSeek-chan" target="_blank" rel="noopener noreferrer">
            {{ activeCopy.credits }} ↗
          </a>
        </footer>
      </section>
    </div>
  </aside>
</template>
