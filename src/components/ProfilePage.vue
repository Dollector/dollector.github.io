<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowLeft,
  BookmarkPlus,
  ChevronRight,
  Ellipsis,
  Heart,
  KeyRound,
  Lock,
  LockOpen,
  Pencil,
  Share2,
  Ticket,
  Trash2,
  UserRoundPlus,
  UsersRound,
} from '@lucide/vue'
import { drawCoverIds, portraitPath } from '../game/deck'
import { readSave, title } from '../game/share'
import { storedBody, alreadySaved } from '../game/transfer'
import { countText } from '../reference/search'
import { maxSaves, type ProfileData, type ProfileSection } from '../profile/model'
import type { Snapshot } from '../profile/code'
import { useProfile } from '../profile/session'
import Modal from './Modal.vue'
import Spark from './Spark.vue'
import ProfileAvatar, { profileThemes } from './ProfileAvatar.vue'
import ProfileIdentity from './ProfileIdentity.vue'
import ProfileWelcome from './ProfileWelcome.vue'
import ProfileAccess from './ProfileAccess.vue'
import ProfileCode from './ProfileCode.vue'
import ProfileShelves from './ProfileShelves.vue'
import CollectionShelf from './CollectionShelf.vue'

const props = defineProps<{
  visited?: Snapshot
  request?: { wishlist: string[]; name?: string } | { save: string }
  legacy?: string[]
  wishTab: boolean
}>()
const emit = defineEmits<{
  code: []
  detail: [id: string]
  open: [code: string]
  clear: []
  message: [text: string]
}>()
const {
  local,
  current,
  owner,
  data,
  saved,
  visiting,
  ready,
  busy,
  error,
  warning,
  lock,
  show,
  create,
  login,
  edit,
  changePassword,
  remove,
} = useProfile()
const titles = {
  create: 'Создать профиль',
  edit: 'Настройки профиля',
  login: 'Войти в профиль',
  password: 'Сменить пароль',
  more: 'Управление профилем',
  switch: 'Мои профили',
  remove: 'Удалить с устройства?',
  legacy: 'Вишлист',
  compare: 'Сравнить коллекции',
}
type Dialog = keyof typeof titles | 'code'
const dialog = ref<Dialog>()
const welcome = ref<'new' | 'return'>()
const section = ref<ProfileSection>(props.wishTab ? 'wishlist' : 'owned')
const cover = ref<string[]>([])
const stale = computed(
  () => visiting.value && saved.value && current.value!.revision <= saved.value.revision,
)
const accent = computed(() => profileThemes[data.value?.theme ?? 0]!.color)
const pendingList = computed(() =>
  props.request && 'wishlist' in props.request ? props.request : undefined,
)
const pendingGame = computed(() => {
  if (!props.request || !('save' in props.request)) return
  const code = props.request.save
  const item = readSave(storedBody(code))
  return { code, name: [title(item.game), item.name].filter(Boolean).join(' · ') }
})
const oldList = computed(() => props.legacy?.filter((id) => !owner.value?.data.wishlist.includes(id)))
const compareTo = computed(() =>
  visiting.value && !data.value?.hidden.includes('owned')
    ? local.value.find((p) => p.id !== current.value?.id && !p.data.hidden.includes('owned'))
    : undefined,
)
const common = computed(() => {
  const other = new Set(compareTo.value?.data.owned)
  return data.value?.owned.filter((id) => other.has(id)) ?? []
})

function open(value?: Dialog) {
  if (busy.value) return
  dialog.value = value
  error.value = ''
}
function reset() {
  dialog.value = undefined
  welcome.value = undefined
}
function logout() {
  lock()
  reset()
}
function choose(item?: Snapshot) {
  reset()
  show(item)
  section.value = props.wishTab ? 'wishlist' : 'owned'
}
watch(
  () => props.visited,
  (value) => {
    if (value) choose(value)
  },
  { immediate: true },
)
onMounted(() => {
  cover.value = drawCoverIds(3)
  window.addEventListener('pagehide', reset)
})
onBeforeUnmount(() => window.removeEventListener('pagehide', reset))

