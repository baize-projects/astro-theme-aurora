<script setup lang="ts">
interface Props {
  urls: string[]
  randomLabel: string
  applyLabel: string
  showApply?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showApply: false,
})

function visitRandom() {
  if (props.urls.length === 0) return
  const index = Math.floor(Math.random() * props.urls.length)
  const target = props.urls[index]
  if (target) window.open(target, '_blank', 'noopener,noreferrer')
}

function scrollToApply() {
  const target = document.getElementById('link-apply') || document.getElementById('comments')
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div v-if="props.urls.length > 0 || props.showApply" class="links-hero__actions">
    <button
      v-if="props.urls.length > 0"
      type="button"
      class="links-action-btn links-action-btn--ghost"
      @click="visitRandom"
    >{{ props.randomLabel }}</button>
    <button
      v-if="props.showApply"
      type="button"
      class="links-action-btn links-action-btn--primary"
      @click="scrollToApply"
    >{{ props.applyLabel }}</button>
  </div>
</template>
