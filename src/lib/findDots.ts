// Finding the dots of a kolam in a picture.
//
// Flour dots are small, round and stand by themselves: the line goes round
// them and does not touch them. So the picture is compared with its own floor,
// everything that stands out is cut into separate pieces, and the small round
// pieces are kept. Specks and letters are small too, so the last word belongs
// to the pattern: only pieces that sit in even rows and columns are dots.
//
// Everything happens in the browser: the picture is never sent anywhere.

import { MAX_SIZE, dotCount, hasDot, makeGrid, place } from '../kolam/grid'
import type { Grid } from '../kolam/grid'
import { fitHomography, project } from './homography'
import type { Matrix, Pixels, Pt } from './homography'

/** How strongly each pixel stands out from the floor around it, 0 to 255. */
export interface Relief {
  data: Uint8Array
  width: number
  height: number
}

/** A small round piece of the picture that may be a dot. */
export interface Spot {
  x: number
  y: number
  /** Half its width, in pixels. */
  r: number
  /** How strongly it stands out, 0 to 255. */
  peak: number
  /** The same next to the strongest flour in the picture, 0 to 1. A speck on a rough floor is weak. */
  weight: number
}

export interface FoundDots {
  grid: Grid
  /** Takes a place on the board to the same place in the picture. */
  toPicture: Matrix
  /** Where each dot was seen, by its place in `grid.dots`. Null where only the pattern says there is one. */
  seen: Array<Pt | null>
  /** Typical half width of a dot, in dots (they are 1 apart). */
  dotRadius: number
  /** How strongly a typical dot stands out, 0 to 255. */
  dotPeak: number
  /** 0 to 1: how much of the pattern was really seen, and how alone its dots are. */
  sure: number
}

/** The picture is worked on at this size. More only makes it slower. */
const WORK = 900

/** Halves, or thirds, a big picture by averaging, which also calms the grain. */
export function shrink(source: Pixels, size = WORK): { pixels: Pixels; scale: number } {
  const step = Math.max(1, Math.ceil(Math.max(source.width, source.height) / size))
  if (step === 1) return { pixels: source, scale: 1 }
  const width = Math.floor(source.width / step)
  const height = Math.floor(source.height / step)
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0
      let g = 0
      let b = 0
      for (let j = 0; j < step; j++) {
        let i = ((y * step + j) * source.width + x * step) * 4
        for (let n = 0; n < step; n++, i += 4) {
          r += source.data[i]
          g += source.data[i + 1]
          b += source.data[i + 2]
        }
      }
      const o = (y * width + x) * 4
      const n = step * step
      data[o] = r / n
      data[o + 1] = g / n
      data[o + 2] = b / n
      data[o + 3] = 255
    }
  }
  return { pixels: { data, width, height }, scale: step }
}

/** Each pixel mixed with its neighbours. The grain of a rough floor mostly cancels out; a line of flour stays. */
function soften(p: Pixels): Pixels {
  const { width, height } = p
  let from = p.data
  // Across, then down.
  for (const next of [4, width * 4]) {
    const to = from.slice()
    for (let y = next === 4 ? 0 : 1; y < (next === 4 ? height : height - 1); y++) {
      for (let i = (y * width + 1) * 4, end = (y * width + width - 1) * 4; i < end; i++) to[i] = (from[i - next] + 2 * from[i] + from[i + next] + 2) >> 2
    }
    from = to
  }
  return { data: from, width, height }
}

/**
 * How much each pixel differs from the floor. The floor's colour is the middle
 * value of each patch of the picture, so uneven light does not matter and the
 * line, which covers less than half of any patch, does not count.
 */
