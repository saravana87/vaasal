/** On a phone, moves the page so this is at the top. On a wide screen, only if it is out of sight. */
export function bringUp(el: HTMLElement) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const phone = window.matchMedia('(max-width: 860px)').matches
  el.scrollIntoView({ block: phone ? 'start' : 'nearest', behavior: still ? 'auto' : 'smooth' })
}
