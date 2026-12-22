// A kolam as a short piece of text, so it can live in a link.
//
// Format: <shape><size>-<bits>
//   shape  s = square, d = diamond (1-3-5-3-1), h = six-sided (3-4-5-4-3),
//          r = rectangle (r6x4)
//   bits   one bit per gap between dots, base64url, no dots or slashes. A
//          kolam with flowers in it goes on with one bit per space between
//          four dots.
// Example: d5-pUqU

import { MAX_SIZE, edgeSlots, edgeValid, emptyKolam, isFlower, makeGrid, spaceSlots, validEdges, validSpaces } from './grid'
import type { Grid, Kolam } from './grid'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function shapeToken(g: Grid): string {
  if (g.kind === 'square') return `s${g.w}`
  if (g.kind === 'diamond') return `d${g.w}`
  if (g.kind === 'hex') return `h${g.w}`
  return `r${g.w}x${g.h}`
}

/** Six bits a letter. */
function pack(bits: boolean[]): string {
  let out = ''
  for (let i = 0; i < bits.length; i += 6) {
    let v = 0
    for (let b = 0; b < 6; b++) if (bits[i + b]) v |= 1 << (5 - b)
    out += ALPHABET[v]
  }
  return out
}

/** Back to bits, or null for a letter that is not ours or a stray bit past the end. */
function unpack(text: string, count: number): boolean[] | null {
  const bits: boolean[] = []
  for (const letter of text) {
    const v = ALPHABET.indexOf(letter)
    if (v < 0) return null
    for (let b = 0; b < 6; b++) bits.push((v & (1 << (5 - b))) !== 0)
  }
  return bits.includes(true, count) ? null : bits.slice(0, count)
}

export function encodeKolam(k: Kolam): string {
  const { grid } = k
  const flowers = validSpaces(grid).map((s) => isFlower(k, s % (grid.w - 1), Math.floor(s / (grid.w - 1))))
  return `${shapeToken(grid)}-${pack(validEdges(grid).map((e) => k.cross[e] === 1))}${flowers.includes(true) ? pack(flowers) : ''}`
}

function parseGrid(token: string): Grid | null {
  const m = /^([sdhr])(\d{1,2})(?:x(\d{1,2}))?$/.exec(token)
  if (!m) return null
  const w = Number(m[2])
  const h = m[3] ? Number(m[3]) : w
  if (w < 1 || h < 1 || w > MAX_SIZE || h > MAX_SIZE) return null
  if (m[1] === 's' && !m[3]) return makeGrid('square', w)
  if (m[1] === 'd' && !m[3] && w % 2 === 1) return makeGrid('diamond', w)
  if (m[1] === 'h' && !m[3] && w % 2 === 1 && w > 1) return makeGrid('hex', w)
  if (m[1] === 'r' && m[3]) return makeGrid('rect', w, h)
  return null
}

/** Reads a code back into a kolam. Returns null for anything malformed. */
export function decodeKolam(code: string): Kolam | null {
  const dash = code.indexOf('-')
  if (dash < 0) return null
  const grid = parseGrid(code.slice(0, dash))
  if (!grid) return null
  const body = code.slice(dash + 1)
  const edges = validEdges(grid)
  const spaces = validSpaces(grid)
  const long = Math.ceil(edges.length / 6)
  const withFlowers = spaces.length > 0 && body.length === long + Math.ceil(spaces.length / 6)
  if (body.length !== long && !withFlowers) return null
  const crossings = unpack(body.slice(0, long), edges.length)
  if (!crossings) return null
  const k = emptyKolam(grid)
  edges.forEach((e, i) => (k.cross[e] = crossings[i] ? 1 : 0))
  if (withFlowers) {
    const flowers = unpack(body.slice(long), spaces.length)
    if (!flowers) return null
    const flower = new Uint8Array(spaceSlots(grid))
    spaces.forEach((s, i) => (flower[s] = flowers[i] ? 1 : 0))
    k.flower = flower
    // One kolam, one code: a flower with a crossing beside it is no flower.
    if (encodeKolam(k) !== code) return null
  }
  return k
}

/** Guards against a kolam whose crossings sit on gaps that do not exist. */
export function isWellFormed(k: Kolam): boolean {
  if (k.cross.length !== edgeSlots(k.grid)) return false
  for (let e = 0; e < k.cross.length; e++) if (k.cross[e] && !edgeValid(k.grid, e)) return false
  return true
}
