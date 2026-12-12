<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import type { AuroraMessages } from '../lib/i18n'

interface GalleryItem {
  src: string
  alt: string
  vectorLike: boolean
}

const props = defineProps<{
  messages: Pick<AuroraMessages, 'closeImage'> & Partial<Pick<AuroraMessages, 'zoomIn' | 'zoomOut' | 'previousImage' | 'nextImage' | 'zoomDiagram'>>
}>()

const open = ref(false)
const gallery = ref<GalleryItem[]>([])
const currentIndex = ref(0)
const zoom = ref(1)
const dialogRef = ref<HTMLDialogElement>()
const cleanups: (() => void)[] = []
const boundElements = new WeakSet<Element>()

const currentItem = computed<GalleryItem>(() => gallery.value[currentIndex.value] || { src: '', alt: '', vectorLike: false })
const hasMultiple = computed(() => gallery.value.length > 1)

function close() {
  if (dialogRef.value?.open) {
    try { dialogRef.value.close() } catch { /* ignore already-closed dialog */ }
  }
  open.value = false
  zoom.value = 1
}

function onDialogClose(event: Event) {
  if (event.target === dialogRef.value) {
    open.value = false
    zoom.value = 1
  }
}

function resolveCssVariablesInAttribute(rawValue: string, rootStyle: CSSStyleDeclaration): string {
  if (!rawValue.includes('var(')) return rawValue
  return rawValue.replace(/var\(\s*(--[A-Za-z0-9_-]+)(?:\s*,\s*([^)]+))?\)/g, (_m, varName: string, fallback?: string) => {
    const val = rootStyle.getPropertyValue(varName).trim()
    return val || (fallback ? fallback.trim() : '#94a3b8')
  })
}

