<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { buildDiaSystemPrompt, extractPageContext, streamDiaCompletion } from '../lib/dia/ai-client'
import {
  classicMessages,
  resolveDiaLocale,
  whaleCopy,
  type AiSettings,
  type ChatTurn,
} from '../lib/dia/copy'
import { createLive2DController, type Live2DController } from '../lib/dia/live2d-engine'
import { toggleZenState } from '../lib/zen'
import DiaChatDrawer from './DiaChatDrawer.vue'

interface Props {
  locale?: string
  localeMode?: 'auto' | 'en' | 'zh-CN' | 'zh-TW'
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
  localeMode: undefined,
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

const pageLang = ref(props.locale)
const currentPathname = ref('/')
const locale = computed(() => resolveDiaLocale(props.localeMode ?? props.locale, pageLang.value, props.mascot))
const isWhale = computed(() => props.mascot !== 'classic')
const aiOnline = computed(() => Boolean(props.ai?.enabled && props.cdnMode !== 'cn' && props.ai?.endpoint))
const previewImageSrc = computed(() => props.avatar || props.defaultPreview)
const activeCopy = computed(() => whaleCopy[locale.value])
const activeTipsCopy = computed(() => (isWhale.value ? whaleCopy[locale.value] : classicMessages[locale.value]))
const configuredTips = computed(() => (props.tips.length > 0 ? [...props.tips] : props.tip ? [props.tip] : []))
const quickChips = computed(() => (isArticlePage.value ? activeCopy.value.articleChips : activeCopy.value.generalChips))

const visible = ref(false)
const active = ref(false)
const panelOpen = ref(false)
const minimized = ref(false)
const live2dReady = ref(false)
const cameraFraming = ref<'bust' | 'full'>('bust')
const activeExpression = ref('default')
const message = ref('')
const riceCount = ref(3)
const isArticlePage = ref(false)
const isZen = ref(false)
const isGenerating = ref(false)
const chatTurns = ref<ChatTurn[]>([])

const live2dCanvasRef = ref<HTMLCanvasElement>()
const eyesRef = ref<HTMLElement>()
const pillBtnRef = ref<HTMLButtonElement>()
const drawerRef = ref<InstanceType<typeof DiaChatDrawer>>()
const eyeStyle = ref<Record<string, string>>({})

let tipCursor = 0
let pokeStreak = 0
let turnIdCounter = 0
let lastPokeAt = 0
let revealTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined
let eyeRafId = 0
let reducedMotion = false
let activeAbort: AbortController | null = null
let live2d: Live2DController | null = null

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

function stopGeneration() {
  if (activeAbort) {
    activeAbort.abort()
    activeAbort = null
  }
  isGenerating.value = false
}

function syncPageState() {
  const nextPath = window.location.pathname
  if (currentPathname.value && currentPathname.value !== nextPath && isGenerating.value) {
    stopGeneration()
  }
  currentPathname.value = nextPath
  pageLang.value = document.documentElement.lang || props.locale
  isArticlePage.value = Boolean(document.querySelector('.article-main-grid'))
  isZen.value = document.documentElement.dataset.zen === 'true'

  // Refresh greeting turn language if chat only holds the initial greeting
  if (chatTurns.value.length === 1 && chatTurns.value[0].isGreeting && configuredTips.value.length === 0) {
    chatTurns.value[0].content = activeCopy.value.welcome
  }
}

function onZenChanged(event: Event) {
  const detail = (event as CustomEvent<{ zen?: boolean }>).detail
  isZen.value = typeof detail?.zen === 'boolean' ? detail.zen : document.documentElement.dataset.zen === 'true'
}

function handleZenToggle() {
  isZen.value = toggleZenState()
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function toggleCameraFraming() {
  cameraFraming.value = cameraFraming.value === 'bust' ? 'full' : 'bust'
  live2d?.applyFraming(cameraFraming.value)
}

function selectExpression(id: string) {
  activeExpression.value = id
  void live2d?.triggerExpression(id)
}

function feedRice() {
  riceCount.value += 1
  try {
    localStorage.setItem('aurora-whale-rice', String(riceCount.value))
  } catch {
    // Ignore storage errors.
  }
  selectExpression(riceCount.value % 2 === 0 ? 'heart' : 'basin')
  show(choose(activeCopy.value.feedThanks), 4800)
}

function toggleMinimize() {
  minimized.value = !minimized.value
  if (minimized.value) {
    panelOpen.value = false
    visible.value = false
  }
}

async function openPanel() {
  minimized.value = false
  panelOpen.value = true
  visible.value = false
  if (chatTurns.value.length === 0) {
    chatTurns.value.push({
      id: ++turnIdCounter,
      role: 'assistant',
      content: configuredTips.value[0] || activeCopy.value.welcome,
      pathname: currentPathname.value,
      isGreeting: true,
    })
  }
  await nextTick()
  drawerRef.value?.focusInput()
}

async function closePanel(restoreFocus = true) {
  if (!panelOpen.value) return
  panelOpen.value = false
  if (restoreFocus) {
    await nextTick()
    pillBtnRef.value?.focus()
  }
}

function togglePanel() {
  if (panelOpen.value) void closePanel(true)
  else void openPanel()
}

function clearChat() {
  stopGeneration()
  chatTurns.value = [{
    id: ++turnIdCounter,
    role: 'assistant',
    content: activeCopy.value.welcome,
    pathname: currentPathname.value,
    isGreeting: true,
  }]
}

function toggleMascot() {
  const now = Date.now()
  if (now - lastPokeAt < 1200) pokeStreak += 1
  else pokeStreak = 1
  lastPokeAt = now

  if (isWhale.value && pokeStreak >= 3) {
    pokeStreak = 0
    selectExpression('pout')
    active.value = true
    show(activeCopy.value.pout, 5200)
    return
  }

  live2d?.tapRandom()
  active.value = !active.value
  show(active.value ? nextTip() : (configuredTips.value[0] || activeTipsCopy.value.welcome))
}

async function sendPrompt(rawText: string) {
  const promptText = rawText.trim()
  if (!promptText || isGenerating.value) return
  const routeAtSend = currentPathname.value

  chatTurns.value.push({
    id: ++turnIdCounter,
    role: 'user',
    content: promptText,
    pathname: routeAtSend,
  })

  if (!aiOnline.value) {
    chatTurns.value.push({
      id: ++turnIdCounter,
      role: 'assistant',
      content: activeCopy.value.offlineNotice,
      pathname: routeAtSend,
    })
    await drawerRef.value?.scrollToBottom()
    return
  }

  const historyPayload = chatTurns.value
    .filter((item) => !item.isGreeting && item.pathname === routeAtSend && item.content.trim().length > 0)
    .slice(-6)
    .map((item) => ({ role: item.role, content: item.content }))

  chatTurns.value.push({
    id: ++turnIdCounter,
    role: 'assistant',
    content: '',
    reasoning: '',
    pending: true,
    pathname: routeAtSend,
  })
  const reactiveTurn = chatTurns.value[chatTurns.value.length - 1]
  isGenerating.value = true
  selectExpression('loading')
  await drawerRef.value?.scrollToBottom()

  const controller = new AbortController()
  activeAbort = controller

  try {
    const context = extractPageContext(document, locale.value)
    await streamDiaCompletion({
      endpoint: props.ai?.endpoint || 'https://ai-gateway.kilo.ai/api/v1/chat/completions',
      model: props.ai?.model || 'nvidia/nemotron-3-ultra-550b-a55b:free',
      systemPrompt: buildDiaSystemPrompt(context, locale.value),
      history: historyPayload,
      signal: controller.signal,
      onChunk: ({ reasoning, content }) => {
        if (reasoning) reactiveTurn.reasoning = (reactiveTurn.reasoning || '') + reasoning
        if (content) reactiveTurn.content += content
        void drawerRef.value?.scrollToBottom()
      },
    })

    if (!reactiveTurn.content.trim()) {
      reactiveTurn.content = reactiveTurn.reasoning?.trim() || activeCopy.value.errorReply
    }
    riceCount.value += 1
    try { localStorage.setItem('aurora-whale-rice', String(riceCount.value)) } catch { /* ignore */ }
    selectExpression('blush')
  } catch (err) {
    if ((err as Error)?.name !== 'AbortError') {
      reactiveTurn.content = reactiveTurn.content || activeCopy.value.errorReply
      selectExpression('pout')
    }
  } finally {
    reactiveTurn.pending = false
    isGenerating.value = false
    activeAbort = null
    await drawerRef.value?.scrollToBottom()
  }
}

function onDelegatedEvent(event: Event) {
  if (minimized.value) return
  const target = event.target
  if (!(target instanceof Element)) return
  const hooked = target.closest<HTMLElement>('[data-dia], [data-dia-message]')
  if (!hooked) return
  const kind = hooked.dataset.dia
  const custom = hooked.dataset.diaMessage
  if (custom) return show(custom, 4600)
  if (kind === 'search') return show(activeTipsCopy.value.search, 4600)
  if (kind === 'author') return show(activeTipsCopy.value.author, 4600)
  if (kind === 'language') return show(activeTipsCopy.value.language, 4600)
  if (kind === 'light-switch') return show(activeTipsCopy.value.theme, 4600)
  if (kind === 'article-link') return show(activeTipsCopy.value.link.replace('{text}', hooked.textContent?.trim() || 'this article'), 4600)
}

function onMouseOver(event: MouseEvent) {
  if (minimized.value || panelOpen.value) return
  const target = event.target
  if (!(target instanceof Element)) return
  if (target.closest('#Aurora-Dia')) show(activeTipsCopy.value.hoverDia, 4600)
}

function onMouseMove(event: MouseEvent) {
  if (reducedMotion || minimized.value || eyeRafId) return
  const clientX = event.clientX
  const clientY = event.clientY
  eyeRafId = window.requestAnimationFrame(() => {
    eyeRafId = 0
    live2d?.focusAt(clientX, clientY)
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

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && panelOpen.value) {
    if (
      event.defaultPrevented
      || document.querySelector('dialog[open], .mobile-menu-panel, .aurora-footnote-popover:not([hidden])')
    ) {
      return
    }
    void closePanel(true)
  }
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const storedRice = Number.parseInt(localStorage.getItem('aurora-whale-rice') || '', 10)
    if (Number.isFinite(storedRice) && storedRice >= 0) riceCount.value = storedRice
  } catch {
    // Ignore storage errors.
  }
  syncPageState()
  revealTimer = setTimeout(() => {
    if (minimized.value) return
    message.value = (configuredTips.value[0] || activeTipsCopy.value.welcome).replace(/<[^>]*>/g, '')
    visible.value = true
  }, 900)

  live2d = createLive2DController({
    getCanvas: () => live2dCanvasRef.value,
    canBoot: () => Boolean(isWhale.value && !props.avatar && props.cdnMode !== 'cn' && !reducedMotion),
    live2dUrl: props.live2dUrl,
    onReadyChange: (ready) => { live2dReady.value = ready },
  })
  live2d.scheduleBoot()

  document.addEventListener('click', onDelegatedEvent)
  document.addEventListener('mouseover', onMouseOver)
  window.addEventListener('keydown', onGlobalKeydown, true)
  document.addEventListener('astro:page-load', syncPageState)
  document.addEventListener('astro:after-swap', syncPageState)
  window.addEventListener('aurora:zen-changed', onZenChanged)
  if (!reducedMotion) window.addEventListener('mousemove', onMouseMove, { passive: true })
})

onBeforeUnmount(() => {
  stopGeneration()
  if (revealTimer) clearTimeout(revealTimer)
  if (hideTimer) clearTimeout(hideTimer)
  if (eyeRafId) window.cancelAnimationFrame(eyeRafId)
  live2d?.dispose()
  live2d = null
  document.removeEventListener('click', onDelegatedEvent)
  document.removeEventListener('mouseover', onMouseOver)
  window.removeEventListener('keydown', onGlobalKeydown, true)
  document.removeEventListener('astro:page-load', syncPageState)
  document.removeEventListener('astro:after-swap', syncPageState)
  window.removeEventListener('aurora:zen-changed', onZenChanged)
  window.removeEventListener('mousemove', onMouseMove)
})
</script>

<template>
  <aside
    id="bot-container"
    :class="['dia-widget', { 'dia-widget--whale': isWhale, 'is-minimized': minimized }]"
    aria-label="Aurora Dia"
  >
    <button
      v-if="isWhale && minimized"
      type="button"
      class="dia-restore-pill"
      :aria-label="activeCopy.restoreBtn"
      @click="toggleMinimize"
    >
      <span aria-hidden="true">🐟</span>
      <span>{{ activeCopy.openChat }}</span>
    </button>

