<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import type { AuroraMessages } from '../lib/i18n'

type RequiredCopyMessages = Pick<AuroraMessages, 'copy' | 'copied' | 'unavailable'>
type OptionalProseMessages = Partial<Pick<AuroraMessages, 'expandCode' | 'collapseCode' | 'copyHeadingLink' | 'headingLinkCopied'>>

const props = withDefaults(defineProps<{
  messages: RequiredCopyMessages & OptionalProseMessages
  collapseLines?: number
}>(), {
  collapseLines: 28,
})

const cleanups: (() => void)[] = []
let codeGroupCounter = 0

function legacyCopyText(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.append(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand when clipboard permissions or secure context are restricted.
  }
  return legacyCopyText(text)
}

function extractCopyableCode(pre: HTMLPreElement): string {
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

function countPreLines(pre: HTMLPreElement): number {
  const shikiLines = pre.querySelectorAll('code > .line').length
  if (shikiLines > 0) return shikiLines
  const raw = pre.querySelector('code')?.textContent || ''
  return raw ? raw.replace(/\n$/, '').split('\n').length : 0
}

function resolveCollapseThreshold(pre: HTMLPreElement): number {
  if (pre.hasAttribute('data-code-expand')) return 0
  if (pre.hasAttribute('data-code-collapse')) {
    const raw = (pre.getAttribute('data-code-collapse') || '').trim()
    const parsed = Number.parseInt(raw, 10)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
    return Math.min(props.collapseLines > 0 ? props.collapseLines : 16, 16)
  }
  return props.collapseLines > 0 ? props.collapseLines : 0
}

function setupCodeGroups() {
  for (const group of document.querySelectorAll<HTMLElement>('.post-html .aurora-code-group[data-code-group]')) {
    if (group.classList.contains('is-enhanced')) continue
    group.classList.add('is-enhanced')
    const tabs = [...group.querySelectorAll<HTMLButtonElement>(':scope > .aurora-code-group__tabs > .aurora-code-group__tab')]
    const panels = [...group.querySelectorAll<HTMLElement>(':scope > .aurora-code-group__panels > .aurora-code-group__panel')]
    if (tabs.length === 0 || panels.length === 0) continue

    const groupUid = ++codeGroupCounter
    tabs.forEach((tab, idx) => {
      const panel = panels[idx]
      const tabId = `aurora-cg-${groupUid}-tab-${idx}`
      const panelId = `aurora-cg-${groupUid}-panel-${idx}`
      tab.id = tabId
      if (panel) {
        tab.setAttribute('aria-controls', panelId)
        panel.id = panelId
        panel.setAttribute('aria-labelledby', tabId)
      }
    })

    const activate = (targetIdx: number, focusTab = false) => {
      tabs.forEach((tab, idx) => {
        const isActive = idx === targetIdx
        tab.classList.toggle('active', isActive)
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false')
        tab.tabIndex = isActive ? 0 : -1
        if (isActive && focusTab) tab.focus()
      })
      panels.forEach((panel, idx) => {
        panel.classList.toggle('active', idx === targetIdx)
      })
    }

    activate(0, false)

    tabs.forEach((tab, idx) => {
      const onClick = () => activate(idx, false)
      const onKeydown = (event: KeyboardEvent) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          activate((idx + 1) % tabs.length, true)
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          activate((idx - 1 + tabs.length) % tabs.length, true)
        } else if (event.key === 'Home') {
          event.preventDefault()
          activate(0, true)
        } else if (event.key === 'End') {
          event.preventDefault()
          activate(tabs.length - 1, true)
        }
      }
      tab.addEventListener('click', onClick)
      tab.addEventListener('keydown', onKeydown)
      cleanups.push(() => {
        tab.removeEventListener('click', onClick)
        tab.removeEventListener('keydown', onKeydown)
      })
    })
  }
}

function setupCodeBlocks() {
  const expandTemplate = props.messages.expandCode || 'Expand all ({lines} lines)'
  const collapseLabel = props.messages.collapseCode || 'Collapse code'

  for (const pre of document.querySelectorAll<HTMLPreElement>('.post-html pre:not(.aurora-mermaid__source)')) {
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
      button.title = props.messages.copy
      button.setAttribute('aria-label', props.messages.copy)
      button.textContent = props.messages.copy
      const handler = async () => {
        const text = extractCopyableCode(pre)
        const copied = await writeClipboard(text)
        button.textContent = copied ? props.messages.copied : props.messages.unavailable
        window.setTimeout(() => { button.textContent = props.messages.copy }, 1400)
      }
      button.addEventListener('click', handler)
      pre.append(button)
      cleanups.push(() => button.removeEventListener('click', handler))
    }

    const threshold = resolveCollapseThreshold(pre)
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
}