export function relief(picture: Pixels): Relief {
  const { width, height } = picture
  const { data } = Math.max(width, height) > 400 ? soften(picture) : picture
  const patch = Math.max(12, Math.round(Math.max(width, height) / 14))
  const nx = Math.max(1, Math.round(width / patch))
  const ny = Math.max(1, Math.round(height / patch))
  let floor = new Float32Array(nx * ny * 3)
  const counts = new Uint32Array(256)
  for (let py = 0; py < ny; py++) {
    // Each patch looks a little past its own edge, so neighbours agree.
    const y0 = Math.max(0, Math.floor(((py - 0.25) * height) / ny))
    const y1 = Math.min(height, Math.ceil(((py + 1.25) * height) / ny))
    for (let px = 0; px < nx; px++) {
      const x0 = Math.max(0, Math.floor(((px - 0.25) * width) / nx))
      const x1 = Math.min(width, Math.ceil(((px + 1.25) * width) / nx))
      for (let c = 0; c < 3; c++) {
        counts.fill(0)
        let n = 0
        for (let y = y0; y < y1; y += 2) {
          for (let x = x0; x < x1; x += 2) {
            counts[data[(y * width + x) * 4 + c]]++
            n++
          }
        }
        let v = 0
        let below = counts[0]
        while (v < 255 && below < n / 2) below += counts[++v]
        floor[(py * nx + px) * 3 + c] = v
      }
    }
  }
  // A patch filled by something else, such as a wall, takes its neighbours' value.
  const calm = floor.slice()
  for (let py = 0; py < ny; py++) {
    for (let px = 0; px < nx; px++) {
      for (let c = 0; c < 3; c++) {
        const near: number[] = []
        for (let j = -1; j <= 1; j++) {
          for (let i = -1; i <= 1; i++) {
            if (px + i >= 0 && px + i < nx && py + j >= 0 && py + j < ny) near.push(floor[((py + j) * nx + px + i) * 3 + c])
          }
        }
        near.sort((a, b) => a - b)
        calm[(py * nx + px) * 3 + c] = near[near.length >> 1]
      }
    }
  }
  floor = calm

  const out = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) {
    const fy = Math.min(ny - 1, Math.max(0, ((y + 0.5) * ny) / height - 0.5))
    const j0 = Math.floor(fy)
    const j1 = Math.min(ny - 1, j0 + 1)
    const ty = fy - j0
    for (let x = 0; x < width; x++) {
      const fx = Math.min(nx - 1, Math.max(0, ((x + 0.5) * nx) / width - 0.5))
      const i0 = Math.floor(fx)
      const i1 = Math.min(nx - 1, i0 + 1)
      const tx = fx - i0
      let most = 0
      for (let c = 0; c < 3; c++) {
        const top = floor[(j0 * nx + i0) * 3 + c] * (1 - tx) + floor[(j0 * nx + i1) * 3 + c] * tx
        const bottom = floor[(j1 * nx + i0) * 3 + c] * (1 - tx) + floor[(j1 * nx + i1) * 3 + c] * tx
        const d = Math.abs(data[(y * width + x) * 4 + c] - (top * (1 - ty) + bottom * ty))
        if (d > most) most = d
      }
      out[y * width + x] = most
    }
  }
  return { data: out, width, height }
}

/** Each pixel averaged with the ones around it, so that single specks fade and dots stay. */
function calm(map: Relief): Relief {
  const { data, width, height } = map
  const out = new Uint8Array(data.length)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const around = data[i - width] + data[i + width] + data[i - 1] + data[i + 1]
      const corners = data[i - width - 1] + data[i - width + 1] + data[i + width - 1] + data[i + width + 1]
      out[i] = (data[i] * 4 + around * 2 + corners) >> 4
    }
  }
  return { data: out, width, height }
}

