// Following a kolam's line with a finger.
//
// The line is turned into a string of closely spaced points in drawing order.
// "Where you are" is one of those points. A finger near the points just ahead
// pulls it forward; a finger anywhere else does nothing. Because it can only
// look a short way ahead, it cannot hop across a crossing to a part of the
// line that comes much later.

import { loopCurves } from './geometry'
import type { Kolam } from './grid'

export type Pt = [number, number]

export interface Track {
  /** Points along the line, in drawing order, one loop after another. */
  points: Pt[]
  /** Length of line drawn by the time each point is reached. */
  drawn: number[]
  /** Where each loop starts and ends. Its last point sits on its first: the loop is closed. */
  loops: Array<{ first: number; last: number }>
  /** Points per arc. An arc is one move: a quarter turn round a dot, or half a crossing. */
  perArc: number
  /** Length of the whole line. */
  total: number
}

/** How near the finger must be to a point to reach it. Dots are 1 apart. */
export const REACH = 0.36
/** How near the finger must land to pick the line up again. */
export const GRAB = 0.62

export function buildTrack(k: Kolam, perArc = 12): Track {
  const points: Pt[] = []
  const drawn: number[] = []
  const loops: Track['loops'] = []
  let total = 0
  for (const curves of loopCurves(k)) {
    const first = points.length
    const push = (p: Pt) => {
      // Moving to a new loop is a lift of the hand, not a stroke.
      if (points.length > first) {
        const [px, py] = points[points.length - 1]
        total += Math.hypot(p[0] - px, p[1] - py)
      }
      points.push(p)
      drawn.push(total)
    }
    for (const [p0, c1, c2, p3] of curves) {
      for (let j = 0; j < perArc; j++) {
        const t = j / perArc
        const u = 1 - t
        const a = u * u * u
        const b = 3 * u * u * t
        const c = 3 * u * t * t
        const d = t * t * t
        push([a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]])
      }
    }
    push([points[first][0], points[first][1]])
    loops.push({ first, last: points.length - 1 })
  }
  return { points, drawn, loops, perArc, total }
}

/** Which loop a point belongs to. */
export function loopAt(track: Track, index: number): number {
  for (let i = 0; i < track.loops.length; i++) if (index <= track.loops[i].last) return i
  return track.loops.length - 1
}

/** True once every loop has been drawn. */
export function isDone(track: Track, index: number): boolean {
  return track.loops.length === 0 || index >= track.loops[track.loops.length - 1].last
}

/**
 * Where you are after the finger moves to `finger`. Never goes backwards,
 * never leaves the current loop, and looks at most a little over one arc ahead.
 */
export function advance(track: Track, index: number, finger: Pt, reach = REACH): number {
  const loop = track.loops[loopAt(track, index)]
  if (!loop || index >= loop.last) return index
  const limit = Math.min(loop.last, index + Math.round(track.perArc * 1.25))
  const r2 = reach * reach
  let best = index
  for (let i = index + 1; i <= limit; i++) {
    const dx = track.points[i][0] - finger[0]
    const dy = track.points[i][1] - finger[1]
    if (dx * dx + dy * dy <= r2) best = i
  }
  return best
}

/**
 * At the end of a loop that is not the last, the hand lifts and moves to the
 * start of the next one. Anywhere else this changes nothing.
 */
export function liftToNext(track: Track, index: number): number {
  const n = loopAt(track, index)
  const next = track.loops[n + 1]
  return next && index === track.loops[n].last ? next.first : index
}

/** One move forward: to the end of the arc you are in. */
export function stepForward(track: Track, index: number): number {
  const lifted = liftToNext(track, index)
  if (lifted !== index) return lifted
  const loop = track.loops[loopAt(track, index)]
  if (!loop || index >= loop.last) return index
  const done = Math.floor((index - loop.first) / track.perArc)
  return Math.min(loop.last, loop.first + (done + 1) * track.perArc)
}

/** One move back: to the start of the arc you are in, or of the one before. */
export function stepBack(track: Track, index: number): number {
  const n = loopAt(track, index)
  const loop = track.loops[n]
  if (!loop) return index
  if (index === loop.first) return n > 0 ? track.loops[n - 1].last : index
  const done = Math.ceil((index - loop.first) / track.perArc)
  return loop.first + (done - 1) * track.perArc
}
