import { getCollection, type CollectionEntry } from 'astro:content'
import { activeLocales } from '../../lib/config'
import { isLocale, isPublicPost } from '../../lib/content'
import type { AuroraLocale } from '../../lib/i18n'
import { ogCardSlugForPost, renderOgCardSvg } from '../../lib/og-card'

export const prerender = true

export async function getStaticPaths() {
  const posts = await getCollection('posts', isPublicPost)
  return activeLocales().flatMap((locale) =>
    posts
      .filter((post) => isLocale(post, locale))
      .map((post) => ({
        params: { slug: ogCardSlugForPost(post, locale) },
        props: { post, locale },
      })),
  )
}

export function GET({ props }: { props: { post: CollectionEntry<'posts'>; locale: AuroraLocale } }) {
  const svg = renderOgCardSvg(props.post, props.locale)
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
    },
  })
}