function setupHeadingAnchors() {
  const copyLabel = props.messages.copyHeadingLink || 'Copy section link'
  const copiedLabel = props.messages.headingLinkCopied || 'Section link copied'

  for (const heading of document.querySelectorAll<HTMLElement>('.post-html :is(h2, h3, h4)[id]:not(.sr-only)')) {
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
}

function setupFootnotePopovers() {
  const refs = [...document.querySelectorAll<HTMLAnchorElement>('.post-html a[data-footnote-ref]')]
  if (refs.length === 0) return

  const popoverId = 'aurora-footnote-tooltip'
  const popover = document.createElement('div')
  popover.id = popoverId
  popover.className = 'aurora-footnote-popover'
  popover.setAttribute('role', 'tooltip')
  popover.hidden = true
  document.body.append(popover)

  let hideTimer: ReturnType<typeof setTimeout> | undefined
  let activeRef: HTMLAnchorElement | null = null

  const cancelHide = () => {
    if (hideTimer) {
      clearTimeout(hideTimer)
      hideTimer = undefined
    }
  }

  const hidePopover = () => {
    cancelHide()
    popover.hidden = true
    if (activeRef && activeRef.getAttribute('aria-describedby') === popoverId) {
      activeRef.removeAttribute('aria-describedby')
    }
    activeRef = null
  }

  cleanups.push(() => {
    hidePopover()
    popover.remove()
  })

  const scheduleHide = () => {
    cancelHide()
    hideTimer = setTimeout(hidePopover, 150)
  }

  const showFor = (refEl: HTMLAnchorElement) => {
    const href = refEl.getAttribute('href') || ''
    const hashIdx = href.indexOf('#')
    if (hashIdx === -1) return
    const targetId = decodeURIComponent(href.slice(hashIdx + 1))
    const noteItem = document.getElementById(targetId)
    if (!noteItem) return

    const clone = noteItem.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[data-footnote-backref], script, style').forEach((el) => el.remove())
    const text = (clone.textContent || '').replace(/\s+/g, ' ').trim()
    if (!text) return

    cancelHide()
    if (activeRef && activeRef !== refEl && activeRef.getAttribute('aria-describedby') === popoverId) {
      activeRef.removeAttribute('aria-describedby')
    }
    activeRef = refEl
    refEl.setAttribute('aria-describedby', popoverId)
    popover.textContent = text
    popover.hidden = false

    const rect = refEl.getBoundingClientRect()
    const popRect = popover.getBoundingClientRect()
    const margin = 10
    let top = rect.top - popRect.height - 8
    if (top < margin) {
      top = rect.bottom + 8
    }
    const left = Math.min(
      window.innerWidth - popRect.width - margin,
      Math.max(margin, rect.left + rect.width / 2 - popRect.width / 2),
    )
    popover.style.top = `${Math.round(top)}px`
    popover.style.left = `${Math.round(left)}px`
  }

  popover.addEventListener('mouseenter', cancelHide)
  popover.addEventListener('mouseleave', scheduleHide)

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !popover.hidden) {
      hidePopover()
    }
  }
  const onScroll = () => {
    if (!popover.hidden) hidePopover()
  }
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', onScroll, { passive: true })
  cleanups.push(() => {
    cancelHide()
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('scroll', onScroll)
  })

  for (const refEl of refs) {
    const onEnter = () => showFor(refEl)
    const onLeave = () => scheduleHide()
    const onClick = () => hidePopover()
    refEl.addEventListener('mouseenter', onEnter)
    refEl.addEventListener('mouseleave', onLeave)
    refEl.addEventListener('focus', onEnter)
    refEl.addEventListener('blur', onLeave)
    refEl.addEventListener('click', onClick)
    cleanups.push(() => {
      refEl.removeEventListener('mouseenter', onEnter)
      refEl.removeEventListener('mouseleave', onLeave)
      refEl.removeEventListener('focus', onEnter)
      refEl.removeEventListener('blur', onLeave)
      refEl.removeEventListener('click', onClick)
    })
  }
}

onMounted(() => {
  setupCodeGroups()
  setupCodeBlocks()
  setupHeadingAnchors()
  setupFootnotePopovers()
})

onUnmounted(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template><span class="code-copy-island" aria-hidden="true"></span></template>
