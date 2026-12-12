import type { CommentProvider } from './types.ts'

const astroEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {}

function normalizedBasePrefix(): string {
  const raw = astroEnv.BASE_URL || '/'
  return raw.endsWith('/') ? raw : `${raw}/`
}

export function localTwikooClient(client: Record<string, unknown>): Record<string, unknown> {
  const prismCdn = `${normalizedBasePrefix()}_astro/prismjs/1.28.0`
  return {
    ...client,
    init: (options: Record<string, unknown>) => (client.init as (value: Record<string, unknown>) => Promise<void>)({ ...options, prismCdn }),
  }
}

const scriptLoads = new Map<string, Promise<void>>()
const styleLoads = new Map<string, Promise<void>>()
const moduleLoads = new Map<string, Promise<Record<string, unknown>>>()
const localTwikooLoads = new Map<string, Promise<Record<string, unknown>>>()
let localTwikooQueue: Promise<unknown> = Promise.resolve()
let loadedRemoteTwikooUrl: string | undefined

export function loadScript(url: string, provider: CommentProvider, force = false): Promise<void> {
  const target = globalThis as typeof globalThis & Record<string, unknown>
  const globals: Partial<Record<CommentProvider, string>> = { valine: 'Valine', twikoo: 'twikoo' }
  const globalName = globals[provider]
  const mustReloadTwikoo = provider === 'twikoo' && loadedRemoteTwikooUrl !== undefined && loadedRemoteTwikooUrl !== url
  if (!force && !mustReloadTwikoo && globalName && target[globalName]) return Promise.resolve()
  const existing = scriptLoads.get(url)
  if (existing) return existing

  const request = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = url
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.dataset.auroraCommentProvider = provider
    const timeout = window.setTimeout(() => finish(new Error(`Timed out loading ${provider} client`)), 15000)
    const finish = (error?: Error) => {
      window.clearTimeout(timeout)
      script.onload = null
      script.onerror = null
      if (error) {
        script.remove()
        reject(error)
      } else {
        if (!force && provider === 'twikoo') loadedRemoteTwikooUrl = url
        resolve()
      }
    }
    script.onload = () => finish()
    script.onerror = () => finish(new Error(`Unable to load ${provider} client`))
    document.head.append(script)
  }).catch((error) => {
    scriptLoads.delete(url)
    throw error
  })
  scriptLoads.set(url, request)
  return request
}

export function loadLocalTwikoo(url: string): Promise<Record<string, unknown>> {
  const existing = localTwikooLoads.get(url)
  if (existing) return existing
  // Both official UMD distributions assign window.twikoo. Capture each API
  // before the other distribution can replace that global.
  const request = localTwikooQueue.catch(() => {}).then(async () => {
    await loadScript(url, 'twikoo', true)
    const client = (globalThis as typeof globalThis & Record<string, unknown>).twikoo
    if (!client || typeof client !== 'object') throw new Error('Twikoo client did not expose its public API')
    return localTwikooClient(client as Record<string, unknown>)
  })
  localTwikooQueue = request
  localTwikooLoads.set(url, request)
  request.catch(() => localTwikooLoads.delete(url))
  return request
}

export function loadStyle(url: string, provider: CommentProvider): Promise<void> {
  const absUrl = new URL(url, window.location.href).href
  const connectedLink = [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].find(
    (node) => node.isConnected && node.href === absUrl,
  )
  if (connectedLink?.dataset.auroraLoaded === 'true') return Promise.resolve()

  const existing = styleLoads.get(absUrl)
  if (existing) return existing

  const request = new Promise<void>((resolve, reject) => {
    const element = connectedLink || document.createElement('link')
    element.rel = 'stylesheet'
    element.href = absUrl
    element.referrerPolicy = 'no-referrer'
    element.dataset.auroraCommentStyle = provider
    const timeout = window.setTimeout(() => finish(new Error(`Timed out loading ${provider} styles`)), 15000)
    const finish = (error?: Error) => {
      window.clearTimeout(timeout)
      element.onload = null
      element.onerror = null
      styleLoads.delete(absUrl)
      if (error) {
        if (!connectedLink) element.remove()
        reject(error)
      } else {
        element.dataset.auroraLoaded = 'true'
        resolve()
      }
    }
    element.onload = () => finish()
    element.onerror = () => finish(new Error(`Unable to load ${provider} styles`))
    if (!connectedLink) document.head.append(element)
  })
  styleLoads.set(absUrl, request)
  return request
}

export function loadModule(url: string): Promise<Record<string, unknown>> {
  const existing = moduleLoads.get(url)
  if (existing) return existing
  const request = import(/* @vite-ignore */ url) as Promise<Record<string, unknown>>
  moduleLoads.set(url, request)
  request.catch(() => moduleLoads.delete(url))
  return request
}
