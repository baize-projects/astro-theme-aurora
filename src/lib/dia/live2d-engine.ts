const DEEPSEEK_CHAN_REPO_CDN = 'https://cdn.jsdelivr.net/gh/YJackie-Li/DeepSeek-chan@main'
const CUBISM_CORE_SRC = 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js'
const PIXI_SRC = 'https://cdn.jsdelivr.net/npm/pixi.js@7.4.2/dist/pixi.min.js'
const PIXI_LIVE2D_SRC = 'https://cdn.jsdelivr.net/npm/pixi-live2d-display-lipsyncpatch@0.5.0-ls-8/dist/cubism4.min.js'

export const STAGE_WIDTH = 176
export const STAGE_HEIGHT = 204

interface Live2DModelInstance {
  x: number
  y: number
  scale: { set: (s: number) => void }
  focus: (x: number, y: number) => void
  expression: (name?: string | number) => Promise<boolean>
  motion: (group: string, index?: number) => Promise<boolean>
  destroy: (options?: Record<string, boolean>) => void
  internalModel?: {
    originalWidth?: number
    originalHeight?: number
    motionManager?: {
      expressionManager?: {
        resetExpression?: () => void
      }
    }
  }
}

interface PixiApplicationInstance {
  stage: { addChild: (child: unknown) => void; removeChildren: () => void }
  destroy: (removeView?: boolean, stageOptions?: Record<string, boolean>) => void
}

interface CubismRendererLike {
  initialize: (model: unknown, maskBufferCount?: number) => void
  __auroraMaskWrapped?: boolean
}

const scriptCache = new Map<string, Promise<boolean>>()

function loadExternalScript(src: string): Promise<boolean> {
  if (scriptCache.has(src)) return scriptCache.get(src)!
  const promise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
    if (existing && existing.dataset.loaded === 'true') {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.crossOrigin = 'anonymous'
    script.referrerPolicy = 'no-referrer'
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve(true)
    }
    script.onerror = () => {
      script.remove()
      scriptCache.delete(src)
      resolve(false)
    }
    document.head.append(script)
  })
  scriptCache.set(src, promise)
  return promise
}

function buildDeepSeekChanModelSettings(customUrl: string) {
  if (customUrl) return customUrl
  return {
    url: `${DEEPSEEK_CHAN_REPO_CDN}/${encodeURIComponent('大肥鱼.model3.json')}`,
    Version: 3,
    FileReferences: {
      Moc: encodeURIComponent('大肥鱼.moc3'),
      Textures: [0, 1, 2, 3, 4].map((idx) => `${encodeURIComponent('大肥鱼.4096')}/texture_0${idx}.png`),
      Physics: encodeURIComponent('大肥鱼.physics3.json'),
      DisplayInfo: encodeURIComponent('大肥鱼.cdi3.json'),
      Expressions: [
        { Name: 'default', File: `Exp3/${encodeURIComponent('默认体型.exp3.json')}` },
        { Name: 'basin', File: `Exp3/${encodeURIComponent('钢盆.exp3.json')}` },
        { Name: 'heart', File: `Exp3/${encodeURIComponent('爱心眼.exp3.json')}` },
        { Name: 'blush', File: `Exp3/${encodeURIComponent('脸红.exp3.json')}` },
        { Name: 'pout', File: `Exp3/${encodeURIComponent('＞＜.exp3.json')}` },
        { Name: 'loading', File: `Exp3/${encodeURIComponent('加载.exp3.json')}` },
        { Name: 'glasses', File: `Exp3/${encodeURIComponent('黑框眼镜.exp3.json')}` },
        { Name: 'smug', File: `Exp3/${encodeURIComponent('屑屑眼.exp3.json')}` },
        { Name: 'dizzy', File: `Exp3/${encodeURIComponent('圈圈眼.exp3.json')}` },
      ],
      Motions: {
        Idle: [{ File: 'Animation/IDLE.motion3.json' }],
        Tap: [
          { File: `Animation/${encodeURIComponent('狗尾草切换出来.motion3.json')}` },
          { File: `Animation/${encodeURIComponent('默认手切举手.motion3.json')}` },
          { File: `Animation/${encodeURIComponent('竖手指切出来动画.motion3.json')}` },
        ],
      },
    },
    Groups: [
      { Target: 'Parameter', Name: 'EyeBlink', Ids: ['ParamEyeROpen', 'ParamEyeLOpen'] },
      { Target: 'Parameter', Name: 'LipSync', Ids: [] },
    ],
  }
}

