<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Maximize2, Minus, Plus, Scan } from '@lucide/vue'
import type { bracketImage } from '../game/bracketImage'

const props = defineProps<{
  chart: Omit<ReturnType<typeof bracketImage>, 'svg' | 'heading'> & { heading?: string }
  source: string
  large?: boolean
}>()
const emit = defineEmits<{ expand: [] }>()
const viewport = ref<HTMLElement>()
const width = ref(0)
const height = ref(0)
const scale = ref(0)
const fit = computed(() => Math.min(width.value / props.chart.width, height.value / props.chart.height))
const maxScale = computed(() => Math.max(2, fit.value * 2))
const displayScale = computed(() => scale.value || fit.value)
let observer: ResizeObserver | undefined
let drag: { pointer: number; x: number; y: number } | undefined

function center(x: number, y: number) {
  const box = viewport.value
  if (!box) return
  box.scrollLeft = x * displayScale.value - box.clientWidth / 2
  box.scrollTop = y * displayScale.value - box.clientHeight / 2
}

function resize() {
  const box = viewport.value
  if (!box || (width.value === box.offsetWidth && height.value === box.offsetHeight)) return
  width.value = box.offsetWidth
  height.value = box.offsetHeight
  const across = width.value / props.chart.width
  scale.value = props.large ? Math.max(fit.value, 1) : across > fit.value * 1.5 ? across : 0
  nextTick(() => center(props.chart.cx, props.chart.cy))
}

async function zoom(factor: number) {
  const box = viewport.value
  if (!box) return
  const middleX =
    box.scrollWidth <= box.clientWidth
      ? props.chart.cx
      : (box.scrollLeft + box.clientWidth / 2) / displayScale.value
  const middleY =
    box.scrollHeight <= box.clientHeight
      ? props.chart.cy
      : (box.scrollTop + box.clientHeight / 2) / displayScale.value
  const target = Math.min(maxScale.value, displayScale.value * factor)
  scale.value = target <= fit.value ? 0 : target
  await nextTick()
  center(middleX, middleY)
}

function startDrag(e: PointerEvent) {
  const box = viewport.value
  if (!box || !props.source || !scale.value || e.button !== 0 || e.pointerType !== 'mouse') return
  box.setPointerCapture(e.pointerId)
  drag = { pointer: e.pointerId, x: box.scrollLeft + e.clientX, y: box.scrollTop + e.clientY }
}
function pan(e: PointerEvent) {
  if (!viewport.value || drag?.pointer !== e.pointerId) return
  viewport.value.scrollTo(drag.x - e.clientX, drag.y - e.clientY)
}

onMounted(() => {
  observer = new ResizeObserver(resize)
  observer.observe(viewport.value!)
  resize()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="bracket-view" :class="{ large }">
    <div class="bracket-tools">
      <slot />
      <div class="zoom" role="group" aria-label="Масштаб сетки">
        <button
          class="circle"
          aria-label="Уменьшить"
          title="Уменьшить"
          :disabled="!source || displayScale <= fit"
          @click="zoom(0.65)"
        >
          <Minus />
        </button>
        <button
          class="circle"
          aria-label="Показать всю сетку"
          title="Показать всю сетку"
          :disabled="!source"
          @click="zoom(0)"
        >
          <Scan />
        </button>
        <button
          class="circle"
          aria-label="Увеличить"
          title="Увеличить"
          :disabled="!source || displayScale >= maxScale"
          @click="zoom(1.6)"
        >
          <Plus />
        </button>
        <button
          v-if="!large"
          class="circle"
          aria-label="Развернуть сетку"
          title="Развернуть сетку"
          :disabled="!source"
          @click="emit('expand')"
        >
          <Maximize2 />
        </button>
      </div>
    </div>
    <div
      class="bracket-frame"
      ref="viewport"
      :style="{ aspectRatio: chart.width + '/' + chart.height }"
      :class="{ magnified: source && scale > fit }"
      role="region"
      aria-label="Турнирная сетка"
      tabindex="0"
      @pointerdown="startDrag"
      @lostpointercapture="drag = undefined"
      @pointermove="pan"
    >
      <img
        v-if="source"
        :src="source"
        @load="center(chart.cx, chart.cy)"
        :alt="chart.heading"
        :width="chart.width"
        :height="chart.height"
        :style="{ width: width ? Math.floor(chart.width * displayScale) + 'px' : '100%' }"
        draggable="false"
      />
      <span v-else class="loading" role="status"><slot name="loading" /></span>
    </div>
  </div>
</template>

<style scoped>
.bracket-view {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.bracket-tools,
.zoom {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bracket-tools {
  justify-content: space-between;
  flex-wrap: wrap;
}
.zoom .circle {
  width: 39px;
}
.zoom svg {
  width: 18px;
}
.bracket-frame {
  width: 100%;
  max-height: min(74svh, 900px);
  min-height: min(44svh, 160px);
  display: flex;
  border-radius: 20px;
  overflow: auto;
  background: #17121e;
  scrollbar-width: thin;
  scrollbar-color: #9e789b #21182c;
  touch-action: pan-x pan-y pinch-zoom;
}
.loading {
  margin: auto;
  color: #e1d8e8;
  font-variant-numeric: tabular-nums;
}
.bracket-frame img {
  flex: none;
  height: auto;
  max-width: none;
  margin: auto;
  user-select: none;
  pointer-events: none;
}
.bracket-frame.magnified {
  cursor: grab;
}
.bracket-frame.magnified:active {
  cursor: grabbing;
}
.large {
  height: 100%;
  gap: 0;
}
.large .bracket-tools {
  padding: 14px 74px 14px 18px;
  min-height: 72px;
}
.large .bracket-frame {
  flex: 1;
  min-height: 0;
  max-height: none;
  border-radius: 0;
  overscroll-behavior: contain;
}
@media (max-width: 580px) {
  .bracket-tools {
    justify-content: center;
    gap: 12px;
  }
  .zoom .circle {
    width: 36px;
  }
  .bracket-frame {
    border-radius: 14px;
  }
  .large .bracket-tools {
    justify-content: start;
  }
}
</style>
