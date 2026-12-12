import type { CdnMode, CommentAdapter, CommentProvider } from './types.ts'

/** Exact upstream client versions are centralized here and never user-overridable. */
export const commentAdapters: Readonly<Record<CommentProvider, CommentAdapter>> = Object.freeze({
  giscus: Object.freeze({
    provider: 'giscus', version: '3.1.1', styleUrls: Object.freeze([]),
    identityMode: 'pathname', supportsRecentComments: false, supportsCommentCount: false, runtimeStatus: 'ready',
  }),
  valine: Object.freeze({
    provider: 'valine', version: '1.5.3',
    scriptUrl: 'https://unpkg.com/valine@1.5.3/dist/Valine.min.js',
    styleUrls: Object.freeze([]),
    identityMode: 'pathname', supportsRecentComments: false, supportsCommentCount: false, runtimeStatus: 'ready',
  }),
  twikoo: Object.freeze({
    provider: 'twikoo', version: '2.0.8',
    scriptUrl: 'https://cdn.jsdelivr.net/npm/twikoo@2.0.8/dist/twikoo.min.js',
    cloudBaseScriptUrl: 'https://cdn.jsdelivr.net/npm/twikoo@2.0.8/dist/twikoo.all.min.js',
    styleUrls: Object.freeze([]),
    identityMode: 'pathname', supportsRecentComments: true, supportsCommentCount: false, runtimeStatus: 'ready',
  }),
  waline: Object.freeze({
    provider: 'waline', version: '3.15.2',
    moduleUrl: 'https://unpkg.com/@waline/client@3.15.2/dist/waline.js',
    styleUrls: Object.freeze(['https://unpkg.com/@waline/client@3.15.2/dist/waline.css']),
    identityMode: 'pathname', supportsRecentComments: true, supportsCommentCount: false, runtimeStatus: 'ready',
  }),
  none: Object.freeze({
    provider: 'none',
    styleUrls: Object.freeze([]),
    identityMode: 'uid',
    supportsRecentComments: false,
    supportsCommentCount: false,
    runtimeStatus: 'disabled',
  }),
})

export function adapterFor(provider: CommentProvider): CommentAdapter { return commentAdapters[provider] }

/** CloudBase requires Twikoo's bundled SDK client; self-hosted HTTP endpoints do not. */
export function twikooUsesCloudBase(envId: string): boolean {
  return Boolean(envId) && !/^https?:\/\//i.test(envId)
}

/** One policy for article comments and sidebar recent comments. */
export function providerDelivery(mode: CdnMode): 'remote' | 'local' {
  return mode === 'cn' ? 'local' : 'remote'
}
