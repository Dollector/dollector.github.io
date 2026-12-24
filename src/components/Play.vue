<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  useSlots,
  onMounted,
  onBeforeUnmount,
  watch,
  ref,
  shallowReactive,
  shallowRef,
} from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Check,
  Crown,
  Eye,
  Heart,
  History,
  RotateCcw,
  Settings2,
  Share2,
  Ticket,
} from '@lucide/vue'
import { advance, cupStage, type Mode } from '../game/engine'
import { picturedFilter, caption, cards, imagePath, largeImageSet, type Filter } from '../game/deck'
import { createGame } from '../game/codes'
import { picturedCases } from '../game/cases'
import { newList, type DollList } from '../game/lists'
import {
  compatible,
  editionId,
  isList,
  restart,
  title,
  type SharedSave,
  type Party,
  type Playable,
} from '../game/share'
import { keep, restore, tabs, type Entry, type Tab } from '../game/tabs'
import { editionPath, legacyShare, pagePath, pageTitle, sectionOf, type Section } from '../game/routes'
import { loadArticle } from '../reference/gallery'
import { hasPhoto } from '../reference/collections'
import { articles } from '../reference/library'
import { countText } from '../reference/search'
import type { Snapshot } from '../profile/code'
import Top from './Top.vue'
import Home from './Home.vue'
import CollectionShelf from './CollectionShelf.vue'
import Start from './Start.vue'
import Detail from './Detail.vue'
import Modal from './Modal.vue'
import Cases from './Cases.vue'
import Art from './Art.vue'
import CupBracket from './CupBracket.vue'
import OpenGame from './OpenGame.vue'
import SendGame from './SendGame.vue'
import Replay from './Replay.vue'
import BoxReplay from './BoxReplay.vue'
import ListEditor from './ListEditor.vue'
import '../styles/play.css'

