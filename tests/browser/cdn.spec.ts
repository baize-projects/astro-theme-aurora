import { expect, test } from '@playwright/test'

const base = (process.env.PLAYWRIGHT_BASE_PATH || '').replace(/\/$/, '')
const forbidden = /(?:unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|img\.t\.sinajs\.cn|owo\.imaegoo\.com|cdn\.jsdmirror\.com)/i

function externalRequests(requests: readonly string[], pageUrl: string): string[] {
  const allowedOrigin = new URL(pageUrl).origin
  return requests.filter((raw) => {
    if (!/^https?:/i.test(raw)) return false
    return new URL(raw).origin !== allowedOrigin
  })
}

test('CN provider static clients are same-origin, lazy, and filter remote recent-comment avatars', async ({ page }) => {
  const requests: string[] = []
  const missingLocalAssets: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  page.on('response', (response) => {
    if (response.status() === 404 && new URL(response.url()).pathname.startsWith(`${base}/_astro/`)) missingLocalAssets.push(response.url())
  })
  await page.route('**/_preflight/twikoo**', (route) => {
    const request = route.request()
    const recentTwikoo = request.postDataJSON()?.event === 'GET_RECENT_COMMENTS'
    const rows = recentTwikoo
      ? [
          { id: 'tw-cn-ext', nick: 'Twikoo CN Reader', commentText: 'Local recent comment', url: '/post/preflight/', avatar: 'https://example.org/remote-twikoo-avatar.png' },
          { id: 'tw-cn-local', nick: 'Twikoo Same Origin', commentText: 'Local avatar comment', url: '/post/preflight/', avatar: `${base}/favicon.svg` },
        ]
      : []
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ code: 0, data: rows, comments: rows }) })
  })
  await page.route('**/_preflight/waline**', (route) => {
    const recentWaline = route.request().url().includes('type=recent')
    const rows = recentWaline
      ? [{ id: 'wa-cn', nick: 'Waline CN Reader', comment: 'Local recent comment', url: '/post/preflight/', avatar: 'https://example.org/remote-waline-avatar.png' }]
      : []
    const body = recentWaline ? rows : { errno: 0, data: { data: [], count: 0, totalPages: 0 } }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
  })

  await page.goto(`${base}/`)
  expect(requests.filter((url) => /(?:valine|twikoo|waline)/i.test(url))).toEqual([])
  expect(externalRequests(requests, page.url())).toEqual([])

  await page.goto(`${base}/preflight/comments/`)
  await expect.poll(() => requests.some((url) => /\/_astro\/vendor\/twikoo\/2\.0\.8\/twikoo\.min\.js/.test(url))).toBe(true)
  await expect.poll(() => requests.some((url) => /\/waline\.[^/]+\.js/.test(url))).toBe(true)
  await expect.poll(() => requests.some((url) => /\/waline\.[^/]+\.css/.test(url))).toBe(true)

  const twikooRecent = page.locator('section[aria-label="Twikoo recent comments"]')
  const walineRecent = page.locator('section[aria-label="Waline recent comments"]')
  await expect(twikooRecent).toContainText('Twikoo CN Reader')
  await expect(twikooRecent).toContainText('Twikoo Same Origin')
  await expect(walineRecent).toContainText('Waline CN Reader')
  // Remote avatars must be stripped in CN mode while same-origin avatars remain intact.
  await expect(twikooRecent.locator('img')).toHaveCount(1)
  await expect(twikooRecent.locator('img').first()).toHaveAttribute('src', `${base}/favicon.svg`)
  await expect(walineRecent.locator('img')).toHaveCount(0)
  await expect(page.locator('[data-provider-test="waline"] .wl-reaction')).toHaveCount(0)

  const runtimeAssets = requests.filter((url) => /(?:twikoo|waline)[^/]*\.(?:js|css)(?:\?|$)/i.test(url))
  expect(runtimeAssets.length).toBeGreaterThan(0)
  expect(externalRequests(requests, page.url())).toEqual([])
  expect(requests.filter((url) => forbidden.test(url))).toEqual([])
  expect(missingLocalAssets).toEqual([])
})

