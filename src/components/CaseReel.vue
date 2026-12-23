<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { caseReels, tierColors } from '../game/caseReel'
import { cases, type BoxGame, type Opening } from '../game/cases'
import { cards, portraitPath } from '../game/deck'
import Jewel from './Jewel.vue'
import Spark from './Spark.vue'

const props = defineProps<{ pool: string[]; before: BoxGame; rewards: Opening[] }>()
const emit = defineEmits<{ land: [] }>()
const box = cases[props.rewards[0]!.box]!
const position = (index: number) => -(index + 0.5) * 100 + '%'
const reels = caseReels(props.pool, props.before, props.rewards).map(
  ({ slots, start, target, offset }) => ({
    slots,
    target,
    travel: {
      '--from': position(start),
      '--launch': position(start + 2.8),
      '--coast': position(target + offset),
      '--to': position(target),
    },
  }),
)
const multiple = reels.length > 1
const running = ref(false)
let pending = reels.reduce((total, reel) => total + reel.slots.length, 0)
let landed = 0
let timeout: ReturnType<typeof setTimeout>

function land() {
  if (++landed === reels.length) emit('land')
}

function settled(event: Event) {
  const img = event.currentTarget as HTMLImageElement
  if (img.naturalWidth) img.classList.add('ready')
  if (--pending === 0) running.value = true
}

onMounted(() => {
  timeout = setTimeout(() => (running.value = true), 480)
})
onBeforeUnmount(() => clearTimeout(timeout))
</script>

<template>
  <div
    class="reel"
    :class="{ running, multiple, paired: reels.length > 4, dense: reels.length > 7 }"
    aria-hidden="true"
  >
    <div v-if="!multiple" class="box-title">
      <Jewel :style="{ filter: 'hue-rotate(' + box.hue + 'deg)' }" />
      <h2>{{ box.name }}</h2>
    </div>
    <div v-for="({ slots, target, travel }, index) in reels" :key="index" class="rail">
      <div class="window">
        <div class="track" :style="travel" @animationend.self="land">
          <div
            v-for="(slot, i) in slots"
            :key="i"
            class="slot"
            :class="{ prize: i === target }"
            :style="{ '--gem': tierColors[slot.tier] }"
          >
            <div class="ticket">
              <div class="portrait">
                <Spark v-if="!multiple" />
                <img
                  :src="portraitPath(slot.id)"
                  :fetchpriority="i === target ? 'high' : 'auto'"
                  alt=""
                  width="192"
                  height="192"
                  decoding="async"
                  @load="settled"
                  @error="settled"
                />
              </div>
              <template v-if="!multiple">
                <strong>{{ cards[slot.id]!.name }}</strong>
                <div class="grade"><i v-for="j in slot.tier + 1" :key="j" /></div>
              </template>
            </div>
          </div>
        </div>
      </div>
      <div class="pointer"></div>
    </div>
  </div>
</template>

