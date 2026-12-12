<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

interface Props {
  backToTopLabel: string
  progressLabel: string
}

const props = defineProps<Props>()
const progress = ref(0)
const visible = ref(false)
let rafId = 0

const radius = 10.5
const circumference = 2 * Math.PI * radius
const dashOffset = computed(() => circumference * (1 - progress.value / 100))

function updateProgress() {
  rafId = 0
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0
  document.querySelector('.site-header')?.classList.toggle('is-scrolled', scrollTop > 20)
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  visible.value = scrollTop > 48 && maxScroll > 60
  if (maxScroll <= 0) {
    progress.value = 0
    return
  }
  progress.value = Math.min(100, Math.max(1, Math.round((scrollTop / maxScroll) * 100)))
}

function onScroll() {
  if (!rafId) rafId = window.requestAnimationFrame(updateProgress)
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  if (rafId) window.cancelAnimationFrame(rafId)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <button
    v-show="visible"
    class="scroll-progress-btn"
    type="button"
    :aria-label="`${props.backToTopLabel} (${props.progressLabel}: ${progress}%)`"
    :title="`${props.backToTopLabel} (${progress}%)`"
    @click="scrollToTop"
  >
    <svg class="scroll-progress-ring" viewBox="0 0 24 24" aria-hidden="true">
      <circle class="scroll-progress-ring__track" cx="12" cy="12" :r="radius" fill="none" stroke-width="2" />
      <circle
        class="scroll-progress-ring__bar"
        cx="12"
        cy="12"
        :r="radius"
        fill="none"
        stroke-width="2"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="dashOffset"
      />
    </svg>
    <span class="scroll-progress-value">{{ progress }}</span>
    <span class="scroll-progress-arrow" aria-hidden="true">↑</span>
  </button>
</template>