async function identity(form: ProfileData, password: string) {
  if (dialog.value === 'create') {
    if (!(await create(form, password))) return
    section.value = props.wishTab ? 'wishlist' : 'owned'
    welcome.value = 'new'
  } else if (!(await edit(form))) return
  open()
}

async function access(password: string, next: string) {
  if (dialog.value === 'password') {
    if (await changePassword(password, next)) open('code')
  } else if (await login(password)) {
    open()
    welcome.value = 'return'
  }
}

async function forget() {
  if (await remove()) {
    open()
    emit('message', 'Профиль удалён из этого браузера.')
  }
}

async function importItem(wishlist?: string[]) {
  const d = owner.value?.data
  if (!d) return
  let patch: Partial<ProfileData>
  if (wishlist) {
    patch = { wishlist: [...new Set([...d.wishlist, ...wishlist])] }
  } else if (pendingGame.value) {
    if (alreadySaved(d.saves, pendingGame.value.code)) {
      emit('message', 'Уже есть в сохранениях.')
      emit('clear')
      return
    }
    if (d.saves.length >= maxSaves) {
      emit('message', 'Удали одно из сохранений, чтобы добавить новое.')
      return
    }
    patch = { saves: [pendingGame.value.code, ...d.saves] }
  } else return
  if (!(await edit(patch))) return
  section.value = wishlist ? 'wishlist' : 'saves'
  if (dialog.value !== 'legacy') emit('clear')
  open()
  emit('message', wishlist ? 'Вишлист обновлён.' : 'Игра сохранена.')
}
</script>

