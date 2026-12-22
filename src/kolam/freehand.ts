// Drawing a kolam with a free hand.
//
// A finger is never exact, so what it draws is read as a walk around the dots.
// A kolam line passes the corners of the dots, and from each corner there are
// only two ways on: around the same dot (a curl) or over to the next one (a
// crossing). Of all the walks that are possible, the one that stays nearest to
// the finger is taken, and that is shown as a neat kolam line.

import type { Step } from './engine'
import { arcBezier, sideDirections } from './geometry'
import type { Bezier } from './geometry'
import { dotCount, edgeSlots, emptyKolam, hasDot, place, sideEdge, steps } from './grid'
import type { Grid, Kolam, Pt } from './grid'

/** One line drawn by hand: the arcs it goes through, in order. */
export interface HandLine {
  steps: Step[]
  /** True when it has come back to where it began. */
  closed: boolean
}

/** Distance between the places along the finger's way that are looked at. Dots are 1 apart. */
const STRIDE = 0.1
/** How far off a finger usually is. */
const SHAKE = 0.2
/** A finger this far from an arc is simply not on it. */
const FAR = 0.62
/** What it costs to go on to another arc, so that a trembling finger does not add any. */
const NEXT = 0.5
/** What it costs to do the opposite of what the line did in the same gap before. */
const AGAINST = 4

/** Every arc as a state, once for each way round, and where the line can go from it. */
interface Ways {
  count: number
  /** The state after a curl, and after a crossing. -1 where there is no such way. */
  round: Int32Array
  over: Int32Array
  /** The gap at the end of the arc, -1 at the rim. */
  gap: Int32Array
  /** Three points along each arc, by arc and not by state: x and y one after the other. */
  shape: Float32Array
}

const stateOf = (g: Grid, s: Step) => ((s.y * g.w + s.x) * g.sides + s.corner) * 2 + (s.cw ? 1 : 0)

function stepOf(g: Grid, state: number): Step {
  const arc = state >> 1
  const dot = Math.floor(arc / g.sides)
  return { x: dot % g.w, y: Math.floor(dot / g.w), corner: arc % g.sides, cw: (state & 1) === 1 }
}

/** The side of its dot where an arc ends. */
const endSide = (g: Grid, s: Step) => (s.cw ? (s.corner + 1) % g.sides : s.corner)

function waysOf(g: Grid): Ways {
  const { sides } = g
  const arcs = g.w * g.h * sides
  const ways: Ways = {
    count: arcs * 2,
    round: new Int32Array(arcs * 2).fill(-1),
    over: new Int32Array(arcs * 2).fill(-1),
    gap: new Int32Array(arcs * 2).fill(-1),
    shape: new Float32Array(arcs * 6).fill(1e3),
  }
  const to = steps(g)
  const directions = sideDirections(g)
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (!hasDot(g, x, y)) continue
      const [px, py] = place(g, x, y)
      for (let corner = 0; corner < sides; corner++) {
        const [ax, ay] = directions[corner]
        const [bx, by] = directions[(corner + 1) % sides]
        const long = Math.hypot(ax + bx, ay + by)
        // Halfway between a line that turns here and one that crosses.
        const out = (0.39 + 0.5 * Math.cos(Math.PI / sides)) / 2 / long
        ways.shape.set(
          [px + ax * 0.45, py + ay * 0.45, px + (ax + bx) * out, py + (ay + by) * out, px + bx * 0.45, py + by * 0.45],
          ((y * g.w + x) * sides + corner) * 6,
        )
        for (const cw of [true, false]) {
          const from: Step = { x, y, corner, cw }
          const s = stateOf(g, from)
          const side = endSide(g, from)
          ways.round[s] = stateOf(g, { x, y, corner: cw ? (corner + 1) % sides : (corner + sides - 1) % sides, cw })
          ways.gap[s] = sideEdge(g, x, y, side)
          if (ways.gap[s] < 0) continue
          // Over to the neighbour: in at the opposite side, and the other way round.
          const enter = (side + sides / 2) % sides
          const over: Step = { x: x + to[side][0], y: y + to[side][1], corner: cw ? (enter + sides - 1) % sides : enter, cw: !cw }
          ways.over[s] = stateOf(g, over)
        }
      }
    }
  }
  return ways
}

