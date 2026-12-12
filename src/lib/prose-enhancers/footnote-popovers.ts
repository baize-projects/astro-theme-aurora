export function setupFootnotePopovers(doc: Document = document): () => void {
  const refs = [...doc.querySelectorAll<HTMLAnchorElement>('.post-html a[data-footnote-ref]')]
  if (refs.length === 0) return () => {}

  const cleanups: (() => void)[] = []
  const popoverId = 'aurora-footnote-tooltip'
  const popover = doc.createElement('div')
  popover.id = popoverId
  popover.className = 'aurora-footnote-popover'
  popover.setAttribute('role', 'tooltip')
  popover.hidden = true
  doc.body.append(popover)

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
    const noteItem = doc.getElementById(targetId)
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

  return () => cleanups.forEach((cleanup) => cleanup())
}
