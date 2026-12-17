// The only server code Vaasal has. It answers two kinds of address:
//
//   /k/<code>              the page for one kolam, with that kolam's own title
//                          and picture in it, so a link sent in a chat shows
//                          the kolam before anyone opens it
//   /picture/<code>.png    the picture itself
//
// Everything else on the site is a plain file. The kolam is worked out from
// the code in the address, so nothing is looked up and nothing is stored.

import { decodeKolam, encodeKolam } from '../src/kolam/codec'
import type { Kolam } from '../src/kolam/grid'
import { HEIGHT, WIDTH, kolamPicture, kolamWords } from './picture'
import { withShareTags, withTitle } from './tags'
import type { ShareTags } from './tags'

export interface Answer {
  status: number
  headers: Record<string, string>
  body: string | Uint8Array
}

const SITE = 'https://vaasal.amplify.app'
const HOME_TITLE = 'Vaasal: draw a kolam, watch the line, send it home'
const HOME_WORDS =
  'Draw a kolam on a grid of dots, see if it is one unbroken line, and share it as a link that redraws itself.'

/** The kolam on the picture of the home, about and gallery pages. */
export const SITE_KOLAM = 'd7-f_89Tv'

/** The tags for a page that is not about one kolam. Its picture is a file made by the build. */
export function siteTags(path: string, origin = SITE): ShareTags {
  return {
    title: HOME_TITLE,
    description: HOME_WORDS,
    url: origin + path,
    image: `${origin}/share.png`,
    alt: 'A kolam in white flour on a red doorstep, under a garland of mango leaves',
    width: WIDTH,
    height: HEIGHT,
  }
}

function kolamTags(k: Kolam, origin: string): ShareTags {
  // Written out again from the kolam, so only a clean code ever reaches the page.
  const code = encodeKolam(k)
  const words = kolamWords(k)
  return {
    title: `A kolam for you: ${words}`,
    description: 'Open it and watch the line being drawn. Then follow it with your finger.',
    url: `${origin}/k/${code}`,
    image: `${origin}/picture/${code}.png`,
    alt: `A kolam in white flour on a red doorstep: ${words}`,
    width: WIDTH,
    height: HEIGHT,
  }
}

function readCode(part: string): Kolam | null {
  try {
    return decodeKolam(decodeURIComponent(part))
  } catch {
    return null
  }
}

const text = (status: number, body: string): Answer => ({
  status,
  headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=60' },
  body,
})

/**
 * A browser asks again each time, but the edge keeps the page until the next
 * deploy, which clears it. So opening a kolam wakes the server only once, and
 * the free plan counts the minutes the server is awake.
 */
const PAGE_CACHE = 'public, max-age=0, s-maxage=31536000'
/** A code always means the same kolam, so its picture can be kept for a long time. */
const PICTURE_CACHE = 'public, max-age=86400, s-maxage=31536000'

/**
 * Answers one request. `shell` is the built page with nothing drawn in it
 * yet; the app starts in it exactly as it does on every other address.
 */
export function answer(shell: string, path: string, host: string | undefined): Answer {
  // The address the visitor used, so the preview site's links show the preview
  // site's pictures. Anything that is not a plain host name is not repeated.
  const origin = host && /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` : SITE
  const pathname = path.split(/[?#]/, 1)[0]

  const picture = /^\/picture\/([^/]+)\.png$/.exec(pathname)
  if (picture) {
    const kolam = readCode(picture[1])
    if (!kolam) return text(404, 'There is no kolam at this address.')
    return {
      status: 200,
      headers: { 'content-type': 'image/png', 'cache-control': PICTURE_CACHE },
      body: kolamPicture(kolam),
    }
  }
  if (pathname.startsWith('/picture')) return text(404, 'There is no kolam at this address.')

  // A kolam's page. For a code that holds no kolam, the app itself explains
  // what went wrong, so it gets the page with the site's ordinary tags.
  const page = /^\/k\/([^/]+)\/?$/.exec(pathname)
  const kolam = page && readCode(page[1])
  const tags = kolam ? kolamTags(kolam, origin) : siteTags('/', origin)
  const html = withShareTags(kolam ? withTitle(shell, tags.title, tags.description) : shell, tags)
  return {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': PAGE_CACHE },
    body: html,
  }
}

export { kolamPicture, withShareTags }
export { decodeKolam }
