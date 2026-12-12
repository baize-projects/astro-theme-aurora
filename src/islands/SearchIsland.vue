<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AuroraLocale, AuroraMessages } from '../lib/i18n'
import { queryPagefind, type SearchResultItem } from '../lib/search-client'
import {
  clearStoredRecentSearches,
  createBodyScrollLock,
  prependRecentSearch,
  readRecentSearches,
  removeRecentSearchTerm,
  stepSearchSelection,
  trapDialogTabFocus,
} from '../lib/search-helpers'
import SearchPanelBody from './SearchPanelBody.vue'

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
const triggerRef = ref<HTMLAnchorElement>()
const dialogRef = ref<HTMLDialogElement>()
const panelRef = ref<InstanceType<typeof SearchPanelBody>>()
const query = ref('')
const results = ref<SearchResultItem[]>([])
const selectedIndex = ref(-1)
const recentSearches = ref<string[]>([])
const loading = ref(false)
const error = ref('')
const scrollLock = createBodyScrollLock()
let searchId = 0
let openerElement: HTMLElement | null = null

function loadRecentSearches() { recentSearches.value = readRecentSearches() }
function saveRecentSearch(term: string) { if (term.trim()) recentSearches.value = prependRecentSearch(recentSearches.value, term) }
function removeRecentSearch(term: string) { recentSearches.value = removeRecentSearchTerm(recentSearches.value, term) }
function clearRecentSearches() { recentSearches.value = []; clearStoredRecentSearches() }

async function openSearch() {
  openerElement = document.activeElement instanceof HTMLElement ? document.activeElement : (triggerRef.value ?? null)
  loadRecentSearches()
  open.value = true
  scrollLock.lock()
  await nextTick()
  if (props.overlay && dialogRef.value && !dialogRef.value.open) dialogRef.value.showModal()
  panelRef.value?.focusInput()
}

function restoreOpenerFocus() {
  const target = openerElement && openerElement.isConnected ? openerElement : triggerRef.value
  openerElement = null
  target?.focus()
}

function closeSearch(restoreFocus = true) {
  if (!props.overlay) return
  if (dialogRef.value?.open) dialogRef.value.close()
  open.value = false
  scrollLock.unlock()
  if (restoreFocus) void nextTick(() => restoreOpenerFocus())
}

function onDialogClose(event: Event) {
  if (event.target !== dialogRef.value) return
  open.value = false
  scrollLock.unlock()
  void nextTick(() => restoreOpenerFocus())
}

function onDialogBackdropClick(event: MouseEvent) {
  if (event.target === dialogRef.value) closeSearch(true)
}

function onDialogKeydown(event: KeyboardEvent) {
  trapDialogTabFocus(event, dialogRef.value)
}

function clearSearch() {
  searchId += 1
  query.value = ''
  results.value = []
  selectedIndex.value = -1
  error.value = ''
  loading.value = false
  panelRef.value?.focusInput()
}

async function applyRecentSearch(term: string) {
  query.value = term
  await nextTick()
  panelRef.value?.focusInput()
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
    selectedIndex.value = stepSearchSelection(selectedIndex.value, results.value.length, 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    selectedIndex.value = stepSearchSelection(selectedIndex.value, results.value.length, -1)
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
    if (pageInput) { pageInput.focus(); return }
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
  scrollLock.unlock()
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
    <SearchPanelBody
      ref="panelRef"
      v-model:query="query"
      overlay
      :input-id="inputId"
      :messages="props.messages"
      :results="results"
      :selected-index="selectedIndex"
      :recent-searches="recentSearches"
      :loading="loading"
      :error="error"
      @search="search"
      @input-keydown="onInputKeydown"
      @clear-search="clearSearch"
      @close="closeSearch(true)"
      @clear-recent="clearRecentSearches"
      @apply-recent="applyRecentSearch"
      @remove-recent="removeRecentSearch"
      @select-index="selectedIndex = $event"
      @result-click="onResultClick"
    />
  </dialog>

  <div v-else-if="!props.overlay">
    <SearchPanelBody
      ref="panelRef"
      v-model:query="query"
      :overlay="false"
      :input-id="inputId"
      :messages="props.messages"
      :results="results"
      :selected-index="selectedIndex"
      :recent-searches="recentSearches"
      :loading="loading"
      :error="error"
      @search="search"
      @input-keydown="onInputKeydown"
      @clear-search="clearSearch"
      @clear-recent="clearRecentSearches"
      @apply-recent="applyRecentSearch"
      @remove-recent="removeRecentSearch"
      @select-index="selectedIndex = $event"
      @result-click="onResultClick"
    />
  </div>
</template>
