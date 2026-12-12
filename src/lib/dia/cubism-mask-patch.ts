export interface CubismRendererLike {
  initialize: (model: unknown, maskBufferCount?: number) => void
  __auroraMaskWrapped?: boolean
}

export interface Cubism4InternalModelProto {
  init: () => void
  __auroraMultiMaskPatched?: boolean
}

export function wrapRendererInitialize(renderer: CubismRendererLike | undefined): void {
  if (!renderer || typeof renderer.initialize !== 'function' || renderer.__auroraMaskWrapped) return
  const origRendererInit = renderer.initialize.bind(renderer)
  renderer.initialize = (model: unknown, maskBufferCount?: number) => {
    const count = typeof maskBufferCount === 'number' && maskBufferCount >= 4 ? maskBufferCount : 4
    origRendererInit(model, count)
  }
  renderer.__auroraMaskWrapped = true
}

/**
 * DeepSeek-chan (Cubism 5) uses 49 unique clipping mask groups (> Cubism's single-texture 36-mask limit).
 * Intercept `renderer.initialize` on first assignment inside `init()` so 4 mask buffers (128 slots) are
 * allocated in a single pass without creating an orphaned default 1-buffer FBO first.
 */
export function ensureCubismMultiMaskPatched(internalProto: Cubism4InternalModelProto | undefined): void {
  if (!internalProto || internalProto.__auroraMultiMaskPatched) return
  const origInit = internalProto.init
  internalProto.init = function patchedCubismInit(this: { renderer?: CubismRendererLike }) {
    let currentRenderer = this.renderer
    if (currentRenderer) wrapRendererInitialize(currentRenderer)
    Object.defineProperty(this, 'renderer', {
      configurable: true,
      enumerable: true,
      get() {
        return currentRenderer
      },
      set(next: CubismRendererLike | undefined) {
        wrapRendererInitialize(next)
        currentRenderer = next
      },
    })
    try {
      origInit.call(this)
    } finally {
      Object.defineProperty(this, 'renderer', {
        configurable: true,
        enumerable: true,
        writable: true,
        value: currentRenderer,
      })
    }
  }
  internalProto.__auroraMultiMaskPatched = true
}
