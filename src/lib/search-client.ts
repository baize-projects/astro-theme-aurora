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
  options?: (opts: { basePath?: string; baseUrl?: string; language?: string }) => Promise<void>
  init?: () => Promise<void>
  destroy?: () => Promise<void>
  mergeIndex: (path: string, options: { language: string; baseUrl: string }) => Promise<void>
  search: (value: string, options?: { language?: string }) => Promise<PagefindSearchResponse>
}

const moduleCache = new Map<string, Promise<PagefindModule>>()

export function pagefindBasePath(base: string): string {
  return `${base.replace(/\/$/, '')}/pagefind/` || '/pagefind/'
}

function matchPagefindLanguage(available: string[], locale: AuroraLocale): string | undefined {
  const wanted = locale.toLowerCase()
  const exact = available.find((lang) => lang.toLowerCase() === wanted)
  if (exact) return exact
  // Never cross-match zh-cn and zh-tw; only allow generic 'zh' fallback for zh-CN, or non-Chinese primary subtags.
  if (wanted === 'zh-cn') {
    return available.find((lang) => lang.toLowerCase() === 'zh')
  }
  if (wanted.startsWith('zh-')) {
    return undefined
  }
  const primary = wanted.split('-')[0]
  return available.find((lang) => lang.toLowerCase().split('-')[0] === primary)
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

    const selected = matchPagefindLanguage(languages, locale)
    if (!selected) throw new Error(`Pagefind index is missing locale ${locale}.`)

    // Import with a per-language query key so each locale gets an isolated Pagefind singleton instance
    // even across soft client-side navigations without page reload.
    const pagefindUrl = new URL(`${basePath}pagefind.js`, window.location.origin)
    pagefindUrl.searchParams.set('lang', selected)
    const index = await import(/* @vite-ignore */ pagefindUrl.href) as PagefindModule
    if (typeof index.options === 'function') {
      await index.options({ basePath, language: selected })
    }
    if (typeof index.init === 'function') {
      await index.init()
    }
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