function wrapRendererInitialize(renderer: CubismRendererLike | undefined) {
  if (!renderer || typeof renderer.initialize !== 'function' || renderer.__auroraMaskWrapped) return
  const origRendererInit = renderer.initialize.bind(renderer)
  renderer.initialize = (model: unknown, maskBufferCount?: number) => {
    const count = typeof maskBufferCount === 'number' && maskBufferCount >= 4 ? maskBufferCount : 4
    origRendererInit(model, count)
  }
  renderer.__auroraMaskWrapped = true
}

export interface Live2DControllerOptions {
  getCanvas: () => HTMLCanvasElement | undefined
  canBoot: () => boolean
  live2dUrl: string
  onReadyChange: (ready: boolean) => void
}

export interface Live2DController {
  scheduleBoot: () => void
  applyFraming: (framing: 'bust' | 'full') => void
  triggerExpression: (id: string) => Promise<void>
  tapRandom: () => void
  focusAt: (clientX: number, clientY: number) => void
  dispose: () => void
}

export function createLive2DController(options: Live2DControllerOptions): Live2DController {
  let pixiApp: PixiApplicationInstance | null = null
  let live2dModel: Live2DModelInstance | null = null
  let boundCanvas: HTMLCanvasElement | null = null
  let bootTimer: ReturnType<typeof setTimeout> | undefined
  let loading = false
  let ready = false
  let disposed = false
  let currentFraming: 'bust' | 'full' = 'bust'

  const setReady = (next: boolean) => {
    if (ready === next) return
    ready = next
    options.onReadyChange(next)
  }

  const destroyWebGLResources = () => {
    if (boundCanvas) {
      boundCanvas.removeEventListener('webglcontextlost', onContextLost)
      boundCanvas = null
    }
    if (live2dModel) {
      try {
        live2dModel.destroy({ children: true, texture: true, baseTexture: true })
      } catch {
        // Ignore teardown errors on already-lost WebGL contexts.
      }
      live2dModel = null
    }
    if (pixiApp) {
      try {
        pixiApp.destroy(false, { children: true, texture: true, baseTexture: true })
      } catch {
        // Ignore teardown errors on already-lost WebGL contexts.
      }
      pixiApp = null
    }
  }

  const onContextLost = (event: Event) => {
    event.preventDefault()
    destroyWebGLResources()
    setReady(false)
  }

  const applyFraming = (framing: 'bust' | 'full') => {
    currentFraming = framing
    if (!live2dModel) return
    const origW = live2dModel.internalModel?.originalWidth || 3749
    if (framing === 'bust') {
      const scale = (STAGE_WIDTH / origW) * 1.32
      live2dModel.scale.set(scale)
      live2dModel.x = (STAGE_WIDTH - origW * scale) / 2
      live2dModel.y = -475 * scale
    } else {
      const scale = (STAGE_HEIGHT - 8) / 6850
      live2dModel.scale.set(scale)
      live2dModel.x = (STAGE_WIDTH - origW * scale) / 2
      live2dModel.y = -480 * scale
    }
  }

  const boot = async () => {
    if (disposed || ready || loading || !options.canBoot()) return
    const canvas = options.getCanvas()
    if (window.innerWidth <= 767 || !canvas) return

    loading = true
    try {
      const coreOk = await loadExternalScript(CUBISM_CORE_SRC)
      if (!coreOk || disposed) return
      const pixiOk = await loadExternalScript(PIXI_SRC)
      if (!pixiOk || disposed) return
      const pluginOk = await loadExternalScript(PIXI_LIVE2D_SRC)
      const activeCanvas = options.getCanvas()
      if (!pluginOk || disposed || !activeCanvas) return

      const win = window as Window & {
        PIXI?: {
          Application: new (opts: Record<string, unknown>) => PixiApplicationInstance
          live2d?: {
            Cubism4InternalModel?: {
              prototype: {
                init: () => void
                __auroraMultiMaskPatched?: boolean
              }
            }
            Live2DModel: {
              from: (source: unknown, opts?: Record<string, unknown>) => Promise<Live2DModelInstance>
            }
          }
        }
      }
      if (!win.PIXI?.live2d?.Live2DModel) return

      // DeepSeek-chan (Cubism 5) uses 49 unique clipping mask groups (> Cubism's single-texture 36-mask limit).
      // Intercept `renderer.initialize` on first assignment inside `init()` so 4 mask buffers (128 slots) are
      // allocated in a single pass without creating an orphaned default 1-buffer FBO first.
      const internalProto = win.PIXI.live2d.Cubism4InternalModel?.prototype
      if (internalProto && !internalProto.__auroraMultiMaskPatched) {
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

      activeCanvas.addEventListener('webglcontextlost', onContextLost)
      boundCanvas = activeCanvas

      const app = new win.PIXI.Application({
        view: activeCanvas,
        width: STAGE_WIDTH,
        height: STAGE_HEIGHT,
        backgroundAlpha: 0,
        antialias: true,
        stencil: true,
        autoStart: true,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
      })
      pixiApp = app

      const model = await win.PIXI.live2d.Live2DModel.from(buildDeepSeekChanModelSettings(options.live2dUrl), {
        autoInteract: false,
        autoUpdate: true,
      })

      if (disposed) {
        try {
          model.destroy({ children: true, texture: true, baseTexture: true })
        } catch {
          // Ignore teardown errors.
        }
        destroyWebGLResources()
        return
      }

      live2dModel = model
      applyFraming(currentFraming)
      app.stage.addChild(model)
      void model.motion('Idle', 0)
      setReady(true)
    } catch {
      // Destroy any half-initialized PIXI WebGL context & 60fps ticker so static portrait fallback stays zero-cost.
      destroyWebGLResources()
      setReady(false)
    } finally {
      loading = false
    }
  }

  let removeBootListeners: (() => void) | null = null

  const scheduleBoot = () => {
    if (disposed || !options.canBoot()) return
    const cleanupSchedule = () => {
      window.removeEventListener('pointermove', onFirstPointer)
      window.removeEventListener('load', armIdleTimer)
      if (bootTimer) {
        clearTimeout(bootTimer)
        bootTimer = undefined
      }
      removeBootListeners = null
    }
    const triggerBoot = () => {
      cleanupSchedule()
      void boot()
    }
    const onFirstPointer = () => {
      if (document.readyState === 'complete') triggerBoot()
    }
    const armIdleTimer = () => {
      if (disposed) return
      bootTimer = setTimeout(triggerBoot, 2200)
    }
    removeBootListeners = cleanupSchedule
    window.addEventListener('pointermove', onFirstPointer, { passive: true })
    if (document.readyState === 'complete') armIdleTimer()
    else window.addEventListener('load', armIdleTimer, { once: true })
  }

  const triggerExpression = async (id: string) => {
    if (!live2dModel || !ready) return
    try {
      if (id === 'default') {
        live2dModel.internalModel?.motionManager?.expressionManager?.resetExpression?.()
        await live2dModel.motion('Idle', 0)
      } else if (id === 'tailgrass') {
        await live2dModel.motion('Tap', 0)
      } else {
        await live2dModel.expression(id)
      }
    } catch {
      // Ignore transient motion queue conflicts.
    }
  }

  const tapRandom = () => {
    if (live2dModel && ready) {
      void live2dModel.motion('Tap', Math.floor(Math.random() * 3))
    }
  }

  const focusAt = (clientX: number, clientY: number) => {
    const canvas = options.getCanvas()
    if (!live2dModel || !ready || !canvas) return
    const rect = canvas.getBoundingClientRect()
    live2dModel.focus(clientX - rect.left, clientY - rect.top)
  }

  const dispose = () => {
    disposed = true
    removeBootListeners?.()
    destroyWebGLResources()
    setReady(false)
  }

  return {
    scheduleBoot,
    applyFraming,
    triggerExpression,
    tapRandom,
    focusAt,
    dispose,
  }
}
