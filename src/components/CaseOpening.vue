<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { FastForward } from '@lucide/vue'
import { cases, type BoxGame, type Opening } from '../game/cases'
import { tierColors } from '../game/caseReel'
import { cards, caption, tiers, portraitPath } from '../game/deck'
import Art from './Art.vue'
import CaseReel from './CaseReel.vue'
import CaseResults from './CaseResults.vue'
import Jewel from './Jewel.vue'
import Modal from './Modal.vue'
import Spark from './Spark.vue'

const props = defineProps<{ pool: string[]; before: BoxGame; rewards: Opening[] }>()
const emit = defineEmits<{ close: []; detail: [id: string] }>()
const reward = props.rewards[0]!
const box = cases[reward.box]!
const card = cards[reward.id]!
const multiple = props.rewards.length > 1
const opening = ref(!matchMedia('(prefers-reduced-motion: reduce)').matches)
const skip = ref<HTMLButtonElement>()
const done = ref<HTMLButtonElement>()
const preview = ref(false)

async function reveal() {
  if (!opening.value) return
  const moveFocus = document.activeElement === skip.value
  opening.value = false
  if (moveFocus) {
    await nextTick()
    done.value?.focus({ preventScroll: true })
  }
}
</script>

<template>
  <Modal
    wide
    :class="{ batch: rewards.length > 4 }"
    :title="multiple ? 'Открытие шкатулок' : 'Открытие шкатулки'"
    @close="emit('close')"
  >
    <div
      class="theatre"
      :class="{ opening, multiple, rare: reward.tier >= 2 }"
      :style="{
        '--glaze': box.color,
        '--gem': tierColors[reward.tier],
      }"
    >
      <h2 v-if="multiple" class="batch-title">
        <Jewel :style="{ filter: 'hue-rotate(' + box.hue + 'deg)' }" />
        {{ box.name }} <span>×{{ rewards.length }}</span>
      </h2>
      <div class="stage">
        <Transition name="depart">
          <CaseReel v-if="opening" :pool="pool" :before="before" :rewards="rewards" @land="reveal" />
        </Transition>
        <CaseResults v-if="multiple && !opening" :rewards="rewards" @detail="emit('detail', $event)" />
        <div v-if="!multiple" class="result" :inert="opening" :aria-hidden="opening">
          <div class="reward-art">
            <button
              class="reveal"
              :class="{ preview }"
              :aria-label="'Подробнее о кукле ' + card.name"
              @click="emit('detail', reward.id)"
            >
              <img v-if="!card.franchise" :src="portraitPath(reward.id)" alt="" @load="preview = true" />
              <Art :id="reward.id" priority large />
            </button>
            <template v-if="!opening">
              <Spark v-for="i in 8" :key="i" class="spark" :style="{ '--i': i }" />
            </template>
          </div>
          <div class="reward-info">
            <p class="eyebrow"><Spark />{{ tiers[reward.tier] }}<Spark /></p>
            <h2>{{ card.name }}</h2>
            <small>{{ caption(card) }}</small>
          </div>
        </div>
      </div>
      <div class="actions">
        <button v-if="opening" ref="skip" class="secondary" @click="reveal">
          <FastForward />Пропустить
        </button>
        <template v-else>
          <button v-if="!multiple" class="secondary" @click="emit('detail', reward.id)">
            Подробнее
          </button>
          <button ref="done" class="primary" @click="emit('close')">Готово</button>
        </template>
      </div>
      <span class="announcement" role="status">{{
        opening
          ? ''
          : multiple
            ? 'Открыто шкатулок · ' + rewards.length
            : card.name + ', ' + tiers[reward.tier] + ', ' + caption(card)
      }}</span>
    </div>
  </Modal>
</template>

