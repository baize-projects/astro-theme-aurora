<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { AuroraMessages } from '../lib/i18n'
import type { SearchResultItem } from '../lib/search-client'

interface Props {
  overlay: boolean
  inputId: string
  messages: AuroraMessages
  results: SearchResultItem[]
  selectedIndex: number
  recentSearches: string[]
  loading: boolean
  error: string
}

const props = defineProps<Props>()
const query = defineModel<string>('query', { required: true })

const emit = defineEmits<{
  (e: 'search'): void
  (e: 'input-keydown', event: KeyboardEvent): void
  (e: 'clear-search'): void
  (e: 'close'): void
  (e: 'clear-recent'): void
  (e: 'apply-recent', term: string): void
  (e: 'remove-recent', term: string): void
  (e: 'select-index', index: number): void
  (e: 'result-click'): void
}>()

const searchInput = ref<HTMLInputElement>()
const resultsRef = ref<HTMLElement>()

watch(
  () => props.selectedIndex,
  async (idx) => {
    if (idx < 0) return
    await nextTick()
    const items = resultsRef.value?.querySelectorAll<HTMLElement>('.search-result')
    items?.[idx]?.scrollIntoView?.({ block: 'nearest' })
  },
)

function focusInput() {
  searchInput.value?.focus()
}

function onContainerClick(event: MouseEvent) {
  if (props.overlay) event.stopPropagation()
}

defineExpose({ focusInput })
</script>

<template>
  <div class="search-island search-container" @click="onContainerClick">
    <form class="search-form" @submit.prevent>
      <label class="sr-only" :for="props.inputId">{{ props.messages.search }}</label>
      <input
        :id="props.inputId"
        ref="searchInput"
        v-model="query"
        class="search-input search-box"
        type="search"
        autocomplete="off"
        :placeholder="props.messages.searchPlaceholder"
        :aria-label="props.messages.search"
        @input="emit('search')"
        @keydown="emit('input-keydown', $event)"
      />
      <button v-if="query" class="search-btn" type="button" :aria-label="props.messages.clearSearch" @click="emit('clear-search')">
        <span aria-hidden="true">{{ props.overlay ? '⌫' : '×' }}</span>
      </button>
      <button class="search-btn" type="submit" :aria-label="props.messages.search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg>
      </button>
      <button v-if="props.overlay" class="search-btn search-close-btn" type="button" :aria-label="props.messages.close" :title="props.messages.close" @click="emit('close')">
        <span aria-hidden="true">×</span>
      </button>
    </form>

    <div v-if="!query && !props.loading && props.recentSearches.length > 0" class="search-recent">
      <div class="search-recent__header">
        <span>{{ props.messages.recentSearches }}</span>
        <button type="button" class="search-recent__clear" @click="emit('clear-recent')">{{ props.messages.clearHistory }}</button>
      </div>
      <div class="search-recent__chips">
        <span v-for="term in props.recentSearches" :key="term" class="search-recent__chip">
          <button type="button" class="search-recent__apply" @click="emit('apply-recent', term)">{{ term }}</button>
          <button type="button" class="search-recent__remove" :aria-label="`${props.messages.clearHistory} ${term}`" @click="emit('remove-recent', term)">×</button>
        </span>
      </div>
    </div>
    <p v-else-if="!query && !props.loading" class="search-startscreen">{{ props.messages.searchStart }}</p>
    <p v-if="props.loading" class="search-state">{{ props.messages.searching }}</p>
    <p v-else-if="props.error" class="search-state">{{ props.error }}</p>

    <div ref="resultsRef" class="search-results" aria-live="polite">
      <a
        v-for="(result, index) in props.results"
        :key="result.url"
        :class="['search-result', { 'is-selected': index === props.selectedIndex }]"
        :href="result.url"
        @mouseenter="emit('select-index', index)"
        @click="emit('result-click')"
      >
        <div class="search-hit-container">
          <span class="search-hit-icon">›</span>
          <span class="search-hit-content-wrapper">
            <strong class="search-hit-title">{{ result.title }}</strong>
            <span class="search-hit-path" v-html="result.excerpt"></span>
          </span>
          <span class="search-hit-action">→</span>
        </div>
      </a>
      <p v-if="query && !props.loading && !props.error && props.results.length === 0" class="search-state">{{ props.messages.noResults }}</p>
    </div>

    <footer class="search-footer">
      <span>{{ props.messages.pagefindIndex }}</span>
      <span class="search-footer__hints">
        <kbd class="search-kbd" aria-hidden="true">⌘K</kbd>
        <kbd class="search-kbd" aria-hidden="true">↑↓</kbd>
        <kbd v-if="props.overlay" class="search-kbd" aria-hidden="true">ESC</kbd>
        <span>{{ props.messages.typeToSearch }}</span>
      </span>
    </footer>
  </div>
</template>
