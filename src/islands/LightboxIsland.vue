<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import type { AuroraMessages } from '../lib/i18n'
import {
  buildLightboxGallery,
  collectLightboxTargets,
  type GalleryItem,
} from '../lib/lightbox-svg'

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

async function openTarget(clicked: HTMLElement) {
  const targets = collectLightboxTargets()
  const idx = targets.indexOf(clicked)
  const built = buildLightboxGallery(targets, props.messages.zoomDiagram || 'Diagram')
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
  for (const target of collectLightboxTargets()) {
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
