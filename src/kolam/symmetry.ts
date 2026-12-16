// Symmetry: one tap changes every gap that mirrors it.

import { edgeBetween, edgeEnds } from './grid'
import type { Grid } from './grid'

/**
 * none   every gap on its own
 * mirror left and right halves match
 * quad   left-right and top-bottom match
 * spin   the pattern looks the same after a quarter turn (pinwheel)
 * full   every mirror and every quarter turn (the eight-fold symmetry of a square)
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
  const flipX: Op = (x, y) => [mx - x, y]
  const flipY: Op = (x, y) => [x, my - y]
  const half: Op = (x, y) => [mx - x, my - y]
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
