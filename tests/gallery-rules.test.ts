// Runs the real migration files in an in-process Postgres (PGlite) and checks
// who can read, add and remove gallery rows.
//
// This is a stand-in, not the Amplify backend: the roles, the auth schema and
// auth.uid() below are set up by hand the way the backend provides them. It
// proves the SQL and the row level security rules; it does not prove the
// Data API in front of them.

import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const MIGRATIONS = fileURLToPath(new URL('../migrations/', import.meta.url))

const PLATFORM = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth."user" (id text primary key);
  create function auth.uid() returns text language sql stable
    as $$ select nullif(current_setting('test.user', true), '') $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges revoke execute on functions from public;
  insert into auth."user" (id) values ('asha'), ('bala'), ('chitra');
`

type Row = Record<string, unknown>
let db: PGlite

/** Runs one statement the way the Data API would: as a role, for one person. */
async function as(who: 'anon' | 'asha' | 'bala' | 'chitra', sql: string, params: unknown[] = []): Promise<Row[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${who === 'anon' ? 'anon' : 'authenticated'}`)
    await tx.query(`select set_config('test.user', $1, true)`, [who === 'anon' ? '' : who])
    const res = await tx.query<Row>(sql, params)
    return res.rows
  })
}

/** Runs as the owner of the tables, which is what a migration or an admin query is. */
async function admin(sql: string, params: unknown[] = []): Promise<Row[]> {
  return (await db.query<Row>(sql, params)).rows
}

const ADD = `insert into public.kolams (code, artist) values ($1, $2) returning id, owner_id, hidden`

beforeAll(async () => {
  db = new PGlite()
  await db.exec(PLATFORM)
  const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()
  expect(files.length).toBeGreaterThan(0)
  for (const f of files) await db.exec(readFileSync(MIGRATIONS + f, 'utf8'))
})

describe('gallery rules', () => {
  it('lets a signed-in person add a kolam as themself', async () => {
    const [row] = await as('asha', ADD, ['d5-vb0', 'Asha'])
    expect(row.owner_id).toBe('asha')
    expect(row.hidden).toBe(false)
  })

  it('lets anyone read the wall without signing in', async () => {
    const rows = await as('anon', `select code, artist from public.kolams`)
    expect(rows).toEqual([{ code: 'd5-vb0', artist: 'Asha' }])
  })

  it('refuses a signed-out insert', async () => {
    await expect(as('anon', ADD, ['s2-8', 'Nobody'])).rejects.toMatchObject({ code: '42501' })
  })

  it('refuses an insert that names another owner', async () => {
    await expect(
      as('asha', `insert into public.kolams (owner_id, code, artist) values ('bala', 's2-8', 'Asha')`),
    ).rejects.toMatchObject({ code: '42501' })
  })

  it('refuses an insert that sets hidden or the date', async () => {
    await expect(
      as('asha', `insert into public.kolams (code, artist, hidden) values ('s2-8', 'Asha', true)`),
    ).rejects.toMatchObject({ code: '42501' })
    await expect(
      as('asha', `insert into public.kolams (code, artist, created_at) values ('s2-8', 'Asha', now())`),
    ).rejects.toMatchObject({ code: '42501' })
  })

  it('refuses every edit', async () => {
    await expect(as('asha', `update public.kolams set artist = 'Someone else'`)).rejects.toMatchObject({
      code: '42501',
    })
  })

  it('refuses a code that is not a kolam code, and names that are blank or too long', async () => {
    for (const bad of ['', 'hello', 'd5', 'd5-', 'x5-vb0', 'd5-vb0<script>', 'd5-vb.0', `d5-${'A'.repeat(121)}`, 'h-AAAA', 'h123-AAAA']) {
      await expect(as('asha', ADD, [bad, 'Asha']), bad).rejects.toMatchObject({ code: '23514' })
    }
    for (const bad of ['', '   ', ' Asha', 'A'.repeat(41)]) {
      await expect(as('asha', ADD, ['s3-AAAA', bad]), bad).rejects.toMatchObject({ code: '23514' })
    }
    await expect(
      as('asha', `insert into public.kolams (code, artist, title) values ('s3-AAAA', 'Asha', $1)`, ['t'.repeat(61)]),
    ).rejects.toMatchObject({ code: '23514' })
    await expect(
      as('asha', `insert into public.kolams (code, artist, place) values ('s3-AAAA', 'Asha', $1)`, ['p'.repeat(61)]),
    ).rejects.toMatchObject({ code: '23514' })
  })

  it('accepts square, diamond, rectangle and six-sided codes, up to 120 characters', async () => {
    for (const code of ['s7-_c_T_eeu__7f_d', 'd13-AAAAAAAA', 'r6x4-AAAAAAA', 'h7-ZA_AmhJekhnQhC5', `s15-${'A'.repeat(120)}`]) {
      const [row] = await as('bala', ADD, [code, 'Bala'])
      expect(row.owner_id).toBe('bala')
    }
  })

  it('stops the same person adding the same kolam twice, but not two people', async () => {
    await expect(as('asha', ADD, ['d5-vb0', 'Asha'])).rejects.toMatchObject({ code: '23505' })
    const [row] = await as('bala', ADD, ['d5-vb0', 'Bala'])
    expect(row.owner_id).toBe('bala')
  })

  it('lets only the owner remove a kolam', async () => {
    const [mine] = await as('asha', ADD, ['s2-8', 'Asha'])
    expect(await as('bala', `delete from public.kolams where id = $1 returning id`, [mine.id])).toEqual([])
    await expect(as('anon', `delete from public.kolams where id = $1`, [mine.id])).rejects.toMatchObject({
      code: '42501',
    })
    expect(await as('asha', `delete from public.kolams where id = $1 returning id`, [mine.id])).toEqual([
      { id: mine.id },
    ])
  })

  it('shows a hidden kolam to its owner only', async () => {
    const [row] = await as('asha', ADD, ['s2-w', 'Asha'])
    await admin(`update public.kolams set hidden = true where id = $1`, [row.id])
    const seenBy = async (who: 'anon' | 'asha' | 'bala') =>
      (await as(who, `select id from public.kolams where id = $1`, [row.id])).length
    expect(await seenBy('asha')).toBe(1)
    expect(await seenBy('bala')).toBe(0)
    expect(await seenBy('anon')).toBe(0)
  })

  it('caps one account at 60 kolams', async () => {
    const many = `insert into public.kolams (code, artist) select 's3-n' || i, 'Chitra' from generate_series(1, $1::int) i`
    await as('chitra', many, [60])
    await expect(as('chitra', ADD, ['s3-last', 'Chitra'])).rejects.toMatchObject({ code: 'P0001' })
    // Other people are not affected by one full account.
    const [row] = await as('bala', ADD, ['s3-last', 'Bala'])
    expect(row.owner_id).toBe('bala')
  })

  it('removes a person’s kolams when their account is deleted', async () => {
    await admin(`delete from auth."user" where id = 'chitra'`)
    expect(await admin(`select count(*)::int as n from public.kolams where owner_id = 'chitra'`)).toEqual([{ n: 0 }])
  })

  it('has row level security on every table in public', async () => {
    const rows = await admin(
      `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
    )
    expect(rows).toEqual([])
  })
})
