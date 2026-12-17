import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { decodeKolam } from '../src/kolam/codec'
import { emptyKolam, makeGrid } from '../src/kolam/grid'
import { HEIGHT, WIDTH, encodePng, kolamPicture, kolamPixels, kolamWords } from './picture'
import { SITE_KOLAM, answer, siteTags } from './site'
import { withShareTags } from './tags'

const SHELL =
  '<html><head><title>Vaasal</title>\n<meta\n name="description"\n content="words" />' +
  '<!-- share: here --><!-- /share --></head><body><div id="root"></div></body></html>'
const HOST = 'vaasal.amplify.app'

const tag = (html: string, key: string) => new RegExp(`(?:property|name)="${key}" content="([^"]*)"`).exec(html)?.[1]
const page = (path: string, host: string | undefined = HOST) => answer(SHELL, path, host)

describe('a kolam link', () => {
  const reply = page('/k/d5-vb0')
  const html = String(reply.body)

  it('is the ordinary page with that kolam’s title, words and picture in it', () => {
    expect(reply.status).toBe(200)
    expect(reply.headers['content-type']).toContain('text/html')
    expect(html).toContain('<div id="root"></div>')
    expect(html).toContain('<title>A kolam for you: 13 dots, one unbroken line</title>')
    expect(tag(html, 'og:title')).toBe('A kolam for you: 13 dots, one unbroken line')
    expect(tag(html, 'og:url')).toBe('https://vaasal.amplify.app/k/d5-vb0')
    expect(tag(html, 'og:image')).toBe('https://vaasal.amplify.app/picture/d5-vb0.png')
    expect(tag(html, 'twitter:card')).toBe('summary_large_image')
  })

  it('is kept at the edge but not in the browser, so a new deploy reaches everyone', () => {
    expect(reply.headers['cache-control']).toBe('public, max-age=0, s-maxage=31536000')
  })

  it('works with a trailing slash, a query and an encoded code', () => {
    for (const path of ['/k/d5-vb0/', '/k/d5-vb0?utm=x', '/k/d5%2Dvb0']) {
      expect(tag(String(page(path).body), 'og:image'), path).toBe('https://vaasal.amplify.app/picture/d5-vb0.png')
    }
  })

  it('shows the preview site’s own pictures on the preview site', () => {
    const preview = String(page('/k/d5-vb0', 'preview-xolw--vaasal.amplify.app').body)
    expect(tag(preview, 'og:image')).toBe('https://preview-xolw--vaasal.amplify.app/picture/d5-vb0.png')
  })

  it('never repeats a host name that is not one', () => {
    for (const host of ['evil.com"><script>', 'a b', '', undefined]) {
      const out = String(page('/k/d5-vb0', host).body)
      expect(out).not.toContain('evil')
      expect(tag(out, 'og:url')).toBe('https://vaasal.amplify.app/k/d5-vb0')
    }
  })

  it('gives a code that holds no kolam the plain page, with nothing from the address in it', () => {
    for (const path of ['/k/nonsense', '/k/%3Cscript%3E', '/k/%E0%A4%A', '/k', '/k/a/b']) {
      const out = page(path)
      expect(out.status, path).toBe(200)
      expect(String(out.body)).not.toMatch(/nonsense|script>/)
      expect(tag(String(out.body), 'og:image')).toBe('https://vaasal.amplify.app/share.png')
    }
  })
})

describe('a kolam’s picture', () => {
  it('is sent as a PNG that can be kept for a long time', () => {
    const reply = page('/picture/d5-vb0.png')
    expect(reply.status).toBe(200)
    expect(reply.headers['content-type']).toBe('image/png')
    expect(reply.headers['cache-control']).toContain('s-maxage=31536000')
  })

  it('is not there for a code that holds no kolam', () => {
    for (const path of ['/picture/nonsense.png', '/picture/d5-vb0', '/picture', '/picture/%E0%A4%A.png']) {
      expect(page(path).status, path).toBe(404)
    }
  })

  it('has flour on every dot and bare red between the dots of separate rings', () => {
    const k = emptyKolam(makeGrid('square', 2)) // four rings that never meet
    const pixels = kolamPixels(k)
    const at = (x: number, y: number) => [...pixels.subarray((Math.round(y) * WIDTH + Math.round(x)) * 3).subarray(0, 3)]
    const scale = 150
    const cy = 78 + 4 + 30 + (HEIGHT - 78 - 4 - 26 - 60) / 2
    for (const [dx, dy] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      expect(at(WIDTH / 2 + dx * scale, cy + dy * scale)).toEqual([0xf7, 0xf2, 0xe7])
    }
    expect(at(WIDTH / 2, cy)).toEqual([0xb3, 0x40, 0x2a])
  })

  it('differs from kolam to kolam, and never spoils the shared background', () => {
    const a = kolamPicture(decodeKolam('d5-vb0')!)
    const b = kolamPicture(decodeKolam('d5-d_8')!)
    expect(a.equals(b)).toBe(false)
    expect(kolamPicture(decodeKolam('d5-vb0')!).equals(a)).toBe(true)
  })

  it('stays small enough for a chat app, even for the biggest grid', () => {
    const big = emptyKolam(makeGrid('square', 15))
    big.cross.fill(1)
    for (const k of [big, emptyKolam(makeGrid('square', 1)), decodeKolam(SITE_KOLAM)!]) {
      expect(kolamPicture(k).length).toBeLessThan(300 * 1024)
    }
  })

  it('is a well-formed PNG that unpacks to the same pixels', () => {
    const png = encodePng(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 2, 2)
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect(png.readUInt32BE(16)).toBe(2)
    expect(png.readUInt32BE(20)).toBe(2)
    const size = png.readUInt32BE(33)
    expect([...inflateSync(png.subarray(41, 41 + size))]).toEqual([0, 1, 2, 3, 4, 5, 6, 0, 7, 8, 9, 10, 11, 12])
  })
})

describe('the words under a picture', () => {
  it('count the dots and the lines', () => {
    expect(kolamWords(decodeKolam('s7-_c_T_eeu__7f_d')!)).toBe('49 dots, one unbroken line')
    expect(kolamWords(emptyKolam(makeGrid('square', 2)))).toBe('4 dots, 4 lines')
    expect(kolamWords(emptyKolam(makeGrid('square', 1)))).toBe('1 dot, one unbroken line')
  })
})

describe('the tags', () => {
  it('cannot be broken out of', () => {
    const html = withShareTags(SHELL, { ...siteTags('/'), title: '"><script>alert(1)</script>' })
    expect(html).not.toContain('<script>')
  })

  it('say so when the page has no place for them', () => {
    expect(() => withShareTags('<html></html>', siteTags('/'))).toThrow()
  })
})
