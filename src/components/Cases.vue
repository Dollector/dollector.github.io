<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { Check, ChevronRight, Info, RotateCcw, History } from '@lucide/vue'
import { caption, cards, casePool, lines, tiers } from '../game/deck'
import {
  cases,
  caseOdds,
  newCases,
  openBox,
  CASE_VERSION,
  MAX_BATCH,
  MAX_OPENINGS,
  type BoxGame,
} from '../game/cases'
import { tierColors } from '../game/caseReel'
import { countText } from '../reference/search'
import Art from './Art.vue'
import CaseOpening from './CaseOpening.vue'
import FacetPicker from './FacetPicker.vue'
import Jewel from './Jewel.vue'
import Modal from './Modal.vue'

const props = defineProps<{ game: BoxGame; challenge: boolean; name?: string }>()
const emit = defineEmits<{ update: [game: BoxGame]; detail: [id: string]; replay: []; reset: [] }>()
const percent = new Intl.NumberFormat('ru', { style: 'percent', maximumFractionDigits: 3 })
const available = computed(() =>
  cases.map((item) => ({ ...item, pool: casePool(item.pool, props.game.series) })),
)
const active = ref(props.game.history.at(-1)?.box ?? props.game.first)
const box = computed(() => available.value[active.value]!)
const odds = computed(() => caseOdds(box.value.pool, props.game.version))
const onlyRare = computed(() => !odds.value.normal[0] && !odds.value.normal[1])
const chances = ref(false)
const before = shallowRef<BoxGame>()
const displayed = computed(() => before.value ?? props.game)
const rewards = computed(() =>
  before.value ? props.game.history.slice(before.value.history.length) : [],
)
const quantity = ref(1)
const limit = computed(() => Math.min(MAX_BATCH, MAX_OPENINGS - displayed.value.history.length))
const count = computed(() => Math.min(quantity.value, limit.value))
const quantityLabel = computed(() =>
  limit.value === 1 ? 'В партии осталась одна шкатулка' : `Количество шкатулок от 1 до ${limit.value}`,
)
const guaranteed = computed(() => displayed.value.pity >= 9)
const guaranteeLabel = computed(() => {
  if (onlyRare.value) return 'Все выпуски в шкатулке редкие или выше'
  if (!odds.value.guaranteed) return 'Гарантия недоступна для выбранных линеек'
  return guaranteed.value ? 'Следующая кукла редкая или выше' : 'До гарантированной редкой или выше'
})

function choose(index: number) {
  active.value = index
  if (!props.game.history.length && !props.challenge) emit('update', { ...props.game, first: index })
}
function filter(series: string[]) {
  active.value = 0
  emit('update', newCases(series, 0, props.game.seed, props.game.version))
}
function cycle() {
  quantity.value = count.value === limit.value ? 1 : count.value + 1
}
function open() {
  if (before.value || !count.value || !box.value.pool.length) return
  const next = openBox(props.game, active.value, count.value)
  before.value = props.game
  emit('update', next)
}
function detail(id: string) {
  if (rewards.value.length === 1) before.value = undefined
  emit('detail', id)
}
</script>

