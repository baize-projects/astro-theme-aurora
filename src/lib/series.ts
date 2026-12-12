import type { CollectionEntry } from 'astro:content'

export interface SeriesGroup {
  name: string
  items: CollectionEntry<'posts'>[]
  currentIndex: number
}

export function collectSeriesPosts(
  publicEntries: CollectionEntry<'posts'>[],
  currentPost: CollectionEntry<'posts'>,
): SeriesGroup | undefined {
  const rawName = currentPost.data.series?.trim()
  if (!rawName) return undefined
  const key = rawName.toLowerCase()
  const items = publicEntries
    .filter((entry) => entry.data.series?.trim().toLowerCase() === key)
    .sort((left, right) => {
      const leftOrder = left.data.seriesOrder ?? Number.POSITIVE_INFINITY
      const rightOrder = right.data.seriesOrder ?? Number.POSITIVE_INFINITY
      if (leftOrder !== rightOrder) return leftOrder - rightOrder
      return left.data.date.getTime() - right.data.date.getTime()
    })
  if (items.length === 0) return undefined
  const currentIndex = Math.max(0, items.findIndex((entry) => entry.id === currentPost.id))
  return {
    name: rawName,
    items,
    currentIndex,
  }
}
