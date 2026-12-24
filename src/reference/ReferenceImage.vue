<script setup lang="ts">
import { computed, watch } from 'vue'
import { useArticle } from './gallery'
import { hasPhoto } from './collections'
import { largeImageSet, previewSources } from '../game/deck'
import Picture from '../components/Picture.vue'

const props = defineProps<{ id: string; priority?: boolean; large?: boolean; portrait?: boolean }>()
const emit = defineEmits<{ settled: [] }>()
const { active, failed } = useArticle(() => (hasPhoto(props.id) ? props.id : ''))
const sources = computed(() => (active.value ? previewSources(active.value, props.portrait) : []))
const missing = computed(() => !hasPhoto(props.id) || (!!active.value && !sources.value.length))
watch(
  () => failed.value || missing.value,
  (done) => {
    if (done) emit('settled')
  },
  { immediate: true },
)
</script>
<template>
  <Picture
    v-if="active && sources[0]"
    :key="id"
    :src="sources[0]"
    :fallback="sources.slice(1)"
    :srcset="large ? largeImageSet(active) : undefined"
    :priority
    :eager="portrait"
    :alt="portrait ? '' : active.name"
    @settled="emit('settled')"
  />
  <span v-else class="picture" :class="{ failed: missing || failed }" :aria-busy="!missing && !failed">
    <span v-if="missing" class="broken">Нет фото</span>
    <span v-else-if="failed" class="broken">Не удалось загрузить фото</span>
  </span>
  <slot v-if="active" :item="active" />
</template>
