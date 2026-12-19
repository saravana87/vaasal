// Makes public/sample-kolam.jpg: a practice picture for "Try it with a sample
// picture" on the Draw page, for people with no kolam near them.
//
// It is not a photo. It is one of the starter kolams, drawn in flour white on a
// dark floor and tilted the way a phone sees a doorstep, so the four markers
// have real work to do. Swap in a real photo later by replacing the file and
// SAMPLE in src/lib/sample.ts.
//
//   node scripts/make-sample-photo.mjs
//
// Needs Microsoft Edge (Windows) for the picture and PowerShell for the JPEG.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..')
const out = join(root, 'public', 'sample-kolam.jpg')
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const WIDTH = 900
const HEIGHT = 1200

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
let shape, sample
try {
  const { SAMPLE } = await vite.ssrLoadModule('/src/lib/sample.ts')
  const { starters } = await vite.ssrLoadModule('/src/data/starters.ts')
  const { decodeKolam } = await vite.ssrLoadModule('/src/kolam/codec.ts')
  const { kolamShape } = await vite.ssrLoadModule('/src/kolam/geometry.ts')
  sample = SAMPLE
  const k = decodeKolam(starters()[SAMPLE.starter].code)
  if (k.grid.kind !== SAMPLE.kind || k.grid.w !== SAMPLE.size) throw new Error('SAMPLE does not match its starter')
  shape = kolamShape(k)
} finally {
  await vite.close()
}

// The kolam in its own units, with a margin of floor around it.
const x0 = -0.85
const pad = 0.95
const box = Math.max(shape.width, shape.height) + pad * 2
const vx = x0 - pad - (box - pad * 2 - shape.width) / 2
const vy = x0 - pad - (box - pad * 2 - shape.height) / 2
const dots = shape.dots.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="0.075"/>`).join('')
const paths = shape.paths.map((d) => `<path d="${d}"/>`).join('')
const floor = box * 3

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:#2f2b27}
.stage{position:absolute;left:50%;top:52%;width:820px;height:820px;margin:-410px 0 0 -410px;
  transform:perspective(1150px) rotateX(36deg) rotateZ(-9deg) scale(1.08);transform-origin:50% 55%}
svg{position:absolute;inset:0;overflow:visible}
.light{position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse 75% 60% at 46% 42%,rgba(255,236,200,.16),rgba(0,0,0,0) 60%),
             linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,0) 26%,rgba(0,0,0,0) 78%,rgba(0,0,0,.38))}
</style></head><body>
<div class="stage"><svg viewBox="${vx} ${vy} ${box} ${box}" width="820" height="820" xmlns="http://www.w3.org/2000/svg">
<defs>
  <filter id="ground" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox">
    <feTurbulence type="fractalNoise" baseFrequency="2.6" numOctaves="4" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.30  0 0 0 0 0.27  0 0 0 0 0.24  0 0 0 0.55 0" result="speck"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves="2" seed="3" result="w"/>
    <feColorMatrix in="w" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.10  0 0 0 0 0.09  0 0 0 0.6 0" result="wet"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="wet"/><feMergeNode in="speck"/></feMerge>
  </filter>
  <filter id="flour" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="7" numOctaves="2" seed="11" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="0.05" xChannelSelector="R" yChannelSelector="G" result="rough"/>
    <feGaussianBlur in="rough" stdDeviation="0.008" result="soft"/>
    <feTurbulence type="fractalNoise" baseFrequency="14" numOctaves="1" seed="5" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -0.9 1.3" result="grain"/>
    <feComposite in="soft" in2="grain" operator="in"/>
  </filter>
</defs>
<rect x="${vx - box}" y="${vy - box}" width="${floor}" height="${floor}" fill="#5b534b" filter="url(#ground)"/>
<rect x="${vx - box}" y="${vy - box * 0.62}" width="${floor}" height="${box * 0.2}" fill="#8f3a26"/>
<rect x="${vx - box}" y="${vy - box * 0.42}" width="${floor}" height="0.08" fill="#e9e2d2" opacity="0.8"/>
<g filter="url(#flour)" opacity="0.93">
  <g fill="#f4f0e6">${dots}</g>
  <g fill="none" stroke="#f4f0e6" stroke-width="0.1" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
</g>
</svg></div><div class="light"></div></body></html>`

const work = mkdtempSync(join(tmpdir(), 'vaasal-sample-'))
try {
  const page = join(work, 'sample.html')
  const png = join(work, 'sample.png')
  writeFileSync(page, html)
  if (!existsSync(EDGE)) throw new Error(`Edge not found at ${EDGE}`)
  execFileSync(EDGE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    `--user-data-dir=${join(work, 'profile')}`, `--window-size=${WIDTH},${HEIGHT}`,
    `--screenshot=${png}`, pathToFileURL(page).href,
  ], { stdio: 'ignore', timeout: 60000 })
  if (!existsSync(png)) throw new Error('Edge made no picture')
  // A fresh JPEG from the pixels alone: no camera details, no location.
  const ps = `$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('${png}')
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$p = [System.Drawing.Imaging.EncoderParameters]::new(1)
$p.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]80)
$img.Save('${out}', $enc, $p)
$img.Dispose()`
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' })
  if (statSync(out).size === 0) throw new Error('the JPEG came out empty')
} finally {
  rmSync(work, { recursive: true, force: true })
}
console.log(`made ${out} (${Math.round(statSync(out).size / 1024)} KB), ${sample.kind} of ${sample.size}`)
