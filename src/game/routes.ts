import type { Tab } from './tabs.ts'

export type Section = Tab | 'play' | 'catalog' | 'share' | 'profile'

export const sections = {
  play: { path: '', title: 'Режимы' },
  catalog: { path: 'catalog', title: 'Каталог' },
  profile: { path: 'profile', title: 'Профиль' },
  build: { path: 'collection', title: 'Собери коллекцию' },
  cup: { path: 'championship', title: 'Чемпионат' },
  guess: { path: 'prediction', title: 'Прогноз' },
  cases: { path: 'boxes', title: 'Шкатулки' },
  replay: { path: 'replay', title: 'Повтор' },
  wishlist: { path: 'wishlist', title: 'Вишлист' },
  tier: { path: 'tier-list', title: 'Тир-лист' },
  share: { path: 'share', title: 'Открыть по коду' },
} satisfies Record<Section, { path: string; title: string }>

const root = import.meta.env?.BASE_URL ?? '/'
const names = Object.keys(sections) as Section[]

export function pagePath(section: Section, base = root) {
  const slug = sections[section].path
  return base.replace(/\/$/, '') + '/' + (slug ? slug + '/' : '')
}

export function editionPath(id: string, base = root) {
  return (
    pagePath('catalog', base) +
    (/^[A-Z]{2,3}-\d+$/.test(id) ? '?id=' + encodeURIComponent(id) : encodeURIComponent(id) + '/')
  )
}

export function sharePath(code: string, base = root) {
  return pagePath('share', base) + '?code=' + encodeURIComponent(code)
}

export function legacyShare(url: URL) {
  return /^#(?:code(?:=|$)|together=)/i.test(url.hash)
}

export function sectionOf(url: URL, base = root): Section {
  const fragment = url.hash.slice(1)
  if (legacyShare(url) || url.searchParams.has('code')) return 'share'
  const previous = names.find((name) => name === fragment)
  if (previous) return previous
  const prefix = pagePath('play', base)
  const path = url.pathname.slice(prefix.length).split('/')[0]
  if (path === 'archive') return 'catalog'
  return names.find((name) => sections[name].path === path) ?? 'play'
}

export function pageTitle(section: Section) {
  if (section === 'play') return 'Dollector — Режимы'
  if (section === 'catalog') return 'Каталог Dollector'
  return sections[section].title + ' — Dollector'
}
