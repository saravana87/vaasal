// Tracing the line.
//
// Around every dot the line has one arc per corner: four, or six where the
// rows are staggered. An arc runs between two sides of its dot. At a side the
// line either turns (it carries on around the same dot) or crosses (it leaves
// for the neighbour and starts circling that one the other way round). At a
// flower it does neither: it goes straight on, to the same side of the next
// dot. Following those rules from any arc always comes back to where it
// started, so a kolam is a set of closed loops. A kolam drawn in one unbroken
// line has exactly one.

import { hasDot, isCross, isFlower, spaceAt, steps } from './grid'
import type { Kolam } from './grid'

/** One arc of the line, and which way round the dot it is travelled. */
export interface Step {
  x: number
  y: number
  /** Clockwise from the top right. Corner c lies between side c and side c+1. */
  corner: number
  /** True when travelled clockwise (from side c to side c+1). */
  cw: boolean
}

export function traceLoops(k: Kolam): Step[][] {
  const { w, h, sides } = k.grid
  const to = steps(k.grid)
  const flowers = k.flower !== undefined
  const seen = new Uint8Array(w * h * sides)
  const loops: Step[][] = []

  for (let y0 = 0; y0 < h; y0++) {
    for (let x0 = 0; x0 < w; x0++) {
      if (!hasDot(k.grid, x0, y0)) continue
      for (let c0 = 0; c0 < sides; c0++) {
        if (seen[(y0 * w + x0) * sides + c0]) continue
        const loop: Step[] = []
        let x = x0
        let y = y0
        let corner = c0
        let cw = true
        do {
          seen[(y * w + x) * sides + corner] = 1
          loop.push({ x, y, corner, cw })
          // The side the arc ends at, and the dot it ends at: a flower's
          // straight stretch ends one dot further on, at the same side.
          let side = cw ? (corner + 1) % sides : corner
          if (flowers && cw && isFlower(k, ...spaceAt(x, y, corner))) {
            x += to[side][0]
            y += to[side][1]
            side = corner
          }
          if (isCross(k, x, y, side)) {
            // Cross to the neighbour: opposite side, opposite rotation.
            x += to[side][0]
            y += to[side][1]
            side = (side + sides / 2) % sides
            cw = !cw
          }
          corner = cw ? side : (side + sides - 1) % sides
          if (flowers && !cw && isFlower(k, ...spaceAt(x, y, corner))) {
            // The straight stretch that ends here, travelled backwards. It
            // belongs to the dot it starts from.
            corner = side
            const back = to[(corner + 1) % sides]
            x -= back[0]
            y -= back[1]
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
