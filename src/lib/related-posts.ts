import type { CollectionEntry } from 'astro:content'

export function recommendRelatedPosts(
  publicEntries: CollectionEntry<'posts'>[],
  currentPost: CollectionEntry<'posts'>,
  limit = 3,
): CollectionEntry<'posts'>[] {
  if (limit <= 0) return []
  const currentTags = new Set(currentPost.data.tags.map((tag) => tag.toLowerCase()))
  const currentCategories = new Set(currentPost.data.categories.map((cat) => cat.toLowerCase()))
  const currentSeries = currentPost.data.series?.trim().toLowerCase()

  const scored = publicEntries
    .filter((candidate) => candidate.id !== currentPost.id)
    .map((candidate) => {
      let score = 0
      if (currentSeries && candidate.data.series?.trim().toLowerCase() === currentSeries) score += 4
      for (const tag of candidate.data.tags) {
        if (currentTags.has(tag.toLowerCase())) score += 3
      }
      for (const category of candidate.data.categories) {
        if (currentCategories.has(category.toLowerCase())) score += 2
      }
      return { candidate, score }
    })
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score
      return right.candidate.data.date.getTime() - left.candidate.data.date.getTime()
    })

  return scored.slice(0, limit).map((item) => item.candidate)
}
