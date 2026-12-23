<script setup lang="ts">
import { cards } from '../game/deck'
import EditionDetail from '../reference/EditionDetail.vue'

defineProps<{ id: string }>()
const emit = defineEmits<{ close: [] }>()
</script>
<template>
  <EditionDetail :key="id" :active="cards[id]!" @close="emit('close')" />
</template>
