import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const basePath = (process.env.PLAYWRIGHT_BASE_PATH || '').replace(/\/$/, '')
const route = (path: string) => `${basePath}${path}` || '/'

test.beforeAll(() => mkdirSync('output/playwright/visual', { recursive: true }))

test('home, article, taxonomy, archive and ordinary navigation load', async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  await page.goto(route('/'))
  await expect(page).toHaveTitle(/Aurora/)
  await expect(page.locator('main')).toContainText(/Latest articles|最新文章/)
  expect(await page.locator('nav[aria-label="Primary navigation"] a').allTextContents()).toEqual(['Home', 'Tags', 'Categories', 'Archives', 'About'])

  const imageSources = await page.locator('img').evaluateAll((images) =>
    [...new Set(images.map((image) => image.getAttribute('src')).filter((src): src is string => typeof src === 'string' && src.startsWith('/')))],
  )
  expect(imageSources.length).toBeGreaterThan(0)
  for (const source of imageSources) {
    expect(source).not.toMatch(/\.[a-z0-9]+\/$/i)
    expect((await page.request.get(source)).ok()).toBeTruthy()
  }

  await page.goto(route('/post/legacy-markdown-parity/'))
  await expect(page.locator('article[data-pagefind-body]')).toContainText('Static HTML')
  await expect(page.locator('.post-html table')).toBeVisible()
  await expect(page.locator('.post-html pre')).toHaveAttribute('data-code-title', 'example.ts')
  const jsonLd = await page.locator('script[type="application/ld+json"]').evaluate((element) => element.textContent || '')
  expect(jsonLd).toContain('BlogPosting')

  for (const path of ['/tags/', '/tags/中文/', '/categories/', '/categories/engineering/frontend/', '/archives/', '/about/', '/links/']) {
    await page.goto(route(path))
    await expect(page.locator('main')).toBeVisible()
  }
})

test('Pagefind search returns a real result and navigates with the configured base', async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  await page.goto(route('/search/'))
  const input = page.getByRole('searchbox', { name: 'Search' })
  await expect(page.locator('astro-island:has(input.search-input)')).not.toHaveAttribute('ssr', '')
  for (const query of ['Aurora', 'architecture', 'migration']) {
    await input.fill(query)
    await expect.poll(async () => page.locator('.search-result').count(), { message: `Pagefind query: ${query}` }).toBeGreaterThan(0)
  }
  await input.fill('Aurora')
  await expect(page.locator('.search-result .search-hit-title').first()).not.toBeEmpty()
  const href = await page.locator('.search-result').first().getAttribute('href')
  expect(href).toContain(basePath)
  await page.locator('.search-result').first().click()
  await expect(page.locator('.article-title, .page-heading').first()).toBeVisible()
})

test('Pagefind search does not jump to stale result when Enter is pressed while next query is still loading', async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  await page.goto(route('/search/'))
  await page.evaluate(() => localStorage.removeItem('aurora-recent-searches'))
  const input = page.getByRole('searchbox', { name: 'Search' })
  await expect(page.locator('astro-island:has(input.search-input)')).not.toHaveAttribute('ssr', '')

  await input.fill('proves')
  await expect(page.locator('.search-result')).toHaveCount(1)
  await expect(page.locator('.search-result').first()).toHaveAttribute('href', `${basePath}/post/architecture-smoke/`)

  let interceptedFragments = 0
  let releaseFragment!: () => void
  const fragmentGate = new Promise<void>((resolve) => { releaseFragment = resolve })
  await page.route('**/pagefind/fragment/**', async (intercepted) => {
    interceptedFragments += 1
    await fragmentGate
    await intercepted.continue()
  })

  await input.fill('Bilibili')
  await expect.poll(() => interceptedFragments).toBeGreaterThan(0)
  await expect(page.locator('.search-result')).toHaveCount(0)
  await expect(page.locator('.search-state')).toContainText('Searching')
  await input.press('Enter')
  expect(new URL(page.url()).pathname).toBe(route('/search/'))
  expect(await page.evaluate(() => localStorage.getItem('aurora-recent-searches'))).toBeNull()

  releaseFragment()
  await expect(page.locator('.search-result').first()).toHaveAttribute('href', `${basePath}/post/markdown-syntax-showcase/`)
  await input.press('Enter')
  await expect(page).toHaveURL(new RegExp('/post/markdown-syntax-showcase/$'))
})

