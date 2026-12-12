let codeGroupCounter = 0

export function setupCodeGroups(root: ParentNode = document): () => void {
  const cleanups: (() => void)[] = []

  for (const group of root.querySelectorAll<HTMLElement>('.post-html .aurora-code-group[data-code-group]')) {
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

  return () => cleanups.forEach((cleanup) => cleanup())
}