function serializeSvgForLightbox(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  // Defense-in-depth: strip any script/foreignObject elements and inline event attributes before serialization
  clone.querySelectorAll('script, foreignObject').forEach((el) => el.remove())

  const rootStyle = getComputedStyle(document.documentElement)
  const elements = [clone, ...clone.querySelectorAll('*')]
  for (const el of elements) {
    for (const attr of [...el.attributes]) {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name)
      } else if (attr.value.includes('var(')) {
        el.setAttribute(attr.name, resolveCssVariablesInAttribute(attr.value, rootStyle))
      }
    }
  }

  const viewBox = clone.getAttribute('viewBox')
  if (viewBox) {
    const [minX, minY, vw, vh] = viewBox.trim().split(/[\s,]+/).map(Number)
    const widthAttr = (clone.getAttribute('width') || '').trim()
    const heightAttr = (clone.getAttribute('height') || '').trim()
    if (Number.isFinite(vw) && vw > 0 && (!widthAttr || widthAttr.endsWith('%'))) {
      clone.setAttribute('width', String(vw))
    }
    if (Number.isFinite(vh) && vh > 0 && (!heightAttr || heightAttr.endsWith('%'))) {
      clone.setAttribute('height', String(vh))
    }
    // Prepend theme-accurate background plate matching exact viewBox origin (including negative minX/minY)
    const bgPlate = rootStyle.getPropertyValue('--background-primary').trim() || '#10131c'
    const plate = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    plate.setAttribute('x', String(Number.isFinite(minX) ? minX : 0))
    plate.setAttribute('y', String(Number.isFinite(minY) ? minY : 0))
    plate.setAttribute('width', String(Number.isFinite(vw) && vw > 0 ? vw : '100%'))
    plate.setAttribute('height', String(Number.isFinite(vh) && vh > 0 ? vh : '100%'))
    plate.setAttribute('rx', '12')
    plate.setAttribute('fill', bgPlate)
    clone.insertBefore(plate, clone.firstChild)
  }

  const resolvedXml = new XMLSerializer().serializeToString(clone)
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(resolvedXml)}`
}

function collectMediaTargets(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('.post-html img, .post-html .aurora-mermaid.is-rendered .aurora-mermaid__diagram')]
}

function buildGallery(elements: HTMLElement[]): GalleryItem[] {
  return elements.flatMap((element) => {
    if (element instanceof HTMLImageElement) {
      const source = element.currentSrc || element.src
      return [{
        src: source,
        alt: element.alt,
        vectorLike: !element.naturalWidth || /\.svg(?:$|[?#])/i.test(source),
      }]
    }
    const svg = element.querySelector('svg')
    if (!svg) return []
    return [{
      src: serializeSvgForLightbox(svg),
      alt: svg.getAttribute('aria-label') || props.messages.zoomDiagram || 'Diagram',
      vectorLike: true,
    }]
  })
}

async function openTarget(clicked: HTMLElement) {
  const targets = collectMediaTargets()
  const idx = targets.indexOf(clicked)
  const built = buildGallery(targets)
  if (built.length === 0) return
  gallery.value = built
  currentIndex.value = Math.max(0, Math.min(idx === -1 ? 0 : idx, built.length - 1))
  zoom.value = 1
  open.value = true
  await nextTick()
  if (!dialogRef.value) return
  try {
    if (!dialogRef.value.open) dialogRef.value.showModal()
  } catch {
    dialogRef.value.setAttribute('open', '')
  }
}

function previous() {
  if (!hasMultiple.value) return
  currentIndex.value = (currentIndex.value - 1 + gallery.value.length) % gallery.value.length
  zoom.value = 1
}

function next() {
  if (!hasMultiple.value) return
  currentIndex.value = (currentIndex.value + 1) % gallery.value.length
  zoom.value = 1
}

function zoomIn() {
  zoom.value = zoom.value >= 2.5 ? 2.5 : Number((zoom.value + 0.5).toFixed(1))
}

function zoomOut() {
  zoom.value = zoom.value <= 1 ? 1 : Number((zoom.value - 0.5).toFixed(1))
}

function toggleZoom() {
  zoom.value = zoom.value > 1 ? 1 : 1.5
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') { event.preventDefault(); close() }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); previous() }
  else if (event.key === 'ArrowRight') { event.preventDefault(); next() }
  else if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomIn() }
  else if (event.key === '-') { event.preventDefault(); zoomOut() }
}

function bindMediaElements() {
  const zoomHint = props.messages.zoomDiagram || 'Zoom diagram'
  for (const target of collectMediaTargets()) {
    if (boundElements.has(target)) continue
    boundElements.add(target)
    if (!target.matches('img')) {
      target.classList.add('is-zoomable-diagram')
      target.title = zoomHint
      target.tabIndex = 0
      target.setAttribute('role', 'button')
      target.setAttribute('aria-label', zoomHint)
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          void openTarget(target)
        }
      }
      target.addEventListener('keydown', onKey)
      cleanups.push(() => target.removeEventListener('keydown', onKey))
    }
    const handler = () => { void openTarget(target) }
    target.addEventListener('click', handler)
    cleanups.push(() => target.removeEventListener('click', handler))
  }
}

onMounted(() => {
  bindMediaElements()
  window.addEventListener('aurora:mermaid-rendered', bindMediaElements)
  document.addEventListener('keydown', onKeydown)
  cleanups.push(() => {
    window.removeEventListener('aurora:mermaid-rendered', bindMediaElements)
    document.removeEventListener('keydown', onKeydown)
  })
})
onUnmounted(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template>
  <dialog
    v-if="open"
    ref="dialogRef"
    class="lightbox-dialog"
    :aria-label="currentItem.alt || props.messages.closeImage"
    @close="onDialogClose"
    @click.self="close"
  >
    <div class="lightbox-toolbar">
      <span v-if="hasMultiple" class="lightbox-counter">{{ currentIndex + 1 }} / {{ gallery.length }}</span>
      <button
        class="lightbox-tool-btn"
        type="button"
        :disabled="zoom <= 1"
        :aria-label="props.messages.zoomOut || 'Zoom out'"
        @click="zoomOut"
      >−</button>
      <button
        class="lightbox-tool-btn"
        type="button"
        :disabled="zoom >= 2.5"
        :aria-label="props.messages.zoomIn || 'Zoom in'"
        @click="zoomIn"
      >+</button>
      <button class="lightbox-close" type="button" :aria-label="props.messages.closeImage" @click="close">×</button>
    </div>

    <button
      v-if="hasMultiple"
      class="lightbox-nav lightbox-nav--prev"
      type="button"
      :aria-label="props.messages.previousImage || 'Previous image'"
      @click="previous"
    >‹</button>

    <img
      :src="currentItem.src"
      :alt="currentItem.alt"
      :class="{
        'lightbox-image--vector': currentItem.vectorLike,
        'lightbox-image--zoomed': zoom > 1,
      }"
      :style="{ transform: `scale(${zoom})` }"
      @click="toggleZoom"
    />

    <button
      v-if="hasMultiple"
      class="lightbox-nav lightbox-nav--next"
      type="button"
      :aria-label="props.messages.nextImage || 'Next image'"
      @click="next"
    >›</button>
  </dialog>
</template>
