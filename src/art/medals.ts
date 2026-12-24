import { brandCode, brandCodes, colors } from '../reference/collections.ts'

const marks = [
  '',
  'M0 -16C-30 -44 -54 -4 0 30C54 -4 30 -44 0 -16Z',
  'M-32 19A32 32 0 1 1 32 19H22A22 22 0 1 0 -22 19ZM-16 19A16 16 0 1 1 16 19H7A7 7 0 1 0 -7 19Z',
  'M12 -31A33 33 0 1 0 31 16A30 30 0 0 1 12 -31ZM17 -18L21 -6L31 -2L21 2L17 14L13 2L3 -2L13 -6Z',
  'M0 -9Q-36 -45 -32 -12Q-44 19 -8 6L-24 26L-8 22L0 32L8 22L24 26L8 6Q44 19 32 -12Q36 -45 0 -9Z',
  'M-21 25C-43 13 -8 -12 0 -10C8 -12 43 13 21 25Q0 21 -21 25ZM-18 -24a8 11 0 1 0 16 0a8 11 0 1 0 -16 0M2 -24a8 11 0 1 0 16 0a8 11 0 1 0 -16 0M-35 -7a7 10 0 1 0 14 0a7 10 0 1 0 -14 0M21 -7a7 10 0 1 0 14 0a7 10 0 1 0 -14 0',
  'M-27 14L-35 -19L-13 -2L0 -29L13 -2L35 -19L27 14ZM-26 20H26V27H-26Z',
  'M-2 -33L-26 6H-5L-13 34L27 -10H6L18 -33Z',
  'M0 -36L10 -11L35 -11L15 5L22 31L0 15L-22 31L-15 5L-35 -11L-10 -11Z',
  'M0 -4C-34 -58 -51 -4 -21 5C-42 24 -13 44 0 11C13 44 42 24 21 5C51 -4 34 -58 0 -4Z',
  'M-25 11Q-14 3 -12 -15L-9 -29H9L12 -15Q14 3 25 11Q-2 7 -25 11ZM-28 15Q0 9 28 15L33 27Q0 20 -33 27Z',
  'M0 -36Q3 -4 34 0Q3 4 0 36Q-3 4 -34 0Q-3 -4 0 -36Z',
  'M0 -16C-17 -55 -43 -20 -17 -10C-56 -12 -31 31 -12 10C-35 45 14 45 0 14C20 47 44 7 15 3C55 -1 28 -40 9 -14Q9 -7 0 -16Z',
  'M-28 -7Q-29 -19 0 -17Q29 -19 28 -7Q22 32 0 34Q-22 32 -28 -7ZM0 -20Q-21 -20 -21 -33Q0 -32 0 -20Q3 -34 19 -34Q18 -21 0 -20Z',
  'M-11 -33H11V-23H-11ZM-7 -18H7V-11A23 23 0 1 1 -7 -11Z',
  'M-33 -9L-19 -26H19L33 -9L0 30ZM-24 -6L0 22L24 -6ZM-20 -12H20L15 -20H-15Z',
  'M-33 -17H-17L-11 -26H11L17 -17H33V24H-33ZM-16 3a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M-9 3a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
  'M0 -33L9 -12L28 -20L19 0L32 10L11 12L9 33L-5 18L-21 28L-17 6L-34 0L-14 -9L-19 -29L-3 -16Z',
]

export function medal(id:string) {
  const b=brandCodes.indexOf(brandCode(id))
  const number=Number(id.split('-')[1])
  const hue=(number*137.508 + b*29)%360
  const side=6+number%7
  const tone=colors[b]
  const cut = Array.from({length:side},(_,i)=>'<use href="#leaf" transform="rotate('+i*360/side+')"/>').join('')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="-128 -128 256 256">'+
    '<defs><linearGradient id="rim" x2=".7" y2="1"><stop stop-color="#fffef0"/><stop offset=".23" stop-color="#f9ce87"/><stop offset=".4" stop-color="#fff7db"/><stop offset=".67" stop-color="#cb8846"/><stop offset=".92" stop-color="#fff1b1"/><stop offset="1" stop-color="#eeb27c"/></linearGradient>'+
    '<linearGradient id="ink" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="hsl('+hue+',76%,73%)"/><stop offset=".57" stop-color="'+tone+'"/><stop offset="1" stop-color="#392445"/></linearGradient>'+
    '<radialGradient id="paper"><stop stop-color="'+tone+'"/><stop offset="1" stop-color="#fbf4ef"/></radialGradient>'+
    '<g id="leaf"><path d="M0 -99Q-29 -70 0 -52Q29 -70 0 -99Z" fill="url(#ink)" stroke="url(#rim)" stroke-width="2.4"/><path fill="#fff" opacity=".64" d="M0 -95Q-22 -70 -1 -58L-6 -75Z"/><path fill="#fff9df" d="M0 -89L5 -76L0 -63L-5 -76Z"/></g></defs>'+
    '<rect x="-128" y="-128" width="256" height="256" fill="url(#paper)" opacity=".55"/><ellipse cy="8" rx="100" ry="99" fill="#331b40" opacity=".15"/>'+
    '<circle r="102" fill="url(#ink)" stroke="url(#rim)" stroke-width="6"/><circle r="92" stroke="#fff4cc" stroke-width="1.5" stroke-dasharray="2 5" fill="none"/>'+cut+
    '<circle r="53" fill="url(#ink)" stroke="url(#rim)" stroke-width="6"/><circle r="45" fill="none" stroke="#fff2cf" stroke-width="1"/>'+
    '<path d="'+marks[b]+'" fill-rule="evenodd" fill="url(#rim)" stroke="#fff5ce" stroke-width=".7"/>'+
    '<path fill="white" d="M-78 -85l4 15 15 4-15 4-4 15-4-15-15-4 15-4ZM83 37l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z"/></svg>'
  return 'data:image/svg+xml;base64,'+btoa(svg)
}
