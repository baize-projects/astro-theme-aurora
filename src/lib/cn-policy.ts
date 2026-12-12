export type CdnDeliveryMode = 'en' | 'cn'
export type RuntimeCommentProvider = 'giscus' | 'valine' | 'twikoo' | 'waline' | 'none'

export function parseHttpOrigin(rawOrigin?: string | URL): string | undefined {
  if (!rawOrigin) return undefined
  try {
    const parsed = rawOrigin instanceof URL ? rawOrigin : new URL(String(rawOrigin).trim())
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.username || parsed.password) {
      return undefined
    }
    return parsed.origin
  } catch {
    return undefined
  }
}

/**
 * Validates whether an auto-loaded resource URL (image, srcset candidate, poster,
 * SVG <image>/<feImage>/<use>, or recent-comment avatar) satisfies CN same-origin rules.
 */
export function isAllowedCnResourceUrl(rawUrl: string, siteOrigin?: string | URL): boolean {
  const cleaned = rawUrl.replace(/[\u0000-\u0020\u007f]+/g, '')
  if (!cleaned) return false
  if (cleaned.startsWith('//') || cleaned.startsWith('/\\') || cleaned.includes('\\')) return false

  const expectedOrigin = parseHttpOrigin(siteOrigin)
  if (/^[a-z][a-z\d+.-]*:/i.test(cleaned)) {
    if (!expectedOrigin || !/^https?:\/\//i.test(cleaned)) return false
    try {
      const parsed = new URL(cleaned)
      return parsed.origin === expectedOrigin && !parsed.username && !parsed.password
    } catch {
      return false
    }
  }

  if (cleaned.includes(':')) return false
  const probeOrigin = expectedOrigin || 'https://aurora.local'
  try {
    const resolved = new URL(cleaned, probeOrigin)
    return resolved.origin === probeOrigin && !resolved.username && !resolved.password
  } catch {
    return false
  }
}

export function isCommentProviderPermitted(
  provider: RuntimeCommentProvider,
  cdnMode: CdnDeliveryMode = 'en',
): boolean {
  if (provider === 'none') return false
  if (cdnMode !== 'cn') return true
  return provider === 'twikoo' || provider === 'waline'
}

/**
 * Validates and resolves a self-hosted Twikoo or Waline backend endpoint.
 * In `cn` mode, CloudBase IDs and third-party origins are rejected; site-relative
 * paths (`/api/twikoo`) are resolved against `allowedOrigin` so clients receive a
 * valid same-origin HTTP(S) URL.
 */
export function resolvePermittedCommentEndpoint(
  rawEndpoint: string,
  cdnMode: CdnDeliveryMode = 'en',
  allowedOrigin?: string | URL,
): string | undefined {
  const trimmed = rawEndpoint.trim()
  if (!trimmed) return undefined
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return undefined
  if (cdnMode !== 'cn') return trimmed

  if (trimmed.startsWith('//') || trimmed.startsWith('/\\') || trimmed.includes('\\')) return undefined
  const expectedOrigin = parseHttpOrigin(allowedOrigin)
  if (!expectedOrigin) return undefined

  if (trimmed.startsWith('/')) {
    try {
      const resolved = new URL(trimmed, expectedOrigin)
      if (resolved.origin !== expectedOrigin || resolved.username || resolved.password) return undefined
      return resolved.toString()
    } catch {
      return undefined
    }
  }

  if (!/^https?:\/\//i.test(trimmed)) return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.origin !== expectedOrigin || parsed.username || parsed.password) return undefined
    return trimmed
  } catch {
    return undefined
  }
}