test('CN blocks third-party comment providers, CloudBase, and cross-origin comment endpoints with zero external requests', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))

  await page.goto(`${base}/preflight/cn-blocked/`)
  for (const blocked of ['giscus', 'valine', 'twikoo-cloudbase', 'twikoo-external', 'waline-external']) {
    await expect(page.locator(`[data-provider-test="${blocked}"]`)).toContainText('Comments could not be loaded')
  }
  await expect(page.locator('giscus-widget, iframe')).toHaveCount(0)
  await expect(page.locator('section[aria-label="Blocked Twikoo recent comments"]')).toContainText('Recent comments are temporarily unavailable')
  await expect(page.locator('section[aria-label="Blocked Waline recent comments"]')).toContainText('Recent comments are temporarily unavailable')
  expect(externalRequests(requests, page.url())).toEqual([])
  expect(requests.filter((url) => /(?:giscus\.app|leancloud\.cn|tcloudbasegateway\.com|twikoo\.example|waline\.example)/i.test(url))).toEqual([])
})

test('CN Markdown strips ordinary third-party auto-loaded media and disables external embed iframes', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))

  await page.goto(`${base}/preflight/cn-markdown/`)
  const probe = page.locator('[data-cn-markdown-probe="true"]')
  await expect(probe.locator('img[alt="External probe"]')).not.toHaveAttribute('src')
  await expect(probe.locator('[data-probe="raw-ext-img"]')).not.toHaveAttribute('src')
  await expect(probe.locator('[data-probe="raw-ext-img"]')).not.toHaveAttribute('srcset')
  await expect(probe.locator('[data-probe="mixed-srcset-img"]')).toHaveAttribute('srcset', `${base}/favicon.svg 2x`)
  await expect(probe.locator('[data-probe="ext-video"]')).not.toHaveAttribute('poster')
  await expect(probe.locator('[data-probe="ext-svg"] image')).not.toHaveAttribute('href')
  await expect(probe.locator('img[alt="Local favicon"]')).toHaveAttribute('src', `${base}/favicon.svg`)
  await expect(probe.locator('a', { hasText: 'External Reference Link' })).toHaveAttribute('href', 'https://example.org/documentation')
  await expect(probe.locator('.aurora-embed__play')).toHaveCount(0)
  await expect(probe.locator('.aurora-embed iframe')).toHaveCount(0)
  await expect(probe.locator('.aurora-embed__fallback a')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  expect(externalRequests(requests, page.url())).toEqual([])

  requests.length = 0
  await page.goto(`${base}/post/markdown-syntax-showcase/`)
  await expect(page.locator('.aurora-embed')).toHaveCount(3)
  await expect(page.locator('.aurora-embed__play, .rich-embed-island, .aurora-embed iframe')).toHaveCount(0)
  await expect(page.locator('.aurora-embed__fallback a').first()).toBeVisible()
  expect(externalRequests(requests, page.url())).toEqual([])

  for (const routePath of ['/', '/post/architecture-smoke/', '/links/', '/moments/', '/about/']) {
    requests.length = 0
    await page.goto(`${base}${routePath}`)
    const pageOrigin = new URL(page.url()).origin
    const autoAssetUrls = await page.evaluate(() => {
      const urls: string[] = []
      for (const img of document.querySelectorAll('img')) {
        const src = img.getAttribute('src')
        if (src) urls.push(src)
      }
      for (const meta of document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"], link[rel="icon"]')) {
        const val = meta.getAttribute('content') || meta.getAttribute('href')
        if (val) urls.push(val)
      }
      return urls
    })
    for (const rawUrl of autoAssetUrls) {
      if (/^https?:/i.test(rawUrl)) {
        const parsedOrigin = new URL(rawUrl).origin
        expect([pageOrigin, 'https://example.com']).toContain(parsedOrigin)
      }
    }
    expect(externalRequests(requests, page.url()), routePath).toEqual([])
  }
})

