export function readZenState(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const stored = localStorage.getItem('aurora-zen')
    if (stored === 'true' || stored === 'false') return stored === 'true'
  } catch {
    // Ignore storage access errors in private browsing modes.
  }
  return document.documentElement.dataset.zen === 'true'
}

export function setZenState(next: boolean, persist = true): boolean {
  if (typeof document === 'undefined') return next
  if (next) document.documentElement.dataset.zen = 'true'
  else delete document.documentElement.dataset.zen
  if (persist) {
    try {
      localStorage.setItem('aurora-zen', next ? 'true' : 'false')
    } catch {
      // Ignore storage access errors in private browsing modes.
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aurora:zen-changed', { detail: { zen: next } }))
  }
  return next
}

export function toggleZenState(): boolean {
  const current = typeof document !== 'undefined' && document.documentElement.dataset.zen === 'true'
  return setZenState(!current, true)
}
