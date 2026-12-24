<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { brandMark } from '../art/brand'
import Spark from './Spark.vue'

defineProps<{ name: string; created: boolean }>()
const emit = defineEmits<{ done: [] }>()
const dialog = ref<HTMLDialogElement>()
const stars = [
  [6, 48, 4],
  [19, 76, 8],
  [28, 17, 5],
  [38, 92, 3],
  [66, 6, 5],
  [74, 72, 4],
  [84, 32, 8],
  [94, 65, 3],
]
let timer: number
let closing = false

async function finish() {
  const el = dialog.value
  if (!el || closing) return
  closing = true
  window.clearTimeout(timer)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && el.animate) {
    await el
      .animate([{ opacity: 0 }], { duration: 230, easing: 'ease-out', fill: 'forwards' })
      .finished.catch(() => {})
  }
  if (el.open) emit('done')
}

onMounted(() => {
  dialog.value?.showModal()
  timer = window.setTimeout(finish, 3200)
})
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  dialog.value?.close()
})
</script>

<template>
  <dialog ref="dialog" class="welcome" aria-labelledby="welcome-message" @cancel.prevent="finish">
    <div class="greeting">
      <div class="emblem" aria-hidden="true">
        <svg class="heart" :viewBox="brandMark.viewBox">
          <g :transform="brandMark.transform">
            <path v-for="path in brandMark.paths" :key="path.d" v-bind="path" />
          </g>
        </svg>
        <Spark
          v-for="([x, y, size], i) in stars"
          :key="i"
          class="star"
          :style="{
            left: x + '%',
            top: y + '%',
            width: size + '%',
            animationDelay: 220 + i * 95 + 'ms',
          }"
        />
      </div>
      <h2 id="welcome-message">
        {{ created ? 'Добро пожаловать, моя радость' : 'С возвращением, моя радость' }}
        <span :class="{ long: [...name].length > 15 }"
          ><bdi>{{ name }}</bdi
          >!</span
        >
      </h2>
      <button type="button" class="link" @click="finish">Продолжить</button>
    </div>
  </dialog>
</template>

<style scoped>
dialog.welcome[open] {
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  border-radius: 0;
  background: radial-gradient(ellipse at 50% 40%, var(--soft), var(--paper) 72%);
  box-shadow: none;
  animation: arrive 230ms ease-out;
}
.welcome::backdrop {
  background: transparent;
  backdrop-filter: none;
}
.greeting {
  display: grid;
  place-items: center;
  align-content: center;
  gap: clamp(12px, 4vmin, 42px);
  min-height: 100%;
  text-align: center;
  padding: max(20px, env(safe-area-inset-top)) 6vw max(20px, env(safe-area-inset-bottom));
}
.emblem {
  position: relative;
  display: grid;
  place-items: center;
  width: min(74vw, 58vmin, 440px);
  aspect-ratio: 2.5;
}
.heart {
  width: 31%;
  filter: drop-shadow(0 10px 14px #b3225926);
}
.star {
  position: absolute;
  color: var(--accent);
  translate: -50% -50%;
}
.star:nth-child(odd) {
  color: #dc9751;
}
h2 {
  font-size: clamp(24px, 4.7vmin, 48px);
  font-weight: 550;
  line-height: 1.24;
  text-wrap: balance;
  max-width: 20em;
}
h2 span {
  display: block;
  margin-top: 0.1em;
  font-size: clamp(38px, 9.5vmin, 92px);
  font-weight: 700;
  color: var(--accent);
  letter-spacing: -0.04em;
  max-width: 88vw;
}
h2 .long {
  font-size: clamp(28px, 6.7vmin, 62px);
}
.link {
  min-height: 44px;
  padding-inline: 18px;
  border-radius: 22px;
}
@media (prefers-reduced-motion: no-preference) {
  .heart {
    animation: beat 1.45s both;
  }
  .star {
    animation: twinkle 1.2s ease-in-out 2 both;
  }
  h2 {
    animation: rise 620ms 200ms var(--ease) both;
  }
  h2 span {
    animation: rise 720ms 460ms var(--ease) both;
  }
}
@keyframes arrive {
  from {
    opacity: 0;
  }
}
@keyframes rise {
  from {
    transform: translateY(14px);
    opacity: 0;
  }
}
@keyframes beat {
  0% {
    transform: scale(0.5) rotate(-17deg);
    opacity: 0;
  }
  33%,
  68% {
    transform: scale(1.09) rotate(4deg);
  }
  52% {
    transform: scale(0.96);
  }
}
@keyframes twinkle {
  0%,
  100% {
    transform: rotate(-20deg) scale(0.5);
    opacity: 0.35;
  }
  50% {
    transform: rotate(20deg) scale(1);
    opacity: 1;
  }
}
</style>
