import type { ShapeKind } from '../kolam/grid'

/**
 * The practice picture behind "Try it with a sample picture" on the Draw page,
 * for anyone with no kolam near them. It is a drawing made to look like a
 * phone photo (scripts/make-sample-photo.mjs), not a kolam from a real door,
 * so tracing it never counts as one.
 */
export const SAMPLE: { url: string; starter: number; kind: ShapeKind; size: number } = {
  url: '/sample-kolam.jpg',
  /** Which of the gallery's starter kolams it shows. */
  starter: 5,
  kind: 'square',
  size: 5,
}
