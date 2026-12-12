import { getCollection } from 'astro:content'
import { activeLocales } from '../lib/config'
import { isLocale, isPublicPost } from '../lib/content'
import { assertNoRouteCollisions, routeManifestEntryForLocale } from '../lib/routing'

export const prerender = true

export async function GET() {
  const posts = await getCollection('posts', isPublicPost)
  const manifest = activeLocales().flatMap((locale) => {
    const items = posts.filter((post) => isLocale(post, locale))
    assertNoRouteCollisions(items, locale)
    return items.map((post) => routeManifestEntryForLocale(post, locale))
  })
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
