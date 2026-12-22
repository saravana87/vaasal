// Symmetry: one tap changes every gap that mirrors it.

import { edgeBetween, edgeEnds, validEdges } from './grid'
import type { Grid, Kolam } from './grid'

/**
 * none   every gap on its own
 * mirror left and right halves match
 * quad   left-right and top-bottom match
 * spin   the pattern looks the same after a quarter turn (pinwheel)
 * full   every mirror and every quarter turn (the eight-fold symmetry of a square)
 *
 * On a six-sided grid the turns are sixths of a circle.
 */
export type Sym = 'none' | 'mirror' | 'quad' | 'spin' | 'full'

export const SYMS: Sym[] = ['none', 'mirror', 'quad', 'spin', 'full']

type Op = (x: number, y: number) => [number, number]

/** Quarter turns only make sense when the grid is as wide as it is tall. */
export function symAllowed(g: Grid, sym: Sym): boolean {
  return g.w === g.h || (sym !== 'spin' && sym !== 'full')
}

function ops(g: Grid, sym: Sym): Op[] {
  const mx = g.w - 1
  const my = g.h - 1
  const id: Op = (x, y) => [x, y]
  const half: Op = (x, y) => [mx - x, my - y]
  if (g.sides === 6) return sixSided(mx, sym)
  const flipX: Op = (x, y) => [mx - x, y]
  const flipY: Op = (x, y) => [x, my - y]
  const quarter: Op = (x, y) => [mx - y, x]
  const threeQuarter: Op = (x, y) => [y, my - x]
  const diag: Op = (x, y) => [y, x]
  const antiDiag: Op = (x, y) => [mx - y, my - x]
  if (!symAllowed(g, sym)) sym = 'quad'
  switch (sym) {
    case 'none':
      return [id]
    case 'mirror':
      return [id, flipX]
    case 'quad':
      return [id, flipX, flipY, half]
    case 'spin':
      return [id, quarter, half, threeQuarter]
    case 'full':
      return [id, flipX, flipY, half, quarter, threeQuarter, diag, antiDiag]
  }
}

/** On a six-sided grid a turn is a sixth of a circle, and there are twelve ways round in all. */
function sixSided(m: number, sym: Sym): Op[] {
  const c = m / 2
  // Counted from the middle dot: `q` along the row, `r` rows down.
  const about =
    (op: Op): Op =>
    (x, y) => {
      const [q, r] = op(x - c, y - c)
      return [q + c, r + c]
    }
  const turns: Op[] = [
    (q, r) => [q, r],
    (q, r) => [-r, q + r],
    (q, r) => [-q - r, q],
    (q, r) => [-q, -r],
    (q, r) => [r, -q - r],
    (q, r) => [q + r, -q],
  ]
  const flipped = turns.map((turn): Op => (q, r) => turn(-q - r, r))
  switch (sym) {
    case 'none':
      return [about(turns[0])]
    case 'mirror':
      return [turns[0], flipped[0]].map(about)
    case 'quad':
      return [turns[0], turns[3], flipped[0], flipped[3]].map(about)
    case 'spin':
      return turns.map(about)
    case 'full':
      return [...turns, ...flipped].map(about)
  }
}

/** Every gap that must change together with this one. */
export function orbit(g: Grid, e: number, sym: Sym): number[] {
  const { x1, y1, x2, y2 } = edgeEnds(g, e)
  const out = new Set<number>()
  for (const op of ops(g, sym)) {
    const [ax, ay] = op(x1, y1)
    const [bx, by] = op(x2, y2)
    const image = edgeBetween(g, ax, ay, bx, by)
    if (image >= 0) out.add(image)
  }
  return [...out].sort((a, b) => a - b)
}

/** The strongest symmetry a kolam has. */
export function symmetryOf(k: Kolam): Sym {
  const edges = validEdges(k.grid)
  const even = (sym: Sym) => edges.every((e) => orbit(k.grid, e, sym).every((o) => k.cross[o] === k.cross[e]))
  return [...SYMS].reverse().find((sym) => symAllowed(k.grid, sym) && even(sym)) ?? 'none'
}
