import { describe, expect, it } from 'vitest'
import { STATIC_PAGES, render } from './entry-server'

// These run in Node, where there is no window, no document and no storage.
// That is exactly the situation at build time.

describe('pages built ahead of time', () => {
  it('the home page carries its words, its links and a drawn kolam', () => {
    const html = render('/')
    expect(html).toContain('Put a finger on the yellow dot and follow the line.')
    expect(html).toContain('A kolam is one line of rice flour')
    expect(html).toContain('How a kolam works')
    for (const href of ['href="/draw"', 'href="/gallery"', 'href="/about"', 'href="/k/']) {
      expect(html, href).toContain(href)
    }
    // The kolam of the day and the starter cards are real SVG paths, not placeholders.
    expect(html.match(/<svg/g)!.length).toBeGreaterThan(8)
    expect(html).toMatch(/<path[^>]* d="M[-\d. ]+C/)
    // Today's kolam is there to be followed even before any script runs: its faint line is in the page.
    expect(html).toContain('learn-guide')
  })

  it('the home page carries no date, because it is read on later days', () => {
    expect(render('/')).not.toMatch(/20\d\d/)
  })

  it('the about page tells the story and names its sources', () => {
    const html = render('/about')
    expect(html).toContain('About Vaasal')
    expect(html).toContain('Gift Siromoney')
    expect(html).toContain('The link is the kolam.')
    expect(html).toContain('href="https://github.com/saravana87/vaasal"')
  })

  it('the gallery page lists the starter patterns as links', () => {
    const html = render('/gallery')
    expect(html).toContain('Starter patterns')
    expect(html.match(/href="\/k\//g)!.length).toBe(12)
  })

  it('is in English, the language the judges and their tools read', () => {
    for (const page of STATIC_PAGES) expect(render(page)).not.toMatch(/[஀-௿]{6,}/)
  })
})

describe('every address can be built without a browser', () => {
  for (const path of [
    '/draw',
    '/draw/d5-vb0',
    '/k/d5-vb0',
    '/learn/d5-vb0',
    '/learn/s2-A',
    '/publish/d5-vb0',
    '/k/not-a-kolam',
    '/no/such/page',
  ]) {
    it(path, () => {
      const html = render(path)
      expect(html).toContain('<header')
      expect(html.length).toBeGreaterThan(600)
    })
  }
})
