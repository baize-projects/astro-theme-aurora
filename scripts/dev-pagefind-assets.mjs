import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, normalize, resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const pagefindDir = resolve(root, 'dist/pagefind')
const pagefindPrefix = '/pagefind/'

const contentTypes = {
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
}

function ownsPagefindNamespace(url) {
  if (!url) return false
  const pathname = url.split(/[?#]/, 1)[0]
  return pathname === '/pagefind' || pathname.startsWith(pagefindPrefix)
}

export function resolvePagefindFile(url) {
  if (!url?.startsWith(pagefindPrefix)) return null
  try {
    const raw = url.split(/[?#]/, 1)[0].slice(pagefindPrefix.length)
    const decoded = decodeURIComponent(raw)
    if (!decoded || decoded.includes('\\') || decoded.includes('\0')) return null
    if (decoded.split('/').some((segment) => !segment || segment === '.' || segment === '..')) return null
    const target = normalize(resolve(pagefindDir, decoded))
    if (target === pagefindDir || !target.startsWith(`${pagefindDir}${sep}`)) return null
    if (!existsSync(target) || !statSync(target).isFile()) return null
    return {
      body: readFileSync(target),
      contentType: contentTypes[extname(target)] || 'application/octet-stream',
    }
  } catch {
    return null
  }
}

export function createDevPagefindMiddleware() {
  return (request, response, next) => {
    const asset = resolvePagefindFile(request.url)
    if (!asset) {
      if (ownsPagefindNamespace(request.url)) {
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
