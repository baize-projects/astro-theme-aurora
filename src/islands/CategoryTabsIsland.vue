<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Props {
  expandLabel: string
  collapseLabel: string
  totalCount?: number
}

const props = defineProps<Props>()
const rootRef = ref<HTMLElement>()
const canCollapse = ref(false)
const expanded = ref(false)
let cleanups: (() => void)[] = []

function measureOverflow() {
  const shell = rootRef.value?.closest('.category-tabs-shell') as HTMLElement | null
  const nav = shell?.querySelector('.category-tabs') as HTMLElement | null
  if (!nav) return
  const tabs = [...nav.querySelectorAll<HTMLElement>('.category-tab')]
  if (tabs.length <= 2) {
    canCollapse.value = false
    return
  }
  const wasCollapsed = shell?.classList.contains('is-collapsed')
  shell?.classList.remove('is-collapsed')
  const firstTop = tabs[0].offsetTop
  const lastTop = tabs[tabs.length - 1].offsetTop
  canCollapse.value = lastTop - firstTop > 12
  if (canCollapse.value && !expanded.value && wasCollapsed !== false) {
    shell?.classList.add('is-collapsed')
  }
}

function toggleExpand() {
  expanded.value = !expanded.value
  const shell = rootRef.value?.closest('.category-tabs-shell')
  if (!shell) return
  shell.classList.toggle('is-collapsed', canCollapse.value && !expanded.value)
}

function setupInlineFilter() {
  const shell = rootRef.value?.closest('.category-tabs-shell')
  const articleSection = shell?.closest('.article-list')
  if (!shell || !articleSection) return
  // Only filter in-place when all articles fit on page 1 (no multi-page pagination bar).
  if (articleSection.querySelector('.pagination')) return
  const cards = [...articleSection.querySelectorAll<HTMLElement>('.post-grid .post-card[data-categories]')]
  if (cards.length === 0) return
  if (typeof props.totalCount === 'number' && cards.length < props.totalCount) return
  const tabs = [...shell.querySelectorAll<HTMLAnchorElement>('.category-tab[data-category]')]
  for (const tab of tabs) {
    const onClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      const selected = tab.dataset.category || ''
      for (const candidate of tabs) candidate.classList.toggle('active', candidate === tab)
      for (const card of cards) {
        if (!selected) {
          card.hidden = false
          continue
        }
        try {
          const list = JSON.parse(card.dataset.categories || '[]') as string[]
          card.hidden = !list.includes(selected)
        } catch {
          card.hidden = false
        }
      }
    }
    tab.addEventListener('click', onClick)
    cleanups.push(() => tab.removeEventListener('click', onClick))
  }
}

onMounted(() => {
  measureOverflow()
  const shell = rootRef.value?.closest('.category-tabs-shell')
  if (canCollapse.value) shell?.classList.add('is-collapsed')
  setupInlineFilter()
  window.addEventListener('resize', measureOverflow, { passive: true })
  cleanups.push(() => window.removeEventListener('resize', measureOverflow))
})

onBeforeUnmount(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
})
</script>

<template>
  <span ref="rootRef" class="category-tabs-enhancer">
    <button
      v-if="canCollapse"
      type="button"
      class="category-tabs-toggle"
      :aria-expanded="expanded"
      :aria-label="expanded ? props.collapseLabel : props.expandLabel"
      :title="expanded ? props.collapseLabel : props.expandLabel"
      @click="toggleExpand"
    >
      <span :class="['category-tabs-toggle__icon', { expanded }]" aria-hidden="true">︾</span>
    </button>
  </span>
</template>
