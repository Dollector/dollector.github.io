<script lang="ts">
export const profileThemes = [
  { name: 'Розовый', color: '#cd396e' },
  { name: 'Сиреневый', color: '#9659c5' },
  { name: 'Голубой', color: '#397cbf' },
  { name: 'Бирюзовый', color: '#16877f' },
  { name: 'Медный', color: '#bf612f' },
  { name: 'Сливовый', color: '#623855' },
] as const
const letters = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ru') : undefined
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ReferenceImage from '../reference/ReferenceImage.vue'
import { hasPhoto, productIndex } from '../reference/collections'
import { portraitPath } from '../game/deck'
import Spark from './Spark.vue'

const props = defineProps<{ name: string; avatar: string; theme: number }>()
const initial = computed(() => {
  const name = props.name.trim()
  return letters?.segment(name).containing(0)?.segment ?? [...name][0]
})
const failed = ref('')
</script>

<template>
  <span
    class="portrait"
    :style="{ '--color': (profileThemes[theme] ?? profileThemes[0]).color }"
    aria-hidden="true"
  >
    <ReferenceImage v-if="productIndex.has(avatar) && hasPhoto(avatar)" :id="avatar" />
    <img
      v-else-if="avatar && hasPhoto(avatar) && failed !== avatar"
      :key="avatar"
      :src="portraitPath(avatar)"
      alt=""
      @error="failed = avatar"
    />
    <svg v-else-if="initial" viewBox="0 0 100 100">
      <text x="50" y="68" text-anchor="middle" fill="currentColor">{{ initial }}</text>
    </svg>
    <Spark v-else class="spark" />
  </span>
</template>

<style scoped>
.portrait {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  overflow: hidden;
  background: linear-gradient(145deg, var(--panel), color-mix(in srgb, var(--color) 32%, var(--panel)));
  color: color-mix(in srgb, var(--color) 45%, var(--ink));
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--color) 85%, var(--ink));
}
:deep(.picture),
img {
  width: 90%;
  height: auto;
  border-radius: inherit;
  aspect-ratio: 1;
  object-fit: cover;
}
svg {
  width: 100%;
  font: 670 54px var(--serif);
  text-transform: uppercase;
}
.spark {
  width: 43%;
}
</style>