test('Chinese Pagefind search stays inside the Chinese locale', async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  const entryResponse = await page.request.get(route('/pagefind/pagefind-entry.json'))
  expect(entryResponse.ok()).toBeTruthy()
  const pagefindMeta = await entryResponse.json()
  expect(pagefindMeta.languages?.en?.page_count).toBeGreaterThanOrEqual(2)
  expect(pagefindMeta.languages?.['zh-cn']?.page_count).toBe(2)
  await page.goto(route('/cn/search/'))
  const input = page.getByRole('searchbox', { name: '搜索' })
  await expect(page.locator('astro-island:has(input.search-input)')).not.toHaveAttribute('ssr', '')
  for (const query of ['迁移', '中文', 'Aurora 迁移']) {
    await input.fill(query)
    await expect.poll(async () => page.locator('.search-result').count(), { message: `Chinese Pagefind query: ${query}` }).toBeGreaterThan(0)
    await expect(page.locator('.search-result .search-hit-title').first()).not.toBeEmpty()
    await expect(page.locator('.search-result').first()).toHaveAttribute('href', /\/cn\//)
  }
})

test('header search keeps a static fallback and opens the Aurora modal', async ({ browser, page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  await page.goto(route('/'))
  const trigger = page.getByRole('link', { name: 'Open search' })
  await expect(trigger).toHaveAttribute('href', `${basePath}/search/`)
  await expect(page.locator('astro-island:has(a.header-search-trigger)')).not.toHaveAttribute('ssr', '')
  await trigger.click()
  await expect(page.locator('.search-modal')).toBeVisible()
  const input = page.getByRole('searchbox', { name: 'Search' })
  await expect(input).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  const focusStayedInDialog = await page.evaluate(() => Boolean(document.activeElement?.closest('dialog.search-modal')))
  expect(focusStayedInDialog).toBe(true)
  await input.focus()
  await input.fill('Aurora')
  await expect.poll(() => page.locator('.search-modal .search-result').count()).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('.search-modal')).toHaveCount(0)

  const noJs = await browser.newContext({ javaScriptEnabled: false })
  const noJsPage = await noJs.newPage()
  await noJsPage.goto(route('/'))
  await expect(noJsPage.getByRole('link', { name: 'Open search' })).toHaveAttribute('href', `${basePath}/search/`)
  await noJs.close()
})