/** Every small round piece of the picture that stands by itself. */
export function findSpots(relief: Relief): Spot[] {
  const map = calm(relief)
  const { data, width, height } = map
  const counts = new Uint32Array(256)
  for (const v of data) counts[v]++
  const at = (share: number) => {
    let left = data.length * share
    let v = 0
    while (v < 255 && (left -= counts[v]) > 0) v++
    return v
  }
  // The grain of the floor sets the lowest level, the flour the highest.
  const grain = at(0.5)
  const low = Math.max(14, grain * 2.5)
  const flour = at(0.995)
  const high = Math.max(low * 1.5, flour * 0.8)
  const LEVELS = 7
  const largest = Math.max(width, height) / 11

  const spots: Spot[] = []
  const label = new Int32Array(width * height)
  const stack: number[] = []
  let next = 0
  // From the strongest level down: a dot grows a little at each level, until
  // it runs into the line and stops being a piece of its own.
  for (let l = LEVELS - 1; l >= 0; l--) {
    const level = low * (high / low) ** (l / (LEVELS - 1))
    label.fill(0)
    for (let start = 0; start < data.length; start++) {
      if (label[start] || data[start] < level) continue
      next++
      label[start] = next
      stack.push(start)
      let area = 0
      let sx = 0
      let sy = 0
      let x0 = width
      let x1 = 0
      let y0 = height
      let y1 = 0
      let peak = 0
      while (stack.length) {
        const i = stack.pop()!
        const x = i % width
        const y = (i - x) / width
        area++
        sx += x
        sy += y
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
        if (data[i] > peak) peak = data[i]
        for (let j = Math.max(0, y - 1); j <= Math.min(height - 1, y + 1); j++) {
          for (let n = Math.max(0, x - 1); n <= Math.min(width - 1, x + 1); n++) {
            const o = j * width + n
            if (!label[o] && data[o] >= level) {
              label[o] = next
              stack.push(o)
            }
          }
        }
      }
      const w = x1 - x0 + 1
      const h = y1 - y0 + 1
      if (area < 3 || w > largest || h > largest) continue
      if (w > h * 2.4 || h > w * 2.4 || area < w * h * 0.42) continue
      if (x0 === 0 || y0 === 0 || x1 === width - 1 || y1 === height - 1) continue
      const spot = { x: sx / area, y: sy / area, r: (w + h) / 4, peak, weight: Math.min(1, (1.2 * (peak - grain)) / (flour - grain)) }
      const inside = spots.filter((s) => Math.hypot(s.x - spot.x, s.y - spot.y) < Math.max(s.r, spot.r))
      if (inside.length === 0) spots.push(spot)
      else if (inside.length === 1) Object.assign(inside[0], spot)
    }
  }
  return spots
}

interface Node {
  i: number
  j: number
  spot: Spot
  /** One step along a row and one down a column, here. They change slowly across a slanted picture. */
  a: Pt
  b: Pt
}

const key = (i: number, j: number) => i * 1000 + j

/** How far a spot is from where a dot should be. A weak spot has to be nearer to count as much. */
const offBy = (s: Spot, x: number, y: number) => Math.hypot(s.x - x, s.y - y) / (0.25 + 0.75 * s.weight)

/** Calls `each` for the spots around a place. */
type Nearby = (x: number, y: number, reach: number, each: (s: Spot) => void) => void

/** Sorts the spots into squares of the picture, so that the ones around a place are found at once. */
function byPlace(spots: Spot[]): Nearby {
  const SIZE = 32
  const squares = new Map<number, Spot[]>()
  for (const s of spots) {
    const k = key(Math.floor(s.x / SIZE), Math.floor(s.y / SIZE))
    const square = squares.get(k)
    if (square) square.push(s)
    else squares.set(k, [s])
  }
  return (x, y, reach, each) => {
    for (let i = Math.floor((x - reach) / SIZE); i <= Math.floor((x + reach) / SIZE); i++) {
      for (let j = Math.floor((y - reach) / SIZE); j <= Math.floor((y + reach) / SIZE); j++) squares.get(key(i, j))?.forEach(each)
    }
  }
}

/** Walks from one dot to its neighbours, and on from there, as long as the next one is where it should be. */
function grow(nearby: Nearby, first: Spot, a: Pt, b: Pt): Node[] {
  const taken = new Set<number>([key(0, 0)])
  const used = new Set<Spot>([first])
  const queue: Node[] = [{ i: 0, j: 0, spot: first, a, b }]
  for (let head = 0; head < queue.length && queue.length < 400; head++) {
    const from = queue[head]
    for (const [di, dj] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const i = from.i + di
      const j = from.j + dj
      if (taken.has(key(i, j)) || Math.abs(i) > 30 || Math.abs(j) > 30) continue
      const along = di ? from.a : from.b
      const sign = di + dj
      const x = from.spot.x + along[0] * sign
      const y = from.spot.y + along[1] * sign
      const reach = Math.min(Math.hypot(...from.a), Math.hypot(...from.b)) * 0.3
      const next: { spot: Spot | null; at: number } = { spot: null, at: reach }
      nearby(x, y, reach, (s) => {
        const d = offBy(s, x, y)
        if (d < next.at && s.r < from.spot.r * 2 && s.r > from.spot.r * 0.5 && !used.has(s)) {
          next.spot = s
          next.at = d
        }
      })
      const { spot } = next
      if (!spot) continue
      used.add(spot)
      const step: Pt = [(spot.x - from.spot.x) * sign, (spot.y - from.spot.y) * sign]
      const mixed: Pt = [(along[0] + step[0]) / 2, (along[1] + step[1]) / 2]
      taken.add(key(i, j))
      queue.push({ i, j, spot, a: di ? mixed : from.a, b: di ? from.b : mixed })
    }
  }
  return queue
}

