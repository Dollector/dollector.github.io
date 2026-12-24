import { medal } from '../art/medals.ts'
import { productIndex } from '../reference/collections.ts'
import { brandMark } from '../art/brand.ts'
import type { Game } from './engine.ts'
import { bracketTree, type BracketMatch } from './bracket.ts'

type Entry = { name: string; caption: string; color: string; photo?: string; group?: boolean }
type Player = Omit<Entry, 'photo'> & { image?: number }
type Position = { x: number; y: number; width: number; height: number }
const pink = '#ff91bc'
const violet = '#b2a1ff'
const gold = '#ffda91'
const cell = 286
const gap = 40
const margin = 36
const jpeg = 'data:image/jpeg;base64,'

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function stage(depth: number) {
  return ['Финал', 'Полуфинал', 'Четвертьфинал'][depth] ?? `1/${2 ** depth} финала`
}

function count(n: number, forms: [string, string, string]) {
  const type = new Intl.PluralRules('ru').select(n)
  return n + ' ' + forms[type === 'one' ? 0 : type === 'few' ? 1 : 2]
}

function measure(match: BracketMatch | null): { levels: number; rows: number } {
  if (!match) return { levels: 0, rows: 0 }
  const left = measure(match.sources[0])
  const right = measure(match.sources[1])
  return {
    levels: 1 + Math.max(left.levels, right.levels),
    rows: Math.max(1, left.rows + right.rows),
  }
}

function splitLabel(value: string, limit: number) {
  if (value.length <= limit) return [value]
  const middle = Math.floor(value.length / 2)
  const before = value.lastIndexOf(' ', middle)
  const after = value.indexOf(' ', middle)
  const cut = before < 0 || (after >= 0 && after - middle < middle - before) ? after : before
  return cut > 0 ? [value.slice(0, cut), value.slice(cut + 1)] : [value]
}

function line(value: string, y: number, width: number, size: number, color: string, bold: boolean) {
  const length = Math.ceil(value.length * size * (bold ? 0.61 : 0.57))
  const fit =
    length > width
      ? ` transform="scale(${width / length} 1)" textLength="${length}" lengthAdjust="spacingAndGlyphs"`
      : ''
  return `<text y="${y}" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="${color}"${fit}>${escape(value)}</text>`
}

function participants(ids: string[], info: (id: string) => Entry) {
  const players = new Map<string, Player>()
  const photos = new Map<string, number>()
  for (const id of ids) {
    const { name, caption, color, photo, group } = info(id)
    const player: Player = { name, caption, color, group }
    if (
      typeof photo === 'string' &&
      ((productIndex.has(id) && photo === medal(id)) ||
        (photo.startsWith(jpeg) &&
          (photo.length - jpeg.length) % 4 === 0 &&
          /^[A-Za-z0-9+/]+={0,2}$/.test(photo.slice(jpeg.length))))
    ) {
      if (!photos.has(photo)) photos.set(photo, photos.size)
      player.image = photos.get(photo)
    }
    players.set(id, player)
  }
  const images = Array.from(
    photos,
    ([src, index]) => `<image id="photo${index}" width="192" height="192" href="${src}"/>`,
  ).join('')
  return { images, player: (id: string) => players.get(id)! }
}

function portrait(entry: Player, size: number, accent: string, round = false) {
  const clip = round ? 'medallion' : 'portrait'
  const transform = `translate(${-size / 2} ${-size / 2}) scale(${size / 192})`
  if (entry.image !== undefined) {
    return `<g transform="${transform}"><g clip-path="url(#${clip})"><use href="#photo${entry.image}"/></g></g>`
  }
  const color = /^#[\da-f]{6}$/i.test(entry.color) ? entry.color : accent
  const initials = entry.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase()
  return `<g transform="${transform}" clip-path="url(#${clip})">
    <rect width="192" height="192" fill="${color}" fill-opacity=".17"/>
    <text text-anchor="middle" x="96" y="119" font-size="66" font-weight="700" fill="#fff5fb">${escape(initials)}</text>
  </g>`
}

