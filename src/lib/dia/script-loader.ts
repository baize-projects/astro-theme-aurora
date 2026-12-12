export const CUBISM_CORE_SRC = 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js'
export const PIXI_SRC = 'https://cdn.jsdelivr.net/npm/pixi.js@7.4.2/dist/pixi.min.js'
export const PIXI_LIVE2D_SRC = 'https://cdn.jsdelivr.net/npm/pixi-live2d-display-lipsyncpatch@0.5.0-ls-8/dist/cubism4.min.js'

const scriptCache = new Map<string, Promise<boolean>>()

export function loadExternalScript(src: string): Promise<boolean> {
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
