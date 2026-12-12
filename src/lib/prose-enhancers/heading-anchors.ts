import { writeClipboard } from './clipboard.ts'

export interface HeadingAnchorOptions {
  copyHeadingLink?: string
  headingLinkCopied?: string
}

export function setupHeadingAnchors(options: HeadingAnchorOptions, root: ParentNode = document): () => void {
  const cleanups: (() => void)[] = []
  const copyLabel = options.copyHeadingLink || 'Copy section link'
  const copiedLabel = options.headingLinkCopied || 'Section link copied'

  for (const heading of root.querySelectorAll<HTMLElement>('.post-html :is(h2, h3, h4)[id]:not(.sr-only)')) {
    if (heading.querySelector('.heading-anchor-btn')) continue
    const id = heading.id
    if (!id) continue
    const anchor = document.createElement('a')
    anchor.href = `#${encodeURIComponent(id)}`
    anchor.className = 'heading-anchor-btn'
    anchor.setAttribute('aria-label', copyLabel)
    anchor.title = copyLabel
    anchor.textContent = '#'

    const onClick = async (event: MouseEvent) => {
      event.preventDefault()
      const hash = `#${encodeURIComponent(id)}`
      const targetUrl = new URL(hash, window.location.href).toString()
      await writeClipboard(targetUrl)
      window.history.replaceState(window.history.state, '', hash)
      anchor.textContent = '✓'
      anchor.classList.add('copied')
      anchor.title = copiedLabel
      window.setTimeout(() => {
        anchor.textContent = '#'
        anchor.classList.remove('copied')
        anchor.title = copyLabel
      }, 1400)
    }

    anchor.addEventListener('click', onClick)
    heading.append(anchor)
    cleanups.push(() => anchor.removeEventListener('click', onClick))
  }

  return () => cleanups.forEach((cleanup) => cleanup())
}
