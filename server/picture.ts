// Draws a kolam as a PNG, for the preview a chat app shows under a link.
//
// A chat app runs no JavaScript and does not accept an SVG, so the server has
// to hand it a finished picture. The drawing is only lines, dots and flat
// colour, so it is done here directly on the pixels: no image library, and
// nothing that has to be compiled for the machine it runs on.

import { crc32, deflateSync } from 'node:zlib'
import { loopCount } from '../src/kolam/engine'
import { buildTrack } from '../src/kolam/follow'
import { boardSize, dotCount, hasDot, place } from '../src/kolam/grid'
import type { Kolam } from '../src/kolam/grid'

/** The size WhatsApp, Facebook and X all show at full width. */
export const WIDTH = 1200
export const HEIGHT = 630

type Rgb = readonly [number, number, number]
const KAAVI: Rgb = [0xb3, 0x40, 0x2a]
const LIME: Rgb = [0xf7, 0xf2, 0xe7]
const INK: Rgb = [0x17, 0x11, 0x0d]
const LEAF: Rgb = [0x2a, 0x73, 0x48]

/** The strip the mango leaves hang in, and the painted band at the foot. */
const TOP = 78
const BAND = 26
/** Clear ground kept around the kolam. */
const GAP = 30

/** Mixes a colour into one pixel. `cover` is 0 to 1: how much of the pixel it fills. */
function blend(pixels: Uint8Array, i: number, colour: Rgb, cover: number) {
  for (let c = 0; c < 3; c++) pixels[i + c] += (colour[c] - pixels[i + c]) * cover
}

function fillRect(pixels: Uint8Array, x0: number, y0: number, x1: number, y1: number, colour: Rgb) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) pixels.set(colour, (y * WIDTH + x) * 3)
}

/** Half the width of a mango leaf, `t` of the way down it: pointed at both ends. */
const leafHalf = (t: number) => Math.sin(Math.PI * t) ** 0.8

function drawLeaf(pixels: Uint8Array, cx: number, top: number, length: number, half: number) {
  for (let y = Math.floor(top); y < top + length; y++) {
    const t = (y + 0.5 - top) / length
    const w = t <= 0 || t >= 1 ? 0 : half * leafHalf(t)
    for (let x = Math.floor(cx - w - 1); x <= Math.ceil(cx + w + 1); x++) {
      if (x < 0 || x >= WIDTH) continue
      const cover = Math.min(1, Math.max(0, w - Math.abs(x + 0.5 - cx) + 0.5))
      if (cover > 0) blend(pixels, (y * WIDTH + x) * 3, LEAF, cover)
    }
  }
}

let doorway: Uint8Array | undefined

/** Everything but the kolam: the same in every picture, so it is drawn once. */
function emptyDoorway(): Uint8Array {
  if (doorway) return doorway
  const pixels = new Uint8Array(WIDTH * HEIGHT * 3)
  fillRect(pixels, 0, 0, WIDTH, HEIGHT, KAAVI)
  fillRect(pixels, 0, 0, WIDTH, TOP, LIME)
  for (let i = 0; i < 24; i++) drawLeaf(pixels, 25 + i * 50, 6, i % 2 ? 50 : 62, 12)
  fillRect(pixels, 0, 0, WIDTH, 10, INK)
  fillRect(pixels, 0, TOP, WIDTH, TOP + 4, INK)
  for (let x = 0; x < WIDTH; x += 48) fillRect(pixels, x, HEIGHT - BAND, x + 24, HEIGHT, LIME)
  doorway = pixels
  return pixels
}

/** The kolam's picture as plain pixels, three bytes each. */
export function kolamPixels(k: Kolam): Uint8Array {
  const pixels = Uint8Array.from(emptyDoorway())
  const { w, h } = k.grid
  const roomX = WIDTH - GAP * 2
  const roomY = HEIGHT - TOP - 4 - BAND - GAP * 2
  // The line reaches a little less than half a step outside the outer dots.
  const [across, down] = boardSize(k.grid)
  const scale = Math.min(roomX / (across + 1), roomY / (down + 1), 150)
  const originX = WIDTH / 2 - (across / 2) * scale
  const originY = TOP + 4 + GAP + roomY / 2 - (down / 2) * scale

  // How much of each pixel the flour covers. The greatest cover wins, so
  // where the line crosses itself the edge stays as clean as elsewhere.
  const flour = new Float32Array(WIDTH * HEIGHT)
  const stroke = (ax: number, ay: number, bx: number, by: number, radius: number) => {
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - radius - 1))
    const x1 = Math.min(WIDTH - 1, Math.ceil(Math.max(ax, bx) + radius + 1))
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - radius - 1))
    const y1 = Math.min(HEIGHT - 1, Math.ceil(Math.max(ay, by) + radius + 1))
    const dx = bx - ax
    const dy = by - ay
    const length2 = dx * dx + dy * dy
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - ax
        const py = y + 0.5 - ay
        const t = length2 ? Math.min(1, Math.max(0, (px * dx + py * dy) / length2)) : 0
        const cover = radius + 0.5 - Math.hypot(px - t * dx, py - t * dy)
        const i = y * WIDTH + x
        if (cover > flour[i]) flour[i] = Math.min(1, cover)
      }
    }
  }

  const track = buildTrack(k, 10)
  const lineRadius = Math.max(1.5, scale * 0.0425)
  for (const { first, last } of track.loops) {
    for (let i = first; i < last; i++) {
      const [ax, ay] = track.points[i]
      const [bx, by] = track.points[i + 1]
      stroke(originX + ax * scale, originY + ay * scale, originX + bx * scale, originY + by * scale, lineRadius)
    }
  }
  const dotRadius = Math.max(1.8, scale * 0.058)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!hasDot(k.grid, x, y)) continue
      const [bx, by] = place(k.grid, x, y)
      const cx = originX + bx * scale
      const cy = originY + by * scale
      stroke(cx, cy, cx, cy, dotRadius)
    }
  }

  for (let i = 0; i < flour.length; i++) if (flour[i] > 0) blend(pixels, i * 3, LIME, flour[i])
  return pixels
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

/** Packs three-byte pixels into a PNG file. */
export function encodePng(pixels: Uint8Array, width: number, height: number): Buffer {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8) // eight bits a channel, red green blue, nothing unusual
  // Each row starts with one byte naming its filter; 0 means "as it is".
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    rows.set(pixels.subarray(y * width * 3, (y + 1) * width * 3), y * (width * 3 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 6 })),
    chunk('IEND', new Uint8Array(0)),
  ])
}

export function kolamPicture(k: Kolam): Buffer {
  return encodePng(kolamPixels(k), WIDTH, HEIGHT)
}

/** "13 dots, one unbroken line": said under the picture, and read out for it. */
export function kolamWords(k: Kolam): string {
  const dots = dotCount(k.grid)
  const lines = loopCount(k)
  return `${dots} ${dots === 1 ? 'dot' : 'dots'}, ${lines === 1 ? 'one unbroken line' : `${lines} lines`}`
}
