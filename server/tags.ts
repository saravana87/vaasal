// The tags a chat app or a search engine reads to show a link: the title, a
// line of words, and a picture.

export interface ShareTags {
  title: string
  description: string
  /** Full address of the page. */
  url: string
  /** Full address of the picture. It must be a full one: chat apps ignore "/picture.png". */
  image: string
  /** What the picture shows, for someone who cannot see it. */
  alt: string
  width: number
  height: number
}

const START = '<!-- share:'
const END = '<!-- /share -->'

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Puts the tags into a page, in the place index.html keeps for them. */
export function withShareTags(html: string, tags: ShareTags): string {
  const start = html.indexOf(START)
  const end = html.indexOf(END)
  if (start < 0 || end < start) throw new Error('The page has no place for the share tags')
  const meta = (kind: 'property' | 'name', key: string, value: string | number) =>
    `<meta ${kind}="${key}" content="${escape(String(value))}" />`
  const lines = [
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Vaasal'),
    meta('property', 'og:title', tags.title),
    meta('property', 'og:description', tags.description),
    meta('property', 'og:url', tags.url),
    meta('property', 'og:image', tags.image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', tags.width),
    meta('property', 'og:image:height', tags.height),
    meta('property', 'og:image:alt', tags.alt),
    meta('name', 'twitter:card', 'summary_large_image'),
  ]
  return html.slice(0, start) + lines.join('\n    ') + html.slice(end + END.length)
}

/** Swaps the page's own title and description for this link's. */
export function withTitle(html: string, title: string, description: string): string {
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, (_, before, after) => before + escape(description) + after)
}
