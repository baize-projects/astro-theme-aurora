<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AuroraLocale, AuroraMessages } from '../lib/i18n'
import { queryPagefind, type SearchResultItem } from '../lib/search-client'
import {
  clearStoredRecentSearches,
  createBodyScrollLock,
  createSearchController,
  prependRecentSearch,
  readRecentSearches,
  removeRecentSearchTerm,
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
let openerElement: HTMLElement | null = null

function loadRecentSearches() { recentSearches.value = readRecentSearches() }
function saveRecentSearch(term: string) { if (term.trim()) recentSearches.value = prependRecentSearch(recentSearches.value, term) }
function removeRecentSearch(term: string) { recentSearches.value = removeRecentSearchTerm(recentSearches.value, term) }
function clearRecentSearches() { recentSearches.value = []; clearStoredRecentSearches() }

const searchController = createSearchController<SearchResultItem>({
  state: { query, results, selectedIndex, loading, error },
  runQuery: (value) => queryPagefind(props.base, props.locale, value, 10),
  getUnavailableMessage: () => props.messages.searchUnavailable,
  onNavigate: (target, term) => {
    saveRecentSearch(term)
    closeSearch(false)
    window.location.href = target.url
  },
})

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
  searchController.clear()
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
  searchController.handleKeydown(event)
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
  await searchController.search()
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
