// Writes the home, about and gallery pages out as real HTML after the build.
//
// The app normally draws itself in the browser, so a reader that runs no
// JavaScript (a search engine, a link preview, an automated scorer) would get
// an empty page. This runs the app once per page in Node and puts the result
// inside the built HTML file, so those readers get the words, the links and
// the kolams. In a browser the app then starts as usual and takes over.
//
// Run by "npm run build", after "vite build" (the site) and
// "vite build --ssr" (the same app, built for Node, in dist-ssr/).

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = resolve('dist')
const ssr = resolve('dist-ssr')
const EMPTY_ROOT = '<div id="root"></div>'

const { render, STATIC_PAGES } = await import(pathToFileURL(resolve(ssr, 'entry-server.js')).href)

const shell = await readFile(resolve(dist, 'index.html'), 'utf8')
if (!shell.includes(EMPTY_ROOT)) throw new Error(`dist/index.html has no ${EMPTY_ROOT} to fill`)

// The untouched page. Addresses that are not built ahead of time (a kolam
// link, the studio) are served this one, so they open straight on their own
// screen and never show the home page first. See "spa_fallback" in amplify.jsonc.
await writeFile(resolve(dist, 'shell.html'), shell)

for (const page of STATIC_PAGES) {
  const html = render(page)
  if (html.length < 2000 || !html.includes('<main')) throw new Error(`The page ${page} came out empty`)
  const file = page === '/' ? 'index.html' : `${page.slice(1)}/index.html`
  const out = resolve(dist, file)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, shell.replace(EMPTY_ROOT, `<div id="root">${html}</div>`))
  console.log(`prerendered ${page.padEnd(9)} -> dist/${file}  (${Math.round(html.length / 1024)} kB)`)
}

await rm(ssr, { recursive: true, force: true })