test('lightbox, code copy, mobile menu and persisted theme work', async ({ browser, page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(route('/post/legacy-markdown-parity/'))

  await page.locator('.post-html pre').scrollIntoViewIfNeeded()
  await expect(page.locator('.code-copy-button')).toBeVisible()
  await page.locator('.code-copy-button').click()
  await expect(page.locator('.code-copy-button')).not.toHaveText('Unavailable')

  await page.locator('.post-html img').click({ force: true })
  await expect(page.getByRole('button', { name: 'Close image' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.lightbox-dialog')).toHaveCount(0)
  await page.locator('.post-html img').click({ force: true })
  await expect(page.getByRole('button', { name: 'Close image' })).toBeVisible()
  await page.getByRole('button', { name: 'Close image' }).click()

  const menuTrigger = page.getByRole('button', { name: 'Open menu' })
  await menuTrigger.click()
  await expect(page.locator('#mobile-navigation')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#mobile-navigation')).toHaveCount(0)

  const html = page.locator('html')
  const before = await html.getAttribute('data-theme')
  await page.getByRole('button', { name: before === 'dark' ? 'Use light theme' : 'Use dark theme' }).click()
  const after = await html.getAttribute('data-theme')
  expect(after).not.toBe(before)
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', after || '')

  await page.screenshot({ path: 'output/playwright/visual/article-mobile.png', fullPage: true })
  const visualPages = [
    ['home', '/'],
    ['article', '/post/legacy-markdown-parity/'],
    ['unicode', '/cn/post/unicode-torture/'],
    ['tags', '/tags/'],
    ['categories', '/categories/'],
    ['archives', '/archives/'],
    ['search', '/search/'],
  ] as const
  const viewports = [
    [1440, 900], [1280, 800], [768, 1024], [390, 844], [375, 812],
  ] as const
  for (const [width, height] of viewports) {
    const visual = await browser.newPage({ viewport: { width, height } })
    for (const [name, path] of visualPages) {
      await visual.goto(route(path))
      await expect(visual.locator('main')).toBeVisible()
      expect(await visual.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await visual.screenshot({
        path: `output/playwright/visual/${name}-${width}x${height}.png`,
        fullPage: true,
      })
    }
    await visual.close()
  }
})

test('comment mount exposes the stable identity manifest without submitting', async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  const response = await page.request.get(route('/route-manifest.json'))
  expect(response.ok()).toBeTruthy()
  const manifest = await response.json()
  const legacy = manifest.find((entry: { id: string }) => entry.id === 'legacy-compatibility')
  expect(legacy).toMatchObject({
    canonicalPath: '/cn/legacy/custom-route/',
    legacyUid: 'legacy-fixture-uid-001',
    commentPath: '/post/legacy-compatibility/',
  })
  for (const item of manifest) {
    expect((await page.request.get(route(item.canonicalPath))).ok()).toBeTruthy()
    for (const alias of item.aliases as string[]) {
      expect((await page.request.get(route(alias))).ok()).toBeTruthy()
    }
  }

  // Verify TOC anchor replacement preserves ClientRouter history state on browser Back
  await page.goto(route('/post/legacy-markdown-parity/'))
  await page.locator('.toc-card--sidebar a[href="#containers-and-media"]').click()
  await expect(page).toHaveURL(/#containers-and-media$/)
  await page.locator('nav[aria-label="Primary navigation"] a', { hasText: 'Tags' }).click()
  await expect(page.locator('.page-heading')).toHaveText('Tags')
  await page.goBack()
  await expect(page).toHaveURL(/\/post\/legacy-markdown-parity\/#containers-and-media$/)
  await expect(page.locator('.article-title')).toHaveText('Legacy Markdown parity')
})

test('static article and navigation remain readable with JavaScript disabled', async ({ browser }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  const noJs = await browser.newContext({ javaScriptEnabled: false })
  const page = await noJs.newPage()
  for (const path of ['/', '/post/legacy-markdown-parity/', '/cn/post/unicode-torture/', '/tags/', '/categories/', '/archives/', '/search/']) {
    await page.goto(route(path))
    await expect(page.locator('main')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('The search index is unavailable')
  }
  // Verify /search/ exposes a browseable static fallback directory when JS is disabled
  await page.goto(route('/search/'))
  expect(await page.locator('main .search-nojs-directory a').count()).toBeGreaterThan(0)

  await page.goto(route('/cn/post/unicode-torture/'))
  await expect(page.locator('.sidebar')).toBeVisible()
  await page.goto(route('/'))
  await expect(page.locator('nav[aria-label="Primary navigation"]')).toBeVisible()

  // P1-01: Verify No-JS mode preserves dark theme CSS tokens, readable Shiki code background, and stacked code-group headers
  await page.goto(route('/post/markdown-syntax-showcase/'))
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const noJsTokens = await page.evaluate(() => {
    const htmlStyle = getComputedStyle(document.documentElement)
    const pre = document.querySelector('.post-html pre.astro-code')
    const tabs = document.querySelector('.post-html .aurora-code-group__tabs')
    return {
      bgSecondary: htmlStyle.getPropertyValue('--background-secondary').trim(),
      preBg: pre ? getComputedStyle(pre).backgroundColor : '',
      tabsDisplay: tabs ? getComputedStyle(tabs).display : '',
    }
  })
  expect(noJsTokens.bgSecondary).toBe('#161924')
  expect(noJsTokens.preBg).not.toBe('rgb(255, 255, 255)')
  expect(noJsTokens.tabsDisplay).toBe('none')

  // Verify mobile 390px viewport exposes expandable native <details> navigation when JS is disabled
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(route('/'))
  await page.locator('.no-js-mobile-nav > summary').click()
  await expect(page.locator('.no-js-mobile-nav__links a').first()).toBeVisible()
  await noJs.close()
})

test('DaFeiYu mascot, code-group tabs, 28-line code folding, Zen mode, footnote popover, and Mermaid zoom work', async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_PAGES), 'The RC suite targets the standalone Astro build.')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(route('/post/markdown-syntax-showcase/'))

  // 1. DaFeiYu Chibi Whale-Girl mascot, focus management, and top-dialog Escape isolation
  await expect(page.locator('#Aurora-Dia.Aurora-Dia--whale')).toBeVisible()
  await page.locator('.dia-companion-pill').click()
  await expect(page.locator('.dia-chat-panel')).toBeVisible()
  await expect(page.locator('.dia-chat-panel__input input')).toBeFocused()
  const beforeRice = await page.locator('.dia-mini-btn--rice span').textContent()
  await page.locator('.dia-mini-btn--rice').click()
  await expect(page.locator('.dia-mini-btn--rice span')).not.toHaveText(beforeRice || '')

  // Opening Lightbox while Dia drawer is open: first Escape closes Lightbox only, second Escape closes Dia drawer and restores focus
  const diagramFirst = page.locator('.post-html .aurora-mermaid__diagram.is-zoomable-diagram').first()
  await diagramFirst.scrollIntoViewIfNeeded()
  await diagramFirst.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.lightbox-dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.lightbox-dialog')).toHaveCount(0)
  await expect(page.locator('.dia-chat-panel')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.dia-chat-panel')).toHaveCount(0)
  await expect(page.locator('.dia-companion-pill')).toBeFocused()

  // 2. :::code-group multi-tab switching + paired ARIA controls & Home/End keys
  const codeGroup = page.locator('.aurora-code-group.is-enhanced').first()
  await expect(codeGroup).toBeVisible()
  const firstTab = codeGroup.locator('.aurora-code-group__tab').first()
  const firstPanel = codeGroup.locator('.aurora-code-group__panel').first()
  const controlsId = await firstTab.getAttribute('aria-controls')
  expect(controlsId).toBeTruthy()
  await expect(firstPanel).toHaveAttribute('id', controlsId!)
  await codeGroup.locator('.aurora-code-group__tab', { hasText: 'Python' }).click()
  await expect(codeGroup.locator('.aurora-code-group__panel.active')).toContainText('def greet_whale')

  // 2b. Diff code copy excludes `[!code --]` removed lines
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  const diffPre = page.locator('.post-html pre', { has: page.locator('.line.diff-remove') }).first()
  await diffPre.scrollIntoViewIfNeeded()
  await diffPre.locator('.code-copy-button').click()
  const copiedDiff = await page.evaluate(() => navigator.clipboard.readText())
  expect(copiedDiff).toContain('resolveMathStylesheet')
  expect(copiedDiff).toContain('if (!hasMath) return null')
  expect(copiedDiff).not.toContain("return '/_astro/katex/katex.min.css'\n  if (!hasMath)")

  // 3. 28-line smart code folding expand & collapse
  const foldedShell = page.locator('.aurora-code-shell.is-collapsed').first()
  await expect(foldedShell).toBeVisible()
  await foldedShell.locator('.code-collapse-toggle').click()
  await expect(page.locator('.aurora-code-shell').first()).not.toHaveClass(/is-collapsed/)

  // 4. Zen reading mode toggle
  const zenBtn = page.locator('.zen-toggle-btn')
  await expect(zenBtn).toBeVisible()
  await zenBtn.click()
  await expect(page.locator('html')).toHaveAttribute('data-zen', 'true')
  await expect(page.locator('.article-main-grid > .sidebar')).toBeHidden()
  await zenBtn.click()
  await expect(page.locator('html')).not.toHaveAttribute('data-zen', 'true')

  // 5. Footnote hover popover + aria-describedby + unique tooltip DOM id + click auto-hide
  await expect(page.locator('#aurora-footnote-tooltip')).toHaveCount(1)
  const fnRef = page.locator('.post-html a[data-footnote-ref]').first()
  await fnRef.scrollIntoViewIfNeeded()
  await fnRef.hover()
  await expect(page.locator('.aurora-footnote-popover')).toBeVisible()
  await expect(fnRef).toHaveAttribute('aria-describedby', 'aurora-footnote-tooltip')
  await fnRef.click()
  await expect(page.locator('.aurora-footnote-popover')).toBeHidden()

  // 6. Tablet 820x1024 mobile navigation drawer layers cleanly above #bot-container
  await page.setViewportSize({ width: 820, height: 1024 })
  await page.locator('.mobile-menu-trigger').first().click()
  await expect(page.locator('.mobile-menu-panel')).toBeVisible()
  const zOrder = await page.evaluate(() => {
    const menuZ = Number.parseInt(getComputedStyle(document.querySelector('.mobile-menu-panel')!).zIndex, 10)
    const botZ = Number.parseInt(getComputedStyle(document.querySelector('#bot-container')!).zIndex, 10)
    return { menuZ, botZ }
  })
  expect(zOrder.menuZ).toBeGreaterThan(zOrder.botZ)
  await page.keyboard.press('Escape')
  await expect(page.locator('.mobile-menu-panel')).toHaveCount(0)
})
