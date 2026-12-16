// The public wall: kolams people chose to put up, kept in the Amplify
// backend's Postgres table "kolams" (migrations/). Rows are public input, so
// every one is checked again here before it is shown.

import { decodeKolam } from '../kolam/codec'
import { backend, hasBackend } from './backend'

export interface WallKolam {
  id: number
  code: string
  artist: string
  title: string
  place: string
  fromDoorstep: boolean
  createdAt: string
  ownerId: string
}

export interface NewKolam {
  code: string
  artist: string
  title: string
  place: string
  fromDoorstep: boolean
}

export const LIMITS = { artist: 40, title: 60, place: 60 } as const

const COLUMNS = 'id, code, artist, title, place, from_doorstep, created_at, owner_id'
const WALL_SIZE = 120

/** Turns one row from the table into a wall kolam, or nothing if it is not usable. */
export function readRow(row: unknown): WallKolam | null {
  if (!row || typeof row !== 'object') return null
  const r = row as Record<string, unknown>
  if (typeof r.id !== 'number' || typeof r.code !== 'string' || typeof r.artist !== 'string') return null
  if (!decodeKolam(r.code)) return null
  return {
    id: r.id,
    code: r.code,
    artist: r.artist.slice(0, LIMITS.artist),
    title: typeof r.title === 'string' ? r.title.slice(0, LIMITS.title) : '',
    place: typeof r.place === 'string' ? r.place.slice(0, LIMITS.place) : '',
    fromDoorstep: r.from_doorstep === true,
    createdAt: typeof r.created_at === 'string' ? r.created_at : '',
    ownerId: typeof r.owner_id === 'string' ? r.owner_id : '',
  }
}

export type WallResult =
  | { ok: true; kolams: WallKolam[] }
  /** off: this build has no backend. unreachable: it did not answer, for example while paused. */
  | { ok: false; reason: 'off' | 'unreachable' }

/** The newest kolams on the wall. Needs no sign-in. */
export async function loadWall(): Promise<WallResult> {
  if (!hasBackend) return { ok: false, reason: 'off' }
  try {
    const db = await backend()
    const { data, error } = await db
      .from('kolams')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .limit(WALL_SIZE)
    if (error || !Array.isArray(data)) return { ok: false, reason: 'unreachable' }
    return { ok: true, kolams: data.flatMap((row) => readRow(row) ?? []) }
  } catch {
    return { ok: false, reason: 'unreachable' }
  }
}

export type PublishProblem = 'duplicate' | 'limit' | 'signedOut' | 'failed'
export type PublishResult = { ok: true; kolam: WallKolam } | { ok: false; reason: PublishProblem }

/** Tidies what a person typed so it fits the table's rules. */
export function tidy(k: NewKolam): NewKolam {
  const clean = (s: string, max: number) => s.replace(/\s+/g, ' ').trim().slice(0, max).trim()
  return {
    code: k.code,
    artist: clean(k.artist, LIMITS.artist),
    title: clean(k.title, LIMITS.title),
    place: clean(k.place, LIMITS.place),
    fromDoorstep: k.fromDoorstep,
  }
}

/** Puts a kolam on the wall as the signed-in person. */
export async function publishKolam(input: NewKolam): Promise<PublishResult> {
  const k = tidy(input)
  if (!hasBackend || !k.artist || !decodeKolam(k.code)) return { ok: false, reason: 'failed' }
  try {
    const db = await backend()
    const { data, error } = await db
      .from('kolams')
      .insert({ code: k.code, artist: k.artist, title: k.title, place: k.place, from_doorstep: k.fromDoorstep })
      .select(COLUMNS)
      .single()
    if (error) {
      // The backend answers a refused write with WRITE_CONFLICT and does not
      // say why. For this table the only refusal a signed-in person can meet
      // is "this kolam of yours is already on the wall".
      if (error.code === 'WRITE_CONFLICT' || error.code === '23505') return { ok: false, reason: 'duplicate' }
      if (error.code === 'P0001') return { ok: false, reason: 'limit' }
      if (error.code === '42501') return { ok: false, reason: 'signedOut' }
      return { ok: false, reason: 'failed' }
    }
    const kolam = readRow(data)
    return kolam ? { ok: true, kolam } : { ok: false, reason: 'failed' }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}

/** Takes one of the signed-in person's own kolams off the wall. */
export async function removeKolam(id: number): Promise<boolean> {
  if (!hasBackend) return false
  try {
    const db = await backend()
    const { data, error } = await db.from('kolams').delete().eq('id', id).select('id')
    return !error && Array.isArray(data) && data.length === 1
  } catch {
    return false
  }
}
