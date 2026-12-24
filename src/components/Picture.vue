<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { ImageOff } from '@lucide/vue'
const props = defineProps<{
  src: string
  fallback?: string | string[]
  eager?: boolean
  alt: string
  priority?: boolean
  srcset?: string
  sizes?: string
}>()
const ready = ref(false)
const failed = ref(false)
const emit = defineEmits<{ settled: [] }>()
const sources = computed(() => [...new Set([props.src].concat(props.fallback ?? []))])
const attempt = ref(0)
const img = ref<HTMLImageElement>()
let version = 0
watch(
  () => props.src,
  () => {
    version++
    ready.value = false
    failed.value = false
    attempt.value = 0
  },
)
function handleError(event?: Event) {
  if (failed.value || (event && event.currentTarget !== img.value)) return
  version++
  ready.value = false
  if (attempt.value + 1 < sources.value.length) attempt.value++
  else {
    failed.value = true
    emit('settled')
  }
}
async function reveal() {
  const image = img.value
  const rev = version
  if (!image?.complete) return
  if (!image.naturalWidth) return handleError()
  try {
    await image.decode()
  } catch {}
  if (rev === version && image.naturalWidth && !ready.value) {
    ready.value = true
    emit('settled')
  }
}
onMounted(reveal)
</script>
<template>
  <span class="picture" :class="{ loaded: ready, failed }">
    <img
      ref="img"
      :key="sources[attempt]"
      :src="sources[attempt]"
      :alt="alt"
      :srcset="attempt ? undefined : srcset"
      :sizes="sizes"
      :loading="priority || eager ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : 'auto'"
      decoding="async"
      @load="reveal"
      @error="handleError"
    />
    <span v-if="failed" class="broken"><ImageOff />Снимок недоступен</span>
  </span>
</template>
