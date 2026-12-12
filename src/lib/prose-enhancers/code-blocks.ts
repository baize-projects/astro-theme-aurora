import { writeClipboard } from './clipboard.ts'

export interface CodeBlockEnhancerOptions {
  copy: string
  copied: string
  unavailable: string
  expandCode?: string
  collapseCode?: string
  collapseLines: number
}

export function extractCopyableCode(pre: HTMLPreElement): string {
  const codeEl = pre.querySelector('code')
  if (!codeEl) return ''
  if (!codeEl.querySelector('.line.diff-remove')) {
    return codeEl.textContent || ''
  }
  const clone = codeEl.cloneNode(true) as HTMLElement
  clone.querySelectorAll('.line.diff-remove').forEach((line) => {
    if (line.nextSibling?.nodeType === Node.TEXT_NODE && /^\r?\n$/.test(line.nextSibling.nodeValue || '')) {
      line.nextSibling.remove()
    }
    line.remove()
  })
  return clone.textContent || ''
}

export function countPreLines(pre: HTMLPreElement): number {
  const shikiLines = pre.querySelectorAll('code > .line').length
  if (shikiLines > 0) return shikiLines
  const raw = pre.querySelector('code')?.textContent || ''
  return raw ? raw.replace(/\n$/, '').split('\n').length : 0
}

export function resolveCollapseThreshold(pre: HTMLPreElement, defaultCollapseLines: number): number {
  if (pre.hasAttribute('data-code-expand')) return 0
  if (pre.hasAttribute('data-code-collapse')) {
    const raw = (pre.getAttribute('data-code-collapse') || '').trim()
    const parsed = Number.parseInt(raw, 10)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
    return Math.min(defaultCollapseLines > 0 ? defaultCollapseLines : 16, 16)
  }
  return defaultCollapseLines > 0 ? defaultCollapseLines : 0
}

export function setupCodeBlocks(options: CodeBlockEnhancerOptions, root: ParentNode = document): () => void {
  const cleanups: (() => void)[] = []
  const expandTemplate = options.expandCode || 'Expand all ({lines} lines)'
  const collapseLabel = options.collapseCode || 'Collapse code'

  for (const pre of root.querySelectorAll<HTMLPreElement>('.post-html pre:not(.aurora-mermaid__source)')) {
    if (!pre.querySelector('.code-copy-button')) {
      const lang = (pre.dataset.language || '').trim()
      if (lang && lang !== 'plaintext' && !pre.querySelector('.code-lang-badge')) {
        const badge = document.createElement('span')
        badge.className = 'code-lang-badge'
        badge.setAttribute('aria-hidden', 'true')
        badge.textContent = lang.toUpperCase()
        pre.append(badge)
      }
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'code-copy-button'
      button.title = options.copy
      button.setAttribute('aria-label', options.copy)
      button.textContent = options.copy
      const handler = async () => {
        const text = extractCopyableCode(pre)
        const copied = await writeClipboard(text)
        button.textContent = copied ? options.copied : options.unavailable
        window.setTimeout(() => { button.textContent = options.copy }, 1400)
      }
      button.addEventListener('click', handler)
      pre.append(button)
      cleanups.push(() => button.removeEventListener('click', handler))
    }

    const threshold = resolveCollapseThreshold(pre, options.collapseLines)
    const lineCount = countPreLines(pre)
    if (threshold > 0 && lineCount > threshold && !pre.parentElement?.classList.contains('aurora-code-shell')) {
      const shell = document.createElement('div')
      shell.className = 'aurora-code-shell is-collapsed'
      shell.style.setProperty('--code-fold-lines', String(threshold))
      pre.parentNode?.insertBefore(shell, pre)
      shell.append(pre)

      const toggleBtn = document.createElement('button')
      toggleBtn.type = 'button'
      toggleBtn.className = 'code-collapse-toggle'
      const expandedText = `▴ ${collapseLabel}`
      const collapsedText = `▾ ${expandTemplate.replace('{lines}', String(lineCount))}`
      toggleBtn.textContent = collapsedText
      toggleBtn.setAttribute('aria-expanded', 'false')

      const onToggle = () => {
        const nowCollapsed = shell.classList.toggle('is-collapsed')
        toggleBtn.textContent = nowCollapsed ? collapsedText : expandedText
        toggleBtn.setAttribute('aria-expanded', nowCollapsed ? 'false' : 'true')
      }
      toggleBtn.addEventListener('click', onToggle)
      shell.append(toggleBtn)
      cleanups.push(() => toggleBtn.removeEventListener('click', onToggle))
    }
  }

  return () => cleanups.forEach((cleanup) => cleanup())
}
