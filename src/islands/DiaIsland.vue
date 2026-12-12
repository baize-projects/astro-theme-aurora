<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AuroraLocale } from '../lib/i18n'

interface Props { locale?: string; tip?: string; tips?: readonly string[] }
const props = withDefaults(defineProps<Props>(), { locale: 'en', tip: '', tips: () => [] })
const locale = computed<AuroraLocale>(() =>
  props.locale === 'zh-TW' ? 'zh-TW' : props.locale === 'zh-CN' ? 'zh-CN' : 'en',
)
const visible = ref(false)
const active = ref(false)
const message = ref('')
const eyesRef = ref<HTMLElement>()
const eyeStyle = ref<Record<string, string>>({})
let tipCursor = 0
let revealTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined
let eyeRafId = 0
let reducedMotion = false

const messages: Record<AuroraLocale, {
  welcome: string
  body: string[]
  search: string
  link: string
  author: string
  language: string
  theme: string
  hoverDia: string
}> = {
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

const configuredTips = computed(() => props.tips.length > 0 ? [...props.tips] : (props.tip ? [props.tip] : []))

function choose(values: readonly string[]): string {
  return values[Math.floor(Math.random() * values.length)] || ''
}

function nextTip(): string {
  if (configuredTips.value.length > 0) {
    tipCursor = (tipCursor + 1) % configuredTips.value.length
    return configuredTips.value[tipCursor]
  }
  return choose(messages[locale.value].body)
}

function show(text: string, duration = 5000) {
  message.value = text.replace(/<[^>]*>/g, '')
  visible.value = true
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => { visible.value = false }, duration)
}
function contextual(text: string) { show(text, 4500) }
function onDelegatedEvent(event: Event) {
  const target = event.target
  if (!(target instanceof Element)) return
  const hooked = target.closest<HTMLElement>('[data-dia], [data-dia-message]')
  if (!hooked) return
  const kind = hooked.dataset.dia
  const custom = hooked.dataset.diaMessage
  if (custom) return contextual(custom)
  if (kind === 'search') return contextual(messages[locale.value].search)
  if (kind === 'author') return contextual(messages[locale.value].author)
  if (kind === 'language') return contextual(messages[locale.value].language)
  if (kind === 'light-switch') return contextual(messages[locale.value].theme)
  if (kind === 'article-link') return contextual(messages[locale.value].link.replace('{text}', hooked.textContent?.trim() || 'this article'))
}
function onMouseOver(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  const dia = target.closest('#Aurora-Dia')
  if (dia) contextual(messages[locale.value].hoverDia)
}
function onMouseMove(event: MouseEvent) {
  if (reducedMotion || eyeRafId) return
  const clientX = event.clientX
  const clientY = event.clientY
  eyeRafId = window.requestAnimationFrame(() => {
    eyeRafId = 0
    const eyes = eyesRef.value
    if (!eyes) return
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
  active.value = !active.value
  show(active.value ? nextTip() : (configuredTips.value[0] || messages[locale.value].welcome))
}
onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  revealTimer = setTimeout(() => {
    message.value = (configuredTips.value[0] || messages[locale.value].welcome).replace(/<[^>]*>/g, '')
    visible.value = true
  }, 900)
  document.addEventListener('click', onDelegatedEvent)
  document.addEventListener('mouseover', onMouseOver)
  if (!reducedMotion) window.addEventListener('mousemove', onMouseMove, { passive: true })
})
onBeforeUnmount(() => {
  if (revealTimer) clearTimeout(revealTimer)
  if (hideTimer) clearTimeout(hideTimer)
  if (eyeRafId) window.cancelAnimationFrame(eyeRafId)
  document.removeEventListener('click', onDelegatedEvent)
  document.removeEventListener('mouseover', onMouseOver)
  window.removeEventListener('mousemove', onMouseMove)
})
</script>

<template>
  <aside id="bot-container" class="dia-widget" aria-label="Aurora Dia">
    <div id="Aurora-Dia--body" :class="{ active }">
      <div id="Aurora-Dia--tips-wrapper" :class="{ active: visible }" role="status" aria-live="polite">
        <p id="Aurora-Dia--tips" class="Aurora-Dia--tips">{{ message }}</p>
      </div>
      <button id="Aurora-Dia" class="Aurora-Dia" type="button" aria-label="Talk to Dia" @click="toggle">
        <span id="Aurora-Dia--eyes" ref="eyesRef" class="Aurora-Dia--eyes" :style="eyeStyle" aria-hidden="true">
          <span id="Aurora-Dia--left-eye" class="Aurora-Dia--eye left"></span>
          <span id="Aurora-Dia--right-eye" class="Aurora-Dia--eye right"></span>
        </span>
      </button>
      <span class="Aurora-Dia--platform" aria-hidden="true"></span>
    </div>
  </aside>
</template>
