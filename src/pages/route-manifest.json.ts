import { getCollection } from 'astro:content'
import { nonDefaultLocales } from '../lib/config'
import { isLocale, isPublicPost } from '../lib/content'
import { assertNoRouteCollisions, routeManifestEntry, routeManifestEntryForLocale } from '../lib/routing'

export const prerender = true
export async function GET() {
  const posts = await getCollection('posts', isPublicPost)
  const english = posts.filter((post) => isLocale(post, 'en'))
  assertNoRouteCollisions(english, 'en')
  const localizedEntries = nonDefaultLocales().flatMap((locale) => {
    const items = posts.filter((post) => isLocale(post, locale))
    assertNoRouteCollisions(items, locale)
    return items.map((post) => routeManifestEntryForLocale(post, locale))
  })
  return new Response(JSON.stringify([
    ...english.map(routeManifestEntry),
    ...localizedEntries,
  ], null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}
