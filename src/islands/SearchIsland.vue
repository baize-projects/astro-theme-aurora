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

const RECENT_STORAGE_KEY = 'aurora-recent-searches'
const MAX_RECENT = 6

const props = withDefaults(defineProps<Props>(), { overlay: false, searchHref: '/search/', locale: 'en' })
const inputId = props.overlay ? 'aurora-header-search-input' : 'aurora-page-search-input'
const open = ref(!props.overlay)
const triggerRef = ref<HTMLAnchorElement>()
const dialogRef = ref<HTMLDialogElement>()
const searchInput = ref<HTMLInputElement>()
const query = ref('')
const results = ref<SearchResultItem[]>([])
const selectedIndex = ref(-1)
const recentSearches = ref<string[]>([])
const loading = ref(false)
const error = ref('')
let searchId = 0
let previousBodyOverflow = ''
let bodyLocked = false
let openerElement: HTMLElement | null = null

function loadRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      recentSearches.value = parsed.filter((item): item is string => typeof item === 'string' && Boolean(item.trim())).slice(0, MAX_RECENT)
    }
  } catch { /* storage restricted */ }
}

function saveRecentSearch(term: string) {
  const cleaned = term.trim()
  if (!cleaned) return
  const next = [cleaned, ...recentSearches.value.filter((item) => item !== cleaned)].slice(0, MAX_RECENT)
  recentSearches.value = next
  try { localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next)) } catch { /* storage restricted */ }
}

function removeRecentSearch(term: string) {
  const next = recentSearches.value.filter((item) => item !== term)
  recentSearches.value = next
  try { localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next)) } catch { /* storage restricted */ }
}

function clearRecentSearches() {
  recentSearches.value = []
  try { localStorage.removeItem(RECENT_STORAGE_KEY) } catch { /* storage restricted */ }
}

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
  openerElement = document.activeElement instanceof HTMLElement ? document.activeElement : (triggerRef.value ?? null)
  loadRecentSearches()
  open.value = true
  lockBody()
  await nextTick()
  if (props.overlay && dialogRef.value && !dialogRef.value.open) {
    dialogRef.value.showModal()
  }
  searchInput.value?.focus()
}

function restoreOpenerFocus() {
  const target = openerElement && openerElement.isConnected ? openerElement : triggerRef.value
  openerElement = null
  target?.focus()
}

function closeSearch(restoreFocus = true) {
  if (!props.overlay) return
  if (dialogRef.value?.open) {
    dialogRef.value.close()
  }
  open.value = false
  unlockBody()
  if (restoreFocus) {
    void nextTick(() => restoreOpenerFocus())
  }
}

function onDialogClose(event: Event) {
  if (event.target !== dialogRef.value) return
  open.value = false
  unlockBody()
  void nextTick(() => restoreOpenerFocus())
}

function onDialogBackdropClick(event: MouseEvent) {
  if (event.target === dialogRef.value) {
    closeSearch(true)
  }
}

function onDialogKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !dialogRef.value) return
  const focusables = [...dialogRef.value.querySelectorAll<HTMLElement>(
    'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
  )].filter((el) => el.offsetParent !== null)
  if (focusables.length === 0) return
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (event.shiftKey && (document.activeElement === first || !dialogRef.value.contains(document.activeElement))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function clearSearch() {
  searchId += 1
  query.value = ''
  results.value = []
  selectedIndex.value = -1
  error.value = ''
  loading.value = false
  searchInput.value?.focus()
}

async function applyRecentSearch(term: string) {
  query.value = term
  await nextTick()
  searchInput.value?.focus()
  await search()
}

function onResultClick() {
  saveRecentSearch(query.value)
  closeSearch(false)
}

function onInputKeydown(event: KeyboardEvent) {
  if (results.value.length === 0) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    selectedIndex.value = (selectedIndex.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    selectedIndex.value = (selectedIndex.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter' && selectedIndex.value >= 0 && results.value[selectedIndex.value]) {
    event.preventDefault()
    const target = results.value[selectedIndex.value]
    saveRecentSearch(query.value)
    closeSearch(false)
    window.location.href = target.url
  }
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.overlay && open.value) {
    event.preventDefault()
    closeSearch(true)
    return
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    if (!props.overlay) return
    event.preventDefault()
    const pageInput = document.getElementById('aurora-page-search-input') as HTMLInputElement | null
    if (pageInput) {
      pageInput.focus()
      return
    }
    if (open.value) closeSearch(true)
    else void openSearch()
  }
}

onMounted(() => {
  loadRecentSearches()
  if (props.overlay) document.addEventListener('keydown', onGlobalKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onGlobalKeydown)
  if (dialogRef.value?.open) dialogRef.value.close()
  unlockBody()
})

async function search() {
  const value = query.value.trim()
  const currentSearchId = ++searchId
  if (!value) {
    results.value = []
    selectedIndex.value = -1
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
    selectedIndex.value = nextResults.length > 0 ? 0 : -1
  } catch {
    if (currentSearchId !== searchId) return
    error.value = props.messages.searchUnavailable
    results.value = []
    selectedIndex.value = -1
  } finally {
    if (currentSearchId === searchId) loading.value = false
  }
}
</script>

<template>
  <a
    v-if="props.overlay"
    ref="triggerRef"
    data-dia="search"
    class="header-control header-search-trigger"
    :href="props.searchHref"
    :aria-label="props.messages.openSearch"
    @click.prevent="openSearch"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg>
  </a>

  <dialog
    v-if="props.overlay && open"
    ref="dialogRef"
    class="search-modal"
    :aria-label="props.messages.search"
    @close="onDialogClose"
    @click="onDialogBackdropClick"
    @keydown="onDialogKeydown"
  >
    <div class="search-island search-container" @click.stop>
      <form class="search-form" @submit.prevent>
        <label class="sr-only" :for="inputId">{{ props.messages.search }}</label>
        <input
          :id="inputId"
          ref="searchInput"
          v-model="query"
          class="search-input search-box"
          type="search"
          autocomplete="off"
          :placeholder="props.messages.searchPlaceholder"
          :aria-label="props.messages.search"
          @input="search"
          @keydown="onInputKeydown"
        />
        <button v-if="query" class="search-btn" type="button" :aria-label="props.messages.clearSearch" @click="clearSearch"><span aria-hidden="true">⌫</span></button>
        <button class="search-btn" type="submit" :aria-label="props.messages.search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg></button>
        <button class="search-btn search-close-btn" type="button" :aria-label="props.messages.close" :title="props.messages.close" @click="closeSearch(true)"><span aria-hidden="true">×</span></button>
      </form>
      <div v-if="!query && !loading && recentSearches.length > 0" class="search-recent">
        <div class="search-recent__header">
          <span>{{ props.messages.recentSearches }}</span>
          <button type="button" class="search-recent__clear" @click="clearRecentSearches">{{ props.messages.clearHistory }}</button>
        </div>
        <div class="search-recent__chips">
          <span v-for="term in recentSearches" :key="term" class="search-recent__chip">
            <button type="button" class="search-recent__apply" @click="applyRecentSearch(term)">{{ term }}</button>
            <button type="button" class="search-recent__remove" :aria-label="`${props.messages.clearHistory} ${term}`" @click="removeRecentSearch(term)">×</button>
          </span>
        </div>
      </div>
      <p v-else-if="!query && !loading" class="search-startscreen">{{ props.messages.searchStart }}</p>
      <p v-if="loading" class="search-state">{{ props.messages.searching }}</p><p v-else-if="error" class="search-state">{{ error }}</p>
      <div class="search-results" aria-live="polite">
        <a
          v-for="(result, index) in results"
          :key="result.url"
          :class="['search-result', { 'is-selected': index === selectedIndex }]"
          :href="result.url"
          @mouseenter="selectedIndex = index"
          @click="onResultClick"
        >
          <div class="search-hit-container"><span class="search-hit-icon">›</span><span class="search-hit-content-wrapper"><strong class="search-hit-title">{{ result.title }}</strong><span class="search-hit-path" v-html="result.excerpt"></span></span><span class="search-hit-action">→</span></div>
        </a>
        <p v-if="query && !loading && !error && results.length === 0" class="search-state">{{ props.messages.noResults }}</p>
      </div>
      <footer class="search-footer">
        <span>{{ props.messages.pagefindIndex }}</span>
        <span class="search-footer__hints">
          <kbd class="search-kbd" aria-hidden="true">⌘K</kbd>
          <kbd class="search-kbd" aria-hidden="true">↑↓</kbd>
          <kbd class="search-kbd" aria-hidden="true">ESC</kbd>
          <span>{{ props.messages.typeToSearch }}</span>
        </span>
      </footer>
    </div>
  </dialog>

  <div v-else-if="!props.overlay">
    <div class="search-island search-container">
      <form class="search-form" @submit.prevent>
        <label class="sr-only" :for="inputId">{{ props.messages.search }}</label>
        <input
          :id="inputId"
          ref="searchInput"
          v-model="query"
          class="search-input search-box"
          type="search"
          autocomplete="off"
          :placeholder="props.messages.searchPlaceholder"
          :aria-label="props.messages.search"
          @input="search"
          @keydown="onInputKeydown"
        />
        <button v-if="query" class="search-btn" type="button" :aria-label="props.messages.clearSearch" @click="clearSearch"><span aria-hidden="true">×</span></button>
        <button class="search-btn" type="submit" :aria-label="props.messages.search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg></button>
      </form>
      <div v-if="!query && !loading && recentSearches.length > 0" class="search-recent">
        <div class="search-recent__header">
          <span>{{ props.messages.recentSearches }}</span>
          <button type="button" class="search-recent__clear" @click="clearRecentSearches">{{ props.messages.clearHistory }}</button>
        </div>
        <div class="search-recent__chips">
          <span v-for="term in recentSearches" :key="term" class="search-recent__chip">
            <button type="button" class="search-recent__apply" @click="applyRecentSearch(term)">{{ term }}</button>
            <button type="button" class="search-recent__remove" :aria-label="`${props.messages.clearHistory} ${term}`" @click="removeRecentSearch(term)">×</button>
          </span>
        </div>
      </div>
      <p v-else-if="!query && !loading" class="search-startscreen">{{ props.messages.searchStart }}</p>
      <p v-if="loading" class="search-state">{{ props.messages.searching }}</p><p v-else-if="error" class="search-state">{{ error }}</p>
      <div class="search-results" aria-live="polite">
        <a
          v-for="(result, index) in results"
          :key="result.url"
          :class="['search-result', { 'is-selected': index === selectedIndex }]"
          :href="result.url"
          @mouseenter="selectedIndex = index"
          @click="onResultClick"
        >
          <div class="search-hit-container"><span class="search-hit-icon">›</span><span class="search-hit-content-wrapper"><strong class="search-hit-title">{{ result.title }}</strong><span class="search-hit-path" v-html="result.excerpt"></span></span><span class="search-hit-action">→</span></div>
        </a>
        <p v-if="query && !loading && !error && results.length === 0" class="search-state">{{ props.messages.noResults }}</p>
      </div>
      <footer class="search-footer">
        <span>{{ props.messages.pagefindIndex }}</span>
        <span class="search-footer__hints">
          <kbd class="search-kbd" aria-hidden="true">⌘K</kbd>
          <kbd class="search-kbd" aria-hidden="true">↑↓</kbd>
          <span>{{ props.messages.typeToSearch }}</span>
        </span>
      </footer>
    </div>
  </div>
</template>