<template>
  <div class="profile-page" :style="{ '--tint': accent }">
    <p v-if="warning" class="warn" role="status">{{ warning }}</p>
    <div v-if="!ready" class="banner placeholder" role="status" aria-label="Загружаем профиль"></div>
    <template v-else>
      <section v-if="request" class="transfer">
        <h2 v-if="pendingList">
          Вишлист <bdi v-if="pendingList.name">· {{ pendingList.name }}</bdi>
        </h2>
        <h2 v-else>
          <bdi>{{ pendingGame?.name }}</bdi>
        </h2>
        <div class="row">
          <button
            v-if="owner"
            class="primary"
            :disabled="busy"
            @click="importItem(pendingList?.wishlist)"
          >
            <BookmarkPlus />{{ pendingList ? 'Добавить в мой вишлист' : 'Сохранить в профиль' }}
          </button>
          <button v-else-if="stale" class="secondary" @click="choose(saved)">
            Открыть местную версию
          </button>
          <button v-else class="secondary" @click="open(current ? 'login' : 'create')">
            {{ current ? 'Войти' : 'Создать профиль' }}, чтобы
            {{ pendingList ? 'добавить кукол' : 'сохранить игру' }}
          </button>
          <button class="link" @click="emit('clear')">Закрыть</button>
        </div>
        <CollectionShelf
          v-if="pendingList?.wishlist.length"
          :ids="pendingList.wishlist"
          @detail="emit('detail', $event)"
        />
      </section>
      <template v-if="current && data">
        <div class="row back-row" v-if="visiting">
          <button class="back" @click="choose(local[0])">
            <ArrowLeft />{{ local.length ? 'К моему профилю' : 'Назад' }}
          </button>
          <button class="link" v-if="compareTo" @click="open('compare')">
            <UsersRound />Сравнить коллекции
          </button>
        </div>
        <section class="banner member">
          <div class="avatar">
            <ProfileAvatar :avatar="data.avatar" :name="data.name" :theme="data.theme" />
            <Spark />
          </div>
          <div class="summary">
            <p class="hint">
              {{ owner ? 'Мой профиль' : visiting ? 'Профиль по коду' : 'Только просмотр' }} · Версия
              {{ current.revision }}
            </p>
            <h1>
              <bdi>{{ data.name }}</bdi>
            </h1>
            <span class="hint" :title="current.id">ID {{ current.id.slice(0, 12) }}</span>
          </div>
          <div class="row buttons">
            <button v-if="owner" class="secondary" :disabled="busy" @click="open('edit')">
              <Pencil />Изменить
            </button>
            <button v-else-if="stale" class="primary" @click="choose(saved)">Местная версия</button>
            <button v-else class="primary" :disabled="busy" @click="open('login')">
              <LockOpen />Войти
            </button>
            <button :class="owner ? 'primary' : 'secondary'" @click="open('code')" :disabled="busy">
              <Share2 />Код профиля
            </button>
            <button
              class="circle"
              aria-label="Управление профилем"
              title="Управление профилем"
              @click="open('more')"
              :disabled="busy"
            >
              <Ellipsis />
            </button>
          </div>
        </section>
        <p v-if="stale" class="hint local">
          В этом браузере уже есть другая копия той же или более новой версии. Для редактирования открой
          её.
        </p>
        <p v-if="!owner && data.hidden.length === 4" class="hint local">Все разделы скрыты.</p>
        <p v-if="error && !dialog" class="warn" role="alert">{{ error }}</p>
        <ProfileShelves
          :key="current.id + Boolean(owner)"
          :data
          :editable="!!owner"
          :busy
          v-model:section="section"
          @update="edit"
          @detail="emit('detail', $event)"
          @open="emit('open', $event)"
        />
      </template>
      <section v-else class="banner entry">
        <div class="copy">
          <h1>Твоя <em>коллекция</em></h1>
          <p>Отметь кукол, которые у тебя есть, и добавь в вишлист тех, о ком мечтаешь.</p>
          <div class="row">
            <button class="primary" @click="open('create')"><UserRoundPlus />Создать профиль</button>
            <button class="secondary" @click="emit('code')"><Ticket />Открыть по коду</button>
          </div>
        </div>
        <div class="illustration" aria-hidden="true">
          <div class="photos">
            <div v-for="(id, i) in cover" :key="i">
              <img :src="portraitPath(id)" width="210" height="210" alt="" />
            </div>
            <span><Heart fill="currentColor" /></span>
            <Spark /><Spark />
          </div>
        </div>
      </section>
      <p v-if="!current" class="hint local">
        Профиль хранится в этом браузере. Для переноса на другое устройство сохрани код и запомни пароль.
      </p>
      <button v-if="oldList?.length && !visiting" class="link local" @click="open('legacy')">
        <Heart />Вишлист из прошлой игры · {{ oldList.length }}
      </button>
    </template>

    <ProfileCode v-if="dialog === 'code' && current" :snapshot="current" @close="open()" />
    <Modal
      v-else-if="dialog && dialog !== 'code'"
      :key="dialog"
      :wide="dialog === 'legacy' || dialog === 'compare'"
      :title="titles[dialog]"
      @close="open()"
    >
      <ProfileIdentity
        v-if="dialog === 'edit' || dialog === 'create'"
        :initial="dialog === 'edit' ? owner?.data : undefined"
        :busy
        :error
        @cancel="open()"
        @save="identity"
      />
      <ProfileAccess
        v-else-if="(dialog === 'login' || dialog === 'password') && current"
        :name="current.data.name"
        :busy
        :error
        :changing="dialog === 'password'"
        :importing="visiting"
        :replacing="saved?.revision"
        @clear="error = ''"
        @submit="access"
      />
      <section class="code-sheet" v-else-if="dialog === 'more'">
        <h2>Управление профилем</h2>
        <button v-if="owner" class="secondary" @click="logout"><Lock />Завершить сеанс</button>
        <button v-if="owner" class="secondary" @click="open('password')">
          <KeyRound />Сменить пароль
        </button>
        <button v-if="local.length" class="secondary" @click="open('switch')">
          <UsersRound />Мои профили
        </button>
        <button class="secondary" @click="open('create')"><UserRoundPlus />Создать профиль</button>
        <button v-if="saved && !visiting" class="link" @click="open('remove')">
          <Trash2 />Удалить с устройства
        </button>
      </section>
      <section v-else-if="dialog === 'switch'" class="code-sheet">
        <h2>Мои профили</h2>
        <button
          v-for="item in local"
          :key="item.id"
          class="account"
          @click="item.code === current?.code ? open() : choose(item)"
        >
          <ProfileAvatar :name="item.data.name" :avatar="item.data.avatar" :theme="item.data.theme" />
          <span
            ><bdi>{{ item.data.name }}</bdi
            ><small>ID {{ item.id.slice(0, 12) }}</small></span
          ><ChevronRight />
        </button>
      </section>
      <section v-else-if="dialog === 'remove'" class="code-sheet">
        <h2>Удалить с устройства?</h2>
        <p class="hint">
          Профиль <bdi>{{ data?.name }}</bdi> исчезнет из этого браузера. Вернуть его можно только по
          сохранённому коду или файлу. Отправленные копии останутся у получателей.
        </p>
        <p v-if="error" class="warn" role="alert">{{ error }}</p>
        <button class="secondary" :disabled="busy" @click="open('code')">Сохранить код</button>
        <button class="primary" :disabled="busy" @click="forget">Удалить из браузера</button>
      </section>
      <section v-else-if="dialog === 'legacy' && oldList" class="code-sheet">
        <h2>Вишлист</h2>
        <p class="hint" v-if="!owner">Войди в профиль, чтобы перенести этих кукол.</p>
        <button v-else class="primary" :disabled="busy" @click="importItem(oldList)">
          Добавить в мой вишлист
        </button>
        <p v-if="error" class="warn" role="alert">{{ error }}</p>
        <CollectionShelf :ids="oldList" @detail="emit('detail', $event)" />
      </section>
      <section v-else-if="dialog === 'compare' && compareTo" class="code-sheet">
        <h2>Общие куклы</h2>
        <p class="hint">
          <bdi>{{ compareTo.data.name }}</bdi> и <bdi>{{ data?.name }}</bdi> ·
          {{ common.length ? countText(common.length) : 'Совпадений пока нет' }}
        </p>
        <CollectionShelf v-if="common.length" :ids="common" @detail="emit('detail', $event)" />
      </section>
    </Modal>
    <ProfileWelcome
      v-if="welcome && data"
      :name="data.name"
      :created="welcome === 'new'"
      @done="welcome = undefined"
    />
  </div>
