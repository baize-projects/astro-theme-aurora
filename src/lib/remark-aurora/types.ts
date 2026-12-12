export interface MarkdownNode {
  type?: string
  lang?: string | null
  value?: string
  meta?: string | null
  url?: string
  children?: MarkdownNode[]
  data?: Record<string, unknown>
  properties?: Record<string, unknown>
}

export interface RemarkFile {
  data?: {
    astro?: {
      frontmatter?: Record<string, unknown>
    }
    [key: string]: unknown
  }
}

export interface RemarkOptions {
  base?: string
}

export interface VisitState {
  hasMath: boolean
}

export interface ParsedOpenFence {
  kind: string
  titleNodes: MarkdownNode[]
  titleText: string
  selfClosedSingleLine: boolean
}

export interface ParsedMediaEmbed {
  provider: 'youtube' | 'bilibili' | 'codepen'
  providerLabel: string
  embedSrc: string
  externalHref: string
  title: string
}