const ProfilePage = defineAsyncComponent(() => import('./ProfilePage.vue'))
const props = defineProps<{ initialProfile?: boolean }>()
const entries = shallowReactive<Partial<Record<Tab, Entry>>>({})
const visited = shallowRef<Snapshot>()
const request = shallowRef<{ wishlist: string[]; name?: string } | { save: string }>()
const legacy = computed(() => {
  const game = entries.wishlist?.game
  if (game?.mode === 'wishlist' && game.items.length) return game.items.map(({ id }) => id)
})
const wishTab = ref(false)
const sessions = computed(() =>
  Object.fromEntries((['build', 'cup', 'cases'] as const).map((key) => [key, entries[key]?.game])),
)
function listSize(mode: DollList['mode']) {
  const game = entries[mode]?.game
  return game && isList(game) ? game.items.length : 0
}
type Screen = Tab | 'play' | 'profile'
const screen = ref<Screen>(props.initialProfile ? 'profile' : 'play')
const catalogPage = !!useSlots().catalog
const inCatalog = computed(() => catalogPage && screen.value === 'play')
let catalogScroll = 0
const entry = computed(() =>
  screen.value === 'play' || screen.value === 'profile' ? undefined : entries[screen.value],
)
const party = computed(() => entry.value?.game)
const current = computed(() => {
  const game = party.value
  return game?.mode === 'build' || game?.mode === 'cup' ? game : undefined
})
const other = computed(() => entry.value?.other)
const guessing = computed(() => screen.value === 'guess')
const guessReady = computed(() => guessing.value && current.value?.current === null)
const replaying = computed(() => screen.value === 'replay')
const round = computed(() => current.value?.current)
const stage = computed(() => {
  const game = current.value
  return game?.mode === 'cup' && game.current
    ? cupStage(game.pool.length, game.pending.length)
    : undefined
})
const roundSection = ref<HTMLElement>()
const picks = ref<string[]>([])
const config = ref<Mode>()
const listVersion = ref(0)
const detail = ref<string>()
const input = shallowRef<{ initial?: string; compare?: Party }>()
const sending = ref(false)
const replace = shallowRef<{ run: () => void; list?: boolean }>()
const prediction = ref(false)
const predicted = computed(() => {
  const peer = other.value
  if (!entry.value?.prediction || !peer || peer.mode !== 'build') return []
  return peer.history[(current.value?.history.length ?? 0) - 1]?.picks ?? []
})
const toast = ref('')
let timer: ReturnType<typeof setTimeout>
function message(text: string) {
  clearTimeout(timer)
  toast.value = text
  timer = setTimeout(() => (toast.value = ''), 3200)
}
function closeDialogs() {
  detail.value = undefined
  config.value = undefined
  replace.value = undefined
  input.value = undefined
  prediction.value = false
  sending.value = false
}
function page(name: Screen) {
  closeDialogs()
  if (inCatalog.value) {
    if (name === 'play') return
    catalogScroll = window.scrollY
  }
  screen.value = name
  if (name !== 'profile') {
    request.value = undefined
    visited.value = undefined
    wishTab.value = false
  }
  picks.value = []
  nextTick(() => window.scrollTo({ top: inCatalog.value ? catalogScroll : 0, behavior: 'instant' }))
}
function address(name: Section, replace = false, id?: string) {
  const path = id ? editionPath(id) : pagePath(name)
  if (location.href !== location.origin + path) {
    if (replace) history.replaceState(null, '', path)
    else history.pushState(id ? { edition: id } : null, '', path)
  }
  document.title = id ? articles.get(id)!.name + ' — ' + pageTitle('catalog') : pageTitle(name)
}
function go(name: Screen) {
  address(catalogPage && name === 'play' ? 'catalog' : name)
  page(name)
}
function viewProfile(snapshot: Snapshot) {
  visited.value = snapshot
  wishTab.value = false
  address('profile', sectionOf(new URL(location.href)) === 'share')
  page('profile')
}
function toProfile(item: NonNullable<typeof request.value>) {
  request.value = item
  if (screen.value !== 'profile') visited.value = undefined
  go('profile')
}
function home() {
  go('play')
}
function route() {
  const url = new URL(location.href)
  const name = sectionOf(url)
  if (name === 'profile' || name === 'wishlist') {
    wishTab.value = name === 'wishlist'
    visited.value = undefined
    request.value = undefined
    address('profile', true)
    page('profile')
    return
  }
  if (name === 'share') {
    if (legacyShare(url)) {
      closeDialogs()
      address(inCatalog.value ? 'catalog' : screen.value, true)
      input.value = { initial: url.hash === '#code' ? undefined : url.hash }
    } else {
      if (url.href.includes('#')) {
        url.hash = ''
        history.replaceState(null, '', url.href)
      }
      page('play')
      document.title = pageTitle('share')
      input.value = { initial: url.searchParams.has('code') ? url.href : undefined }
    }
    return
  }
  if (name === 'catalog' || name === 'play') {
    if (catalogPage !== (name === 'catalog')) {
      location.replace(pagePath(name))
      return
    }
    const id = catalogPage ? editionId(url.href) : undefined
    address(name, true, id)
    page('play')
    detail.value = id
    return
  }
  address(name, true)
  if (!entries[name]) {
    if (name === 'tier') remember(name, { game: newList(name) })
    if (name === 'cases') remember(name, { game: picturedCases() })
    if (name === 'guess') remember(name, { game: createGame('build', picturedFilter()) })
  }
  page(name)
  if (!entries[name]) {
    if (name === 'build' || name === 'cup') config.value = name
    if (name === 'replay') input.value = {}
  }
}
function dismissSetup() {
  config.value = undefined
  input.value = undefined
  if (screen.value === 'profile') return
  if (!entry.value && (screen.value !== 'play' || sectionOf(new URL(location.href)) === 'share')) {
    address(catalogPage ? 'catalog' : 'play', true)
    page('play')
  }
}
function openList() {
  if (!entries.tier) remember('tier', { game: newList('tier') })
  go('tier')
}
function remember(tab: Tab, value: Entry) {
  entries[tab] = value
  if (!keep(tab, value)) message('Вкладка не сохраняет прогресс. Скопируй код перед выходом.')
}
function update(game: Playable | DollList) {
  if (screen.value === 'play' || screen.value === 'profile' || !entry.value) return
  remember(screen.value, { ...entry.value, game })
}
function rename(name: string) {
  if (
    screen.value === 'play' ||
    screen.value === 'profile' ||
    !entry.value ||
    name === (entry.value.name ?? '')
  )
    return
  remember(screen.value, { ...entry.value, name: name || undefined })
}
function startParty(value: Entry & { game: Playable | DollList }, tab: Tab = value.game.mode) {
  closeDialogs()
  const previous = entries[tab]?.game
  const run = () => {
    if (isList(value.game)) listVersion.value++
    remember(tab, value)
    go(tab)
  }
  if (previous && isList(previous)) {
    const incoming = value.game
    const same =
      isList(incoming) &&
      previous.items.length === incoming.items.length &&
      previous.items.every(({ id, rank }, index) => {
        const item = incoming.items[index]!
        return id === item.id && rank === item.rank
      })
    if (previous.items.length && !same) replace.value = { run, list: true }
    else run()
  } else if (
    previous?.history.length &&
    (previous.mode === 'cases' || (previous.mode !== 'recording' && previous.current))
  )
    replace.value = { run }
  else run()
}
function setup(mode: Mode) {
  if (!entries[mode]) config.value = mode
  else go(mode)
}
function showEdition(id: string) {
  if (input.value) dismissSetup()
  if (inCatalog.value) address('catalog', false, id)
  detail.value = id
}
function closeEdition() {
  if (inCatalog.value && history.state?.edition === detail.value) {
    history.back()
    return
  }
  if (inCatalog.value) address('catalog', true)
  detail.value = undefined
}
function begin(mode: Mode, filter: Filter) {
  startParty({ game: createGame(mode, filter) })
}
function guess(filter: Filter) {
  startParty({ game: createGame('build', filter) }, 'guess')
}
function challenge({ game, prediction, name }: SharedSave, resume = false, imported = 0) {
  if (game.mode === 'wishlist') return toProfile({ wishlist: game.items.map(({ id }) => id), name })
  if (isList(game)) return startParty({ game, name })
  if (game.mode === 'recording') return showReplay(game, undefined, name)
  if (resume) startParty({ game, name, imported })
  else
    startParty({
      game: restart(game),
      other: game.history.length ? game : undefined,
      prediction,
      name,
      otherName: game.history.length ? name : undefined,
    })
}
function showReplay(game: Party, peer?: Party, name?: string, otherName?: string, imported?: number) {
  if (!game.history.length) return
  const source =
    game === party.value ? entry.value : entries[game.mode === 'recording' ? 'replay' : game.mode]
  remember('replay', {
    game,
    other: peer,
    name: name ?? (source?.game === game ? source.name : undefined),
    imported: imported ?? (source?.game === game ? source.imported : game.history.length),
    otherName,
  })
  go('replay')
}
function compare(game: Party) {
  if (other.value && !replaying.value && compatible(game, other.value))
    showReplay(game, other.value, entry.value?.name, entry.value?.otherName)
  else input.value = { compare: game }
}
function select(id: string) {
  const m = round.value
  if (!m || prediction.value) return
  if (picks.value.includes(id)) picks.value = picks.value.filter((value) => value !== id)
  else if (m.take === 1) picks.value = [id]
  else if (picks.value.length < m.take) picks.value.push(id)
  else message('Сначала сними отметку с одной из кукол')
}
function next() {
  const game = current.value
  if (!game?.current || picks.value.length !== game.current.take) return
  const result = advance(game, picks.value)
  picks.value = []
  update(result)
  if (predicted.value.length) prediction.value = true
  if (game.mode === 'cup' && result.current && roundSection.value) {
    const top = roundSection.value.getBoundingClientRect().top
    if (top < 0) window.scrollBy(0, top - 8)
  } else window.scrollTo(0, 0)
}

