<script setup lang="ts">
import { cards } from '../game/deck'
import ReferenceImage from '../reference/ReferenceImage.vue'
defineProps<{ id: string | undefined; priority?: boolean; large?: boolean }>()
</script>
<template>
  <span class="art" :style="id ? { '--tint': cards[id]!.color } : undefined">
    <ReferenceImage v-if="id" :key="id" :id :priority :large />
    <span v-else class="picture"></span>
    <span class="inner-line"></span>
  </span>
</template>
