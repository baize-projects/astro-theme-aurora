import type { AuroraLocale } from './i18n.ts'

export interface PagefindFragment {
  url: string
  title?: string
  excerpt: string
  meta?: {
    title?: string
    image?: string
  }
}

export interface SearchResultItem {
  url: string
  title: string
  excerpt: string
}

interface PagefindResult {
  score: number
  data: () => Promise<PagefindFragment>
}

interface PagefindSearchResponse {
  results: PagefindResult[]
}

export interface PagefindModule {
  mergeIndex: (path: string, options: { language: string; baseUrl: string }) => Promise<void>
  search: (value: string) => Promise<PagefindSearchResponse>
}

const moduleCache = new Map<string, Promise<PagefindModule>>()

export function pagefindBasePath(base: string): string {
  return `${base.replace(/\/$/, '')}/pagefind/` || '/pagefind/'
}

export function loadPagefindIndex(base: string, locale: AuroraLocale): Promise<PagefindModule> {
  const cacheKey = `${base}::${locale}`
  const existing = moduleCache.get(cacheKey)
  if (existing) return existing

  const loading = (async () => {
    const basePath = pagefindBasePath(base)
    const entryUrl = new URL(`${basePath}pagefind-entry.json`, window.location.origin)
    const entryResponse = await fetch(entryUrl)
    if (!entryResponse.ok) throw new Error(`Pagefind metadata request failed: ${entryResponse.status}`)
    const entry = await entryResponse.json() as { languages?: Record<string, { page_count?: number }> }
    const languageInfo = entry.languages || {}
    const languages = Object.keys(languageInfo)
    if (languages.length === 0) throw new Error('Pagefind did not publish any language indexes.')

    const pagefindUrl = new URL(`${basePath}pagefind.js`, window.location.origin).href
    const index = await import(/* @vite-ignore */ pagefindUrl) as PagefindModule
    const wanted = locale.toLowerCase()
    const selected = languages.find((language) => language === wanted)
      || languages.find((language) => language.split('-')[0] === wanted.split('-')[0])
    if (!selected) throw new Error(`Pagefind index is missing locale ${locale}.`)
    // pagefind.js selects the index from <html lang>. Do not merge the other
    // locale: search results must remain inside the current language section.
    return index
  })()

  moduleCache.set(cacheKey, loading)
  loading.catch(() => moduleCache.delete(cacheKey))
  return loading
}

export async function queryPagefind(base: string, locale: AuroraLocale, term: string, limit = 10): Promise<SearchResultItem[]> {
  const index = await loadPagefindIndex(base, locale)
  const response = await index.search(term)
  const matches = [...response.results]
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
  const fragments = await Promise.all(matches.map((result) => result.data()))
  return fragments.map((fragment) => ({
    url: fragment.url,
    title: fragment.meta?.title || fragment.title || fragment.url,
    excerpt: fragment.excerpt,
  }))
}