const preloaded = new Set<string>()
watch(
  [round, detail, screen],
  ([m, open, view]) => {
    const g = current.value
    if (!m || open || !g || view === 'replay' || typeof window === 'undefined') return
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
    for (const id of g.pending.slice(m.ids.length, m.ids.length * 2)) {
      if (!hasPhoto(id) || preloaded.has(id)) continue
      preloaded.add(id)
      void loadArticle(id)
        .then((item) => {
          const src = imagePath(item)
          if (!src || disposed) return
          const img = new Image()
          img.fetchPriority = 'low'
          img.onerror = () => preloaded.delete(id)
          img.srcset = largeImageSet(item) ?? ''
          img.src = src
        })
        .catch(() => preloaded.delete(id))
    }
  },
  { flush: 'post' },
)

let disposed = false
onMounted(async () => {
  const previous = location.href
  const saved = await Promise.all(tabs.map(restore))
  if (disposed) return
  tabs.forEach((tab, i) => {
    entries[tab] ??= saved[i]
  })
  if (previous === location.href) route()
  window.addEventListener('popstate', route)
})
onBeforeUnmount(() => {
  disposed = true
  window.removeEventListener('popstate', route)
  clearTimeout(timer)
})
</script>
<template>
  <Top :page="inCatalog ? 'archive' : screen === 'profile' ? 'profile' : 'games'" @code="input = {}" />
  <slot v-if="inCatalog" name="catalog" :open="showEdition" />
  <main v-else class="wrap play" :class="{ running: round && !replaying }">
    <ProfilePage
      v-if="screen === 'profile'"
      :visited="visited"
      :request="request"
      :legacy="legacy"
      :wish-tab="wishTab"
      @code="input = {}"
      @clear="request = undefined"
      @open="input = { initial: $event }"
      @detail="detail = $event"
      @message="message"
    />
    <Home
      v-else-if="!party"
      :sessions="sessions"
      :tier-count="listSize('tier')"
      @list="openList"
      @play="setup"
      @setup="config = $event"
      @quick="begin('build', picturedFilter())"
      @cases="entries.cases ? go('cases') : startParty({ game: picturedCases() })"
    />
    <template v-else>
      <div class="game-nav row">
        <button class="back" @click="home">
          <ArrowLeft />{{ catalogPage ? 'К каталогу' : 'К режимам' }}
        </button>
        <span v-if="!entry?.name && !isList(party) && !replaying && party.mode !== 'cases'">{{
          guessing ? 'Прогноз' : title(party)
        }}</span>
        <div class="game-tools">
          <button class="circle compact-code" aria-label="Ввести код" @click="input = {}">
            <Ticket />
          </button>
          <button class="link send" aria-label="Поделиться" @click="sending = true">
            <Share2 /><b>Поделиться</b>
          </button>
          <button
            v-if="!replaying && current && !guessing"
            class="circle"
            aria-label="Настроить новую партию"
            @click="config = current.mode"
          >
            <Settings2 />
          </button>
        </div>
      </div>
      <div
        v-if="
          !isList(party) &&
          (replaying || party.mode !== 'cases') &&
          (entry?.name || (replaying && entry?.otherName))
        "
        class="save-heading"
      >
        {{ guessing ? 'Прогноз' : title(party) }}
        <bdi v-if="entry?.name">{{ entry.name }}</bdi>
        <bdi v-if="replaying && entry?.otherName && entry.otherName !== entry.name">{{
          entry.otherName
        }}</bdi>
      </div>
      <p v-if="entry?.imported && !isList(party)" class="save-heading">
        {{ party.mode === 'cases' ? 'Открытий из кода' : 'Раундов из кода' }} · {{ entry.imported }} из
        {{ party.history.length }}
      </p>
      <ListEditor
        v-if="isList(party)"
        :key="party.mode + listVersion"
        :list="party"
        :name="entry?.name"
        @update="update"
        @detail="detail = $event"
      />
      <template v-else-if="replaying">
        <div v-if="party.mode !== 'recording'" class="row replay-actions">
          <button
            class="secondary"
            @click="challenge({ game: party, prediction: false, name: entry?.name })"
          >
            <RotateCcw />Сыграть так же
          </button>
          <button class="secondary" @click="compare(party)"><ArrowLeftRight />Сравнить по коду</button>
        </div>
        <BoxReplay
          v-if="party.mode === 'cases'"
          :game="party"
          :imported="entry?.imported"
          :other="other?.mode === 'cases' ? other : undefined"
          @detail="detail = $event"
        />
        <Replay
          v-else
          :game="party"
          :named="!!(entry?.name || entry?.otherName)"
          :other="other?.mode !== 'cases' ? other : undefined"
          @detail="detail = $event"
        />
      </template>
      <template v-else-if="party.mode === 'cases'">
        <Cases
          :game="party"
          :imported="entry?.imported"
          :name="entry?.name"
          :key="party.version + '-' + party.seed"
          :challenge="!!other"
          @update="update"
          @detail="detail = $event"
          @reset="startParty({ game: picturedCases() })"
          @replay="showReplay(party)"
        />
        <button v-if="party.history.length" class="secondary case-compare" @click="compare(party)">
          <ArrowLeftRight />{{ other ? 'Сравнить результаты' : 'Сравнить по коду' }}
        </button>
      </template>
      <section v-else-if="guessReady" class="ending">
        <Heart class="emblem" />
        <h1>Прогноз готов</h1>
        <p>
          Отправь код другому игроку. После каждого раунда он увидит, совпал ли его выбор с твоим
          прогнозом.
        </p>
        <button class="primary" @click="sending = true"><Share2 />Отправить прогноз</button>
        <button class="secondary" @click="showReplay(party)"><History />Посмотреть повтор</button>
      </section>
      <template v-else-if="current">
        <section v-if="round" ref="roundSection" class="round">
          <div :class="{ 'cup-stage': stage }">
            <div v-if="stage" class="progress-label" aria-live="polite" aria-atomic="true">
              <h1>{{ stage.label }}</h1>
              <span>Этап {{ stage.index }} из {{ stage.total }}</span>
              <span>Матч {{ current.step }} из {{ current.total }}</span>
            </div>
            <div v-else class="progress-label">
              <span>{{ guessing ? 'Раунд' : round.label }}</span>
              <span>{{ current.step }} из {{ current.total }}</span>
            </div>
            <progress :value="current.step" :max="current.total" aria-label="Ход игры"></progress>
          </div>
          <h1 v-if="!stage" aria-live="polite">
            {{
              guessing
                ? 'Кого выберет другой игрок?'
                : round.take === 3
                  ? 'Выбери трёх кукол'
                  : round.take === 2
                    ? 'Выбери двух кукол'
                    : 'Выбери одну куклу'
            }}
          </h1>
          <div
            class="candidates"
            :data-size="round.ids.length"
            :key="current.step"
            :role="stage ? 'group' : undefined"
            :aria-label="
              stage ? (current.step === current.total ? 'Кто победит?' : 'Выбери одну куклу') : undefined
            "
          >
            <article
              v-for="id in round.ids"
              :key="id"
              class="candidate"
              :class="{ picked: picks.includes(id) }"
            >
              <button
                class="vote"
                :aria-label="cards[id]!.name + ', ' + caption(cards[id]!)"
                :aria-pressed="picks.includes(id)"
                @click="select(id)"
              >
                <Art :id="id" priority large />
                <span class="candidate-text" :title="cards[id]!.name + ' · ' + caption(cards[id]!)">
                  <strong>{{ cards[id]!.name }}</strong>
                  <span>{{ caption(cards[id]!) }}</span>
                </span>
                <span class="pick-mark"><Check v-if="picks.includes(id)" /><Heart v-else /></span>
              </button>
              <button
                class="inspect circle"
                :aria-label="'Подробнее: ' + cards[id]!.name + ', ' + caption(cards[id]!)"
                @click="detail = id"
              >
                <Eye />
              </button>
              <div class="teaser">{{ cards[id]!.description }}</div>
            </article>
          </div>
          <div class="round-actions">
            <div class="pips" :aria-label="'Выбрано ' + picks.length + ' из ' + round.take">
              <Heart
                v-for="n in round.take"
                :key="n"
                :fill="n <= picks.length ? 'currentColor' : 'none'"
              />
            </div>
            <button class="primary" :disabled="picks.length !== round.take" @click="next">
              {{ current.step === current.total ? 'Итоги' : 'Далее' }} <ArrowRight />
            </button>
          </div>
        </section>
        <section v-else class="ending" :class="{ 'cup-ending': current.mode === 'cup' }">
          <div v-if="current.mode === 'build'" class="shelf-heading">
            <h1>Твоя полка</h1>
            <p>{{ countText(current.collected.length) }}</p>
          </div>
          <div v-else-if="current.winner" class="podium">
            <Crown class="emblem" />
            <h1>Побеждает {{ cards[current.winner]!.name }}</h1>
            <p>{{ caption(cards[current.winner]!) }}</p>
            <button class="winner" @click="detail = current.winner">
              <Art :id="current.winner" priority />
            </button>
          </div>
          <CupBracket v-if="current.mode === 'cup'" :game="current" />
          <div class="row">
            <button class="primary" @click="showReplay(current)"><History />Посмотреть повтор</button>
            <button class="secondary" @click="compare(current)">
              <ArrowLeftRight />{{ other ? 'Сравнить результаты' : 'Сравнить по коду' }}
            </button>
            <button class="secondary" @click="config = current.mode"><RotateCcw />Ещё раз</button>
          </div>
          <CollectionShelf
            v-if="current.mode === 'build'"
            :ids="current.collected"
            @detail="detail = $event"
          />
        </section>
      </template>
    </template>
  </main>
  <Start v-if="config" :mode="config" @close="dismissSetup" @start="begin" @predict="guess" />
  <OpenGame
    v-if="input"
    v-bind="input"
    :sessions="sessions"
    @close="dismissSetup"
    @edition="showEdition"
    @profile="viewProfile"
    @start="challenge"
    @watch="showReplay"
  />
  <SendGame
    v-if="sending && party"
    :game="party"
    :imported="entry?.imported"
    :name="entry?.name"
    @name="rename"
    @save="toProfile({ save: $event })"
    :prediction="guessing"
    :results="replaying || !current?.current"
    @close="sending = false"
  />
  <Modal
    v-if="replace"
    :title="replace.list ? 'Заменить список?' : 'Начать заново?'"
    @close="replace = undefined"
  >
    <div class="notice">
      <h2>{{ replace.list ? 'Заменить список?' : 'Начать заново?' }}</h2>
      <p v-if="replace.list">
        Список из кода заменит текущий. Чтобы сохранить оба, сначала скопируй код своего списка.
      </p>
      <p v-else>
        В этом режиме уже есть партия. Чтобы вернуться к ней позже, сначала скопируй код повтора.
      </p>
      <div class="row">
        <button class="secondary" @click="replace = undefined">Отмена</button>
        <button class="primary" @click="replace.run()">
          {{ replace.list ? 'Заменить' : 'Новая игра' }}
        </button>
      </div>
    </div>
  </Modal>
  <Modal v-if="prediction" title="Прогноз на раунд" @close="prediction = false">
    <div class="notice">
      <h2>Прогноз на раунд</h2>
      <div class="row guesses">
        <div v-for="id in predicted" :key="id">
          <Art :id="id" priority /><Heart
            v-if="current?.history.at(-1)?.picks.includes(id)"
            fill="currentColor"
          />
        </div>
      </div>
      <p>
        Совпадений в раунде ·
        {{ predicted.filter((id) => current?.history.at(-1)?.picks.includes(id)).length }} из
        {{ predicted.length }}
      </p>
      <button class="primary" @click="prediction = false">
        {{ round ? 'Далее' : 'К полке' }} <ArrowRight />
      </button>
    </div>
  </Modal>
  <Detail
    v-if="detail"
    :id="detail"
    :reference="inCatalog || screen === 'profile' || screen === 'play'"
    @close="closeEdition"
  />
  <div v-if="toast" class="toast" role="status">{{ toast }}</div>
</template>

<style scoped>
.save-heading {
  display: flex;
  justify-content: center;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 12px;
  text-align: center;
  font-size: 14px;
  color: var(--muted);
  font-weight: 650;
  margin: 4px auto 16px;
}
.save-heading bdi {
  font: italic 600 clamp(18px, 2vw, 24px)/1.3 var(--serif);
  overflow-wrap: anywhere;
  color: var(--accent);
}
.running .save-heading {
  font-size: 12px;
  margin: 4px auto;
}
.running .save-heading bdi {
  font-size: 16px;
}
</style>
