<script setup lang="ts">
import { cards, imagePath, largeImageSet } from '../game/deck'
import Picture from './Picture.vue'
defineProps<{ id: string | undefined; priority?: boolean; large?: boolean }>()
</script>
<template>
  <span class="art" :style="id ? { '--tint': cards[id]!.color } : undefined">
    <Picture
      v-if="id"
      :key="id"
      :src="imagePath(id)"
      :srcset="large ? largeImageSet(id) : undefined"
      :fallback="cards[id]!.photos[0]"
      :priority="priority"
      :alt="cards[id]!.name + ', ' + cards[id]!.line"
    />
    <span v-else class="picture"></span>
    <span class="inner-line"></span>
  </span>
</template>
