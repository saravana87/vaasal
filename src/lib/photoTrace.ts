// Laying the dot grid over a photo of a real kolam, so it can be traced.
//
// The person marks four outer dots of the kolam in their photo. From those the
// photo is straightened into the grid's own coordinates, where dots are one
// apart, and shown under the drawing. Everything happens in the browser: the
// photo is never sent anywhere.

import { MARGIN } from '../kolam/geometry'
import { hasDot } from '../kolam/grid'
import type { Grid } from '../kolam/grid'
import { homography, isProperQuad, project, warpPixels } from './homography'
import type { Pixels, Pt } from './homography'

/** Which four dots the markers stand for, going round from the top (or top left). */
export function referenceDots(grid: Grid): Pt[] {
  const right = grid.w - 1
  const bottom = grid.h - 1
  if (grid.kind === 'diamond') {
    const mid = (grid.w - 1) / 2
    return [
      [mid, 0],
      [right, mid],
      [mid, bottom],
      [0, mid],
    ]
  }
  return [
    [0, 0],
    [right, 0],
    [right, bottom],
    [0, bottom],
  ]
}

/** Where the markers start on a new photo: a comfortable shape in the middle. */
export function defaultCorners(grid: Grid, width: number, height: number): Pt[] {
  const cx = width / 2
  const cy = height / 2
  const r = Math.min(width, height) * 0.3
  if (grid.kind === 'diamond') {
    return [
      [cx, cy - r],
      [cx + r, cy],
      [cx, cy + r],
      [cx - r, cy],
    ]
  }
  return [
    [cx - r, cy - r],
    [cx + r, cy - r],
    [cx + r, cy + r],
    [cx - r, cy + r],
  ]
}

/** True when the markers go once round the kolam and can be used. */
export function cornersUsable(grid: Grid, corners: Pt[]): boolean {
  return isProperQuad(corners) && homography(referenceDots(grid), corners) !== null
}

/** Where every dot of the grid falls on the photo, for the given markers. */
export function dotsOnPhoto(grid: Grid, corners: Pt[]): Pt[] {
  const h = homography(referenceDots(grid), corners)
  if (!h || !isProperQuad(corners)) return []
  const out: Pt[] = []
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) if (hasDot(grid, x, y)) out.push(project(h, [x, y]))
  return out
}

export interface Rectified {
  pixels: Pixels
  /** Where the straightened picture sits in the drawing's coordinates. */
  x: number
  y: number
  width: number
  height: number
}

/**
 * The photo redrawn flat, covering exactly the area the kolam is drawn in.
 * `size` is the longer side of the result in pixels.
 */
export function rectify(source: Pixels, corners: Pt[], grid: Grid, size = 1000): Rectified | null {
  if (!isProperQuad(corners)) return null
  const width = grid.w - 1 + MARGIN * 2
  const height = grid.h - 1 + MARGIN * 2
  const scale = size / Math.max(width, height)
  const outW = Math.max(1, Math.round(width * scale))
  const outH = Math.max(1, Math.round(height * scale))
  const dotsInOutput = referenceDots(grid).map(([x, y]): Pt => [(x + MARGIN) * scale, (y + MARGIN) * scale])
  const outToSource = homography(dotsInOutput, corners)
  if (!outToSource) return null
  return {
    pixels: warpPixels(source, outToSource, outW, outH, [42, 26, 19]),
    x: -MARGIN,
    y: -MARGIN,
    width,
    height,
  }
}
