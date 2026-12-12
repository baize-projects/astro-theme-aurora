<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { renderChatMarkdown } from '../lib/dia/chat-markdown'
import { live2dExpressions, type ChatTurn, type MascotCopy } from '../lib/dia/copy'

interface Props {
  copy: MascotCopy
  aiOnline: boolean
  riceCount: number
  live2dReady: boolean
  cameraFraming: 'bust' | 'full'
  zenEnabled: boolean
  isArticlePage: boolean
  isZen: boolean
  activeExpression: string
  chatTurns: ChatTurn[]
  quickChips: ReadonlyArray<{ label: string; prompt: string }>
  isGenerating: boolean
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'feed'): void
  (e: 'toggle-framing'): void
  (e: 'toggle-zen'): void
  (e: 'scroll-top'): void
  (e: 'clear'): void
  (e: 'close'): void
  (e: 'select-expression', id: string): void
  (e: 'send-prompt', text: string): void
  (e: 'stop'): void
}>()

const inputPrompt = ref('')
const chatLogRef = ref<HTMLElement>()
const inputRef = ref<HTMLInputElement>()

function submitInput() {
  const trimmed = inputPrompt.value.trim()
  if (!trimmed) return
  inputPrompt.value = ''
  emit('send-prompt', trimmed)
}

async function scrollToBottom() {
  await nextTick()
  if (chatLogRef.value) {
    chatLogRef.value.scrollTop = chatLogRef.value.scrollHeight
  }
}

function focusInput() {
  inputRef.value?.focus()
}

defineExpose({
  scrollToBottom,
  focusInput,
})
</script>

<template>
  <section
    class="dia-chat-panel"
    role="dialog"
    aria-modal="false"
    :aria-label="copy.panelTitle"
  >
    <header class="dia-chat-panel__header">
      <div class="dia-chat-panel__title">
        <span class="dia-chat-panel__dot" :class="{ offline: !aiOnline }"></span>
        <strong>{{ copy.panelTitle }}</strong>
      </div>
      <div class="dia-chat-panel__actions">
        <button type="button" class="dia-mini-btn dia-mini-btn--rice" @click="emit('feed')">
          🍚 {{ copy.feedBtn }} <span>×{{ riceCount }}</span>
        </button>
        <button
          v-if="live2dReady"
          type="button"
          class="dia-mini-btn"
          @click="emit('toggle-framing')"
        >
          {{ cameraFraming === 'bust' ? copy.bustBtn : copy.fullBtn }}
        </button>
        <button
          v-if="zenEnabled && isArticlePage"
          type="button"
          :class="['dia-mini-btn', { active: isZen }]"
          :aria-pressed="isZen"
          @click="emit('toggle-zen')"
        >
          {{ isZen ? copy.exitZenBtn : copy.zenBtn }}
        </button>
        <button type="button" class="dia-mini-btn" @click="emit('scroll-top')">{{ copy.topBtn }}</button>
        <button type="button" class="dia-mini-btn" @click="emit('clear')">{{ copy.clearBtn }}</button>
        <button type="button" class="dia-chat-panel__close" :aria-label="copy.closeBtn" @click="emit('close')">×</button>
      </div>
    </header>

    <div v-if="live2dReady" class="dia-exp-bar">
      <button
        v-for="exp in live2dExpressions"
        :key="exp.id"
        type="button"
        :class="['dia-exp-btn', { active: activeExpression === exp.id }]"
        :aria-pressed="activeExpression === exp.id"
        @click="emit('select-expression', exp.id)"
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
            <span>{{ turn.pending && !turn.content ? `🫧 ${copy.thinking}` : `💭 ${copy.toggleReasoning}` }}</span>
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
        @click="emit('send-prompt', chip.prompt)"
      >
        {{ chip.label }}
      </button>
    </div>

    <form class="dia-chat-panel__input" @submit.prevent="submitInput">
      <input
        ref="inputRef"
        v-model="inputPrompt"
        type="text"
        :aria-label="copy.placeholder"
        :placeholder="copy.placeholder"
        maxlength="600"
      />
      <button v-if="isGenerating" type="button" class="dia-send-btn dia-send-btn--stop" @click="emit('stop')">
        {{ copy.stopBtn }}
      </button>
      <button v-else type="submit" class="dia-send-btn" :disabled="!inputPrompt.trim()">
        {{ copy.sendBtn }}
      </button>
    </form>

    <footer class="dia-chat-panel__credits">
      <a href="https://github.com/YJackie-Li/DeepSeek-chan" target="_blank" rel="noopener noreferrer">
        {{ copy.credits }} ↗
      </a>
    </footer>
  </section>
</template>
