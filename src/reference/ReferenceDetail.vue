<script setup lang="ts">
import Modal from '../components/Modal.vue'
import { useArticle } from './gallery'
import EditionDetail from './EditionDetail.vue'
const props = defineProps<{ id: string }>()
defineEmits<{ close: [] }>()
const { active, failed, retry } = useArticle(() => props.id)
</script>
<template>
  <EditionDetail v-if="active" :key="id" :active @close="$emit('close')" />
  <Modal v-else title="Карточка выпуска" fullscreen @close="$emit('close')">
    <div class="loading" role="status">
      <template v-if="failed"
        >Не удалось открыть карточку.<button class="secondary" @click="retry++">
          Попробовать ещё раз
        </button></template
      >
      <span v-else>Загружаем карточку…</span>
    </div>
  </Modal>
</template>
<style scoped>
.loading {
  display: grid;
  place-content: center;
  gap: 12px;
  min-height: 75dvh;
  color: var(--muted);
}
</style>
