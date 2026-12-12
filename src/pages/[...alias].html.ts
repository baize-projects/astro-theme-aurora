import { getCollection } from 'astro:content'
import { collectHtmlExtensionAliases, renderHtmlAliasRedirectResponse, type PostCollectionEntry } from '../lib/alias-redirect'
import { isPublicPost } from '../lib/content'
import type { AuroraLocale } from '../lib/i18n'

export const prerender = true

export async function getStaticPaths() {
  const allPosts = await getCollection('posts', isPublicPost)
  return collectHtmlExtensionAliases(allPosts, '.html')
}

export function GET({
  props,
  site,
}: {
  props: { post: PostCollectionEntry; locale: AuroraLocale }
  site?: URL
}) {
  return renderHtmlAliasRedirectResponse(props.post, props.locale, site)
}
