/** Where a touch falls on a board, in dots. Null when the board is not on screen. */
export function boardPoint(target: SVGElement, clientX: number, clientY: number): [number, number] | null {
  const ctm = target.ownerSVGElement?.getScreenCTM()
  if (!ctm) return null
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
  return [p.x, p.y]
}

/**
 * Every place a pointer went since the last event. A quick finger moves a long
 * way between two frames, and the browser keeps the places in between.
 */
export function pathOf(event: PointerEvent): PointerEvent[] {
  const between = event.getCoalescedEvents?.() ?? []
  return between.length ? between : [event]
}
