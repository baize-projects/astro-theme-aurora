// Pinned upstream provider adapters (including @waline/client@3.15.2/dist/waline.css)
// are organized into single-responsibility modules and re-exported here.
export type {
  CdnMode,
  CommentAdapter,
  CommentProvider,
} from './comment-adapters/types.ts'
export {
  adapterFor,
  commentAdapters,
  providerDelivery,
  twikooUsesCloudBase,
} from './comment-adapters/registry.ts'
export { loadProviderClient } from './comment-adapters/client-loader.ts'
export {
  isAllowedCnResourceUrl,
  isCommentProviderPermitted,
  resolvePermittedCommentEndpoint,
} from './cn-policy.ts'
