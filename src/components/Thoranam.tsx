/**
 * The garland of mango leaves hung across a doorway on a good day.
 * Decoration only: it says "this is a doorway" before a word is read.
 */
export function Thoranam() {
  return (
    <svg className="thoranam" width="100%" height="46" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="thoranam-leaves" width="56" height="46" patternUnits="userSpaceOnUse">
          <path d="M14 4C22 15 22 31 14 45C6 31 6 15 14 4Z" fill="currentColor" />
          <path d="M42 4C49 13 49 26 42 38C35 26 35 13 42 4Z" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="46" fill="url(#thoranam-leaves)" />
      <rect className="thoranam-string" width="100%" height="6" />
    </svg>
  )
}
