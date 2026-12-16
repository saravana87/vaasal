// Tracing the line.
//
// Around every dot the line has four arcs, one per corner (NE, SE, SW, NW).
// An arc runs between two sides of its dot. At a side the line either turns
// (it carries on around the same dot) or crosses (it leaves for the neighbour
// and starts circling that one the other way round). Following those two rules
// from any arc always comes back to where it started, so a kolam is a set of
// closed loops. A kolam drawn in one unbroken line has exactly one.

import { DIRS, hasDot, isCross } from './grid'
import type { Kolam } from './grid'

/** One arc of the line, and which way round the dot it is travelled. */
export interface Step {
  x: number
  y: number
  /** 0 NE, 1 SE, 2 SW, 3 NW. Corner c lies between side c and side c+1. */
  corner: number
  /** True when travelled clockwise (from side c to side c+1). */
  cw: boolean
}

export function traceLoops(k: Kolam): Step[][] {
  const { w, h } = k.grid
  const seen = new Uint8Array(w * h * 4)
  const loops: Step[][] = []

  for (let y0 = 0; y0 < h; y0++) {
    for (let x0 = 0; x0 < w; x0++) {
      if (!hasDot(k.grid, x0, y0)) continue
      for (let c0 = 0; c0 < 4; c0++) {
        if (seen[(y0 * w + x0) * 4 + c0]) continue
        const loop: Step[] = []
        let x = x0
        let y = y0
        let corner = c0
        let cw = true
        do {
          seen[(y * w + x) * 4 + corner] = 1
          loop.push({ x, y, corner, cw })
          const exitSide = cw ? (corner + 1) % 4 : corner
          if (isCross(k, x, y, exitSide)) {
            // Cross to the neighbour: opposite corner, opposite rotation.
            x += DIRS[exitSide][0]
            y += DIRS[exitSide][1]
            corner = (corner + 2) % 4
            cw = !cw
          } else {
            // Turn: keep going round the same dot.
            corner = cw ? (corner + 1) % 4 : (corner + 3) % 4
          }
        } while (!(x === x0 && y === y0 && corner === c0))
        loops.push(loop)
      }
    }
  }
  return loops
}

export function loopCount(k: Kolam): number {
  return traceLoops(k).length
}

export function isOneStroke(k: Kolam): boolean {
  return loopCount(k) === 1
}
