<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import type { AuroraMessages } from '../lib/i18n'

const props = defineProps<{ messages: Pick<AuroraMessages, 'closeImage'> }>()
const open = ref(false)
const image = ref('')
const alt = ref('')
const dialogRef = ref<HTMLDialogElement>()
const cleanups: (() => void)[] = []

function close() {
  if (dialogRef.value?.open) {
    try { dialogRef.value.close() } catch { /* ignore already-closed dialog */ }
  }
  open.value = false
}

async function openImage(element: HTMLImageElement) {
  image.value = element.currentSrc || element.src
  alt.value = element.alt
  open.value = true
  await nextTick()
  if (!dialogRef.value) return
  try {
    if (!dialogRef.value.open) dialogRef.value.showModal()
  } catch {
    dialogRef.value.setAttribute('open', '')
  }
}

function onKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') close()
}

onMounted(() => {
  const images = [...document.querySelectorAll<HTMLImageElement>('.post-html img')]
  for (const element of images) {
    const handler = () => { void openImage(element) }
    element.addEventListener('click', handler)
    cleanups.push(() => element.removeEventListener('click', handler))
  }
  document.addEventListener('keydown', onKeydown)
  cleanups.push(() => document.removeEventListener('keydown', onKeydown))
})

onUnmounted(() => cleanups.forEach((cleanup) => cleanup()))
</script>

<template>
  <dialog ref="dialogRef" v-if="open" class="lightbox-dialog" @click.self="close" @close="open = false" @cancel.prevent="close">
    <button class="lightbox-close" type="button" :aria-label="props.messages.closeImage" @click="close">×</button>
    <img :src="image" :alt="alt" />
  </dialog>
</template>
