import { describe, expect, it } from 'vitest'
import { MARGIN } from '../kolam/geometry'
import { hasDot, makeGrid } from '../kolam/grid'
import type { Grid } from '../kolam/grid'
import { homography, project } from './homography'
import type { Pixels, Pt } from './homography'
import { cornersUsable, defaultCorners, dotsOnPhoto, rectify, referenceDots } from './photoTrace'

/**
 * A made-up photo: dark ground, with a white blob where each dot of the grid
 * would appear if the kolam were photographed at an angle.
 */
function fakePhoto(grid: Grid, corners: Pt[], width = 400, height = 400): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set([30, 20, 15, 255], i * 4)
  const h = homography(referenceDots(grid), corners)!
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (!hasDot(grid, x, y)) continue
      const [px, py] = project(h, [x, y])
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const qx = Math.round(px) + dx
          const qy = Math.round(py) + dy
          if (qx >= 0 && qy >= 0 && qx < width && qy < height) data.set([255, 255, 255, 255], (qy * width + qx) * 4)
        }
    }
  }
  return { data, width, height }
}

const leaning: Pt[] = [
  [120, 90],
  [300, 100],
  [350, 320],
  [60, 300],
]

describe('the four reference dots', () => {
  it('are the corners of a square and the tips of a diamond', () => {
    expect(referenceDots(makeGrid('square', 5))).toEqual([
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ])
    const diamond = makeGrid('diamond', 5)
    const tips = referenceDots(diamond)
    expect(tips).toEqual([
      [2, 0],
      [4, 2],
      [2, 4],
      [0, 2],
    ])
    for (const [x, y] of tips) expect(hasDot(diamond, x, y)).toBe(true)
  })

  it('start in a usable place on any photo', () => {
    for (const grid of [makeGrid('square', 4), makeGrid('diamond', 7)]) {
      for (const [w, h] of [
        [1200, 900],
        [900, 1600],
      ]) {
        const corners = defaultCorners(grid, w, h)
        expect(cornersUsable(grid, corners)).toBe(true)
        for (const [x, y] of corners) {
          expect(x).toBeGreaterThan(0)
          expect(x).toBeLessThan(w)
          expect(y).toBeGreaterThan(0)
          expect(y).toBeLessThan(h)
        }
      }
    }
  })

  it('are refused when dragged across each other', () => {
    const grid = makeGrid('square', 4)
    expect(cornersUsable(grid, [leaning[0], leaning[2], leaning[1], leaning[3]])).toBe(false)
    expect(dotsOnPhoto(grid, [leaning[0], leaning[2], leaning[1], leaning[3]])).toEqual([])
  })
})

describe('dots laid over the photo', () => {
  it('land on the photo’s dots once the four markers are placed', () => {
    const grid = makeGrid('diamond', 5)
    const photo = fakePhoto(grid, leaning)
    const dots = dotsOnPhoto(grid, leaning)
    expect(dots).toHaveLength(13)
    for (const [x, y] of dots) {
      const i = (Math.round(y) * photo.width + Math.round(x)) * 4
      expect(photo.data[i]).toBe(255) // sitting on a white blob
    }
  })
})

describe('straightening the photo', () => {
  for (const grid of [makeGrid('square', 5), makeGrid('diamond', 7)]) {
    it(`puts every dot of a ${grid.kind} where the drawing expects it`, () => {
      const photo = fakePhoto(grid, leaning)
      const flat = rectify(photo, leaning, grid, 600)!
      expect(flat).not.toBeNull()
      expect(flat.x).toBe(-MARGIN)
      expect(flat.width).toBeCloseTo(grid.w - 1 + MARGIN * 2)
      const scale = flat.pixels.width / flat.width
      for (let y = 0; y < grid.h; y++) {
        for (let x = 0; x < grid.w; x++) {
          const px = Math.round((x + MARGIN) * scale)
          const py = Math.round((y + MARGIN) * scale)
          const red = flat.pixels.data[(py * flat.pixels.width + px) * 4]
          if (hasDot(grid, x, y)) expect(red, `dot ${x},${y}`).toBeGreaterThan(200)
        }
      }
      // Halfway between two neighbouring dots is bare ground.
      const gap = flat.pixels.data[(Math.round((0.5 + MARGIN) * scale) * flat.pixels.width + Math.round((2.5 + MARGIN) * scale)) * 4]
      if (grid.kind === 'square') expect(gap).toBeLessThan(80)
    })
  }

  it('gives nothing when the markers are crossed', () => {
    const grid = makeGrid('square', 5)
    expect(rectify(fakePhoto(grid, leaning), [leaning[0], leaning[2], leaning[1], leaning[3]], grid)).toBeNull()
  })
})