<style scoped>
.theatre {
  --glow: var(--gem);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(14px, 2.4svh, 22px);
  padding-block: clamp(16px, 3.5svh, 36px);
  overflow: hidden;
  text-align: center;
  background: radial-gradient(
    ellipse at 50% 40%,
    color-mix(in srgb, var(--glow) 17%, transparent),
    transparent 70%
  );
}
.opening,
.multiple {
  --glow: var(--glaze);
}
.theatre.multiple {
  height: min(92dvh, 640px);
  grid-template-rows: auto minmax(0, 1fr) auto;
  padding-block: 10px clamp(10px, 2.4svh, 22px);
  gap: clamp(6px, 1.5svh, 16px);
}
dialog.batch {
  width: min(95vw, 1160px);
}
.batch .theatre {
  height: min(92dvh, 830px);
}
.batch-title {
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-inline: 52px;
  margin: 0;
  font-size: clamp(17px, 4vw, 27px);
}
.batch-title svg {
  width: clamp(34px, 7vmin, 58px);
}
.batch-title span {
  font: 750 0.8em var(--sans);
  color: var(--accent);
}
.multiple .actions button {
  min-width: 154px;
}
.stage {
  position: relative;
}
.depart-leave-active {
  pointer-events: none;
  transition:
    opacity 0.24s,
    transform 0.32s var(--ease);
}
.depart-leave-to {
  opacity: 0;
  transform: scale(1.09);
}
.result {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 20px;
  min-height: min(440px, 65svh);
  padding-inline: 5%;
}
.opening .result {
  opacity: 0;
  visibility: hidden;
}
.reward-art {
  position: relative;
  width: min(100%, 74vw, clamp(158px, 67svh - 162px, 342px));
  aspect-ratio: 4/5;
}
.rare:not(.opening) .reward-art::before {
  content: '';
  position: absolute;
  inset: -46% -70%;
  background: repeating-conic-gradient(var(--gem) 0deg, transparent 7deg 15deg);
  mask-image: radial-gradient(closest-side, black 44%, transparent);
  pointer-events: none;
  animation: rays 1.45s both;
}
.reveal {
  position: absolute;
  inset: 0;
  width: 100%;
  border: 2px solid color-mix(in srgb, var(--gem) 72%, var(--panel));
  border-radius: 22px;
  background: white;
  box-shadow: 0 16px 54px color-mix(in srgb, var(--gem) 30%, transparent);
  overflow: hidden;
}
.reveal > img {
  position: absolute;
  left: 0;
  top: 50%;
  width: 100%;
  opacity: 0;
  transform: translateY(-50%);
}
.preview > img {
  opacity: 1;
}
.reveal .art {
  height: 100%;
  background: transparent;
}
.reveal :deep(.picture img) {
  background: white;
}
.preview :deep(.picture.failed) {
  display: none;
}
.reward-info {
  display: grid;
  gap: 7px;
  justify-items: center;
  min-width: 0;
  overflow-wrap: anywhere;
}
.reward-info h2 {
  font-size: clamp(25px, 5vw, 38px);
}
.reward-info small {
  color: var(--muted);
  font-size: 0.84rem;
}
.eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  color: color-mix(in srgb, var(--gem) 55%, var(--ink));
}
.eyebrow svg {
  width: 14px;
  color: var(--gem);
}
.actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}
.announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
  overflow: hidden;
}
.theatre:not(.opening) .reveal {
  animation: rise 0.65s cubic-bezier(0.18, 0.85, 0.26, 1.12) both;
}
.theatre:not(.opening) .reward-info {
  animation: label 0.4s 0.16s var(--ease) both;
}
.spark {
  position: absolute;
  pointer-events: none;
  color: var(--gem);
  width: clamp(14px, 5vw, 30px);
  left: -9%;
  top: calc(3% + (var(--i) - 1) * 13%);
  animation: sparkle 0.85s calc(var(--i) * 40ms) both;
}
.spark:nth-child(odd) {
  left: auto;
  right: -9%;
}
.spark:nth-child(3n) {
  width: 14px;
  color: #e8ad42;
}
@keyframes rays {
  0% {
    opacity: 0;
    transform: scale(0.5) rotate(-24deg);
  }
  30% {
    opacity: 0.37;
  }
  100% {
    opacity: 0;
    transform: scale(1.13) rotate(12deg);
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(12%) scale(0.56);
  }
  40% {
    opacity: 1;
  }
  to {
    transform: none;
  }
}
@keyframes label {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
@keyframes sparkle {
  0% {
    opacity: 0;
    transform: translateY(18px) scale(0) rotate(-35deg);
  }
  45% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateY(-24px) scale(1.25) rotate(35deg);
  }
}
@media (max-width: 480px) {
  .theatre {
    padding-top: 52px;
  }
  .actions button {
    padding: 10px 14px;
    font-size: 14px;
  }
  .reward-info h2 {
    font-size: 25px;
  }
}
@media (max-width: 370px) {
  .batch-title {
    padding-inline: 12px 60px;
    overflow-wrap: anywhere;
  }
  .batch-title svg {
    display: none;
  }
}
@media (max-height: 510px) and (min-width: 500px) {
  .result {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: max(210px, 60svh);
    padding-inline: 8%;
  }
  .reward-art {
    width: min(28vw, 44svh);
    flex-shrink: 0;
  }
  .reward-info h2 {
    font-size: 26px;
  }
}
@media (max-height: 510px) {
  .theatre {
    gap: 12px;
    padding-bottom: 10px;
  }
  .actions button {
    min-height: 44px;
    padding-block: 8px;
  }
  .result {
    gap: 12px;
  }
}
</style>
