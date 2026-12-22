import { describe, expect, it } from 'vitest'
import { edgeBetween, emptyKolam, makeGrid, validEdges } from './grid'
import { gapAt, gapsAlong, setGaps } from './stroke'

const grid = makeGrid('square', 4)
const edges = validEdges(grid)
const gap = (x1: number, y1: number, x2: number, y2: number) => edgeBetween(grid, x1, y1, x2, y2)

describe('a tap', () => {
  it('finds the gap it landed on, even a little off the middle', () => {
    expect(gapAt(grid, edges, [0.5, 0])).toBe(gap(0, 0, 1, 0))
    expect(gapAt(grid, edges, [0.62, 0.15])).toBe(gap(0, 0, 1, 0))
  })
  it('finds nothing on a dot or off the board', () => {
    expect(gapAt(grid, edges, [1, 1])).toBeNull()
    expect(gapAt(grid, edges, [-0.8, -0.8])).toBeNull()
  })
})

describe('a finger sliding over the board', () => {
  it('meets the gaps along a row in order, and none of the ones beside it', () => {
    const row = [gap(0, 1, 1, 1), gap(1, 1, 2, 1), gap(2, 1, 3, 1)]
    expect(gapsAlong(grid, edges, [0, 1], [3, 1])).toEqual(row)
    expect(gapsAlong(grid, edges, [3, 1], [0, 1])).toEqual([...row].reverse())
  })
  it('follows a kolam line, which goes on the diagonal through the gaps', () => {
    expect(gapsAlong(grid, edges, [0.5, 0], [1.5, 1])).toEqual([gap(0, 0, 1, 0), gap(1, 0, 1, 1), gap(1, 1, 2, 1)])
  })
  it('misses nothing when a quick finger jumps a long way at once', () => {
    expect(gapsAlong(grid, edges, [-0.5, 2], [3.5, 2])).toHaveLength(3)
  })
  it('meets nothing while it stays on a dot', () => {
    expect(gapsAlong(grid, edges, [2, 2], [2.05, 2.02])).toEqual([])
  })
})

describe('setting gaps', () => {
  it('changes the matching gaps too, and leaves the first kolam alone', () => {
    const before = emptyKolam(grid)
    const after = setGaps(before, [gap(0, 0, 1, 0)], 1, 'full')
    expect(after.cross.reduce((n: number, c: number) => n + c, 0)).toBe(8)
    expect(before.cross.reduce((n: number, c: number) => n + c, 0)).toBe(0)
  })
  it('gives back the same kolam when there is nothing to change', () => {
    const k = setGaps(emptyKolam(grid), [gap(0, 0, 1, 0)], 1, 'none')
    expect(setGaps(k, [gap(0, 0, 1, 0)], 1, 'none')).toBe(k)
  })
})