<style scoped>
.reel {
  --spin: 5.2s;
  --pitch: clamp(120px, min(38vw, 23svh), 186px);
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: clamp(25px, 4.5svh, 42px);
}
.box-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.box-title svg {
  width: clamp(62px, 12svh, 108px);
  animation: lift 0.62s var(--ease) both;
}
.box-title h2 {
  font-size: clamp(23px, 5.6vw, 32px);
}
@media (min-height: 650px) {
  .box-title {
    flex-direction: column;
    gap: 0;
  }
}
.rail {
  position: relative;
  width: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--glaze) 9%, transparent),
    transparent
  );
}
.rail::before,
.rail::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, #b78546 35%, #f8cf82, #b78546 65%, transparent);
}
.rail::before {
  top: 0;
}
.rail::after {
  bottom: 0;
}
.window {
  position: relative;
  overflow: hidden;
  padding-block: 34px;
  mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
}
.running .window::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    var(--panel) calc(50% - var(--pitch) * 0.58),
    transparent calc(50% - var(--pitch) * 0.5),
    transparent calc(50% + var(--pitch) * 0.5),
    var(--panel) calc(50% + var(--pitch) * 0.58)
  );
  animation: focus var(--spin) both;
}
.track {
  display: flex;
  position: relative;
  left: 50%;
  width: var(--pitch);
  transform: translate3d(var(--from), 0, 0);
}
.running .track {
  animation: roll var(--spin) both;
}
.slot {
  flex: 0 0 100%;
  min-width: 0;
  padding-inline: clamp(4px, 0.7vw, 7px);
}
.ticket {
  position: relative;
  overflow: hidden;
  border-radius: clamp(13px, 2vw, 19px);
  background:
    linear-gradient(165deg, transparent 40%, color-mix(in srgb, var(--gem) 21%, transparent)),
    var(--panel);
  border: 2px solid color-mix(in srgb, var(--gem) 76%, var(--panel));
  box-shadow: 0 5px 16px color-mix(in srgb, var(--gem) 15%, transparent);
}
.portrait {
  position: relative;
  aspect-ratio: 1;
  background: #fff;
}
.portrait svg {
  position: absolute;
  inset: 36%;
  width: 28%;
  color: color-mix(in srgb, var(--gem) 36%, white);
}
.portrait img {
  position: absolute;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.18s;
}
.portrait img.ready {
  opacity: 1;
}
.ticket strong {
  display: block;
  padding: 8px 5px 0;
  font-size: clamp(11px, 1.65vw, 14px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.grade {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 0 12px;
}
.grade i {
  width: 6px;
  height: 6px;
  border-radius: 1px;
  transform: rotate(45deg);
  background: var(--gem);
}
.pointer {
  position: absolute;
  top: -1px;
  bottom: -1px;
  left: calc(50% - 1px);
  width: 2px;
  background: linear-gradient(#f7c96a, #f7c96a00 13%, #f7c96a00 87%, #f7c96a);
  filter: drop-shadow(0 2px 3px #88441255);
}
.pointer::before,
.pointer::after {
  content: '';
  position: absolute;
  left: -14px;
  width: 30px;
  height: 36px;
  background: conic-gradient(
    from 220deg at 50% 45%,
    #a6581c,
    #ffe2a0 22%,
    #fff8c4 39%,
    #e29633 40%,
    #ffe6a1 63%,
    #b1672e 64%,
    #fac875
  );
  clip-path: polygon(50% 0, 100% 36%, 50% 100%, 0 36%);
}
.pointer::before {
  top: -12px;
}
.pointer::after {
  bottom: -12px;
  transform: rotate(180deg);
}
.running .prize {
  animation: lock var(--spin) both;
}
.prize .ticket::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(112deg, transparent 26%, #fffc, transparent 74%);
  transform: translateX(-120%);
}
.running .prize .ticket::after {
  animation: glint var(--spin) both;
}
@keyframes lift {
  from {
    opacity: 0;
    transform: translateY(14px) rotate(-12deg) scale(0.7);
  }
  65% {
    transform: translateY(-4px) rotate(4deg) scale(1.06);
  }
}
@keyframes focus {
  0%,
  88% {
    opacity: 0;
  }
  100% {
    opacity: 0.62;
  }
}
@keyframes roll {
  0% {
    transform: translate3d(var(--from), 0, 0);
    animation-timing-function: cubic-bezier(0.43, 0, 0.75, 0.47);
  }
  7% {
    transform: translate3d(var(--launch), 0, 0);
    animation-timing-function: cubic-bezier(0.19, 0.51, 0.44, 0.99);
  }
  85%,
  89% {
    transform: translate3d(var(--coast), 0, 0);
    animation-timing-function: var(--ease);
  }
  95%,
  100% {
    transform: translate3d(var(--to), 0, 0);
  }
}
@keyframes lock {
  0%,
  90% {
    transform: scale(1);
  }
  96% {
    transform: scale(1.11);
  }
  100% {
    transform: scale(1.08);
  }
}
@keyframes glint {
  0%,
  91% {
    transform: translateX(-120%);
  }
  100% {
    transform: translateX(120%);
  }
}
@media (max-height: 640px), (max-width: 480px) {
  .reel {
    gap: 26px;
  }
  .window {
    padding-block: 26px;
  }
  .pointer::before,
  .pointer::after {
    width: 24px;
    height: 28px;
    left: -11px;
  }
}
@media (max-height: 510px) {
  .box-title {
    display: none;
  }
}
@media (max-height: 440px) and (min-width: 500px) {
  .reel {
    --pitch: clamp(96px, 29svh, 116px);
  }
  .rail {
    width: calc(100% - 102px);
  }
  .window {
    padding-block: 20px;
  }
  .ticket strong {
    font-size: 10px;
  }
}
.reel.multiple {
  --space: clamp(6px, 1.3vmin, 16px);
  --columns: 1;
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
  align-items: stretch;
  gap: var(--space);
  padding: 4px var(--space);
}
@media (min-width: 630px), (min-aspect-ratio: 6/5) {
  .multiple.paired {
    --columns: 2;
  }
}
@media (min-aspect-ratio: 1/2) {
  .multiple.dense {
    --columns: 2;
  }
}
.paired .rail:last-child:nth-child(odd) {
  grid-column: 1 / -1;
  justify-self: center;
  width: calc((100% + var(--space)) / var(--columns) - var(--space));
}
.multiple .rail {
  container-type: size;
  width: 100%;
}
.multiple .window {
  --pitch: min(88cqh, 28cqw, 182px);
  display: grid;
  grid-template-columns: 100%;
  align-items: center;
  height: 100%;
  width: min(100%, var(--pitch) * 10);
  margin: auto;
  padding: 0;
}
.multiple .slot {
  padding-inline: 4%;
}
.multiple .ticket {
  border-radius: 15%;
  border-width: clamp(1px, 2cqh, 3px);
  box-shadow: none;
}
.multiple .portrait {
  background: color-mix(in srgb, var(--gem) 12%, white);
}
.multiple .pointer {
  --size: min(20cqh, 20px);
  filter: none;
}
.multiple .pointer::before,
.multiple .pointer::after {
  width: var(--size);
  height: calc(var(--size) * 1.2);
  left: calc(1px - var(--size) / 2);
}
.multiple .pointer::before {
  top: calc(var(--size) * -0.18);
}
.multiple .pointer::after {
  bottom: calc(var(--size) * -0.18);
}
</style>
