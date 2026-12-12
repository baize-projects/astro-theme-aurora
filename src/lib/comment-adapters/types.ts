import type { AuroraCommentProvider } from '../config-schema.ts'

export type CdnMode = 'en' | 'cn'

export type CommentProvider = AuroraCommentProvider

export interface CommentAdapter {
  provider: CommentProvider
  version?: string
  scriptUrl?: string
  cloudBaseScriptUrl?: string
  moduleUrl?: string
  styleUrls: readonly string[]
  identityMode: 'uid' | 'pathname'
  supportsRecentComments: boolean
  supportsCommentCount: boolean
  runtimeStatus: 'ready' | 'disabled'
}
