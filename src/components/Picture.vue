<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { ImageOff } from '@lucide/vue'
const props = defineProps<{
  src: string
  fallback?: string
  alt: string
  priority?: boolean
  srcset?: string
  sizes?: string
}>()
const ready = ref(false)
const failed = ref(false)
const retry = ref(false)
const img = ref<HTMLImageElement>()
let version = 0
watch(
  () => props.src,
  () => {
    version++
    ready.value = false
    failed.value = false
    retry.value = false
  },
)
function handleError() {
  if (!retry.value && props.fallback && props.fallback !== props.src) retry.value = true
  else failed.value = true
}
async function reveal() {
  const image = img.value
  const rev = version
  if (!image?.complete) return
  if (!image.naturalWidth) return handleError()
  try {
    await image.decode()
  } catch {}
  if (rev === version && image.naturalWidth) ready.value = true
}
onMounted(reveal)
</script>
<template>
  <span class="picture" :class="{ loaded: ready, failed }">
    <img
      ref="img"
      :src="retry ? fallback : src"
      :alt="alt"
      :srcset="retry ? undefined : srcset"
      :sizes="sizes"
      :loading="priority ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : 'auto'"
      decoding="async"
      @load="reveal"
      @error="handleError"
    />
    <span v-if="failed" class="broken"><ImageOff />Снимок недоступен</span>
  </span>
</template>
