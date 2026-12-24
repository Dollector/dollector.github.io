<script setup lang="ts">
import ReferenceDetail from '../reference/ReferenceDetail.vue'
import { cards } from '../game/deck'
import EditionDetail from '../reference/EditionDetail.vue'

defineProps<{ id: string; reference?: boolean }>()
const emit = defineEmits<{ close: [] }>()
</script>
<template>
  <ReferenceDetail v-if="reference || cards[id]!.franchise" :id @close="emit('close')" />
  <EditionDetail v-else :key="id" :active="cards[id]!" @close="emit('close')" />
</template>
