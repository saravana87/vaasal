// Reading which way the line goes in a picture of a kolam.
//
// Once the dots are known there are only a few questions left. In the gap
// between two neighbouring dots the line either crosses over or curls back,
// and in the space between four dots it either turns or goes straight on to
// make a flower. Each question is answered by looking for open floor: where
// the line curls back there is a clear path between the two curls, and where
// it crosses there is none.

import { buildTrack } from '../kolam/follow'
import { boardSize, edgeEnds, edgeMiddle, emptyKolam, hasDot, place, spaceEdges, spaceSlots, validEdges, validSpaces } from '../kolam/grid'
import type { Grid, Kolam } from '../kolam/grid'
import { SYMS, orbit, symAllowed } from '../kolam/symmetry'
import type { Sym } from '../kolam/symmetry'
import { stepAt } from './findDots'
import type { FoundDots, Relief } from './findDots'
import { project } from './homography'
import type { Pt } from './homography'

export interface LineReading {
  kolam: Kolam
  /** 0 to 1: how clear every gap was, and how well the kolam, drawn again, covers the line in the picture. */
  sure: number
}

/** The picture laid flat over the board, one dot of room all round. */
interface Flat {
  /** 0 floor to 1 line. */
  data: Float32Array
  width: number
  height: number
}

/** Pixels from one dot to the next in the flat picture. */
const UNIT = 28

/** From a place on the board to a pixel of the flat picture. */
const toPixel = (v: number) => (v + 1) * UNIT - 0.5

/**
 * How far each dot is from where the pattern puts it. Between dots the
 * picture is pulled along, so that a dot placed a little off by hand takes the
 * line around it with it.
 */
function pulls(found: FoundDots): (x: number, y: number) => Pt {
  const { grid, seen, toPicture } = found
  const { w, h } = grid
  let pull: Array<Pt | null> = seen.map((s, i) => {
    if (!s) return null
    const [x, y] = project(toPicture, place(grid, i % w, Math.floor(i / w)))
    return [s[0] - x, s[1] - y]
  })
  // Where no dot was seen, the average of the neighbours will do.
  for (let round = 0; round < w + h && pull.includes(null); round++) {
    const before = pull
    pull = before.map((own, i) => {
      if (own) return own
      const x = i % w
      const near = [x > 0 && before[i - 1], x < w - 1 && before[i + 1], before[i - w], before[i + w]].filter((p) => !!p)
      if (!near.length) return null
      return [near.reduce((s, p) => s + p[0], 0) / near.length, near.reduce((s, p) => s + p[1], 0) / near.length]
    })
  }
  const at = pull.map((p) => p ?? [0, 0])
  const [ox, oy] = place(grid, 0, 0)
  const [sx] = place(grid, 0, 1)
  const [, sy] = place(grid, 0, 1)
  return (bx, by) => {
    // Back from the board to the table the dots are kept in.
    const row = Math.min(h - 1, Math.max(0, (by - oy) / (sy - oy || 1)))
    const column = Math.min(w - 1, Math.max(0, bx - ox - row * (sx - ox)))
    const x0 = Math.floor(column)
    const y0 = Math.floor(row)
    const x1 = Math.min(w - 1, x0 + 1)
    const y1 = Math.min(h - 1, y0 + 1)
    const fx = column - x0
    const fy = row - y0
    const mix = (n: 0 | 1) =>
      (at[y0 * w + x0][n] * (1 - fx) + at[y0 * w + x1][n] * fx) * (1 - fy) +
      (at[y1 * w + x0][n] * (1 - fx) + at[y1 * w + x1][n] * fx) * fy
    return [mix(0), mix(1)]
  }
}

/** How strongly the picture stands out from its floor, laid flat so that every dot sits where the board has it. */
function flatten(map: Relief, found: FoundDots): Flat {
  const { grid, toPicture } = found
  const [across, down] = boardSize(grid)
  const width = Math.round((across + 2) * UNIT)
  const height = Math.round((down + 2) * UNIT)
  const data = new Float32Array(width * height)
  const pull = pulls(found)
  const sample = (x: number, y: number): number => {
    if (!(x >= 0 && y >= 0 && x < map.width - 1 && y < map.height - 1)) return 0
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = x - x0
    const fy = y - y0
    const i = y0 * map.width + x0
    const d = map.data
    return (d[i] * (1 - fx) + d[i + 1] * fx) * (1 - fy) + (d[i + map.width] * (1 - fx) + d[i + map.width + 1] * fx) * fy
  }
  // A big picture has several pixels for each of ours: take their average.
  const fine = Math.min(4, Math.max(1, Math.round(stepAt(toPicture, across / 2, down / 2) / UNIT)))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const bx = (x + 0.5) / UNIT - 1
      const by = (y + 0.5) / UNIT - 1
      const [dx, dy] = pull(bx, by)
      let sum = 0
      for (let j = 0; j < fine; j++) {
        for (let i = 0; i < fine; i++) {
          const [px, py] = project(toPicture, [bx + ((i + 0.5) / fine - 0.5) / UNIT, by + ((j + 0.5) / fine - 0.5) / UNIT])
          sum += sample(px + dx, py + dy)
        }
      }
      data[y * width + x] = sum / (fine * fine)
    }
  }
  return { data, width, height }
}

