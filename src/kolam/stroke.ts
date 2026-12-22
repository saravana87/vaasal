// Drawing by sliding a finger over the board: which gaps between dots the
// finger passes, and what they become.

import { cloneKolam, edgeEnds } from './grid'
import type { Grid, Kolam } from './grid'
import { orbit } from './symmetry'
import type { Sym } from './symmetry'

type Pt = [number, number]

/** How close to the middle of a gap a tap has to land (dots are 1 apart). */
export const TAP_REACH = 0.32
/** How close a sliding finger has to pass. Smaller, so it does not catch the gaps beside it. */
export const SLIDE_REACH = 0.24

function middle(g: Grid, e: number): Pt {
  const { x1, y1, x2, y2 } = edgeEnds(g, e)
  return [(x1 + x2) / 2, (y1 + y2) / 2]
}

/** The gap under a tap, or null when it landed on nothing. */
export function gapAt(g: Grid, edges: number[], p: Pt, reach = TAP_REACH): number | null {
  let best: number | null = null
  let bestAt = reach
  for (const e of edges) {
    const [x, y] = middle(g, e)
    const d = Math.hypot(p[0] - x, p[1] - y)
    if (d <= bestAt) {
      best = e
      bestAt = d
    }
  }
  return best
}

/** Every gap a finger passes on its way from a to b, in the order it meets them. */
export function gapsAlong(g: Grid, edges: number[], a: Pt, b: Pt, reach = SLIDE_REACH): number[] {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const long = dx * dx + dy * dy
  const met: Array<{ e: number; at: number }> = []
  for (const e of edges) {
    const [x, y] = middle(g, e)
    const at = long === 0 ? 0 : Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / long))
    if (Math.hypot(a[0] + dx * at - x, a[1] + dy * at - y) <= reach) met.push({ e, at })
  }
  return met.sort((m, n) => m.at - n.at).map((m) => m.e)
}

/** The kolam with these gaps, and the ones that mirror them, all set to one value. The same kolam if nothing changes. */
export function setGaps(k: Kolam, gaps: number[], value: 0 | 1, sym: Sym): Kolam {
  const members = gaps.flatMap((e) => orbit(k.grid, e, sym))
  if (members.every((e) => k.cross[e] === value)) return k
  const next = cloneKolam(k)
  for (const e of members) next.cross[e] = value
  return next
}
