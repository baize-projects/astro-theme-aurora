<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

export interface TocHeading {
  depth: number
  slug: string
  text: string
}

interface Props {
  headings: TocHeading[]
  title: string
  variant?: 'sidebar' | 'inline'
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'inline',
})

const activeSlug = ref(props.headings[0]?.slug || '')
const collapsed = ref(false)
let rafId = 0

const minDepth = computed(() => {
  if (props.headings.length === 0) return 2
  return Math.min(...props.headings.map((item) => item.depth))
})

function levelFor(depth: number): number {
  return Math.min(3, Math.max(0, depth - minDepth.value))
}

function syncActiveHeading() {
  rafId = 0
  if (props.headings.length === 0) return
  const threshold = 132
  let current = props.headings[0].slug
  for (const item of props.headings) {
    const element = document.getElementById(item.slug)
    if (!element) continue
    const top = element.getBoundingClientRect().top
    if (top <= threshold) {
      current = item.slug
    } else {
      break
    }
  }
  activeSlug.value = current
}

function onScroll() {
  if (!rafId) rafId = window.requestAnimationFrame(syncActiveHeading)
}

function scrollToHeading(slug: string, event: MouseEvent) {
  const target = document.getElementById(slug)
  if (!target) return
  event.preventDefault()
  activeSlug.value = slug
  const top = target.getBoundingClientRect().top + window.scrollY - 92
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  window.history.replaceState(window.history.state, '', `#${encodeURIComponent(slug)}`)
}

onMounted(() => {
  syncActiveHeading()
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
  <nav :class="['toc-card', `toc-card--${props.variant}`, { 'toc-card--collapsed': collapsed }]" :aria-label="props.title">
    <div class="toc-card__header">
      <h2>{{ props.title }}</h2>
      <button
        type="button"
        class="toc-card__toggle"
        :aria-expanded="!collapsed"
        :aria-label="props.title"
        @click="collapsed = !collapsed"
      >
        <span :class="['toc-card__chevron', { collapsed }]" aria-hidden="true">▾</span>
      </button>
    </div>
    <ul v-show="!collapsed" class="toc-list">
      <li
        v-for="heading in props.headings"
        :key="heading.slug"
        :class="['toc-item', `toc-item--level-${levelFor(heading.depth)}`, { active: activeSlug === heading.slug }]"
      >
        <a :href="`#${heading.slug}`" :aria-current="activeSlug === heading.slug ? 'location' : undefined" @click="scrollToHeading(heading.slug, $event)">
          {{ heading.text }}
        </a>
      </li>
    </ul>
  </nav>
</template>
