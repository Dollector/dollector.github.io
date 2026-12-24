import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { createProfile, unlockProfile, updateProfile, type Owner, type Snapshot } from './code'
import { Conflict, savedProfiles, storeProfile } from './storage'
import type { ProfileData } from './model'

export function useProfile() {
  const local = shallowRef<Snapshot[]>([])
  const current = shallowRef<Snapshot>()
  const owner = shallowRef<Owner>()
  const data = computed(() => owner.value?.data ?? current.value?.data)
  const saved = computed(() => local.value.find((item) => item.id === current.value?.id))
  const visiting = computed(() => !!current.value && current.value.code !== saved.value?.code)
  const ready = ref(false)
  const busy = ref(false)
  const error = ref('')
  const warning = ref('')
  const stored = new Map<string, Snapshot>()
  let session = 0

  function lock() {
    session++
    owner.value = undefined
    error.value = ''
  }

  function show(snapshot?: Snapshot) {
    lock()
    current.value = snapshot
  }

  async function load() {
    if (!globalThis.crypto?.subtle) {
      warning.value = 'Для профиля открой сайт через HTTPS или localhost.'
    } else {
      try {
        const { profiles, damaged } = await savedProfiles()
        for (const profile of profiles) stored.set(profile.id, profile)
        local.value = profiles
        if (damaged) warning.value = 'Не все профили удалось прочитать. Открой сохранённый код или файл.'
      } catch {
        warning.value = 'Хранилище браузера недоступно. Сохрани код или файл до выхода со страницы.'
      }
    }
    current.value ??= local.value[0]
    ready.value = true
  }

  async function perform(task: () => Promise<void>) {
    if (busy.value) return false
    const token = session
    busy.value = true
    error.value = ''
    try {
      await task()
      return token === session
    } catch (reason) {
      if (token === session)
        error.value =
          reason instanceof Error && !(reason instanceof DOMException)
            ? reason.message
            : 'Не удалось сохранить профиль. Проверь доступ к хранилищу браузера.'
      return false
    } finally {
      busy.value = false
    }
  }

  async function accept(next: Promise<Owner>) {
    const token = session
    const result = await next
    if (token !== session) return
    const snapshot = result.snapshot
    const existing = local.value.find((item) => item.id === snapshot.id)
    if (existing && snapshot.code !== existing.code && snapshot.revision <= existing.revision)
      throw new Conflict()
    try {
      await storeProfile(snapshot, stored.get(snapshot.id))
      stored.set(snapshot.id, snapshot)
    } catch (reason) {
      if (reason instanceof Conflict) throw reason
    }
    local.value = [snapshot, ...local.value.filter((item) => item.id !== snapshot.id)]
    if (session === token) {
      current.value = snapshot
      owner.value = result
    }
  }

  function create(data: ProfileData, password: string) {
    return perform(() => accept(createProfile(data, password)))
  }

  function login(password: string) {
    return perform(() => accept(unlockProfile(current.value!.code, password)))
  }

  function edit(patch: Partial<ProfileData>) {
    return perform(() => {
      const user = owner.value!
      return accept(updateProfile(user, { ...user.data, ...patch }))
    })
  }

  function changePassword(oldPassword: string, newPassword: string) {
    return perform(async () => {
      const user = owner.value!
      await unlockProfile(user.snapshot.code, oldPassword)
      if (owner.value === user) await accept(updateProfile(user, user.data, newPassword))
    })
  }

  function remove() {
    return perform(async () => {
      const item = saved.value!
      const previous = stored.get(item.id)
      if (previous) await storeProfile(undefined, previous)
      stored.delete(item.id)
      local.value = local.value.filter((snapshot) => snapshot.id !== item.id)
      current.value = local.value[0]
      owner.value = undefined
    })
  }

  onMounted(() => {
    window.addEventListener('pagehide', lock)
    void load()
  })
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', lock)
    lock()
  })

  return {
    local,
    current,
    owner,
    data,
    saved,
    visiting,
    ready,
    busy,
    error,
    warning: computed(() => {
      const item = local.value.find((snapshot) => stored.get(snapshot.id)?.code !== snapshot.code)
      return item
        ? 'Изменения профиля «' +
            item.data.name +
            '» доступны только до закрытия страницы. Скачай файл с кодом профиля.'
        : warning.value
    }),
    lock,
    show,
    create,
    login,
    edit,
    changePassword,
    remove,
  }
}