    <div v-show="!minimized" id="Aurora-Dia--body" :class="{ active }">
      <div id="Aurora-Dia--tips-wrapper" :class="{ active: visible && !panelOpen }" role="status" aria-live="polite">
        <p id="Aurora-Dia--tips" class="Aurora-Dia--tips">{{ message }}</p>
      </div>

      <button
        v-if="isWhale"
        v-show="!panelOpen"
        ref="pillBtnRef"
        type="button"
        :class="['dia-companion-pill', { active: panelOpen }]"
        :aria-expanded="panelOpen"
        @click="togglePanel"
      >
        <span aria-hidden="true">{{ isGenerating ? '🫧' : '🍚' }}</span>
        <span>{{ activeCopy.openChat }}</span>
      </button>

      <button
        v-if="isWhale"
        v-show="!panelOpen"
        type="button"
        class="dia-minimize-btn"
        :aria-label="activeCopy.minimizeBtn"
        :title="activeCopy.minimizeBtn"
        @click="toggleMinimize"
      >
        −
      </button>

      <button
        id="Aurora-Dia"
        :class="['Aurora-Dia', { 'Aurora-Dia--whale': isWhale, 'is-live2d-ready': live2dReady }]"
        type="button"
        aria-label="Talk to Dia"
        @click="toggleMascot"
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

      <DiaChatDrawer
        v-if="isWhale && panelOpen"
        ref="drawerRef"
        :copy="activeCopy"
        :ai-online="aiOnline"
        :rice-count="riceCount"
        :live2d-ready="live2dReady"
        :camera-framing="cameraFraming"
        :zen-enabled="props.zenEnabled"
        :is-article-page="isArticlePage"
        :is-zen="isZen"
        :active-expression="activeExpression"
        :chat-turns="chatTurns"
        :quick-chips="quickChips"
        :is-generating="isGenerating"
        @feed="feedRice"
        @toggle-framing="toggleCameraFraming"
        @toggle-zen="handleZenToggle"
        @scroll-top="scrollToTop"
        @clear="clearChat"
        @close="closePanel(true)"
        @select-expression="selectExpression"
        @send-prompt="sendPrompt"
        @stop="stopGeneration"
      />
    </div>
  </aside>
</template>