for (const plugin of ['none', 'showLanguage', 'copyButton']) test(`CN Twikoo delayed Prism ${plugin} resources use the configured base`, async ({ page }) => {
  const responses = new Map<string, { status: number; contentType: string; body: string }>()
  const requests: string[] = []
  const pageErrors: string[] = []
  const component = `${base}/_astro/prismjs/1.28.0/components/prism-python.min.js`
  const theme = `${base}/_astro/prismjs/1.28.0/themes/prism-okaidia.min.css`
  page.on('request', (request) => requests.push(request.url()))
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('response', async (response) => {
    const pathname = new URL(response.url()).pathname
    if (pathname === component || pathname === theme) {
      responses.set(pathname, {
        status: response.status(),
        contentType: response.headers()['content-type'] || '',
        body: await response.text(),
      })
    }
  })
  await page.route('**/_preflight/twikoo**', (route) => {
    const event = route.request().postDataJSON()?.event
    const payload = event === 'GET_CONFIG'
      ? { code: 0, config: { HIGHLIGHT: 'true', HIGHLIGHT_THEME: 'okaidia', HIGHLIGHT_PLUGIN: plugin } }
      : event === 'COMMENT_GET'
        ? { code: 0, data: [{ _id: 'python-comment', nick: 'Tester', mailMd5: '098f6bcd4621d373cade4e832627b4f6', comment: '<pre><code class="language-python">print(123)</code></pre>', created: Date.now(), replies: [], likes: [], dislikes: [], url: '/post/preflight/' }], count: 1, more: false }
        : { code: 0, data: [] }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(payload) })
  })
  await page.goto(`${base}/preflight/twikoo-highlight/`)
  await expect(page.locator('[data-provider-test="twikoo"] code.language-python')).toContainText('print(123)')
  await expect(page.locator('[data-provider-test="twikoo"] code.language-python .token')).not.toHaveCount(0)
  await expect.poll(() => responses.has(component)).toBe(true)
  await expect.poll(() => responses.has(theme)).toBe(true)
  expect(responses.get(component)?.status).toBe(200)
  expect(responses.get(component)?.contentType).toMatch(/(?:javascript)/)
  expect(responses.get(theme)?.status).toBe(200)
  expect(responses.get(theme)?.contentType).toContain('text/css')
  expect(responses.get(theme)?.body).toMatch(/\.token|\.language-python/)
  expect([component, theme].every((path) => requests.includes(new URL(path, page.url()).href))).toBe(true)
  expect(requests.filter((url) => /prismjs/i.test(url)).every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
  expect(requests.filter((url) => /\/_astro\/(?:valine|waline)[^/]*\.(?:js|css)$/.test(url))).toEqual([])
  expect(externalRequests(requests, page.url())).toEqual([])
  expect(requests.filter((url) => forbidden.test(url))).toEqual([])
  expect(pageErrors).toEqual([])
})

test('CN Twikoo does not load optional assets when emotion and Cap are disabled', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.route('**/_preflight/twikoo**', (route) => {
    const event = route.request().postDataJSON()?.event
    const payload = event === 'GET_CONFIG'
      ? { code: 0, config: { SHOW_EMOTION: 'false', CAPTCHA_PROVIDER: '', CAP_BUILTIN: false, HIGHLIGHT: 'false' } }
      : event === 'COMMENT_GET'
        ? { code: 0, data: [], count: 0, more: false }
        : { code: 0, data: [] }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(payload) })
  })
  await page.goto(`${base}/preflight/twikoo-interactions/`)
  await expect(page.locator('[data-provider-test="twikoo"] textarea')).toBeVisible()
  expect(requests.filter((url) => /(?:owo\.json|cap\.min\.js|prism-python)/.test(url))).toEqual([])
  expect(externalRequests(requests, page.url())).toEqual([])
  expect(requests.filter((url) => forbidden.test(url))).toEqual([])
})

