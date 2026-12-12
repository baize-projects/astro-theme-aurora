<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  createDiaChatSession,
  DEFAULT_DIA_ENDPOINT,
  DEFAULT_DIA_MODEL,
  persistRiceCount,
  readStoredRiceCount,
} from '../lib/dia/chat-session'
import { classicMessages, resolveDiaLocale, whaleCopy, type AiSettings, type ChatTurn } from '../lib/dia/copy'
import { createDiaEyeTracker, resolveDelegatedDiaTip, type DiaEyeTracker } from '../lib/dia/eye-tracker'
import { createLive2DController, type Live2DController } from '../lib/dia/live2d-engine'
import { createDiaTipsController } from '../lib/dia/mascot-tips'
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
  ai: () => ({ enabled: true, endpoint: DEFAULT_DIA_ENDPOINT, model: DEFAULT_DIA_MODEL }),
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

let reducedMotion = false
let live2d: Live2DController | null = null
let eyeTracker: DiaEyeTracker | null = null

function selectExpression(id: string) {
  activeExpression.value = id
  void live2d?.triggerExpression(id)
}

const tipsController = createDiaTipsController({
  visible,
  active,
  message,
  isWhale: () => isWhale.value,
  isMinimized: () => minimized.value,
  getConfiguredTips: () => configuredTips.value,
  getTipsCopy: () => activeTipsCopy.value,
  getWhaleCopy: () => activeCopy.value,
  onSelectExpression: selectExpression,
  onTapRandom: () => live2d?.tapRandom(),
})

const chatSession = createDiaChatSession({
  turns: chatTurns,
  isGenerating,
  getLocale: () => locale.value,
  getCopy: () => activeCopy.value,
  getConfiguredTips: () => configuredTips.value,
  getAiSettings: () => props.ai,
  isAiOnline: () => aiOnline.value,
  getDocument: () => document,
  onSelectExpression: selectExpression,
  onRewardRice: () => { riceCount.value += 1; persistRiceCount(riceCount.value) },
  onScrollToBottom: () => drawerRef.value?.scrollToBottom(),
})

function syncPageState() {
  const nextPath = window.location.pathname
  const previousPath = currentPathname.value
  currentPathname.value = nextPath
  pageLang.value = document.documentElement.lang || props.locale
  isArticlePage.value = Boolean(document.querySelector('.article-main-grid'))
  isZen.value = document.documentElement.dataset.zen === 'true'
  chatSession.syncRouteAndGreeting(previousPath, nextPath)
}

function onZenChanged(event: Event) {
  const detail = (event as CustomEvent<{ zen?: boolean }>).detail
  isZen.value = typeof detail?.zen === 'boolean' ? detail.zen : document.documentElement.dataset.zen === 'true'
}

function handleZenToggle() { isZen.value = toggleZenState() }
function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }) }

function toggleCameraFraming() {
  cameraFraming.value = cameraFraming.value === 'bust' ? 'full' : 'bust'
  live2d?.applyFraming(cameraFraming.value)
}

function feedRice() {
  riceCount.value += 1
  persistRiceCount(riceCount.value)
  selectExpression(riceCount.value % 2 === 0 ? 'heart' : 'basin')
  tipsController.showFeedThanks()
}

function toggleMinimize() {
  minimized.value = !minimized.value
  if (minimized.value) { panelOpen.value = false; visible.value = false }
}

async function openPanel() {
  minimized.value = false
  panelOpen.value = true
  visible.value = false
  chatSession.ensureInitialGreeting(currentPathname.value)
  await nextTick()
  drawerRef.value?.focusInput()
}

async function closePanel(restoreFocus = true) {
  if (!panelOpen.value) return
  panelOpen.value = false
  if (restoreFocus) { await nextTick(); pillBtnRef.value?.focus() }
}

function togglePanel() {
  if (panelOpen.value) void closePanel(true)
  else void openPanel()
}

function onDelegatedEvent(event: Event) {
  if (minimized.value) return
  const tip = resolveDelegatedDiaTip(event.target, activeTipsCopy.value)
  if (tip) tipsController.show(tip, 4600)
}

function onMouseOver(event: MouseEvent) {
  if (minimized.value || panelOpen.value) return
  if (event.target instanceof Element && event.target.closest('#Aurora-Dia')) {
    tipsController.show(activeTipsCopy.value.hoverDia, 4600)
  }
}

