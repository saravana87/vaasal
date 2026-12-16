// Straightening a photo taken at an angle.
//
// A doorstep kolam is photographed standing up, so its square of dots looks
// like a leaning four-sided shape. Four matching points are enough to work out
// the one transform (a homography) that maps the flat grid onto the photo.

export type Pt = [number, number]

/** A 3 by 3 matrix in row order. The last entry is always 1. */
export type Matrix = number[]

/**
 * The transform that takes each `from` point to its `to` point.
 * Returns null when the points do not pin one down, for example when three of
 * them lie on a line.
 */
export function homography(from: Pt[], to: Pt[]): Matrix | null {
  if (from.length !== 4 || to.length !== 4) return null
  // Eight equations in the eight unknowns h0..h7 (h8 = 1).
  const a: number[][] = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i]
    const [u, v] = to[i]
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  }
  // Gaussian elimination with partial pivoting.
  for (let col = 0; col < 8; col++) {
    let pivot = col
    for (let row = col + 1; row < 8; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-9) return null
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    for (let row = 0; row < 8; row++) {
      if (row === col) continue
      const factor = a[row][col] / a[col][col]
      if (factor === 0) continue
      for (let k = col; k < 9; k++) a[row][k] -= factor * a[col][k]
    }
  }
  const h = a.map((row, i) => row[8] / row[i])
  return h.every(Number.isFinite) ? [...h, 1] : null
}

/** Where a point lands under a transform. */
export function project(h: Matrix, [x, y]: Pt): Pt {
  const w = h[6] * x + h[7] * y + h[8]
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]
}

/**
 * True when four points, taken in order, go once around a shape with no dents
 * and no crossed sides. Markers dragged past each other fail this.
 */
export function isProperQuad(p: Pt[]): boolean {
  if (p.length !== 4) return false
  let sign = 0
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = p[i]
    const [bx, by] = p[(i + 1) % 4]
    const [cx, cy] = p[(i + 2) % 4]
    const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx)
    if (Math.abs(cross) < 1e-9) return false
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

export interface Pixels {
  data: Uint8ClampedArray
  width: number
  height: number
}

/**
 * Redraws a picture through a transform. `outToSource` says, for each pixel of
 * the new picture, where in the old one its colour comes from. Pixels that
 * fall outside the old picture take the `fill` colour.
 */
export function warpPixels(
  source: Pixels,
  outToSource: Matrix,
  width: number,
  height: number,
  fill: [number, number, number] = [0, 0, 0],
): Pixels {
  const out = new Uint8ClampedArray(width * height * 4)
  const { data, width: sw, height: sh } = source
  const h = outToSource
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const w = h[6] * x + h[7] * y + h[8]
      const sx = (h[0] * x + h[1] * y + h[2]) / w
      const sy = (h[3] * x + h[4] * y + h[5]) / w
      const o = (y * width + x) * 4
      out[o + 3] = 255
      if (!(sx >= 0 && sy >= 0 && sx <= sw - 1 && sy <= sh - 1)) {
        out[o] = fill[0]
        out[o + 1] = fill[1]
        out[o + 2] = fill[2]
        continue
      }
      // Blend the four nearest pixels so the result is not blocky.
      const x0 = Math.floor(sx)
      const y0 = Math.floor(sy)
      const x1 = Math.min(x0 + 1, sw - 1)
      const y1 = Math.min(y0 + 1, sh - 1)
      const fx = sx - x0
      const fy = sy - y0
      const i00 = (y0 * sw + x0) * 4
      const i10 = (y0 * sw + x1) * 4
      const i01 = (y1 * sw + x0) * 4
      const i11 = (y1 * sw + x1) * 4
      for (let c = 0; c < 3; c++) {
        const top = data[i00 + c] * (1 - fx) + data[i10 + c] * fx
        const bottom = data[i01 + c] * (1 - fx) + data[i11 + c] * fx
        out[o + c] = top * (1 - fy) + bottom * fy
      }
    }
  }
  return { data: out, width, height }
}