function toSegment(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax
  const dy = by - ay
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(ax + dx * t - x, ay + dy * t - y)
}

/** What the line has done in each gap so far: 1 crossed, 0 curled, -1 not been there. */
export function gapsDrawn(g: Grid, lines: HandLine[]): Int8Array {
  const drawn = new Int8Array(edgeSlots(g)).fill(-1)
  for (const line of lines) markGaps(g, drawn, line.steps, line.closed)
  return drawn
}

function markGaps(g: Grid, drawn: Int8Array, steps: Step[], closed: boolean) {
  const last = closed ? steps.length : steps.length - 1
  for (let i = 0; i < last; i++) {
    const a = steps[i]
    const b = steps[(i + 1) % steps.length]
    const e = sideEdge(g, a.x, a.y, endSide(g, a))
    if (e >= 0) drawn[e] = a.x === b.x && a.y === b.y ? 0 : 1
  }
}

/** The kolam these lines make. Where no line has been, it curls. */
export function handKolam(g: Grid, lines: HandLine[]): Kolam {
  const k = emptyKolam(g)
  gapsDrawn(g, lines).forEach((v, e) => (k.cross[e] = v === 1 ? 1 : 0))
  return k
}

/** True once the line has been everywhere: there is nothing left to draw. */
export function isCovered(g: Grid, lines: HandLine[]): boolean {
  const been = new Set<number>()
  for (const line of lines) for (const s of line.steps) been.add(stateOf(g, s) >> 1)
  return been.size === dotCount(g) * g.sides
}

/** Takes back the last bit of the last line, as far as the crossing before. */
export function takeBack(lines: HandLine[]): HandLine[] {
  const line = lines[lines.length - 1]
  if (!line) return lines
  const crosses = (a: Step, b: Step) => a.x !== b.x || a.y !== b.y
  const left = line.steps.slice()
  let crossed = line.closed && crosses(left[left.length - 1], left[0])
  while (!crossed && left.length > 1) {
    const end = left.pop()!
    crossed = crosses(left[left.length - 1], end)
  }
  const rest = lines.slice(0, -1)
  // One corner by itself is not a line any more.
  return left.length > 1 ? [...rest, { steps: left, closed: false }] : rest
}

/** The curves of a line, in the order it was drawn. */
export function handCurves(k: Kolam, steps: Step[]): Bezier[] {
  return steps.map((s) => {
    const b = arcBezier(k, s.x, s.y, s.corner)
    return s.cw ? b : [b[3], b[2], b[1], b[0]]
  })
}

/** Where a line stops, and the next touch goes on. */
export function endOf(k: Kolam, line: HandLine): Pt {
  const [last] = handCurves(k, line.steps.slice(-1))
  return last[3]
}

export interface Walk {
  /** The finger moves on to here. */
  to(p: Pt): void
  /** The line as it stands. */
  now(): {
    steps: Step[]
    /** The finger's own way over the last two arcs, which are not certain yet. */
    trail: Pt[]
    /** How many of the steps are certain. */
    certain: number
    /** True when the line has come back to where it began. */
    closed: boolean
  }
  /** The finger is lifted: the line as it stays. Null when there was only a tap. */
  end(): HandLine | null
}

/**
 * Follows a finger from the moment it touches the board. To go on with a line
 * drawn before, give that line; `drawn` is what is known of the gaps.
 */