interface Layout {
  grid: Grid
  /** The lattice place of the grid's first column and row. */
  i0: number
  j0: number
  score: number
  hits: number
}

/**
 * The kolam layout that best explains the dots found at these places: a
 * diamond, a square or a block of rows. With `staggered`, the six-sided layout
 * instead. Each dot found counts for as much as it is strong, each missing one
 * and each one left outside counts against. Null when none is better than
 * `above`.
 */
export function bestLayout(places: Array<{ i: number; j: number; weight: number }>, staggered = false, above = -Infinity): Layout | null {
  const found = new Map(places.map((p) => [key(p.i, p.j), p.weight]))
  const all = places.reduce((s, p) => s + p.weight, 0)
  const minI = Math.min(...places.map((p) => p.i))
  const maxI = Math.max(...places.map((p) => p.i))
  const minJ = Math.min(...places.map((p) => p.j))
  const maxJ = Math.max(...places.map((p) => p.j))
  let best: Layout | null = null
  const tryGrid = (grid: Grid, handicap: number) => {
    const total = dotCount(grid)
    // It has to be possible to beat the best so far.
    if (Math.min(total, all) - handicap <= (best?.score ?? above)) return
    for (let j0 = minJ - 1; j0 <= maxJ + 1 - Math.ceil(grid.h / 2); j0++) {
      for (let i0 = minI - 1; i0 <= maxI + 1 - Math.ceil(grid.w / 2); i0++) {
        let hits = 0
        let weight = 0
        for (let y = 0; y < grid.h; y++) {
          for (let x = 0; x < grid.w; x++) {
            const w = hasDot(grid, x, y) && found.get(key(i0 + x, j0 + y))
            if (!w) continue
            hits++
            weight += w
          }
        }
        const score = weight - (total - hits) * 0.8 - (all - weight) - handicap
        if (score > (best?.score ?? above)) best = { grid, i0, j0, score, hits }
      }
    }
  }
  const w = maxI - minI + 1
  const h = maxJ - minJ + 1
  if (staggered) {
    for (let n = 3; n <= MAX_SIZE; n += 2) tryGrid(makeGrid('hex', n), 0)
    return best
  }
  for (let n = 3; n <= MAX_SIZE; n += 2) tryGrid(makeGrid('diamond', n), 0)
  for (let n = 2; n <= MAX_SIZE; n++) tryGrid(makeGrid('square', n), 0)
  for (let y = Math.max(1, h - 2); y <= Math.min(MAX_SIZE, h + 1); y++) {
    for (let x = Math.max(1, w - 2); x <= Math.min(MAX_SIZE, w + 1); x++) if (x !== y) tryGrid(makeGrid('rect', x, y), 0.5)
  }
  return best
}

/** The average step along a row and down a column. */
function stepsOf(nodes: Node[]): [Pt, Pt] {
  const sum: [Pt, Pt] = [
    [0, 0],
    [0, 0],
  ]
  for (const n of nodes) {
    sum[0][0] += n.a[0] / nodes.length
    sum[0][1] += n.a[1] / nodes.length
    sum[1][0] += n.b[0] / nodes.length
    sum[1][1] += n.b[1] / nodes.length
  }
  return sum
}

/**
 * The same places counted along staggered rows, where the second step leans
 * right (a sixth of a turn from the first) and not straight down. Of the six
 * ways to hold such a pattern, the one that turns the picture least is taken:
 * a row that is level in the picture, or else one that stands upright.
 */
function lean(nodes: Node[]): Node[] {
  const [a, b] = stepsOf(nodes)
  let turned = a[0] * b[0] + a[1] * b[1] >= 0 ? nodes : nodes.map((n): Node => ({ ...n, i: n.i - n.j, b: [n.a[0] + n.b[0], n.a[1] + n.b[1]] }))
  let best = turned
  let bestOff = Infinity
  for (let sixth = 0; sixth < 6; sixth++) {
    const [row] = stepsOf(turned)
    const angle = Math.atan2(row[1], row[0]) / (Math.PI / 2)
    // How far from level or upright, with level and to the right liked a little more.
    const off = Math.abs(angle - Math.round(angle)) + 0.05 * Math.abs(Math.round(angle))
    if (off < bestOff) {
      best = turned
      bestOff = off
    }
    turned = turned.map((n): Node => ({ ...n, i: n.i + n.j, j: -n.i, a: n.b, b: [n.b[0] - n.a[0], n.b[1] - n.a[1]] }))
  }
  return best
}

