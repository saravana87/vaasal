import { describe, expect, it } from 'vitest'
import { hasBackend } from './backend'
import { LIMITS, loadWall, publishKolam, readRow, removeKolam, tidy } from './gallery'
import { problemOf } from './session'

const row = {
  id: 7,
  code: 'd5-vb0',
  artist: 'Asha',
  title: 'Morning',
  place: 'Madurai',
  from_doorstep: true,
  created_at: '2026-12-16T01:00:00Z',
  owner_id: 'u1',
}

describe('rows from the wall', () => {
  it('reads a good row', () => {
    expect(readRow(row)).toEqual({
      id: 7,
      code: 'd5-vb0',
      artist: 'Asha',
      title: 'Morning',
      place: 'Madurai',
      fromDoorstep: true,
      createdAt: '2026-12-16T01:00:00Z',
      ownerId: 'u1',
    })
  })

  it('drops a row whose code is not a real kolam', () => {
    // The table only checks the shape of a code; the app checks the kolam.
    for (const code of ['d5-AAAAAAAAAAAA', 's3-!!', 'd4-vb0', '', 'x']) expect(readRow({ ...row, code })).toBeNull()
  })

  it('drops rows that are not rows', () => {
    for (const bad of [null, undefined, 'text', 4, [], { id: '7', code: 'd5-vb0', artist: 'A' }, { ...row, artist: 9 }]) {
      expect(readRow(bad)).toBeNull()
    }
  })

  it('fills in what is missing and cuts what is too long', () => {
    const got = readRow({ id: 1, code: 'd5-vb0', artist: 'A'.repeat(90), title: 5, from_doorstep: 'yes' })
    expect(got?.artist).toHaveLength(LIMITS.artist)
    expect(got?.title).toBe('')
    expect(got?.place).toBe('')
    expect(got?.fromDoorstep).toBe(false)
  })
})

describe('what a person typed', () => {
  it('is trimmed, single-spaced and cut to fit the table', () => {
    const got = tidy({
      code: 'd5-vb0',
      artist: '  Asha   Devi  ',
      title: `${'t'.repeat(59)} tail`,
      place: '\tMadurai\n',
      fromDoorstep: true,
    })
    expect(got.artist).toBe('Asha Devi')
    expect(got.title).toBe('t'.repeat(59)) // cut at 60, then the space left at the end goes too
    expect(got.place).toBe('Madurai')
    expect(got.fromDoorstep).toBe(true)
  })
})

describe('without a backend', () => {
  it('the wall says it is off and nothing is sent', async () => {
    expect(hasBackend).toBe(false)
    expect(await loadWall()).toEqual({ ok: false, reason: 'off' })
    expect(await publishKolam({ code: 'd5-vb0', artist: 'Asha', title: '', place: '', fromDoorstep: false })).toEqual({
      ok: false,
      reason: 'failed',
    })
    expect(await removeKolam(1)).toBe(false)
  })
})

describe('sign-in problems', () => {
  it('are named for the person, not the server', () => {
    expect(problemOf({ status: 0 })).toBe('unreachable')
    expect(problemOf({ status: 429, code: 'over_request_rate_limit' })).toBe('wait')
    expect(problemOf({ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD' })).toBe('wrong')
    expect(problemOf({ status: 422, code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' })).toBe('exists')
    expect(problemOf({ status: 400, code: 'PASSWORD_TOO_SHORT' })).toBe('password')
    expect(problemOf({ status: 400, code: 'INVALID_EMAIL' })).toBe('email')
    expect(problemOf({ status: 500 })).toBe('failed')
  })
})
