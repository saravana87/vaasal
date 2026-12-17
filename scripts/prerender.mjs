// Writes the home, about and gallery pages out as real HTML after the build.
//
// The app normally draws itself in the browser, so a reader that runs no
// JavaScript (a search engine, a link preview, an automated scorer) would get
// an empty page. This runs the app once per page in Node and puts the result
// inside the built HTML file, so those readers get the words, the links and
// the kolams. In a browser the app then starts as usual and takes over.
//
// It also makes the picture a chat app shows for a link to the site, and hands
// the empty page to the server that answers kolam links (server/).
//
// Run by "npm run build", after "vite build" (the site) and two
// "vite build --ssr": the same app built for Node (dist-ssr/), and the server
// (dist-server/).

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = resolve('dist')
const ssr = resolve('dist-ssr')
const server = resolve('dist-server')
const EMPTY_ROOT = '<div id="root"></div>'

const { render, STATIC_PAGES } = await import(pathToFileURL(resolve(ssr, 'entry-server.js')).href)
const { SITE_KOLAM, decodeKolam, kolamPicture, siteTags, withShareTags } = await import(
  pathToFileURL(resolve(server, 'site.js')).href
)

const shell = await readFile(resolve(dist, 'index.html'), 'utf8')
if (!shell.includes(EMPTY_ROOT)) throw new Error(`dist/index.html has no ${EMPTY_ROOT} to fill`)

// The untouched page. Addresses that are not built ahead of time (a kolam
// link, the studio) are served this one, so they open straight on their own
// screen and never show the home page first. See "routes" in amplify.jsonc.
await writeFile(resolve(dist, 'shell.html'), withShareTags(shell, siteTags('/')))
// The server fills in the tags itself, one kolam at a time.
await writeFile(resolve(server, 'shell.html'), shell)

const picture = kolamPicture(decodeKolam(SITE_KOLAM))
await writeFile(resolve(dist, 'share.png'), picture)
console.log(`picture for the site -> dist/share.png  (${Math.round(picture.length / 1024)} kB)`)

for (const page of STATIC_PAGES) {
  const html = render(page)
  if (html.length < 2000 || !html.includes('<main')) throw new Error(`The page ${page} came out empty`)
  const file = page === '/' ? 'index.html' : `${page.slice(1)}/index.html`
  const out = resolve(dist, file)
  await mkdir(dirname(out), { recursive: true })
  const filled = shell.replace(EMPTY_ROOT, () => `<div id="root">${html}</div>`)
  await writeFile(out, withShareTags(filled, siteTags(page)))
  console.log(`prerendered ${page.padEnd(9)} -> dist/${file}  (${Math.round(html.length / 1024)} kB)`)
}

await rm(ssr, { recursive: true, force: true })