test('CN Twikoo keeps OwO and Cap local without bypassing CAPTCHA or leaking external avatar requests', async ({ page }) => {
  const requests: string[] = []
  const events: string[] = []
  const errors: string[] = []
  const assetStatuses = new Map<string, number>()
  page.on('request', (request) => requests.push(request.url()))
  page.on('response', (response) => assetStatuses.set(new URL(response.url()).pathname, response.status()))
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/_preflight/twikoo**', (route) => {
    const event = route.request().postDataJSON()?.event
    events.push(event || '')
    const payload = event === 'GET_CONFIG'
      ? { code: 0, config: { SHOW_EMOTION: 'true', CAPTCHA_PROVIDER: 'Cap', CAP_BUILTIN: true } }
      : event === 'COMMENT_GET'
        ? { code: 0, data: [], count: 0, more: false }
        : { code: 0, data: [] }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(payload) })
  })
  await page.goto(`${base}/preflight/twikoo-interactions/`)
  const prefix = `${base}/_astro/vendor/twikoo/2.0.8/`
  await expect.poll(() => requests.some((url) => new URL(url).pathname === `${prefix}owo.json`)).toBe(true)
  await expect.poll(() => requests.some((url) => new URL(url).pathname === `${prefix}cap.min.js`)).toBe(true)
  await expect.poll(() => assetStatuses.get(`${prefix}cap_wasm_bg.wasm`)).toBe(200)
  await expect.poll(() => page.evaluate(() => Boolean(customElements.get('cap-widget')))).toBe(true)
  await expect(page.locator('.OwO-logo')).toBeVisible()
  await page.locator('.OwO-logo').click()
  await expect(page.locator('.OwO-body')).toBeVisible()
  await expect(page.locator('.OwO-item')).not.toHaveCount(0)
  await page.locator('[data-provider-test="twikoo"] input').nth(0).fill('Tester')
  await page.locator('[data-provider-test="twikoo"] input').nth(1).fill('tester@example.com')
  await page.locator('[data-provider-test="twikoo"] textarea').fill('Cap must verify this comment')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('出现未知错误')).toBeVisible()
  expect(events).not.toContain('COMMENT_SUBMIT')
  const local = requests.filter((url) => /\/(?:owo\.json|cap\.min\.js|cap_wasm_bg\.wasm)$/.test(url))
  expect(local.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
  expect(externalRequests(requests, page.url())).toEqual([])
  expect(requests.filter((url) => forbidden.test(url))).toEqual([])
  expect(errors).toEqual([])
})

test('CN comment providers load only permitted same-origin clients', async ({ page }) => {
  await page.route('**/_preflight/twikoo**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"code":0,"data":[],"config":{}}' }))
  await page.route('**/_preflight/waline**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"errno":0,"data":{"data":[],"count":0,"totalPages":0}}' }))

  const permittedCases = [
    ['twikoo-interactions', /\/vendor\/twikoo\/2\.0\.8\/twikoo\.min\.js$/, /(?:\/valine\.[^/]+\.js$|\/waline\.[^/]+\.js$)/],
    ['provider-waline', /\/waline\.[^/]+\.js$/, /(?:\/valine\.[^/]+\.js$|\/vendor\/twikoo\/)/],
    ['provider-none', null, /(?:\/valine\.[^/]+\.js$|\/waline\.[^/]+\.js$|\/vendor\/twikoo\/)/],
  ] as const

  for (const [suite, selected, excluded] of permittedCases) {
    const requests: string[] = []
    const listener = (request: import('@playwright/test').Request) => requests.push(request.url())
    page.on('request', listener)
    await page.goto(`${base}/preflight/${suite}/`)
    if (selected) await expect.poll(() => requests.some((url) => selected.test(url))).toBe(true)
    else await expect(page.getByText('No provider')).toBeVisible()
    expect(requests.filter((url) => excluded.test(url)), suite).toEqual([])
    expect(externalRequests(requests, page.url()), suite).toEqual([])
    page.off('request', listener)
  }

  for (const blockedSuite of ['provider-valine', 'provider-giscus', 'cloudbase'] as const) {
    const requests: string[] = []
    const listener = (request: import('@playwright/test').Request) => requests.push(request.url())
    page.on('request', listener)
    await page.goto(`${base}/preflight/${blockedSuite}/`)
    await expect(page.locator('.comment-status')).toContainText('Comments could not be loaded')
    expect(requests.filter((url) => /(?:\/valine\.[^/]+\.js$|\/vendor\/twikoo\/|giscus\.app|leancloud\.cn|tcloudbasegateway\.com)/.test(url)), blockedSuite).toEqual([])
    expect(externalRequests(requests, page.url()), blockedSuite).toEqual([])
    page.off('request', listener)
  }
})