function matchRow(
  entry: Player,
  width: number,
  h: number,
  accent: string,
  won: boolean,
  final: boolean,
) {
  const size = h - 14
  const inset = size + 22
  const space = width - inset - 36
  const name = splitLabel(entry.name, final ? 21 : 18)
  const detail = splitLabel(entry.caption, final ? 32 : 23)
  const extraLines = name.length + detail.length - 2
  const titleSize = (final ? 23 : 18) - extraLines * 2
  const detailSize = (final ? 16 : 14) - extraLines
  const height = name.length * titleSize + detail.length * detailSize + 4
  let y = Math.round((h - height) / 2) - 1
  const labels = name.map((text) =>
    line(text, (y += titleSize), space, titleSize, won ? '#fffaff' : '#e1d8e8', true),
  )
  y += 4
  for (const text of detail) {
    labels.push(line(text, (y += detailSize), space, detailSize, won ? '#e2d7e8' : '#b6a9c5', false))
  }
  const check = won
    ? `<g transform="translate(${width - 18} ${h / 2})">
    <circle r="10" fill="${accent}"/><path d="M-4 0l3 3 5.5-6" fill="none" stroke="#291629" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"/>
  </g>`
    : ''
  return `<g transform="translate(${9 + size / 2} ${h / 2})">
    ${portrait(entry, size, accent)}
    <rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="${size / 6}" fill="none" stroke="${accent}" stroke-width="${won ? 2.4 : 1.5}" stroke-opacity="${won ? 1 : 0.72}"/>
  </g><g transform="translate(${inset} 0)">${labels.join('')}</g>${check}`
}

function box(
  match: BracketMatch,
  pos: Position,
  color: string,
  info: (id: string) => Player,
  final: boolean,
) {
  const { x, y, width, height } = pos
  const h = height / 2
  const selected = match.ids[0] === match.winner ? 0 : 1
  const fill = final ? '#362331' : '#21192e'
  const top = selected ? h : 0
  return `<g data-match="${match.index}" transform="translate(${x} ${y - h})">
    <rect width="${width}" height="${height}" rx="15" fill="${fill}"/>
    <rect x="2" y="${top + 2}" width="${width - 4}" height="${h - 4}" rx="12" fill="${color}" opacity="${final ? 0.2 : 0.11}"/>
    <rect width="${width}" height="${height}" rx="15" fill="none" stroke="${color}" stroke-width="${final ? 3 : 1.6}" stroke-opacity="${final ? 1 : 0.64}"/>
    <path d="M11 ${h}h${width - 22}" stroke="${color}" stroke-opacity=".25"/>
    ${match.ids.map((id, i) => `<g transform="translate(0 ${i * h})">${matchRow(info(id), width, h, color, selected === i, final)}</g>`).join('')}
  </g>`
}

const trophy = `<defs>
  <linearGradient id="metal" x1="0" x2="1" y1="0" y2=".1">
    <stop stop-color="#ad5529"/><stop offset=".18" stop-color="#ffd176"/>
    <stop offset=".33" stop-color="#fff5cd"/><stop offset=".49" stop-color="#ffce72"/>
    <stop offset=".76" stop-color="#c57834"/><stop offset="1" stop-color="#ffecb1"/>
  </linearGradient>
  <linearGradient id="gem" x1=".2" y1="0" x2=".8" y2="1">
    <stop stop-color="#ffbdd8"/><stop offset=".42" stop-color="#ff6299"/><stop offset="1" stop-color="#9d164f"/>
  </linearGradient>
  <radialGradient id="glow"><stop stop-color="#dc764e" stop-opacity=".34"/><stop offset="1" stop-color="#dc764e" stop-opacity="0"/></radialGradient>
  <path id="star" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10" fill="#fff0bc"/>
  <path id="handle" d="M38 14H59Q65 14 62 25Q58 48 26 52" stroke="url(#metal)" stroke-width="7" stroke-linejoin="round" fill="none"/>
</defs>
<ellipse cy="45" rx="150" ry="115" fill="url(#glow)"/>
<use href="#star" x="-80" y="11"/><use href="#star" x="85" y="45"/><use href="#star" transform="translate(-59 67) scale(.6)"/>
<use href="#handle"/><use href="#handle" transform="scale(-1 1)"/>
<g fill="url(#metal)" stroke="#ffdfa1" stroke-width="1">
  <path d="M-7 58H7Q2 83 23 89H-23Q-2 82 -7 58"/>
  <rect x="-28" y="88" width="56" height="9" rx="3"/>
  <path d="M-42 5H42C39 42 23 65 0 65S-39 42 -42 5Z"/>
  <rect x="-45" width="90" height="8" rx="4"/>
</g>
<path d="M0 49C-7 44 -18 36 -18 27A10 10 0 0 1 0 21A10 10 0 0 1 18 27C18 36 7 44 0 49Z" fill="url(#gem)" stroke="#fff1ba" stroke-width="2"/>
<use href="#star" transform="translate(-9 26) scale(.45)"/>`