/** Calls `each` for every pixel within `reach` of a place on the board. */
function around(flat: Flat, [bx, by]: Pt, reach: number, each: (i: number, distance: number) => void) {
  const cx = toPixel(bx)
  const cy = toPixel(by)
  const r = reach * UNIT
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(flat.height - 1, cy + r); y++) {
    for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(flat.width - 1, cx + r); x++) {
      const d = Math.hypot(x - cx, y - cy) / UNIT
      if (d <= reach) each(y * flat.width + x, d)
    }
  }
}

function dotsOf(grid: Grid): Pt[] {
  const out: Pt[] = []
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) if (hasDot(grid, x, y)) out.push(place(grid, x, y))
  return out
}

/**
 * Makes the floor 0 and the line 1, and wipes the dots away so that they are
 * not taken for line. False when there is no line to speak of.
 */
function level(flat: Flat, found: FoundDots): boolean {
  const dots = dotsOf(found.grid)
  const values: number[] = []
  for (const dot of dots) around(flat, dot, 0.62, (i, d) => d > 0.24 && values.push(flat.data[i]))
  values.sort((a, b) => a - b)
  const line = values[Math.floor(values.length * 0.88)]
  const floor = values[Math.floor(values.length * 0.25)]
  // A picture of dots alone has only the grain of the floor between them.
  if (line < 24 || line < found.dotPeak * 0.22 || line < floor * 2) return false
  for (let i = 0; i < flat.data.length; i++) flat.data[i] = Math.min(1, Math.max(0, ((flat.data[i] - floor) / (line - floor) - 0.12) / 0.6))
  const wipe = Math.min(0.22, found.dotRadius + 0.05)
  for (const dot of dots) around(flat, dot, wipe, (i) => (flat.data[i] = 0))
  return true
}

/** Steps of strength the search for open floor is made in. */
const LEVELS = 20

/** One gap, turned so that its two dots lie to the left and right: `u` runs from dot to dot, `v` across. */
const U = 0.5
const V = 0.64
const PU = Math.round(U * 2 * UNIT)
const PV = Math.round(V * 2 * UNIT)
const uOf = (i: number) => ((i % PU) + 0.5) / UNIT - U
const vOf = (i: number) => (Math.floor(i / PU) + 0.5) / UNIT - V

/** A set of places inside a gap, worked out once and used for every gap. */
const area = (test: (u: number, v: number) => boolean): Uint8Array =>
  Uint8Array.from({ length: PU * PV }, (_, i) => (test(uOf(i), vOf(i)) ? 1 : 0))

/**
 * The strongest bit of line that has to be crossed on the way from one place
 * to another, by the easiest way. Low when there is open floor all the way.
 */
function barrier(patch: Uint8Array, from: Uint8Array, to: Uint8Array, inside: Uint8Array): number {
  const waiting: number[][] = Array.from({ length: LEVELS + 1 }, () => [])
  const seen = new Uint8Array(patch.length)
  for (let i = 0; i < patch.length; i++) if (from[i] && inside[i]) waiting[patch[i]].push(i)
  for (let now = 0; now <= LEVELS; now++) {
    while (waiting[now].length) {
      const i = waiting[now].pop()!
      if (seen[i]) continue
      seen[i] = 1
      if (to[i]) return now / LEVELS
      const u = i % PU
      for (const n of [u > 0 ? i - 1 : -1, u < PU - 1 ? i + 1 : -1, i - PU, i + PU]) {
        if (n >= 0 && n < patch.length && inside[n] && !seen[n]) waiting[Math.max(now, patch[n])].push(n)
      }
    }
  }
  return 1
}

/**
 * For every gap, whether there is a line in the way between the spaces on
 * either side of it: 0 for open floor, where the line curls back, to 1 for
 * closed, where it crosses.
 */
function readGaps(flat: Flat, grid: Grid, edges: number[]): Map<number, number> {
  // The middle of the space beside a gap is nearer when the rows are staggered.
  const off = grid.sides === 6 ? 0.29 : 0.5
  const near = grid.sides === 6 ? 0.07 : 0.13
  const start = area((u, v) => Math.hypot(u, v + off) < near)
  const end = area((u, v) => Math.hypot(u, v - off) < near)
  const between = area((u, v) => Math.abs(u) < 0.37 && Math.abs(v) < off + near)

  const out = new Map<number, number>()
  const patch = new Uint8Array(PU * PV)
  for (const e of edges) {
    const { x1, y1, x2, y2 } = edgeEnds(grid, e)
    const [ax, ay] = place(grid, x1, y1)
    const [bx, by] = place(grid, x2, y2)
    const [mx, my] = edgeMiddle(grid, e)
    const dx = bx - ax
    const dy = by - ay
    for (let i = 0; i < patch.length; i++) {
      const u = uOf(i)
      const v = vOf(i)
      const x = Math.round(toPixel(mx + u * dx - v * dy))
      const y = Math.round(toPixel(my + u * dy + v * dx))
      const strength = x >= 0 && y >= 0 && x < flat.width && y < flat.height ? flat.data[y * flat.width + x] : 0
      patch[i] = Math.round(strength * LEVELS)
    }
    out.set(e, barrier(patch, start, end, between))
  }
  return out
}

