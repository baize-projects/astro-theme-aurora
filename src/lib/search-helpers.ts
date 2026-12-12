export const RECENT_STORAGE_KEY = 'aurora-recent-searches'
export const MAX_RECENT_SEARCHES = 6

export function normalizeRecentSearches(rawItems: unknown, maxItems = MAX_RECENT_SEARCHES): string[] {
  if (!Array.isArray(rawItems)) return []
  return rawItems
    .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    .slice(0, maxItems)
}

export function readRecentSearches(maxItems = MAX_RECENT_SEARCHES): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY)
    if (!raw) return []
    return normalizeRecentSearches(JSON.parse(raw), maxItems)
  } catch {
    return []
  }
}

export function prependRecentSearch(
  current: readonly string[],
  term: string,
  maxItems = MAX_RECENT_SEARCHES,
): string[] {
  const cleaned = term.trim()
  if (!cleaned) return [...current]
  const next = [cleaned, ...current.filter((item) => item !== cleaned)].slice(0, maxItems)
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage restrictions.
  }
  return next
}

export function removeRecentSearchTerm(current: readonly string[], term: string): string[] {
  const next = current.filter((item) => item !== term)
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage restrictions.
  }
  return next
}

export function clearStoredRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_STORAGE_KEY)
  } catch {
    // Ignore storage restrictions.
  }
}

export function stepSearchSelection(currentIndex: number, total: number, delta: 1 | -1): number {
  if (total <= 0) return -1
  if (currentIndex < 0) return delta > 0 ? 0 : total - 1
  return (currentIndex + delta + total) % total
}

export interface SearchReactiveState<T> {
  query: { value: string }
  results: { value: T[] }
  selectedIndex: { value: number }
  loading: { value: boolean }
  error: { value: string }
}

export interface SearchControllerOptions<T> {
  state: SearchReactiveState<T>
  runQuery: (term: string) => Promise<T[]>
  getUnavailableMessage: () => string
  onNavigate?: (target: T, term: string) => void
}

export interface SearchKeyEventLike {
  key: string
  isComposing?: boolean
  preventDefault: () => void
}

export function createSearchController<T>(options: SearchControllerOptions<T>) {
  const { state, runQuery, getUnavailableMessage, onNavigate } = options
  let searchId = 0
  let resolvedTerm = ''

  async function search(): Promise<void> {
    const value = state.query.value.trim()
    const currentSearchId = ++searchId
    resolvedTerm = ''
    if (!value) {
      state.results.value = []
      state.selectedIndex.value = -1
      state.error.value = ''
      state.loading.value = false
      return
    }
    state.loading.value = true
    state.results.value = []
    state.selectedIndex.value = -1
    state.error.value = ''
    try {
      const nextResults = await runQuery(value)
      if (currentSearchId !== searchId) return
      resolvedTerm = value
      state.results.value = nextResults
      state.selectedIndex.value = nextResults.length > 0 ? 0 : -1
    } catch {
      if (currentSearchId !== searchId) return
      resolvedTerm = ''
      state.error.value = getUnavailableMessage()
      state.results.value = []
      state.selectedIndex.value = -1
    } finally {
      if (currentSearchId === searchId) state.loading.value = false
    }
  }

  function clear(): void {
    searchId += 1
    resolvedTerm = ''
    state.query.value = ''
    state.results.value = []
    state.selectedIndex.value = -1
    state.error.value = ''
    state.loading.value = false
  }

  function handleKeydown(event: SearchKeyEventLike): boolean {
    if (
      event.isComposing
      || state.loading.value
      || state.results.value.length === 0
      || state.query.value.trim() !== resolvedTerm
    ) {
      return false
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      state.selectedIndex.value = stepSearchSelection(state.selectedIndex.value, state.results.value.length, 1)
      return true
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      state.selectedIndex.value = stepSearchSelection(state.selectedIndex.value, state.results.value.length, -1)
      return true
    }
    if (event.key === 'Enter' && state.selectedIndex.value >= 0 && state.results.value[state.selectedIndex.value]) {
      event.preventDefault()
      const target = state.results.value[state.selectedIndex.value]
      onNavigate?.(target, resolvedTerm)
      return true
    }
    return false
  }

  return { search, clear, handleKeydown }
}

export function trapDialogTabFocus(event: KeyboardEvent, dialog: HTMLDialogElement | undefined): void {
  if (event.key !== 'Tab' || !dialog) return
  const focusables = [...dialog.querySelectorAll<HTMLElement>(
    'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
  )].filter((el) => el.offsetParent !== null)
  if (focusables.length === 0) return
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

export interface BodyScrollLock {
  lock: () => void
  unlock: () => void
}

export function createBodyScrollLock(): BodyScrollLock {
  let previousBodyOverflow = ''
  let bodyLocked = false
  return {
    lock() {
      if (bodyLocked) return
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      bodyLocked = true
    },
    unlock() {
      if (!bodyLocked) return
      document.body.style.overflow = previousBodyOverflow
      bodyLocked = false
    },
  }
}
