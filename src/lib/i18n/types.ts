export type AuroraLocale = 'en' | 'zh-CN' | 'zh-TW'

export interface AuroraMessages {
  home: string; latestArticles: string; viewArchive: string; all: string
  featured: string; pinned: string; tags: string; categories: string; archives: string
  about: string; links: string; moments: string; search: string; comments: string; skipToContent: string
  builtWith: string; newer: string; older: string; articles: string; article: string
  previous: string; next: string; previousArticle: string; nextArticle: string
  readMore: string; published: string; updated: string; author: string; authors: string; theme: string
  language: string; menu: string; close: string; openSearch: string; searchPlaceholder: string
  searchStart: string; searching: string; searchUnavailable: string; noResults: string
  clearSearch: string; pagefindIndex: string; typeToSearch: string; copy: string; copied: string
  contents: string; timeline: string; taxonomy: string; tag: string; category: string
  defaultCategory: string; noRecentComments: string; noFriendLinks: string; linksDescription: string
  friends: string; connectCreators: string; noJsFallback: string; useLightTheme: string
  useDarkTheme: string; openMenu: string; closeMenu: string; switchTo: string
  docs: string; github: string; primaryNavigation: string
  closeImage: string; unavailable: string; brandDescription: string; rightsReserved: string; originalVisualSystem: string
  tableOfContents: string; minutes: string; words: string; notFoundTitle: string; notFoundMessage: string
  featuredArticles: string; editorSelection: string; recommended: string
  poweredBy: string; themedBy: string; pageViews: string; uniqueVisitors: string; siteRunningFor: string
  day: string; demoStats: string; projects: string; resources: string; linksIntro: string; aboutIntro: string
  homeAction: string; searchAction: string; noCommentsConfigured: string
  commentLoading: string; commentSetupMissing: string; commentLoadError: string; commentsRequireJavaScript: string
  recentCommentsLoadError: string; recentCommentsLoading: string
  filing: string; policeFiling: string
  backToTop: string; readingProgress: string; recentSearches: string; clearHistory: string
  randomVisit: string; applyLink: string; expandCategories: string; collapseCategories: string
  zoomIn: string; zoomOut: string; previousImage: string; nextImage: string
  views: string; subNavigation: string; breadcrumb: string
  series: string; seriesProgress: string; relatedArticles: string; outdatedNotice: string
  shareArticle: string; copyLink: string; linkCopied: string; copyMarkdown: string; markdownCopied: string
  aiSummary: string; aiPromptCopied: string; qrCode: string; scanToRead: string; systemShare: string
  sponsor: string; sponsorDefaultMessage: string
  contributionHeatmap: string; activeDays: string; less: string; more: string
  momentsIntro: string; noMoments: string; loadEmbed: string; openExternalEmbed: string
  expandCode: string; collapseCode: string
  zenMode: string; exitZenMode: string
  copyHeadingLink: string; headingLinkCopied: string
  zoomDiagram: string
}
