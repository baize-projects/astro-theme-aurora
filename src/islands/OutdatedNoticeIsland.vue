<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

interface Props {
  referenceIso: string
  thresholdDays: number
  template: string
}

const props = defineProps<Props>()
const ageDays = ref(0)

const isOutdated = computed(() => ageDays.value >= props.thresholdDays)
const noticeText = computed(() => props.template.replace('{days}', String(ageDays.value)))

onMounted(() => {
  const timestamp = new Date(props.referenceIso).getTime()
  if (Number.isNaN(timestamp)) return
  ageDays.value = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000))
})
</script>

<template>
  <aside v-if="isOutdated" class="outdated-notice" role="note">
    <span class="outdated-notice__icon" aria-hidden="true">⏳</span>
    <p>{{ noticeText }}</p>
  </aside>
</template>
