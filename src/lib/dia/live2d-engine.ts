import { ensureCubismMultiMaskPatched, type Cubism4InternalModelProto } from './cubism-mask-patch.ts'
import {
  applyDeepSeekChanFraming,
  buildDeepSeekChanModelSettings,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from './deepseek-model-config.ts'
import { CUBISM_CORE_SRC, loadExternalScript, PIXI_LIVE2D_SRC, PIXI_SRC } from './script-loader.ts'

export { STAGE_HEIGHT, STAGE_WIDTH }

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
  let removeBootListeners: (() => void) | null = null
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
      try { live2dModel.destroy({ children: true, texture: true, baseTexture: true }) } catch { /* lost context */ }
      live2dModel = null
    }
    if (pixiApp) {
      try { pixiApp.destroy(false, { children: true, texture: true, baseTexture: true }) } catch { /* lost context */ }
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
    if (live2dModel) applyDeepSeekChanFraming(live2dModel, framing)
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
            Cubism4InternalModel?: { prototype: Cubism4InternalModelProto }
            Live2DModel: { from: (source: unknown, opts?: Record<string, unknown>) => Promise<Live2DModelInstance> }
          }
        }
      }
      if (!win.PIXI?.live2d?.Live2DModel) return

      ensureCubismMultiMaskPatched(win.PIXI.live2d.Cubism4InternalModel?.prototype)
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
        try { model.destroy({ children: true, texture: true, baseTexture: true }) } catch { /* ignore */ }
        destroyWebGLResources()
        return
      }

      live2dModel = model
      applyFraming(currentFraming)
      app.stage.addChild(model)
      void model.motion('Idle', 0)
      setReady(true)
    } catch {
      destroyWebGLResources()
      setReady(false)
    } finally {
      loading = false
    }
  }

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
      if (!disposed) bootTimer = setTimeout(triggerBoot, 2200)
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
    if (live2dModel && ready) void live2dModel.motion('Tap', Math.floor(Math.random() * 3))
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

  return { scheduleBoot, applyFraming, triggerExpression, tapRandom, focusAt, dispose }
}
