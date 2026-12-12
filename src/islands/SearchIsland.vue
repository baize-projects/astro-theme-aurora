<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AuroraMessages, AuroraLocale } from '../lib/i18n'
import { queryPagefind, type SearchResultItem } from '../lib/search-client'

interface Props {
  base: string
  overlay?: boolean
  searchHref?: string
  locale?: AuroraLocale
  messages: AuroraMessages
}

const props = withDefaults(defineProps<Props>(), { overlay: false, searchHref: '/search/', locale: 'en' })
const inputId = props.overlay ? 'aurora-header-search-input' : 'aurora-page-search-input'
const open = ref(!props.overlay)
const searchInput = ref<HTMLInputElement>()
const query = ref('')
const results = ref<SearchResultItem[]>([])
const loading = ref(false)
const error = ref('')
let searchId = 0
let previousBodyOverflow = ''
let bodyLocked = false

function lockBody() {
  if (bodyLocked) return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  bodyLocked = true
}

function unlockBody() {
  if (!bodyLocked) return
  document.body.style.overflow = previousBodyOverflow
  bodyLocked = false
}

async function openSearch() {
  open.value = true
  lockBody()
  await nextTick()
  searchInput.value?.focus()
}

function closeSearch() {
  if (props.overlay) {
    open.value = false
    unlockBody()
  }
}

function clearSearch() {
  searchId += 1
  query.value = ''
  results.value = []
  error.value = ''
  loading.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeSearch()
}

onMounted(() => {
  if (props.overlay) document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  unlockBody()
})

async function search() {
  const value = query.value.trim()
  const currentSearchId = ++searchId
  if (!value) {
    results.value = []
    error.value = ''
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    const nextResults = await queryPagefind(props.base, props.locale, value, 10)
    if (currentSearchId !== searchId) return
    results.value = nextResults
  } catch {
    if (currentSearchId !== searchId) return
    error.value = props.messages.searchUnavailable
    results.value = []
  } finally {
    if (currentSearchId === searchId) loading.value = false
  }
}
</script>

<template>
  <a v-if="props.overlay" data-dia="search" class="header-control header-search-trigger" :href="props.searchHref" :aria-label="props.messages.openSearch" @click.prevent="openSearch">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg>
  </a>
  <div v-if="!props.overlay || open" :class="{ 'search-modal': props.overlay }" :aria-hidden="props.overlay && !open" :role="props.overlay ? 'dialog' : undefined" :aria-modal="props.overlay ? 'true' : undefined" :aria-label="props.messages.search" @click.self="closeSearch">
    <div class="search-island search-container" @click.stop>
      <form class="search-form" @submit.prevent>
        <label class="sr-only" :for="inputId">{{ props.messages.search }}</label>
        <input :id="inputId" ref="searchInput" v-model="query" class="search-input search-box" type="search" autocomplete="off" :placeholder="props.messages.searchPlaceholder" :aria-label="props.messages.search" @input="search" />
        <button v-if="query" class="search-btn" type="button" :aria-label="props.messages.clearSearch" @click="clearSearch"><span aria-hidden="true">×</span></button>
        <button class="search-btn" type="submit" :aria-label="props.messages.search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg></button>
      </form>
      <p v-if="!query && !loading" class="search-startscreen">{{ props.messages.searchStart }}</p>
      <p v-if="loading" class="search-state">{{ props.messages.searching }}</p><p v-else-if="error" class="search-state">{{ error }}</p>
      <div class="search-results" aria-live="polite">
        <a v-for="result in results" :key="result.url" class="search-result" :href="result.url">
          <div class="search-hit-container"><span class="search-hit-icon">›</span><span class="search-hit-content-wrapper"><strong class="search-hit-title">{{ result.title }}</strong><span class="search-hit-path" v-html="result.excerpt"></span></span><span class="search-hit-action">→</span></div>
        </a>
        <p v-if="query && !loading && !error && results.length === 0" class="search-state">{{ props.messages.noResults }}</p>
      </div>
      <footer class="search-footer"><span>{{ props.messages.pagefindIndex }}</span><span>{{ props.messages.typeToSearch }}</span></footer>
    </div>
  </div>
</template>