function onMouseMove(event: MouseEvent) { eyeTracker?.handleMouseMove(event) }

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && panelOpen.value) {
    if (event.defaultPrevented || document.querySelector('dialog[open], .mobile-menu-panel, .aurora-footnote-popover:not([hidden])')) return
    void closePanel(true)
  }
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  riceCount.value = readStoredRiceCount(3)
  syncPageState()
  tipsController.scheduleInitialReveal()

  live2d = createLive2DController({
    getCanvas: () => live2dCanvasRef.value,
    canBoot: () => Boolean(isWhale.value && !props.avatar && props.cdnMode !== 'cn' && !reducedMotion),
    live2dUrl: props.live2dUrl,
    onReadyChange: (ready) => { live2dReady.value = ready },
  })
  live2d.scheduleBoot()

  eyeTracker = createDiaEyeTracker({
    isDisabled: () => reducedMotion || minimized.value,
    isWhale: () => isWhale.value,
    getEyesElement: () => eyesRef.value,
    onFocusLive2D: (clientX, clientY) => live2d?.focusAt(clientX, clientY),
    onEyeStyle: (style) => { eyeStyle.value = style },
  })

  document.addEventListener('click', onDelegatedEvent)
  document.addEventListener('mouseover', onMouseOver)
  window.addEventListener('keydown', onGlobalKeydown, true)
  document.addEventListener('astro:page-load', syncPageState)
  document.addEventListener('astro:after-swap', syncPageState)
  window.addEventListener('aurora:zen-changed', onZenChanged)
  if (!reducedMotion) window.addEventListener('mousemove', onMouseMove, { passive: true })
})

onBeforeUnmount(() => {
  chatSession.stopGeneration()
  tipsController.dispose()
  eyeTracker?.dispose(); eyeTracker = null
  live2d?.dispose(); live2d = null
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
  <aside id="bot-container" :class="['dia-widget', { 'dia-widget--whale': isWhale, 'is-minimized': minimized }]" aria-label="Aurora Dia">
    <button v-if="isWhale && minimized" type="button" class="dia-restore-pill" :aria-label="activeCopy.restoreBtn" @click="toggleMinimize">
      <span aria-hidden="true">🐟</span>
      <span>{{ activeCopy.openChat }}</span>
    </button>

    <div v-show="!minimized" id="Aurora-Dia--body" :class="{ active }">
      <div id="Aurora-Dia--tips-wrapper" :class="{ active: visible && !panelOpen }" role="status" aria-live="polite">
        <p id="Aurora-Dia--tips" class="Aurora-Dia--tips">{{ message }}</p>
      </div>

      <button v-if="isWhale" v-show="!panelOpen" ref="pillBtnRef" type="button" :class="['dia-companion-pill', { active: panelOpen }]" :aria-expanded="panelOpen" @click="togglePanel">
        <span aria-hidden="true">{{ isGenerating ? '🫧' : '🍚' }}</span>
        <span>{{ activeCopy.openChat }}</span>
      </button>

      <button v-if="isWhale" v-show="!panelOpen" type="button" class="dia-minimize-btn" :aria-label="activeCopy.minimizeBtn" :title="activeCopy.minimizeBtn" @click="toggleMinimize">−</button>

      <button id="Aurora-Dia" :class="['Aurora-Dia', { 'Aurora-Dia--whale': isWhale, 'is-live2d-ready': live2dReady }]" type="button" aria-label="Talk to Dia" @click="tipsController.toggleMascot()">
        <template v-if="isWhale">
          <img :src="previewImageSrc" :class="['whale-portrait-img', { 'is-hidden': live2dReady }]" alt="" decoding="async" />
          <canvas v-show="!props.avatar" ref="live2dCanvasRef" :class="['whale-live2d-canvas', { 'is-ready': live2dReady }]" aria-hidden="true"></canvas>
        </template>

        <!-- Preserved eye-tracking DOM contract (#Aurora-Dia--eyes .Aurora-Dia--eye) -->
        <span id="Aurora-Dia--eyes" ref="eyesRef" :class="['Aurora-Dia--eyes', { 'Aurora-Dia--eyes-hidden': isWhale }]" :style="eyeStyle" aria-hidden="true">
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
        @clear="chatSession.clearChat(currentPathname)"
        @close="closePanel(true)"
        @select-expression="selectExpression"
        @send-prompt="chatSession.sendPrompt($event, currentPathname)"
        @stop="chatSession.stopGeneration()"
      />
    </div>
  </aside>
</template>