/** The average strength in a block of the board, given by its middle and half its size. */
function strength(flat: Flat, x: number, y: number, halfX: number, halfY: number): number {
  let sum = 0
  let n = 0
  for (let j = Math.round(toPixel(y - halfY)); j <= Math.round(toPixel(y + halfY)); j++) {
    for (let i = Math.round(toPixel(x - halfX)); i <= Math.round(toPixel(x + halfX)); i++) {
      sum += flat.data[j * flat.width + i]
      n++
    }
  }
  return sum / n
}

/**
 * The spaces where the line makes a flower. Anywhere else the middle of a space
 * is bare. In a flower it is full of line, and the line runs into it from all
 * four sides, which tells it from a dot or a petal put there as an ornament.
 */
function readFlowers(flat: Flat, grid: Grid): Uint8Array | undefined {
  const flower = new Uint8Array(spaceSlots(grid))
  for (const s of validSpaces(grid)) {
    const x = (s % (grid.w - 1)) + 0.5
    const y = Math.floor(s / (grid.w - 1)) + 0.5
    if (strength(flat, x, y, 0.18, 0.18) < 0.42) continue
    const ways = [
      strength(flat, x, y - 0.25, 0.16, 0.05),
      strength(flat, x + 0.25, y, 0.05, 0.16),
      strength(flat, x, y + 0.25, 0.16, 0.05),
      strength(flat, x - 0.25, y, 0.05, 0.16),
    ]
    if (Math.min(...ways) > 0.34) flower[s] = 1
  }
  return flower.includes(1) ? flower : undefined
}

/** From here on a gap is certainly closed, and up to here certainly open. */
const CLOSED = 0.85
const OPEN = 0.4

/** The most even pattern that almost every clear gap agrees with. */
function evenness(grid: Grid, gaps: Map<number, number>): Sym {
  const clear = (e: number) => {
    const v = gaps.get(e)!
    return v >= CLOSED ? 1 : v <= OPEN ? -1 : 0
  }
  for (const sym of [...SYMS].reverse()) {
    if (!symAllowed(grid, sym) || sym === 'none') continue
    let agree = 0
    let differ = 0
    for (const e of gaps.keys()) {
      const own = clear(e)
      if (!own) continue
      for (const other of orbit(grid, e, sym)) {
        if (clear(other) === own) agree++
        else if (clear(other) === -own) differ++
      }
    }
    if (differ <= agree * 0.06) return sym
  }
  return 'none'
}

/** How well a kolam covers the line in the flat picture: 1 when each lies on the other all the way. */
function cover(flat: Flat, k: Kolam): number {
  const near = new Uint8Array(flat.data.length)
  const { points } = buildTrack(k, 8)
  let drawn = 0
  for (const p of points) {
    let best = 0
    around(flat, p, 0.2, (i, d) => {
      near[i] = 1
      if (d <= 0.15 && flat.data[i] > best) best = flat.data[i]
    })
    drawn += best
  }
  let line = 0
  let covered = 0
  for (const dot of dotsOf(k.grid)) {
    around(flat, dot, 0.56, (i) => {
      line += flat.data[i]
      if (near[i]) covered += flat.data[i]
    })
  }
  return line === 0 ? 0 : (drawn / points.length) * (covered / line)
}

/** The kolam drawn around these dots, or null when the picture shows no line that can be followed. */
export function readLine(map: Relief, found: FoundDots): LineReading | null {
  const { grid } = found
  const flat = flatten(map, found)
  if (!level(flat, found)) return null
  const kolam = emptyKolam(grid)
  const gaps = readGaps(flat, grid, validEdges(grid))
  kolam.flower = readFlowers(flat, grid)
  for (const s of validSpaces(grid)) {
    // Nothing crosses in the gaps around a flower.
    if (kolam.flower?.[s]) for (const e of spaceEdges(grid, s % (grid.w - 1), Math.floor(s / (grid.w - 1)))!) gaps.set(e, 0)
  }

  const sym = evenness(grid, gaps)
  let clear = 0
  for (const [e, own] of gaps) {
    if (own >= CLOSED || own <= OPEN) {
      kolam.cross[e] = own >= CLOSED ? 1 : 0
      clear++
      continue
    }
    // A gap that is hard to make out is read together with the ones that mirror it.
    const group = orbit(grid, e, sym).map((o) => gaps.get(o)!)
    kolam.cross[e] = group.reduce((sum, v) => sum + v, 0) / group.length > (OPEN + CLOSED) / 2 ? 1 : 0
  }
  return { kolam, sure: (cover(flat, kolam) * clear) / gaps.size }
}
