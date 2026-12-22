// The dot grid (pulli) a kolam is drawn around.
//
// Dots sit in even rows. In most kolams each dot is straight below the one
// above it, so it has four neighbours. In the others every row is moved half a
// step to the side, which gives a dot six neighbours and makes six-sided
// stars. An "edge" is the gap between two neighbouring dots. In every gap the
// line does one of two things: it crosses over to the neighbour (a crossing),
// or it curves back around its own dot (a turn). That one bit per gap is the
// whole kolam, but for one ornament: where none of the four gaps around a
// space is crossed, the line may go straight on through it, which draws a
// flower of four petals.

export type ShapeKind = 'square' | 'diamond' | 'rect' | 'hex'

export interface Grid {
  kind: ShapeKind
  /** Columns and rows of the table the dots are kept in. */
  w: number
  h: number
  /** How many neighbours a dot has: four, or six when the rows are staggered. */
  sides: 4 | 6
  /** Row-major, 1 where a dot is present. */
  dots: Uint8Array
}

export interface Kolam {
  grid: Grid
  /** One entry per edge slot, 1 = crossing. Only valid edges are ever set. */
  cross: Uint8Array
  /** One entry per space between four dots, 1 = flower. Left out when there are none. */
  flower?: Uint8Array
}

export type Pt = [number, number]

export const MIN_SIZE = 1
export const MAX_SIZE = 15

/** The step to each neighbour, clockwise from the top (y grows downwards on screen). */
const FOUR: ReadonlyArray<readonly [number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
/** In the staggered table a dot straight below sits half a step to the right on the board. */
const SIX: ReadonlyArray<readonly [number, number]> = [
  [1, -1],
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
]

/** How far apart staggered rows are, for all six neighbours to be one step away. */
const ROW = Math.sqrt(3) / 2

export function steps(g: Grid): ReadonlyArray<readonly [number, number]> {
  return g.sides === 6 ? SIX : FOUR
}

export function makeGrid(kind: ShapeKind, w: number, h: number = w): Grid {
  if (kind !== 'rect') h = w
  const dots = new Uint8Array(w * h)
  const c = (w - 1) / 2
  if (kind === 'diamond') {
    // The traditional 1-3-5-3-1 layout: a diamond of odd width.
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (Math.abs(x - c) + Math.abs(y - c) <= c) dots[y * w + x] = 1
  } else if (kind === 'hex') {
    // Staggered rows, 3-4-5-4-3 for width 5: a hexagon of odd width.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.abs(x - c + (y - c)) <= c) dots[y * w + x] = 1
  } else {
    dots.fill(1)
  }
  return { kind, w, h, sides: kind === 'hex' ? 6 : 4, dots }
}

/** Where a dot sits on the board. Neighbouring dots are 1 apart. */
export function place(g: Grid, x: number, y: number): Pt {
  return g.sides === 6 ? [x + (y - (g.h - 1) / 2) / 2, y * ROW] : [x, y]
}

/** The size of the board from the first dot to the last, across and down. */
export function boardSize(g: Grid): Pt {
  return g.sides === 6 ? [g.w - 1, (g.h - 1) * ROW] : [g.w - 1, g.h - 1]
}

export function emptyKolam(grid: Grid): Kolam {
  return { grid, cross: new Uint8Array(edgeSlots(grid)) }
}

export function cloneKolam(k: Kolam): Kolam {
  return { ...k, cross: k.cross.slice() }
}

export function dotCount(g: Grid): number {
  let n = 0
  for (const d of g.dots) n += d
  return n
}

export function hasDot(g: Grid, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < g.w && y < g.h && g.dots[y * g.w + x] === 1
}

// Edge slots: horizontal ones first (between (x,y) and (x+1,y)), then the ones
// to the row below (between (x,y) and (x,y+1)). A staggered grid has a third
// set, to the row below on the other side (between (x,y) and (x-1,y+1)).
function hSlots(g: Grid): number {
  return (g.w - 1) * g.h
}
function vSlots(g: Grid): number {
  return g.w * (g.h - 1)
}
export function edgeSlots(g: Grid): number {
  return hSlots(g) + vSlots(g) * (g.sides === 6 ? 2 : 1)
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
  const across = e - nh >= vSlots(g) ? 1 : 0
  const i = e - nh - across * vSlots(g)
  const y = Math.floor(i / g.w)
  const x = i % g.w
  return { x1: x, y1: y, x2: x - across, y2: y + 1 }
}

/** The middle of a gap, on the board. */
export function edgeMiddle(g: Grid, e: number): Pt {
  const { x1, y1, x2, y2 } = edgeEnds(g, e)
  const [ax, ay] = place(g, x1, y1)
  const [bx, by] = place(g, x2, y2)
  return [(ax + bx) / 2, (ay + by) / 2]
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
  if (y1 > y2) return edgeBetween(g, x2, y2, x1, y1)
  if (y1 === y2) return Math.abs(x1 - x2) === 1 ? hEdge(g, Math.min(x1, x2), y1) : -1
  if (y2 - y1 !== 1) return -1
  if (x1 === x2) return vEdge(g, x1, y1)
  return g.sides === 6 && x2 === x1 - 1 ? vSlots(g) + vEdge(g, x1, y1) : -1
}

/** The edge on one side of a dot, or -1 at the rim of the pattern. */
export function sideEdge(g: Grid, x: number, y: number, side: number): number {
  const [dx, dy] = steps(g)[side]
  return edgeBetween(g, x, y, x + dx, y + dy)
}

/** True when the line crosses to the neighbour on that side of the dot. */
export function isCross(k: Kolam, x: number, y: number, side: number): boolean {
  const e = sideEdge(k.grid, x, y, side)
  return e >= 0 && k.cross[e] === 1
}

// Spaces: the middle of four dots, named by the dot at its top left.
export function spaceSlots(g: Grid): number {
  return g.sides === 4 ? (g.w - 1) * (g.h - 1) : 0
}

/** The four gaps around a space, or null when it does not have a dot at every corner. */
export function spaceEdges(g: Grid, x: number, y: number): number[] | null {
  if (g.sides !== 4) return null
  if (!hasDot(g, x, y) || !hasDot(g, x + 1, y) || !hasDot(g, x, y + 1) || !hasDot(g, x + 1, y + 1)) return null
  return [hEdge(g, x, y), vEdge(g, x + 1, y), hEdge(g, x, y + 1), vEdge(g, x, y)]
}

/** Every space with a dot at each corner, in reading order. */
export function validSpaces(g: Grid): number[] {
  const out: number[] = []
  if (g.sides === 4) for (let y = 0; y < g.h - 1; y++) for (let x = 0; x < g.w - 1; x++) if (spaceEdges(g, x, y)) out.push(y * (g.w - 1) + x)
  return out
}

/** True where the line makes a flower. Crossing any of the four gaps around it undoes it. */
export function isFlower(k: Kolam, x: number, y: number): boolean {
  if (!k.flower || x < 0 || y < 0 || x >= k.grid.w - 1 || k.flower[y * (k.grid.w - 1) + x] !== 1) return false
  return spaceEdges(k.grid, x, y)?.every((e) => k.cross[e] === 0) ?? false
}

/** The space a corner of a dot faces. Corner c lies between side c and side c+1. */
export function spaceAt(x: number, y: number, corner: number): Pt {
  return [corner === 0 || corner === 1 ? x : x - 1, corner === 1 || corner === 2 ? y : y - 1]
}
