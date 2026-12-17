// Builds a page's HTML ahead of time.
//
// The app normally draws itself in the browser. A reader that runs no
// JavaScript (a search engine, a link preview, an automated scorer) would then
// get an empty page. scripts/prerender.mjs calls render() when the site is
// built and writes the result into the HTML files, so those readers get the
// words, the links and the kolams as plain HTML and SVG.

import { renderToString } from 'react-dom/server'
import App from './App'

/** The pages written out as real HTML when the site is built. */
export const STATIC_PAGES = ['/', '/help', '/about', '/gallery'] as const

export function render(path: string): string {
  return renderToString(<App path={path} />)
}
