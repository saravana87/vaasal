import { describe, expect, it } from 'vitest'
import { STATIC_PAGES, render } from './entry-server'

// These run in Node, where there is no window, no document and no storage.
// That is exactly the situation at build time.

describe('pages built ahead of time', () => {
  it('the home page carries its words, its links and a drawn kolam', () => {
    const html = render('/')
    expect(html).toContain('Learn to draw a kolam')
    expect(html).toContain('A photo shows you the finished design. Vaasal shows you which way the line goes')
    expect(html).toContain('What you can do here')
    for (const href of ['href="/draw"', 'href="/gallery"', 'href="/about"', 'href="/help"', 'href="/help#trace"', 'href="/k/']) {
      expect(html, href).toContain(href)
    }
    // The kolam of the day and the starter cards are real SVG paths, not placeholders.
    expect(html.match(/<svg/g)!.length).toBeGreaterThanOrEqual(8)
    expect(html).toMatch(/<path[^>]* d="M[-\d. ]+C/)
    // Today's kolam is there to be followed even before any script runs: its faint line is in the page.
    expect(html).toContain('learn-guide')
  })

  it('the home page carries no date, because it is read on later days', () => {
    expect(render('/')).not.toMatch(/20\d\d/)
  })

  it('the help page explains each thing, with every button name filled in', () => {
    const html = render('/help')
    for (const words of ['Who it is for', 'Learn a kolam', 'Draw your own', 'Keep a kolam from a photo', 'Send it, or show it to everyone', 'If something does not work']) {
      expect(html, words).toContain(words)
    }
    for (const id of ['learn', 'draw', 'trace', 'send']) expect(html).toContain(`id="${id}"`)
    expect(html.replace(/<style[\s\S]*?<\/style>/g, '')).not.toMatch(/\{(button|label|a|b|n)\}/)
  })

  it('the about page tells the story and names its sources', () => {
    const html = render('/about')
    expect(html).toContain('About Vaasal')
    expect(html).toContain('Gift Siromoney')
    expect(html).toContain('The link is the kolam.')
    expect(html).toContain('href="https://github.com/saravana87/vaasal"')
  })

  it('the draw page puts its options before the board, and its boards hold the finger', () => {
    const html = render('/draw/d5-vb0')
    expect(html.indexOf('Trace a kolam from a photo')).toBeGreaterThan(0)
    expect(html.indexOf('id="draw-options"')).toBeLessThan(html.indexOf('class="gaps"'))
    // Without this a finger drawing on an Android phone scrolls the page instead.
    expect(html).toContain('ground holds-finger')
    expect(render('/learn/d5-vb0')).toContain('ground holds-finger')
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
