<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { readZenState, setZenState, toggleZenState } from '../lib/zen'

interface Props {
  zenLabel: string
  exitZenLabel: string
}

const props = defineProps<Props>()
const active = ref(false)
const available = ref(false)

function syncAvailability() {
  available.value = Boolean(document.querySelector('.article-main-grid'))
}

function toggleZen() {
  active.value = toggleZenState()
}

function onExternalToggle() {
  toggleZen()
}

function onZenChanged(event: Event) {
  const detail = (event as CustomEvent<{ zen?: boolean }>).detail
  active.value = typeof detail?.zen === 'boolean' ? detail.zen : document.documentElement.dataset.zen === 'true'
}

function onKeydown(event: KeyboardEvent) {
  if (!available.value) return
  if (event.altKey && (event.key === 'z' || event.key === 'Z')) {
    const target = event.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
    event.preventDefault()
    toggleZen()
  }
}

function onPageLoad() {
  syncAvailability()
  active.value = setZenState(readZenState(), false)
}

onMounted(() => {
  onPageLoad()
  window.addEventListener('aurora:toggle-zen', onExternalToggle)
  window.addEventListener('aurora:zen-changed', onZenChanged)
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('astro:page-load', onPageLoad)
  document.addEventListener('astro:after-swap', onPageLoad)
})

onBeforeUnmount(() => {
  window.removeEventListener('aurora:toggle-zen', onExternalToggle)
  window.removeEventListener('aurora:zen-changed', onZenChanged)
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('astro:page-load', onPageLoad)
  document.removeEventListener('astro:after-swap', onPageLoad)
})
</script>

<template>
  <button
    v-show="available"
    type="button"
    :class="['zen-toggle-btn', { active }]"
    :aria-pressed="active"
    :aria-label="active ? props.exitZenLabel : props.zenLabel"
    :title="`${active ? props.exitZenLabel : props.zenLabel} (Alt+Z)`"
    @click="toggleZen"
  >
    <svg v-if="!active" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6h10M4 12h10M4 18h10M18 6v12M15 9l3-3 3 3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
    </svg>
    <svg v-else viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
    </svg>
  </button>
</template>
