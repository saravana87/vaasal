// Turning traced loops into smooth curves.
//
// Dots are one unit apart. A crossing passes straight through the midpoint
// between two dots on the diagonal; a turn rounds the dot at a slightly
// smaller radius so that two neighbouring turns do not touch. Each arc is one
// cubic Bezier whose end tangents match its neighbours, so a whole loop is a
// single smooth closed curve.

import { DIRS, hasDot, isCross } from './grid'
import type { Kolam } from './grid'
import { traceLoops } from './engine'
import type { Step } from './engine'

/** How far from its dot the line passes when it turns. */
export const TURN_RADIUS = 0.39
/** Space left around the outermost dots. */
export const MARGIN = 0.85

type Pt = [number, number]
export type Bezier = [Pt, Pt, Pt, Pt]

const DIAG = Math.SQRT1_2

/** The arc at one corner of a dot, clockwise (from side c to side c+1). */
export function arcBezier(k: Kolam, x: number, y: number, corner: number): Bezier {
  const s1 = corner
  const s2 = (corner + 1) % 4
  const c1 = isCross(k, x, y, s1)
  const c2 = isCross(k, x, y, s2)
  const d1 = DIRS[s1]
  const d2 = DIRS[s2]
  const d3 = DIRS[(s2 + 1) % 4]

  const p0: Pt = [x + d1[0] * (c1 ? 0.5 : TURN_RADIUS), y + d1[1] * (c1 ? 0.5 : TURN_RADIUS)]
  const p3: Pt = [x + d2[0] * (c2 ? 0.5 : TURN_RADIUS), y + d2[1] * (c2 ? 0.5 : TURN_RADIUS)]

  // Tangents: on the diagonal through a crossing, along the circle at a turn.
  const diag: Pt = [(d2[0] - d1[0]) * DIAG, (d2[1] - d1[1]) * DIAG]
  const t0: Pt = c1 ? diag : [d2[0], d2[1]]
  const t3: Pt = c2 ? diag : [d3[0], d3[1]]

  let k0: number
  let k3: number
  if (c1 && c2) {
    k0 = k3 = DIAG / 3 // a straight diagonal
  } else if (!c1 && !c2) {
    k0 = k3 = TURN_RADIUS * 0.5523 // a quarter circle
  } else if (c1) {
    k0 = 0.3
    k3 = 0.15
  } else {
    k0 = 0.15
    k3 = 0.3
  }

  return [
    p0,
    [p0[0] + t0[0] * k0, p0[1] + t0[1] * k0],
    [p3[0] - t3[0] * k3, p3[1] - t3[1] * k3],
    p3,
  ]
}

const f = (n: number) => (Math.round(n * 1000) / 1000).toString()

/** The SVG path of one loop, in the order the line is drawn. */
export function loopPath(k: Kolam, loop: Step[]): string {
  let d = ''
  loop.forEach((step, i) => {
    const b = arcBezier(k, step.x, step.y, step.corner)
    const [p0, c1, c2, p3] = step.cw ? b : [b[3], b[2], b[1], b[0]]
    if (i === 0) d += `M${f(p0[0])} ${f(p0[1])}`
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p3[0])} ${f(p3[1])}`
  })
  return d + 'Z'
}

/**
 * Loops ordered the way a hand would start them: from the top of the pattern,
 * left to right. The first arc of each loop is its topmost, leftmost one.
 */
export function orderedLoops(k: Kolam): Step[][] {
  const key = (s: Step) => s.y * 1000 + s.x * 4 + s.corner
  const loops = traceLoops(k).map((loop) => {
    let best = 0
    for (let i = 1; i < loop.length; i++) if (key(loop[i]) < key(loop[best])) best = i
    return [...loop.slice(best), ...loop.slice(0, best)]
  })
  loops.sort((a, b) => key(a[0]) - key(b[0]))
  return loops
}

/** The curves of every loop, in the order and direction the line is drawn. */
export function loopCurves(k: Kolam): Bezier[][] {
  return orderedLoops(k).map((loop) =>
    loop.map((step) => {
      const b = arcBezier(k, step.x, step.y, step.corner)
      return step.cw ? b : ([b[3], b[2], b[1], b[0]] as Bezier)
    }),
  )
}

export interface KolamShape {
  viewBox: string
  width: number
  height: number
  dots: Pt[]
  paths: string[]
}

export function kolamShape(k: Kolam): KolamShape {
  const { w, h } = k.grid
  const dots: Pt[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (hasDot(k.grid, x, y)) dots.push([x, y])
  const width = w - 1 + MARGIN * 2
  const height = h - 1 + MARGIN * 2
  return {
    viewBox: `${-MARGIN} ${-MARGIN} ${f(width)} ${f(height)}`,
    width,
    height,
    dots,
    paths: orderedLoops(k).map((loop) => loopPath(k, loop)),
  }
}