</template>

<style scoped>
.profile-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(18px, 2.4vw, 32px);
}
.banner {
  background: linear-gradient(
    118deg,
    var(--panel),
    color-mix(in srgb, var(--tint) 9%, var(--paper)) 58%,
    color-mix(in srgb, var(--tint) 23%, var(--panel))
  );
  border: 1px solid color-mix(in srgb, var(--tint) 24%, var(--line));
  border-radius: clamp(20px, 3vw, 32px);
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.banner:before,
.banner:after {
  content: '';
  position: absolute;
  z-index: -1;
  right: -12%;
  top: 55%;
  width: 58%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--tint) 23%, transparent);
  transform: translateY(-50%) scaleY(0.65) rotate(-32deg);
  pointer-events: none;
}
.banner:after {
  right: -6%;
  width: 48%;
}
.placeholder {
  min-height: clamp(195px, 27vw, 350px);
}
.entry {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  align-items: center;
  padding: clamp(34px, 5.4vw, 74px);
}
.copy {
  display: grid;
  gap: 22px;
  z-index: 1;
}
.entry h1 {
  font-size: clamp(40px, 5.2vw, 72px);
  line-height: 1.08;
}
.entry em {
  display: block;
  color: var(--accent);
}
.entry p {
  max-width: 38ch;
  color: var(--muted);
  font-size: clamp(15px, 1.35vw, 18px);
  text-wrap: pretty;
}
.illustration {
  display: grid;
  place-items: center;
  min-width: 0;
}
.photos {
  position: relative;
  width: min(90%, 420px);
  aspect-ratio: 1.55;
}
.photos div {
  position: absolute;
  width: 43%;
  top: 18%;
  left: 0;
  padding: 2.4% 2.4% 8%;
  border-radius: 8%;
  background: #fffcfa;
  box-shadow:
    0 6px 16px #50042e19,
    0 22px 40px #5a01251c;
  transform: rotate(-14deg);
}
.photos div:nth-child(2) {
  left: auto;
  right: 0;
  transform: rotate(14deg);
}
.photos div:nth-child(3) {
  width: 48%;
  top: 0;
  left: 26%;
  transform: rotate(2deg);
}
.photos img {
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  border-radius: 6%;
  object-fit: cover;
  background: #f9e3eb;
}
.photos span {
  position: absolute;
  display: grid;
  place-items: center;
  left: 44%;
  bottom: 9%;
  width: 13%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #ffe5ef;
  color: #bc245b;
  box-shadow: 0 4px 12px #60032917;
}
.photos span svg {
  width: 50%;
  height: 50%;
}
.photos > svg,
.avatar > svg {
  position: absolute;
  width: 9%;
  top: -6%;
  left: 4%;
  color: color-mix(in srgb, var(--tint) 62%, var(--panel));
}
.photos > svg:last-child {
  left: auto;
  right: 10%;
  width: 6%;
  top: -11%;
}
.local {
  text-align: center;
  text-wrap: balance;
  margin: 0 auto;
}
.member {
  display: grid;
  grid-template-columns: clamp(96px, 11vw, 136px) minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(18px, 2.4vw, 30px);
  padding: clamp(24px, 3.8vw, 48px);
}
.avatar {
  position: relative;
}
.avatar > svg {
  top: 0;
  left: 1%;
  width: 19%;
}
.summary {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.summary h1 {
  font-size: clamp(30px, 3.8vw, 50px);
}
.summary :last-child {
  font-variant-numeric: tabular-nums;
}
.back-row {
  justify-content: space-between;
}
.account {
  display: grid;
  grid-template-columns: 50px minmax(0, 1fr) 24px;
  align-items: center;
  text-align: left;
  gap: 15px;
  overflow-wrap: anywhere;
  padding-block: 6px;
}
.account small {
  display: block;
  color: var(--muted);
  margin-top: 4px;
}
.transfer {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  border-bottom: 1px solid var(--line);
  padding-bottom: 22px;
}
.hint,
.warn {
  overflow-wrap: anywhere;
}
@media (max-width: 950px) {
  .member {
    grid-template-columns: 100px minmax(0, 1fr);
  }
  .buttons {
    grid-column: 1/-1;
  }
  .entry {
    padding: 34px;
  }
}
@media (max-width: 720px) {
  .entry {
    display: flex;
    flex-direction: column-reverse;
    gap: 26px;
    text-align: center;
    padding: 35px 20px 28px;
  }
  .illustration {
    width: min(85%, 275px);
  }
  .entry h1 {
    font-size: clamp(30px, 7vw, 46px);
  }
  .entry em {
    display: inline;
  }
  .entry p {
    margin-inline: auto;
  }
  .entry .row {
    justify-content: center;
  }
  .copy {
    gap: 16px;
  }
  .entry:before,
  .entry:after {
    right: 4%;
    width: 92%;
    top: 22%;
  }
  .entry:after {
    width: 79%;
    right: 10%;
  }
  .member {
    grid-template-columns: clamp(60px, 16vw, 96px) minmax(0, 1fr);
    padding: 20px;
    gap: 16px;
  }
  .summary .hint {
    font-size: 12px;
  }
  .buttons {
    gap: 8px;
  }
  .buttons button:not(.circle) {
    flex-grow: 1;
    font-size: 14px;
    min-height: 42px;
    padding: 8px 12px;
    gap: 6px;
  }
}
@media (max-width: 455px) {
  .entry .row button {
    width: 100%;
  }
  .buttons button:not(.circle) svg {
    display: none;
  }
  .member {
    padding: 16px;
    gap: 12px;
  }
  .buttons button:not(.circle) {
    font-size: 13px;
    padding: 7px;
  }
}
@media (max-width: 340px) {
  .buttons {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 42px;
  }
  .buttons button:not(.circle) {
    grid-column: 1;
  }
  .buttons button.circle {
    grid-column: 2;
    grid-row: 1/3;
  }
}
</style>
