// The dot grid (pulli) a kolam is drawn around.
//
// Dots sit on a square lattice. An "edge" is the gap between two neighbouring
// dots. In every gap the line does one of two things: it crosses over to the
// neighbour (a crossing), or it curves back around its own dot (a turn).
// That one bit per gap is the whole kolam.

export type ShapeKind = 'square' | 'diamond' | 'rect'

export interface Grid {
  kind: ShapeKind
  w: number
  h: number
  /** Row-major, 1 where a dot is present. */
  dots: Uint8Array
}

export interface Kolam {
  grid: Grid
  /** One entry per edge slot, 1 = crossing. Only valid edges are ever set. */
  cross: Uint8Array
}

export const MIN_SIZE = 1
export const MAX_SIZE = 15

/** Sides of a dot, clockwise from the top (y grows downwards on screen). */
export const N = 0
export const E = 1
export const S = 2
export const W = 3
export const DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]

export function makeGrid(kind: ShapeKind, w: number, h: number = w): Grid {
  if (kind !== 'rect') h = w
  const dots = new Uint8Array(w * h)
  if (kind === 'diamond') {
    // The traditional 1-3-5-3-1 layout: a diamond of odd width.
    const c = (w - 1) / 2
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (Math.abs(x - c) + Math.abs(y - c) <= c) dots[y * w + x] = 1
  } else {
    dots.fill(1)
  }
  return { kind, w, h, dots }
}

export function emptyKolam(grid: Grid): Kolam {
  return { grid, cross: new Uint8Array(edgeSlots(grid)) }
}

export function cloneKolam(k: Kolam): Kolam {
  return { grid: k.grid, cross: k.cross.slice() }
}

export function dotCount(g: Grid): number {
  let n = 0
  for (const d of g.dots) n += d
  return n
}

export function hasDot(g: Grid, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < g.w && y < g.h && g.dots[y * g.w + x] === 1
}

// Edge slots: horizontal ones first (between (x,y) and (x+1,y)), then vertical
// ones (between (x,y) and (x,y+1)).
export function hSlots(g: Grid): number {
  return (g.w - 1) * g.h
}
export function edgeSlots(g: Grid): number {
  return hSlots(g) + g.w * (g.h - 1)
}
export function hEdge(g: Grid, x: number, y: number): number {
  return y * (g.w - 1) + x
}
export function vEdge(g: Grid, x: number, y: number): number {
  return hSlots(g) + y * g.w + x
}

export interface EdgeEnds {
  x1: number
  y1: number
  x2: number
  y2: number
}

export function edgeEnds(g: Grid, e: number): EdgeEnds {
  const nh = hSlots(g)
  if (e < nh) {
    const y = Math.floor(e / (g.w - 1))
    const x = e % (g.w - 1)
    return { x1: x, y1: y, x2: x + 1, y2: y }
  }
  const i = e - nh
  const y = Math.floor(i / g.w)
  const x = i % g.w
  return { x1: x, y1: y, x2: x, y2: y + 1 }
}

/** An edge is real only when both of its dots are present. */
export function edgeValid(g: Grid, e: number): boolean {
  const { x1, y1, x2, y2 } = edgeEnds(g, e)
  return hasDot(g, x1, y1) && hasDot(g, x2, y2)
}

export function validEdges(g: Grid): number[] {
  const out: number[] = []
  const n = edgeSlots(g)
  for (let e = 0; e < n; e++) if (edgeValid(g, e)) out.push(e)
  return out
}

/** The edge between two neighbouring dots, or -1 when they are not neighbours. */
export function edgeBetween(g: Grid, x1: number, y1: number, x2: number, y2: number): number {
  if (!hasDot(g, x1, y1) || !hasDot(g, x2, y2)) return -1
  if (y1 === y2 && Math.abs(x1 - x2) === 1) return hEdge(g, Math.min(x1, x2), y1)
  if (x1 === x2 && Math.abs(y1 - y2) === 1) return vEdge(g, x1, Math.min(y1, y2))
  return -1
}

/** The edge on one side of a dot, or -1 at the rim of the pattern. */
export function sideEdge(g: Grid, x: number, y: number, side: number): number {
  const [dx, dy] = DIRS[side]
  return edgeBetween(g, x, y, x + dx, y + dy)
}

/** True when the line crosses to the neighbour on that side of the dot. */
export function isCross(k: Kolam, x: number, y: number, side: number): boolean {
  const e = sideEdge(k.grid, x, y, side)
  return e >= 0 && k.cross[e] === 1
}
