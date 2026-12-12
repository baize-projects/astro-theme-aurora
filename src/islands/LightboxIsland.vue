<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import type { AuroraMessages } from '../lib/i18n'

interface GalleryItem {
  src: string
  alt: string
  vectorLike: boolean
}

const props = defineProps<{
  messages: Pick<AuroraMessages, 'closeImage'> & Partial<Pick<AuroraMessages, 'zoomIn' | 'zoomOut' | 'previousImage' | 'nextImage'>>
}>()

const open = ref(false)
const gallery = ref<GalleryItem[]>([])
const currentIndex = ref(0)
const zoom = ref(1)
const dialogRef = ref<HTMLDialogElement>()
const cleanups: (() => void)[] = []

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

function buildGallery(elements: HTMLImageElement[]): GalleryItem[] {
  return elements.map((element) => {
    const source = element.currentSrc || element.src
    return {
      src: source,
      alt: element.alt,
      vectorLike: !element.naturalWidth || /\.svg(?:$|[?#])/i.test(source),
    }
  })
}

async function openImageAt(elements: HTMLImageElement[], index: number) {
  gallery.value = buildGallery(elements)
  currentIndex.value = Math.max(0, Math.min(index, gallery.value.length - 1))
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
  zoom.value = zoom.value >= 2 ? 2 : Number((zoom.value + 0.5).toFixed(1))
}

function zoomOut() {
  zoom.value = zoom.value <= 1 ? 1 : Number((zoom.value - 0.5).toFixed(1))
}

function toggleZoom() {
  zoom.value = zoom.value > 1 ? 1 : 1.5
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') close()
  else if (event.key === 'ArrowLeft') { event.preventDefault(); previous() }
  else if (event.key === 'ArrowRight') { event.preventDefault(); next() }
  else if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomIn() }
  else if (event.key === '-') { event.preventDefault(); zoomOut() }
}

onMounted(() => {
  const images = [...document.querySelectorAll<HTMLImageElement>('.post-html img')]
  images.forEach((element, index) => {
    const handler = () => { void openImageAt(images, index) }
    element.addEventListener('click', handler)
    cleanups.push(() => element.removeEventListener('click', handler))
  })
  document.addEventListener('keydown', onKeydown)
  cleanups.push(() => document.removeEventListener('keydown', onKeydown))
})

onUnmounted(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template>
  <dialog ref="dialogRef" v-if="open" class="lightbox-dialog" @click.self="close" @close="onDialogClose" @cancel.prevent="close">
    <div class="lightbox-toolbar">
      <span v-if="hasMultiple" class="lightbox-counter">{{ currentIndex + 1 }} / {{ gallery.length }}</span>
      <button
        class="lightbox-tool-btn"
        type="button"
        :aria-label="props.messages.zoomOut || 'Zoom out'"
        :disabled="zoom <= 1"
        @click="zoomOut"
      >−</button>
      <button
        class="lightbox-tool-btn"
        type="button"
        :aria-label="props.messages.zoomIn || 'Zoom in'"
        :disabled="zoom >= 2"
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
      :class="{ 'lightbox-image--vector': currentItem.vectorLike, 'lightbox-image--zoomed': zoom > 1 }"
      :style="zoom !== 1 ? { transform: `scale(${zoom})` } : undefined"
      :src="currentItem.src"
      :alt="currentItem.alt"
      @dblclick="toggleZoom"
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