<template>
  <section class="cases">
    <header class="case-heading">
      <h1>
        Шкатулки<bdi v-if="name"> · {{ name }}</bdi>
      </h1>
      <button
        v-if="displayed.history.length || challenge || game.version !== CASE_VERSION"
        class="link"
        @click="emit('reset')"
      >
        <RotateCcw />Новая партия
      </button>
    </header>
    <FacetPicker
      v-if="!displayed.history.length && !challenge"
      :model-value="game.series"
      @update:model-value="filter"
      title="Линейки"
      placeholder="Найти линейку"
      :options="lines"
    />
    <p v-else class="hint">{{ game.series.length ? game.series.join(' · ') : 'Все линейки' }}</p>
    <p v-if="game.version !== CASE_VERSION" class="hint">
      Здесь действуют старые правила редкости. Чтобы играть по шкале из каталога, начни новую партию.
    </p>
    <div class="boxes" role="group" aria-label="Выбери шкатулку">
      <button
        v-for="(item, i) in available"
        :key="item.name"
        class="case"
        :style="{ '--glaze': item.color, '--hue': item.hue + 'deg' }"
        :aria-pressed="active === i"
        :disabled="!item.pool.length"
        @click="choose(i)"
      >
        <span class="case-art"><Jewel /></span>
        <span class="case-info">
          <span class="case-title">{{ item.name }}</span>
          <span class="case-total">
            {{ item.pool.length ? countText(item.pool.length) : 'Нет выпусков' }}
          </span>
        </span>
        <span class="selection" aria-hidden="true"><Check v-if="active === i" /></span>
      </button>
    </div>
    <div class="playbar">
      <div class="pity">
        <strong>{{ guaranteeLabel }}</strong>
        <div v-if="!onlyRare" class="meter" aria-hidden="true">
          <i v-for="i in 10" :key="i" :class="{ filled: i <= displayed.pity }" />
        </div>
        <small v-if="!onlyRare">{{ displayed.pity }} / 10</small>
      </div>
      <div class="buttons">
        <button class="secondary" @click="chances = true"><Info />Шансы</button>
        <div v-if="limit" class="open-controls">
          <button
            class="secondary multiplier"
            :class="{ multiple: count > 1 }"
            :disabled="!!before || limit === 1"
            :aria-label="`×${count}. ${quantityLabel}`"
            :title="quantityLabel"
            @click="cycle"
          >
            ×{{ count }}
          </button>
          <button class="primary" :disabled="!!before || !box.pool.length" @click="open">Открыть</button>
        </div>
        <button v-else class="primary" @click="emit('replay')">Итоги партии</button>
      </div>
    </div>
    <div v-if="displayed.history.length" class="recents">
      <div class="recent-title">
        <h2>Открыто · {{ displayed.history.length }}</h2>
        <button class="secondary" @click="emit('replay')">
          <History />История открытий<ChevronRight />
        </button>
      </div>
      <div class="recent-grid">
        <button
          v-for="(entry, i) in displayed.history.slice(-4).reverse()"
          :key="i"
          class="record"
          @click="detail(entry.id)"
        >
          <Art :id="entry.id" />
          <span
            ><strong>{{ cards[entry.id]!.name }}</strong
            ><small>{{ caption(cards[entry.id]!) }}</small
            ><b>{{ tiers[entry.tier] }}</b></span
          >
        </button>
      </div>
    </div>
    <CaseOpening
      v-if="before && rewards.length"
      :before="before"
      :rewards="rewards"
      :pool="box.pool"
      @close="before = undefined"
      @detail="detail"
    />
    <Modal v-if="chances" title="Шансы" @close="chances = false">
      <div class="odds">
        <h2>Шансы · {{ box.name }}</h2>
        <p v-if="game.version === 1">В этой партии редкость выпадает отдельно от куклы.</p>
        <p v-else>
          Шансы зависят от шкатулки и выбранных линеек. При одинаковой редкости у нового выпуска вдвое
          больше шансов, чем у повтора.
        </p>
        <table>
          <thead>
            <tr>
              <th>Редкость</th>
              <th>{{ odds.guaranteed && !onlyRare ? 'Обычно' : 'Шанс' }}</th>
              <th v-if="odds.guaranteed && !onlyRare">С гарантией</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(tier, i) in tiers" :key="tier">
              <th scope="row"><i :style="{ backgroundColor: tierColors[i] }" />{{ tier }}</th>
              <td>{{ odds.normal[i] ? percent.format(odds.normal[i]!) : '—' }}</td>
              <td v-if="odds.guaranteed && !onlyRare">
                {{ odds.guaranteed[i] ? percent.format(odds.guaranteed[i]!) : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!odds.guaranteed">
          Здесь доступны только обычные или необычные выпуски. Гарантия сохранится до открытия шкатулки с
          редкими выпусками или выше.
        </p>
        <p v-else-if="!onlyRare">
          После девяти открытий подряд без редкой куклы следующее открытие гарантирует редкую или выше.
          Счётчик общий для всех шкатулок и обнуляется при таком выпадении.
        </p>
      </div>
    </Modal>
  </section>
</template>

<style scoped>
.case-heading,
.playbar,
.recent-title,
.buttons,
.record {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.case-heading,
.playbar,
.recent-title {
  justify-content: space-between;
}
.case-heading {
  margin: 18px 0 16px;
}
.case-heading h1 {
  overflow-wrap: anywhere;
}
.case-heading bdi {
  font-weight: 550;
  font-style: italic;
  color: var(--accent);
}
.case-heading h1,
.recent-title h2,
.odds h2,
.odds p {
  margin: 0;
}
.boxes {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: clamp(10px, 1.4vw, 20px);
  margin-top: 18px;
}
.case {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1px solid var(--line);
  gap: 8px;
  padding: clamp(12px, 1.3vw, 20px);
  overflow-wrap: anywhere;
  border-radius: clamp(16px, 2.1vw, 28px);
  background:
    radial-gradient(
      ellipse at 50% 34%,
      color-mix(in srgb, var(--glaze) 24%, transparent),
      transparent 65%
    ),
    var(--panel);
  transition:
    box-shadow 0.25s,
    border-color 0.25s;
}
.case[aria-pressed='true'] {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
}
.selection {
  display: grid;
  place-items: center;
  position: absolute;
  right: 14px;
  top: 14px;
  width: 24px;
  height: 24px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--panel);
}
.case[aria-pressed='true'] .selection {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--paper);
}
.selection svg {
  width: 16px;
  height: 16px;
}
.case-art {
  display: grid;
  place-items: center;
  aspect-ratio: 240/210;
  width: min(78%, 226px);
  transition: transform 0.28s;
}
.case-art .jewel {
  display: block;
  width: 100%;
  height: auto;
  filter: hue-rotate(var(--hue)) drop-shadow(0 10px 8px #2a0a2422);
}
.case-info {
  container-type: inline-size;
  width: 100%;
  display: grid;
  gap: inherit;
}
.case-title {
  font: 600 min(11.5cqi, clamp(1.25rem, 2vw, 1.8rem))/1.2 var(--serif);
}
.record small {
  color: var(--muted);
  font-size: 0.84rem;
}
.case-total {
  color: var(--accent);
  font-weight: 800;
  font-size: 0.81rem;
  padding-top: 5px;
  font-variant-numeric: tabular-nums;
}
.playbar {
  margin-top: 22px;
  gap: 20px;
}
.open-controls {
  display: flex;
  gap: 8px;
}
.open-controls .multiplier {
  width: 60px;
  padding-inline: 0;
  font-variant-numeric: tabular-nums;
}
.multiplier.multiple {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--soft);
}
.pity {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 12px;
  flex: 1 1 270px;
  max-width: 400px;
  font-size: 0.89rem;
}
.pity strong {
  grid-column: span 2;
}
.pity small {
  font-weight: 700;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.meter {
  display: flex;
  gap: 4px;
}
.meter i {
  height: 6px;
  flex: 1;
  background: var(--line);
  border-radius: 10px;
}
.meter .filled {
  background: var(--accent);
}
.recents {
  border-top: 1px solid var(--line);
  margin-top: clamp(28px, 4vw, 58px);
  padding-top: 24px;
}
.recent-title {
  margin-bottom: 20px;
}
.recent-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(270px, 100%), 1fr));
  gap: 12px;
}
.record {
  flex-wrap: nowrap;
  text-align: left;
  border-radius: 16px;
  padding: 8px;
  background: var(--panel);
  border: 1px solid var(--line);
  transition: border-color 0.2s;
}
.record:hover {
  border-color: var(--accent);
}
.record .art {
  position: relative;
  display: block;
  flex: 0 0 min(48%, 168px);
  aspect-ratio: 4/5;
  border-radius: 10px;
  overflow: hidden;
}
.record span:not(.art) {
  display: grid;
  gap: 2px;
  overflow-wrap: anywhere;
}
.record b {
  color: var(--accent);
  font-size: 0.78rem;
}
.odds {
  display: grid;
  gap: 12px;
  padding: clamp(20px, 5vw, 36px);
}
.odds h2 {
  padding-right: 34px;
}
.odds p {
  line-height: 1.55;
  color: var(--muted);
  font-size: 0.92rem;
}
.odds table {
  width: 100%;
  font-size: clamp(0.72rem, 2.6vw, 0.88rem);
  font-variant-numeric: tabular-nums;
  border-collapse: collapse;
  overflow-wrap: anywhere;
}
.odds th,
.odds td {
  text-align: right;
  border-bottom: 1px solid var(--line);
  padding: 8px 0 8px 4px;
}
.odds th:first-child {
  text-align: left;
  padding-left: 0;
}
.odds thead th {
  color: var(--accent);
}
.odds th i {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 8px;
  transform: rotate(45deg);
  border-radius: 1px;
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .case:enabled:hover .case-art {
    transform: translateY(-4px) scale(1.03);
  }
}
@media (max-width: 960px) {
  .boxes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .case:first-child {
    grid-column: 1 / -1;
  }
}
@media (min-width: 621px) and (max-width: 960px), (max-width: 340px) {
  .boxes .case {
    display: grid;
    grid-template-columns: clamp(54px, 12vw, 96px) minmax(0, 1fr);
    text-align: left;
    gap: 3px 8px;
    padding: 8px 40px 8px 8px;
    background-position: top left;
  }
  .boxes .case-art {
    width: 100%;
  }
  .boxes .selection {
    right: 12px;
    top: calc(50% - 12px);
  }
}
@media (min-width: 341px) and (max-width: 620px) {
  .case {
    gap: 4px;
    padding: 9px;
  }
  .case-art {
    width: clamp(66px, 20vw, 94px);
  }
  .case:first-child {
    display: grid;
    grid-template-columns: auto 1fr;
    text-align: left;
    gap: 2px 14px;
  }
  .selection {
    right: 7px;
    top: 7px;
    width: 21px;
    height: 21px;
  }
}
@media (max-width: 700px) {
  .case-title {
    font-size: min(11.5cqi, 1.12rem);
  }
  .case-total {
    padding-top: 0;
    font-size: 0.72rem;
  }
  .playbar {
    justify-content: center;
  }
  .pity {
    max-width: none;
    flex-basis: 100%;
  }
  .buttons {
    justify-content: center;
    gap: 8px;
  }
  .buttons button {
    padding: 10px 15px;
    font-size: 0.84rem;
  }
}
@media (max-width: 340px) {
  .boxes {
    grid-template-columns: minmax(0, 1fr);
  }
  .case-title {
    font-size: min(11.5cqi, 1.08rem);
  }
}
</style>
