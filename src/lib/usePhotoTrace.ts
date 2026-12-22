import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Grid } from '../kolam/grid'
import type { Pixels, Pt } from './homography'
import { cornersUsable, defaultCorners, dotsOnPhoto, rectify } from './photoTrace'

/** The longer side the photo is shrunk to before any work is done on it. */
const WORK_SIZE = 1400
/** The longer side of the straightened picture shown under the drawing. */
const FLAT_SIZE = 1000

export interface Photo {
  /** The shrunk photo as a picture the page can show. */
  url: string
  width: number
  height: number
  pixels: Pixels
}

export interface FlatPhoto {
  url: string
  x: number
  y: number
  width: number
  height: number
}

/**
 * dots: choosing the layout that matches the photo. align: placing the four
 * markers. trace: drawing over the straightened photo. done: the photo is put
 * aside, but kept in case there is something left to fix.
 */
export type TracePhase = 'dots' | 'align' | 'trace' | 'done'

function toDataUrl(pixels: Pixels): string {
  const canvas = document.createElement('canvas')
  canvas.width = pixels.width
  canvas.height = pixels.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const image = ctx.createImageData(pixels.width, pixels.height)
  image.data.set(pixels.data)
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL('image/jpeg', 0.86)
}

/** Opens a picture file and shrinks it. The file itself is not kept. */
async function readPhoto(file: Blob): Promise<Photo> {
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
    // Drawing through a canvas also applies the camera's "which way is up" note.
    ctx.drawImage(img, 0, 0, width, height)
    const data = ctx.getImageData(0, 0, width, height)
    return { url: canvas.toDataURL('image/jpeg', 0.86), width, height, pixels: { data: data.data, width, height } }
  } finally {
    URL.revokeObjectURL(source)
  }
}

/**
 * A photo of a real kolam, lined up with the dot grid so it can be traced.
 * Nothing here leaves the browser.
 */
export function usePhotoTrace(grid: Grid) {
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [corners, setCorners] = useState<Pt[]>([])
  const [phase, setPhase] = useState<TracePhase>('dots')
  const [strength, setStrength] = useState(0.65)
  const [failed, setFailed] = useState(false)
  const [opening, setOpening] = useState(false)
  const [flat, setFlat] = useState<FlatPhoto | null>(null)
  const [sample, setSample] = useState(false)
  const kind = useRef(grid.kind)

  /**
   * Opens a photo for tracing. `onGrid` is the grid it will be traced on when
   * the page is changing grid at the same moment. `isSample` marks our
   * practice picture, which is not a kolam from a real door.
   */
  const load = useCallback(
    async (file: Blob, onGrid: Grid = grid, isSample = false): Promise<boolean> => {
      setFailed(false)
      setOpening(true)
      try {
        const next = await readPhoto(file)
        kind.current = onGrid.kind
        setPhoto(next)
        setCorners(defaultCorners(onGrid, next.width, next.height))
        setPhase('dots')
        setFlat(null)
        setSample(isSample)
        return true
      } catch {
        setFailed(true)
        return false
      } finally {
        setOpening(false)
      }
    },
    [grid],
  )

  const remove = useCallback(() => {
    setPhoto(null)
    setCorners([])
    setFlat(null)
    setPhase('dots')
    setFailed(false)
    setSample(false)
  }, [])

  // The markers mean corners on a square and tips on a diamond, so a change of
  // layout puts them back to the start. A change of size keeps them.
  useEffect(() => {
    if (kind.current === grid.kind) return
    kind.current = grid.kind
    if (!photo) return
    setCorners(defaultCorners(grid, photo.width, photo.height))
    setPhase((was) => (was === 'dots' ? was : 'align'))
  }, [grid, photo])

  const usable = photo !== null && cornersUsable(grid, corners)
  const dots = useMemo(() => (photo ? dotsOnPhoto(grid, corners) : []), [photo, grid, corners])

  // Straighten the photo whenever tracing starts or the grid changes size.
  useEffect(() => {
    if (!photo || phase !== 'trace') return
    const result = rectify(photo.pixels, corners, grid, FLAT_SIZE)
    if (!result) {
      setPhase('align')
      return
    }
    setFlat({ url: toDataUrl(result.pixels), x: result.x, y: result.y, width: result.width, height: result.height })
  }, [photo, phase, corners, grid])

  return {
    photo,
    corners,
    setCorners,
    phase,
    /** The straightened photo, once tracing has started. */
    flat: phase === 'trace' ? flat : null,
    /** Where the grid's dots fall on the photo with the markers as they are. */
    dots,
    usable,
    failed,
    /** A photo is being read. A big one takes a moment on a phone. */
    opening,
    /** The photo is our practice picture, not a kolam from a real door. */
    sample,
    strength,
    setStrength,
    load,
    remove,
    goTo: setPhase,
  }
}

export type PhotoTrace = ReturnType<typeof usePhotoTrace>
