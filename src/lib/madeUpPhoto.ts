// Made-up photos of kolams, for the tests only.
//
// Real photos belong to the people who took them, so the tests draw their own:
// a floor with grain and uneven light, dots and a line of flour put down by a
// hand that is never quite steady, seen from wherever the phone was held.

import { buildTrack } from '../kolam/follow'
import { boardSize, hasDot, place } from '../kolam/grid'
import type { Kolam } from '../kolam/grid'
import { seededRng } from '../kolam/solver'
import { fitHomography, project } from './homography'
import type { Pixels, Pt } from './homography'

export interface Scene {
  width: number
  height: number
  /** Where the four corners of the board land in the photo, going round from the top left. */
  corners: Pt[]
  floor: [number, number, number]
  flour: [number, number, number]
  dot?: [number, number, number]
  /** Width of the line, in dots. */
  line?: number
  /** Half the width of a dot, in dots. */
  dotSize?: number
  /** 0 to 1: how much darker the far corner is. */
  shade?: number
  /** Random speckle, 0 to 255. */
  grain?: number
  /** How far off the line and the dots can be, in dots. */
  wobble?: number
  /** 0 to 1: how much of the flour is missing. */
  worn?: number
  /** Leave the line out: only dots. */
  dotsOnly?: boolean
  seed?: number
}

const FINE = 32

/** Smooth noise, about one bump per dot. */
function bumps(rng: () => number, w: number, h: number): (x: number, y: number) => number {
  const values = Float32Array.from({ length: (w + 3) * (h + 3) }, () => rng() * 2 - 1)
  return (x, y) => {
    const cx = Math.min(w + 1.999, Math.max(0, x + 1))
    const cy = Math.min(h + 1.999, Math.max(0, y + 1))
    const x0 = Math.floor(cx)
    const y0 = Math.floor(cy)
    const ease = (t: number) => t * t * (3 - 2 * t)
    const fx = ease(cx - x0)
    const fy = ease(cy - y0)
    const at = (i: number, j: number) => values[Math.min(h + 2, j) * (w + 3) + Math.min(w + 2, i)]
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  }
}

export function madeUpPhoto(k: Kolam, scene: Scene): Pixels {
  const { width, height, corners, floor, flour } = scene
  const { dot = flour, line = 0.1, dotSize = 0.075, shade = 0, grain = 0, wobble = 0, worn = 0, seed = 1 } = scene
  const rng = seededRng(seed)
  const [across, down] = boardSize(k.grid)
  const w = Math.ceil(across)
  const h = Math.ceil(down)
  const shakeX = bumps(rng, w, h)
  const shakeY = bumps(rng, w, h)
  const thin = bumps(rng, w * 3, h * 3)

  // First flat, seen from above: how much flour lies on each spot.
  const fw = Math.round((across + 2) * FINE)
  const fh = Math.round((down + 2) * FINE)
  const lines = new Float32Array(fw * fh)
  const dots = new Float32Array(fw * fh)
  const put = (on: Float32Array, x: number, y: number, r: number, much: number) => {
    const cx = (x + shakeX(x, y) * wobble + 1) * FINE
    const cy = (y + shakeY(x, y) * wobble + 1) * FINE
    const reach = r * FINE
    for (let j = Math.max(0, Math.floor(cy - reach - 1)); j <= Math.min(fh - 1, cy + reach + 1); j++) {
      for (let i = Math.max(0, Math.floor(cx - reach - 1)); i <= Math.min(fw - 1, cx + reach + 1); i++) {
        const cover = Math.min(1, Math.max(0, reach + 0.5 - Math.hypot(i + 0.5 - cx, j + 0.5 - cy))) * much
        if (cover > on[j * fw + i]) on[j * fw + i] = cover
      }
    }
  }
  if (!scene.dotsOnly) {
    for (const [x, y] of buildTrack(k, 16).points) put(lines, x, y, line / 2, Math.min(1, 1 - worn * (0.5 + 0.5 * thin(x * 3, y * 3))))
  }
  for (let y = 0; y < k.grid.h; y++) for (let x = 0; x < k.grid.w; x++) if (hasDot(k.grid, x, y)) put(dots, ...place(k.grid, x, y), dotSize, 1)

  // Then as the phone saw it.
  const back = fitHomography(corners, [
    [0, 0],
    [across, 0],
    [across, down],
    [0, down],
  ])!
  const data = new Uint8ClampedArray(width * height * 4)
  const read = (from: Float32Array, x: number, y: number) => {
    const i = Math.floor((x + 1) * FINE)
    const j = Math.floor((y + 1) * FINE)
    return i >= 0 && j >= 0 && i < fw && j < fh ? from[j * fw + i] : 0
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let l = 0
      let d = 0
      for (const [ox, oy] of [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ]) {
        const [bx, by] = project(back, [x + ox, y + oy])
        l += read(lines, bx, by) / 4
        d += read(dots, bx, by) / 4
      }
      const light = 1 - shade * (0.6 * (x / width) + 0.4 * (y / height))
      const speck = (rng() + rng() + rng() - 1.5) * grain
      for (let c = 0; c < 3; c++) {
        const ground = floor[c] * (1 - l) + flour[c] * l
        data[(y * width + x) * 4 + c] = (ground * (1 - d) + dot[c] * d) * light + speck
      }
      data[(y * width + x) * 4 + 3] = 255
    }
  }
  return { data, width, height }
}