export function startWalk(g: Grid, drawn: Int8Array, line?: HandLine): Walk {
  const ways = waysOf(g)
  const known = drawn.slice()
  const from = line && line.steps[line.steps.length - 1]
  let cost = new Float32Array(ways.count).fill(from ? Infinity : 0)
  if (from) cost[stateOf(g, from)] = 0
  else for (let s = 0; s < ways.count; s++) if (ways.round[s] < 0) cost[s] = Infinity

  const places: Pt[] = []
  /** For every place, the state that led to each state. */
  const before: Int32Array[] = []
  const off = new Float32Array(ways.count >> 1)

  const look = (p: Pt) => {
    for (let arc = 0; arc < off.length; arc++) {
      const i = arc * 6
      const { shape } = ways
      let d = FAR
      if (Math.abs(shape[i + 2] - p[0]) < 1 && Math.abs(shape[i + 3] - p[1]) < 1) {
        d = Math.min(
          FAR,
          toSegment(p[0], p[1], shape[i], shape[i + 1], shape[i + 2], shape[i + 3]),
          toSegment(p[0], p[1], shape[i + 2], shape[i + 3], shape[i + 4], shape[i + 5]),
        )
      }
      off[arc] = (d / SHAKE) ** 2
    }
    const next = new Float32Array(ways.count).fill(Infinity)
    const came = new Int32Array(ways.count).fill(-1)
    const go = (to: number, price: number, s: number) => {
      if (price < next[to]) {
        next[to] = price
        came[to] = s
      }
    }
    for (let s = 0; s < ways.count; s++) {
      if (cost[s] === Infinity) continue
      go(s, cost[s], s)
      const e = ways.gap[s]
      go(ways.round[s], cost[s] + NEXT + (e >= 0 && known[e] === 1 ? AGAINST : 0), s)
      if (e >= 0) go(ways.over[s], cost[s] + NEXT + (known[e] === 0 ? AGAINST : 0), s)
    }
    for (let s = 0; s < ways.count; s++) next[s] += off[s >> 1]
    cost = next
    places.push(p)
    before.push(came)
  }

  /** The best walk so far, and at which place each of its arcs begins. */
  const trace = () => {
    let s = 0
    for (let i = 1; i < ways.count; i++) if (cost[i] < cost[s]) s = i
    const states: number[] = []
    const begins: number[] = []
    for (let i = places.length - 1; i >= 0; i--) {
      const was = before[i][s]
      // The first place has a state before it too: where the line was, or the same one.
      if (was !== s || i === 0) {
        states.push(s)
        begins.push(i)
      }
      if (i === 0 && was !== s) {
        states.push(was)
        begins.push(0)
      }
      s = was
    }
    return { states: states.reverse(), begins: begins.reverse() }
  }

  const now: Walk['now'] = () => {
    if (!places.length) return { steps: line?.steps ?? [], trail: [], certain: line?.steps.length ?? 0, closed: false }
    const { states, begins } = trace()
    const own = states.map((s) => stepOf(g, s))
    const certain = Math.max(from ? 1 : 0, own.length - 2)
    // What the line itself has done counts from now on, as far as it is certain.
    known.set(drawn)
    if (certain > 1) markGaps(g, known, own.slice(0, certain), false)
    const earlier = line ? line.steps.slice(0, -1) : []
    const all = [...earlier, ...own]
    const closed =
      all.length > g.sides && stateOf(g, all[0]) === states[states.length - 1] && states.length > 1 && places.length - begins[begins.length - 1] >= 3
    return {
      steps: closed ? all.slice(0, -1) : all,
      trail: certain < own.length ? places.slice(begins[certain]) : [],
      certain: earlier.length + certain,
      closed,
    }
  }

  return {
    to(p) {
      const last = places[places.length - 1]
      if (!last) return look(p)
      const far = Math.hypot(p[0] - last[0], p[1] - last[1])
      const n = Math.floor(far / STRIDE)
      for (let i = 1; i <= n; i++) {
        const t = (i * STRIDE) / far
        look([last[0] + (p[0] - last[0]) * t, last[1] + (p[1] - last[1]) * t])
      }
    },
    now,
    end() {
      const { steps } = now()
      const was = line?.steps.length ?? 0
      if (steps.length <= was) return line ?? null
      // Less than half of the last arc is left out: the hand had not gone there yet.
      const [curve] = handCurves(emptyKolam(g), steps.slice(-1))
      const p = places[places.length - 1]
      const near = (q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1])
      const whole = near(curve[0]) < near(curve[3]) ? steps.slice(0, -1) : steps
      if (whole.length < 2) return line ?? null
      // Lifted right in front of the place where the line began: that closes it.
      const s = stateOf(g, whole[whole.length - 1])
      const first = stateOf(g, whole[0])
      return { steps: whole, closed: whole.length > g.sides - 1 && (ways.round[s] === first || ways.over[s] === first) }
    },
  }
}
