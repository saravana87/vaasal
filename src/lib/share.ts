// Sharing a kolam: as a link, and as a picture.

import { encodeKolam } from '../kolam/codec'
import { kolamShape } from '../kolam/geometry'
import type { Kolam } from '../kolam/grid'

const KAAVI = '#b3402a'
const LIME = '#f7f2e7'

export function kolamLink(k: Kolam): string {
  // No address to read when a page is built ahead of time, outside a browser.
  const origin = typeof window === 'undefined' ? '' : window.location.origin
  return `${origin}/k/${encodeKolam(k)}`
}

export function whatsappLink(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers and non-secure pages: fall back to a hidden text box.
    const box = document.createElement('textarea')
    box.value = text
    box.setAttribute('readonly', '')
    box.style.position = 'fixed'
    box.style.opacity = '0'
    document.body.appendChild(box)
    box.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    box.remove()
    return ok
  }
}

/** A self-contained SVG of the kolam on its patch of ground. */
export function kolamSvgText(k: Kolam): string {
  const shape = kolamShape(k)
  const pad = 0.55
  const x = -0.85 - pad
  const size = Math.max(shape.width, shape.height) + pad * 2
  const offsetX = (size - pad * 2 - shape.width) / 2
  const offsetY = (size - pad * 2 - shape.height) / 2
  const dots = shape.dots.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="0.058"/>`).join('')
  const paths = shape.paths.map((d) => `<path d="${d}"/>`).join('')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${x} ${size} ${size}" width="1080" height="1080">` +
    // White flour on a flat red wash, with a lime border like a painted step.
    `<rect x="${x}" y="${x}" width="${size}" height="${size}" fill="${KAAVI}"/>` +
    `<rect x="${x + 0.2}" y="${x + 0.2}" width="${size - 0.4}" height="${size - 0.4}" fill="none" stroke="${LIME}" stroke-width="0.05"/>` +
    `<g transform="translate(${offsetX} ${offsetY})">` +
    `<g fill="${LIME}">${dots}</g>` +
    `<g fill="none" stroke="${LIME}" stroke-width="0.085" stroke-linecap="round" stroke-linejoin="round">${paths}</g>` +
    `</g></svg>`
  )
}

/** Renders the kolam to a 1080 by 1080 PNG, the size WhatsApp and Instagram like. */
export async function kolamPng(k: Kolam): Promise<Blob> {
  const svg = new Blob([kolamSvgText(k)], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(svg)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('The picture could not be made.'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1080
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('The picture could not be made.')
    ctx.drawImage(img, 0, 0, 1080, 1080)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png'),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