/** Turns the lattice so that rows run across the picture and columns run down it. */
function upright(nodes: Node[]): Node[] {
  const [a, b] = stepsOf(nodes)
  // Which of the four steps (a, b, -a, -b) points most to the right?
  const flat = (v: Pt) => v[0] / Math.hypot(v[0], v[1])
  const turns: Array<[number, (n: Node) => Node]> = [
    [flat(a), (n) => n],
    [flat(b), (n) => ({ ...n, i: n.j, j: n.i, a: n.b, b: n.a })],
    [-flat(a), (n) => ({ ...n, i: -n.i, a: [-n.a[0], -n.a[1]] })],
    [-flat(b), (n) => ({ ...n, i: -n.j, j: n.i, a: [-n.b[0], -n.b[1]], b: n.a })],
  ]
  turns.sort((m, n) => n[0] - m[0])
  const turned = nodes.map(turns[0][1])
  // Rows must also count downwards.
  const down = turned.reduce((s, n) => s + n.a[0] * n.b[1] - n.a[1] * n.b[0], 0)
  return down >= 0 ? turned : turned.map((n) => ({ ...n, j: -n.j, b: [-n.b[0], -n.b[1]] }))
}

/** The dots of the kolam in a picture, or null when no pattern of dots can be made out. */
export function findDots(map: Relief): FoundDots | null {
  const all = findSpots(map)
  // The strongest first. A pattern starts from a clear dot.
  const spots = all.sort((m, n) => n.weight * Math.min(n.r, 6) - m.weight * Math.min(m.r, 6)).slice(0, 300)
  if (spots.length < 4) return null
  const nearby = byPlace(spots)

  let best: { nodes: Node[]; layout: Layout } | null = null
  const tried = new Set<Spot>()
  for (const p of spots.slice(0, 160)) {
    // A dot already in a good pattern would only find the same pattern again.
    if (tried.has(p)) continue
    const near = spots
      .filter((s) => s !== p && s.r < p.r * 2 && s.r > p.r * 0.5)
      .map((s) => ({ v: [s.x - p.x, s.y - p.y] as Pt, d: Math.hypot(s.x - p.x, s.y - p.y) }))
      .filter((s) => s.d > p.r * 3)
      .sort((m, n) => m.d - n.d)
      .slice(0, 7)
    for (let m = 0; m < near.length; m++) {
      for (let n = m + 1; n < near.length; n++) {
        const u = near[m]
        const v = near[n]
        if (v.d > u.d * 1.8) continue
        const cos = (u.v[0] * v.v[0] + u.v[1] * v.v[1]) / (u.d * v.d)
        if (Math.abs(cos) > 0.62) continue
        const grown = grow(nearby, p, u.v, v.v)
        // Even if every one of them were a dot of the kolam, would it be the best so far?
        const most = grown.reduce((sum, o) => sum + o.spot.weight, 0)
        if (grown.length < 4 || (best && most <= best.layout.score)) continue
        const straight = upright(grown)
        for (const nodes of [straight, lean(straight)]) {
          const layout = bestLayout(
            nodes.map((o) => ({ i: o.i, j: o.j, weight: o.spot.weight })),
            nodes !== straight,
            best?.layout.score,
          )
          if (!layout) continue
          best = { nodes, layout }
          if (layout.score > 0.7 * layout.hits) for (const o of nodes) tried.add(o.spot)
        }
      }
    }
  }
  if (!best || best.layout.score < 2) return null

  const { grid, i0, j0 } = best.layout
  const seen: Array<Spot | null> = Array.from(grid.dots, () => null)
  for (const n of best.nodes) if (hasDot(grid, n.i - i0, n.j - j0)) seen[(n.j - j0) * grid.w + n.i - i0] = n.spot
  const toPicture = settleDots(grid, seen, spots)
  if (!toPicture) return null

  const radii: number[] = []
  const peaks: number[] = []
  let hits = 0
  let off = 0
  seen.forEach((s, i) => {
    if (!s) return
    const at = placeOf(grid, i)
    const step = stepAt(toPicture, ...at)
    const [x, y] = project(toPicture, at)
    hits++
    off += ((s.x - x) ** 2 + (s.y - y) ** 2) / step ** 2
    radii.push(s.r / step)
    peaks.push(s.peak)
  })
  // Dots put down by hand are a little out of line. Spots that only happen to
  // lie near a pattern are more than a little. (Four can be made to fit exactly,
  // so the first four do not count.)
  if (hits > 4 && Math.sqrt(off / (hits - 4)) > OUT_OF_LINE) return null
  const dotRadius = middle(radii)
  const dotPeak = middle(peaks)
  return {
    grid,
    toPicture,
    seen: seen.map((s) => s && [s.x, s.y]),
    dotRadius,
    dotPeak,
    sure: hits / (dotCount(grid) + countStrays(grid, toPicture, seen, spots, dotRadius, dotPeak) / 3),
  }
}

