import { isCommentProviderPermitted, resolvePermittedCommentEndpoint } from '../cn-policy.ts'
import type { CdnMode, CommentProvider } from './types.ts'
import { adapterFor, providerDelivery, twikooUsesCloudBase } from './registry.ts'
import { loadLocalTwikoo, loadModule, loadScript, loadStyle } from './dom-loaders.ts'

export async function loadProviderClient(
  provider: Exclude<CommentProvider, 'none' | 'giscus'>,
  options: {
    twikooEnvId?: string
    walineServerUrl?: string
    cdnMode?: CdnMode
    allowedOrigin?: string
  } = {},
): Promise<Record<string, unknown>> {
  const adapter = adapterFor(provider)
  if (adapter.runtimeStatus !== 'ready') {
    throw new Error(`${provider} client is blocked by Aurora's static security policy`)
  }
  const mode = options.cdnMode || 'en'
  if (mode === 'cn') {
    if (!isCommentProviderPermitted(provider, 'cn')) {
      throw new Error(`${provider} external backend is blocked in site_meta.cdn: cn mode`)
    }
    const runtimeOrigin = options.allowedOrigin
      || (typeof globalThis.location?.origin === 'string' ? globalThis.location.origin : undefined)
    if (provider === 'twikoo' && !resolvePermittedCommentEndpoint(options.twikooEnvId || '', 'cn', runtimeOrigin)) {
      throw new Error('Twikoo endpoint must be same-origin in site_meta.cdn: cn mode')
    }
    if (
      provider === 'waline'
      && options.walineServerUrl !== undefined
      && !resolvePermittedCommentEndpoint(options.walineServerUrl, 'cn', runtimeOrigin)
    ) {
      throw new Error('Waline serverURL must be same-origin in site_meta.cdn: cn mode')
    }
  }
  if (providerDelivery(mode) === 'local') {
    if (provider === 'valine') {
      const { default: Valine } = await import('../comment-clients/local/valine.ts')
      return Valine as unknown as Record<string, unknown>
    }
    if (provider === 'waline') {
      const client = await import('../comment-clients/local/waline.ts')
      await loadStyle(client.styleUrl, provider)
      return client as Record<string, unknown>
    }
    if (twikooUsesCloudBase(options.twikooEnvId || '')) {
      const { cloudBaseUrl } = await import('../comment-clients/local/twikoo-cloudbase.ts')
      return loadLocalTwikoo(cloudBaseUrl)
    }
    const { scriptUrl } = await import('../comment-clients/local/twikoo.ts')
    return loadLocalTwikoo(scriptUrl)
  }
  await Promise.all(adapter.styleUrls.map((url) => loadStyle(url, provider)))
  if (adapter.moduleUrl) return loadModule(adapter.moduleUrl)
  const scriptUrl = provider === 'twikoo' && twikooUsesCloudBase(options.twikooEnvId || '')
    ? adapter.cloudBaseScriptUrl : adapter.scriptUrl
  if (scriptUrl) await loadScript(scriptUrl, provider)
  const globals: Partial<Record<CommentProvider, string>> = { valine: 'Valine', twikoo: 'twikoo' }
  const globalName = globals[provider]
  if (!globalName) throw new Error(`${provider} client did not expose a supported public API`)
  const client = (globalThis as typeof globalThis & Record<string, unknown>)[globalName]
  if (!client || (typeof client !== 'object' && typeof client !== 'function')) throw new Error(`${provider} client did not expose its public API`)
  return client as Record<string, unknown>
}
