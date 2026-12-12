import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, normalize, resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const katexDistDir = resolve(root, 'node_modules/katex/dist')
const katexPrefix = '/_astro/katex/'

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
}

function ownsKatexNamespace(url) {
  if (!url) return false
  const pathname = url.split(/[?#]/, 1)[0]
  return pathname === '/_astro/katex' || pathname.startsWith(katexPrefix)
}

export function resolveKatexAsset(url) {
  if (!url?.startsWith(katexPrefix)) return null
  try {
    const raw = url.split(/[?#]/, 1)[0].slice(katexPrefix.length)
    const decoded = decodeURIComponent(raw)
    if (!decoded || decoded.includes('\\') || decoded.includes('\0')) return null
    if (decoded.split('/').some((segment) => !segment || segment === '.' || segment === '..')) return null
    const target = normalize(resolve(katexDistDir, decoded))
    if (target === katexDistDir || !target.startsWith(`${katexDistDir}${sep}`)) return null
    if (!existsSync(target) || !statSync(target).isFile()) return null
    return {
      body: readFileSync(target),
      contentType: contentTypes[extname(target)] || 'application/octet-stream',
    }
  } catch {
    return null
  }
}

export function createDevKatexMiddleware() {
  return (request, response, next) => {
    const asset = resolveKatexAsset(request.url)
    if (!asset) {
      if (ownsKatexNamespace(request.url)) {
        response.statusCode = 404
        response.end('Not found')
        return
      }
      return next()
    }
    response.statusCode = 200
    response.setHeader('Content-Type', asset.contentType)
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.end(asset.body)
  }
}
