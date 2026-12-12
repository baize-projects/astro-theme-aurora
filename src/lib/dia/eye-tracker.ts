import type { ClassicTipCopy } from './copy-types.ts'

export interface EyeBoxBounds {
  left: number
  top: number
  width: number
  height: number
}

export function computeClassicEyeTransform(
  rect: EyeBoxBounds,
  clientX: number,
  clientY: number,
): Record<string, string> | null {
  if (!rect.width || !rect.height) return null
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const dx = clientX - centerX
  const dy = clientY - centerY
  const distance = Math.hypot(dx, dy) || 1
  const ratio = Math.min(1, distance / 240)
  const offsetX = ((dx / distance) * 5.2 * ratio).toFixed(2)
  const offsetY = ((dy / distance) * 3.6 * ratio).toFixed(2)
  return { transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }
}

export function resolveDelegatedDiaTip(
  target: EventTarget | null,
  tipsCopy: ClassicTipCopy,
): string | null {
  if (!(target instanceof Element)) return null
  const hooked = target.closest<HTMLElement>('[data-dia], [data-dia-message]')
  if (!hooked) return null
  const kind = hooked.dataset.dia
  const custom = hooked.dataset.diaMessage
  if (custom) return custom
  if (kind === 'search') return tipsCopy.search
  if (kind === 'author') return tipsCopy.author
  if (kind === 'language') return tipsCopy.language
  if (kind === 'light-switch') return tipsCopy.theme
  if (kind === 'article-link') {
    return tipsCopy.link.replace('{text}', hooked.textContent?.trim() || 'this article')
  }
  return null
}

export interface DiaEyeTrackerOptions {
  isDisabled: () => boolean
  isWhale: () => boolean
  getEyesElement: () => HTMLElement | undefined
  onFocusLive2D: (clientX: number, clientY: number) => void
  onEyeStyle: (style: Record<string, string>) => void
}

export interface DiaEyeTracker {
  handleMouseMove: (event: MouseEvent) => void
  dispose: () => void
}

export function createDiaEyeTracker(options: DiaEyeTrackerOptions): DiaEyeTracker {
  let eyeRafId = 0

  const handleMouseMove = (event: MouseEvent) => {
    if (options.isDisabled() || eyeRafId) return
    const clientX = event.clientX
    const clientY = event.clientY
    eyeRafId = window.requestAnimationFrame(() => {
      eyeRafId = 0
      options.onFocusLive2D(clientX, clientY)
      const eyes = options.getEyesElement()
      if (!eyes || options.isWhale()) return
      const nextStyle = computeClassicEyeTransform(eyes.getBoundingClientRect(), clientX, clientY)
      if (nextStyle) options.onEyeStyle(nextStyle)
    })
  }

  const dispose = () => {
    if (eyeRafId) {
      window.cancelAnimationFrame(eyeRafId)
      eyeRafId = 0
    }
  }

  return {
    handleMouseMove,
    dispose,
  }
}
