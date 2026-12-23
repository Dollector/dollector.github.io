<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { X } from '@lucide/vue'
const props = defineProps<{ title: string; wide?: boolean; fullscreen?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const el = ref<HTMLDialogElement>()
const dismiss = ref(false)
let closing = false
async function close() {
  const dialog = el.value
  if (!dialog || closing) return
  closing = true
  if (!props.fullscreen && !matchMedia('(prefers-reduced-motion: reduce)').matches && dialog.animate) {
    const opening = dialog
      .getAnimations()
      .find((animation) => 'animationName' in animation && animation.animationName === 'appear')
    if (opening) {
      opening.reverse()
      await opening.finished.catch(() => {})
    } else {
      await dialog
        .animate(
          [
            { opacity: 1, transform: 'translateY(0)' },
            { opacity: 0, transform: 'translateY(6px)' },
          ],
          { duration: 145, easing: 'ease-in', fill: 'forwards' },
        )
        .finished.catch(() => {})
    }
  }
  if (dialog.open) emit('close')
}
onMounted(() => {
  el.value?.showModal()
  el.value?.scrollTo(0, 0)
})
onBeforeUnmount(() => el.value?.close())
</script>

<template>
  <dialog
    ref="el"
    :class="{ wide, fullscreen }"
    :aria-label="title"
    @cancel.prevent="close"
    @pointerdown="dismiss = $event.target === el"
    @click="dismiss && $event.target === el && close()"
  >
    <div class="modal-body">
      <button type="button" class="circle closer" aria-label="Закрыть" @click="close"><X /></button>
      <div v-if="fullscreen" class="modal-scroll"><slot /></div>
      <slot v-else />
    </div>
  </dialog>
</template>
