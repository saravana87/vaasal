// Opening a photo of a kolam and seeing what is in it: the dots, and the line
// around them. Everything happens in the browser: the photo is never sent
// anywhere.

import { boardSize, dotCount } from '../kolam/grid'
import type { Grid, Kolam } from '../kolam/grid'
import { findDots, relief, shrink } from './findDots'
import { compose, warpPixels } from './homography'
import type { Matrix, Pixels } from './homography'
import { readLine } from './readLine'

/** The longer side the photo is shrunk to before any work is done on it. */
const WORK_SIZE = 1400
/** The longer side of the picture that is kept to look at while drawing. */
const LOOK_SIZE = 900
/** Room around the outer dots in that picture. Dots are 1 apart. */
const ROOM = 0.95
/** Less certain than this, and it is better to say so than to show something wrong. */
const SURE = 0.8
/** A few dots in even rows are found in almost any picture. Fewer than these count only with a clear line around them. */
const FEW = 9

export interface Photo {
  /** The shrunk photo as a picture the page can show. */
  url: string
  pixels: Pixels
}

/** What was made out in a photo. */
export interface Seen {
  /** The dots, or null when they are not clear. */
  grid: Grid | null
  /** From a place on the board to the same place in the photo. Null when there are no dots. */
  toPhoto: Matrix | null
  /** The kolam, or null when there is no line or it is not clear. */
  line: Kolam | null
  /** True when there are dots and no line at all. */
  bare: boolean
}

export function seeKolam(photo: Pixels): Seen {
  const nothing: Seen = { grid: null, toPhoto: null, line: null, bare: false }
  const { pixels, scale } = shrink(photo)
  const map = relief(pixels)
  const found = findDots(map)
  const dots = found ? dotCount(found.grid) : 0
  // Four dots fit almost anything.
  if (!found || found.sure < SURE || dots < 5) return nothing
  const reading = readLine(map, found)
  const line = reading && reading.sure >= SURE ? reading.kolam : null
  if (!line && dots < FEW) return nothing
  const middle = (scale - 1) / 2
  return {
    grid: found.grid,
    toPhoto: compose([scale, 0, middle, 0, scale, middle, 0, 0, 1], found.toPicture),
    line,
    bare: reading === null,
  }
}

/** Just the kolam, laid flat and turned the same way as the board. */
export function layFlat(photo: Pixels, grid: Grid, toPhoto: Matrix): Pixels {
  const [across, down] = boardSize(grid)
  const width = across + ROOM * 2
  const height = down + ROOM * 2
  const scale = LOOK_SIZE / Math.max(width, height)
  const toBoard: Matrix = [1 / scale, 0, -ROOM, 0, 1 / scale, -ROOM, 0, 0, 1]
  return warpPixels(photo, compose(toPhoto, toBoard), Math.round(width * scale), Math.round(height * scale), [23, 17, 13])
}

function toUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/jpeg', 0.86)
}

function draw(pixels: Pixels): string {
  const canvas = document.createElement('canvas')
  canvas.width = pixels.width
  canvas.height = pixels.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const image = ctx.createImageData(pixels.width, pixels.height)
  image.data.set(pixels.data)
  ctx.putImageData(image, 0, 0)
  return toUrl(canvas)
}

/** Opens a picture file and shrinks it. The file itself is not kept. */
async function openPhoto(file: Blob): Promise<Photo> {
  const source = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('not a picture'))
      img.src = source
    })
    const scale = Math.min(1, WORK_SIZE / Math.max(img.naturalWidth, img.naturalHeight))
    const width = Math.max(1, Math.round(img.naturalWidth * scale))
    const height = Math.max(1, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('no canvas')
    // A picture with nothing behind it, such as a logo, goes on the dark of the board.
    ctx.fillStyle = '#17110d'
    ctx.fillRect(0, 0, width, height)
    // Drawing through a canvas also applies the camera's "which way is up" note.
    ctx.drawImage(img, 0, 0, width, height)
    return { url: toUrl(canvas), pixels: { data: ctx.getImageData(0, 0, width, height).data, width, height } }
  } finally {
    URL.revokeObjectURL(source)
  }
}

/** A photo that has been opened and looked at. */
export interface PhotoKolam {
  /** The picture to draw from. */
  url: string
  grid: Grid | null
  line: Kolam | null
  bare: boolean
}

/** Lets the page show that it is busy before a long piece of work holds it up. */
const nextPaint = () => new Promise<void>((resolve) => setTimeout(resolve, 60))

/** Opens a photo and finds the kolam in it. Fails when the file is not a picture. */
export async function readPhoto(file: Blob): Promise<PhotoKolam> {
  const photo = await openPhoto(file)
  await nextPaint()
  const { grid, toPhoto, line, bare } = seeKolam(photo.pixels)
  const url = (grid && toPhoto && draw(layFlat(photo.pixels, grid, toPhoto))) || photo.url
  return { url, grid, line, bare }
}