/** The most that the dots of a kolam are out of line, on average. Dots are 1 apart. */
const OUT_OF_LINE = 0.13

/**
 * Spots as large and as strong as the dots, in between the dots. A kolam has
 * hardly any. In a page of writing, or a floor full of specks, a pattern found
 * by chance has many.
 */
function countStrays(grid: Grid, toPicture: Matrix, seen: Array<Spot | null>, spots: Spot[], radius: number, peak: number): number {
  const dots: Array<{ x: number; y: number; step: number }> = []
  grid.dots.forEach((dot, i) => {
    if (!dot) return
    const at = placeOf(grid, i)
    const [x, y] = project(toPicture, at)
    dots.push({ x, y, step: stepAt(toPicture, ...at) })
  })
  return spots.filter((s) => {
    if (s.peak < peak * 0.7 || seen.includes(s)) return false
    return dots.some((d) => Math.hypot(s.x - d.x, s.y - d.y) < d.step * 0.75 && s.r > d.step * radius * 0.6 && s.r < d.step * radius * 1.7)
  }).length
}

const placeOf = (grid: Grid, i: number): Pt => place(grid, i % grid.w, Math.floor(i / grid.w))

const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1]

/** How far apart neighbouring dots are in the picture, around one place. */
export function stepAt(toPicture: Matrix, x: number, y: number): number {
  const [ax, ay] = project(toPicture, [x - 0.5, y])
  const [bx, by] = project(toPicture, [x + 0.5, y])
  const [cx, cy] = project(toPicture, [x, y - 0.5])
  const [dx, dy] = project(toPicture, [x, y + 0.5])
  return (Math.hypot(ax - bx, ay - by) + Math.hypot(cx - dx, cy - dy)) / 2
}

/**
 * Lays the whole pattern over the picture and looks again at every dot: a bit
 * of the line taken for a dot gives way to the real one, which is nearer to
 * where the pattern says it should be.
 */
function settleDots(grid: Grid, seen: Array<Spot | null>, spots: Spot[]): Matrix | null {
  let toPicture: Matrix | null = null
  for (let round = 0; round < 3; round++) {
    const from: Pt[] = []
    const to: Pt[] = []
    const off: number[] = []
    seen.forEach((s, i) => {
      if (!s) return
      const at = placeOf(grid, i)
      if (toPicture) {
        const [x, y] = project(toPicture, at)
        off.push(Math.hypot(s.x - x, s.y - y) / stepAt(toPicture, ...at))
      }
      from.push(at)
      to.push([s.x, s.y])
    })
    const limit = off.length ? Math.max(0.08, middle(off.slice()) * 2.5) : Infinity
    const fits = from.map((_, i) => !(off[i] > limit))
    const fitted: Matrix | null =
      fits.filter(Boolean).length >= 4 ? fitHomography(from.filter((_, i) => fits[i]), to.filter((_, i) => fits[i])) : null
    if (!fitted) return toPicture
    toPicture = fitted
    for (let i = 0; i < seen.length; i++) {
      if (!grid.dots[i]) continue
      const at = placeOf(grid, i)
      const [x, y] = project(toPicture, at)
      const step = stepAt(toPicture, ...at)
      let bestAt = step * 0.24
      // A dot placed by hand can be well out of line. It stays, unless there is a better one.
      const was = seen[i]
      if (was && Math.hypot(was.x - x, was.y - y) > step * 0.38) seen[i] = null
      for (const s of spots) {
        const d = offBy(s, x, y)
        if (d < bestAt) {
          seen[i] = s
          bestAt = d
        }
      }
    }
  }
  return toPicture
}