export function bracketLayout(game: Game) {
  const final = bracketTree(game)
  const left = measure(final.sources[0])
  const right = measure(final.sources[1])
  const levels = left.levels + right.levels
  const finalWidth = levels ? 400 : 476
  const width = levels ? 2 * margin + levels * (cell + gap) + finalWidth : 720
  const cx = levels ? margin + left.levels * (cell + gap) + finalWidth / 2 : width / 2
  const rows = Math.max(left.rows, right.rows)
  const rowHeight = rows <= 4 ? 88 : rows <= 64 ? 78 : 66
  const field = Math.max(740, Math.round(width * 0.39), rows * (rowHeight * 2 + 12))
  const height = 156 + field
  const cy = 132 + field / 2
  return { final, width, height, cx, cy, finalWidth, rowHeight, field }
}

export function bracketImage(game: Game, info: (id: string) => Entry) {
  const { final, width, height, cx, cy, finalWidth, rowHeight, field } = bracketLayout(game)
  const { images, player } = participants(game.pool, info)
  const center: Position = { x: cx - finalWidth / 2, y: cy, width: finalWidth, height: 196 }
  const headers: string[] = []
  const paths: string[] = []
  const boxes: string[] = []
  const headings = new Set<number>()

  function branch(
    match: BracketMatch,
    parent: Position,
    slot: number,
    side: -1 | 1,
    depth: number,
    top: number,
    space: number,
  ) {
    const color = side < 0 ? pink : violet
    const toX = side < 0 ? parent.x : parent.x + parent.width
    const fromX = toX + gap * side
    const x = side < 0 ? fromX - cell : fromX
    const y = Math.round(top + space / 2)
    const pos = { x, y, width: cell, height: rowHeight * 2 }
    const fromY = y + ((match.winner === match.ids[0] ? -1 : 1) * rowHeight) / 2
    const toY = parent.y + ((slot === 0 ? -1 : 1) * parent.height) / 4
    const champion = match.winner === final.winner
    const link = champion ? gold : color
    const bend = fromX - (side * gap) / 2
    if (!headings.has(x)) {
      headings.add(x)
      headers.push(
        `<text x="${x + cell / 2}" y="115" fill="${color}" font-size="16" font-weight="700" letter-spacing="1.5" text-anchor="middle">${stage(depth).toUpperCase()}</text>`,
      )
    }
    paths.push(
      `<path d="M${fromX} ${fromY}H${bend}V${toY}H${toX}" stroke="${link}" opacity="${champion ? 1 : 0.65}" stroke-width="${champion ? 4 : 2.5}" stroke-linejoin="round" fill="none"/>`,
    )
    boxes.push(box(match, pos, color, player, false))
    const [a, b] = match.sources
    const first = a ? measure(a).rows : 0
    const second = b ? measure(b).rows : 0
    const split = first ? (space * first) / (first + second) : 0
    if (a) branch(a, pos, 0, side, depth + 1, top, split)
    if (b) branch(b, pos, 1, side, depth + 1, top + split, space - split)
  }

  final.sources.forEach((source, i) => {
    if (source) branch(source, center, i, i ? 1 : -1, 1, 132, field)
  })

  const releases = count(game.pool.length, ['выпуск', 'выпуска', 'выпусков'])
  const matches = count(game.total, ['матч', 'матча', 'матчей'])
  const winner = player(final.winner)
  const heading = `Чемпионат Dollector. ${releases}. Побеждает ${winner.name} — ${winner.caption}`
  const radius = winner.group ? 24 : 72
  const winnerName = splitLabel(winner.name, 23)
  const winnerSize = winnerName.length > 1 ? 26 : 30
  const winnerLabel = winnerName
    .map((name, i) =>
      line(name, 188 + winnerSize + i * (winnerSize + 2), finalWidth - 24, winnerSize, '#fff1db', true),
    )
    .join('')
  const titleSize = width > 1000 ? 36 : 28
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Helvetica, sans-serif">
  <title>${escape(heading)}</title>
  <defs>
    <clipPath id="portrait"><rect width="192" height="192" rx="32"/></clipPath>
    <clipPath id="medallion"><circle cx="96" cy="96" r="96"/></clipPath>
    ${images}
    <linearGradient id="background" x1="0" x2="1" y1="0" y2=".1">
      <stop stop-color="#251426"/><stop offset=".48" stop-color="#120f1d"/><stop offset="1" stop-color="#1b172f"/>
    </linearGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#eedfff" opacity=".07"/></pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#background)"/>
  <rect y="78" width="100%" height="100%" fill="url(#dots)"/>
  <path d="M36 78H${width - 36}" stroke="#544054"/>
  <svg x="36" y="27" width="32" height="29" viewBox="${brandMark.viewBox}">
    <g transform="${brandMark.transform}">
      ${brandMark.paths.map(({ fill, d }) => `<path fill="${fill}" d="${d}"/>`).join('')}
    </g>
  </svg>
  <text x="77" y="51" font-family="Georgia, serif" font-size="31" font-weight="700" letter-spacing="-1.6" fill="#fff5fb">Dollector</text>
  <text x="${width / 2}" y="52" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="${titleSize}" fill="#ffeff6">Чемпионат</text>
  <text x="${width - margin}" text-anchor="end" y="47" fill="#d2c2d7" font-size="${width > 800 ? 19 : 15}">${releases} · ${matches}</text>
  ${headers.join('')}
  ${paths.join('')}
  ${boxes.join('')}
  <g transform="translate(${cx} ${cy - 332}) scale(1.8)">${trophy}</g>
  <text x="${cx}" y="${cy - 118}" text-anchor="middle" font-size="21" letter-spacing="4" font-weight="700" fill="${gold}">ФИНАЛ</text>
  ${box(final, center, gold, player, true)}
  <g transform="translate(${cx} ${cy + 132})" text-anchor="middle">
    <path d="M-147 0h47m200 0h47" stroke="#a98054"/>
    <text y="5" font-size="15" letter-spacing="2.6" font-weight="700" fill="${gold}">ПОБЕДИТЕЛЬ</text>
    <g transform="translate(0 100)">
      <ellipse rx="186" ry="107" fill="url(#glow)"/>
      <rect x="-82" y="-82" width="164" height="164" rx="${radius + 10}" fill="none" stroke="#c58f50" stroke-opacity=".62"/>
      <rect x="-78" y="-78" width="156" height="156" rx="${radius + 6}" fill="url(#metal)" stroke="#fff1ba"/>
      <rect x="-74" y="-74" width="148" height="148" rx="${radius + 2}" fill="#291b2e"/>
      ${portrait(winner, 144, gold, !winner.group)}
      <rect x="-72" y="-72" width="144" height="144" rx="${radius}" stroke="${gold}" fill="none" stroke-width="1.5"/>
      <use href="#star" transform="translate(${winner.group ? -79 : -69} -45) scale(1.35)"/>
      <use href="#star" transform="translate(${winner.group ? 82 : 71} 39) scale(1.1)"/>
      <use href="#star" transform="translate(94 23) scale(.6)"/>
    </g>
    <g font-family="Georgia, serif">${winnerLabel}</g>
  </g>
</svg>`
  return { svg, width, height, heading, cx, cy }
}
