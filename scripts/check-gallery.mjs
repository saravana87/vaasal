// Checks the gallery's rules against a real Amplify backend, through the same
// SDK the app uses. Run it against the local stack or the preview environment,
// never production: it signs up two test users on every run.
//
//   AMPLIFY_BACKEND_URL=...  AMPLIFY_BACKEND_PUBLISHABLE_KEY=...  CHECK_PASSWORD=<throwaway>  node scripts/check-gallery.mjs
//
// Add --anon to run only the signed-out checks, which create nothing.
//
// It removes the rows it adds. It cannot remove the two test users: delete
// each "test user:" it prints with
//   aws amplifygen3 backend user delete --env preview --email <email> --yes

import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const anonOnly = process.argv.includes('--anon')
const password = process.env.CHECK_PASSWORD
if (!anonOnly && !password) throw new Error('Set CHECK_PASSWORD to a throwaway password, or pass --anon.')

const CODE = 'd5-vb0'
const results = []
const check = (name, ok, detail = '') => {
  results.push(ok)
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}
const why = (r) => (r.error ? `${r.status} ${r.error.code}` : `${r.status} rows=${Array.isArray(r.data) ? r.data.length : r.data ? 1 : 0}`)

// Signed out: read is allowed, every write is refused.
const anon = createClientFromEnv()
{
  const read = await anon.from('kolams').select('id, code, artist').limit(5)
  check('signed out: can read the wall', !read.error && Array.isArray(read.data), why(read))
  const add = await anon.from('kolams').insert({ code: CODE, artist: 'Nobody' }).select()
  check('signed out: cannot add', Boolean(add.error), why(add))
  const del = await anon.from('kolams').delete().gt('id', 0).select('id')
  check('signed out: cannot remove', Boolean(del.error) || del.data?.length === 0, why(del))
}

if (!anonOnly) {
  async function user(tag) {
    const backend = createClientFromEnv() // in Node each client is its own session
    const email = `check-${tag}-${Date.now()}@example.com`
    console.log('test user:', email)
    const up = await backend.auth.signUp.email({ email, password, name: `Check ${tag}` })
    if (up.error) throw new Error(`sign-up failed: ${up.error.code} ${up.error.message}`)
    const inn = await backend.auth.signIn.email({ email, password })
    if (inn.error) throw new Error(`sign-in failed: ${inn.error.code} ${inn.error.message}`)
    const { data } = await backend.auth.getSession()
    return { backend, id: data.session?.user.id }
  }

  const a = await user('a')
  const b = await user('b')
  const mine = []
  try {
    const add = await a.backend.from('kolams').insert({ code: CODE, artist: 'Check A', place: 'Test' }).select().single()
    check('A: can add a kolam', !add.error && add.data?.owner_id === a.id && add.data?.hidden === false, why(add))
    if (add.data) mine.push([a, add.data.id])

    const twice = await a.backend.from('kolams').insert({ code: CODE, artist: 'Check A' }).select()
    check('A: cannot add the same kolam twice', Boolean(twice.error), why(twice))

    const asB = await a.backend.from('kolams').insert({ code: 's2-8', artist: 'Check A', owner_id: b.id }).select()
    check('A: cannot add in B’s name', Boolean(asB.error), why(asB))
    const hidden = await a.backend.from('kolams').insert({ code: 's2-8', artist: 'Check A', hidden: true }).select()
    check('A: cannot set hidden', Boolean(hidden.error), why(hidden))
    const bad = await a.backend.from('kolams').insert({ code: 'not a kolam', artist: 'Check A' }).select()
    check('A: cannot add a code that is not a kolam code', Boolean(bad.error), why(bad))
    for (const r of [asB, hidden, bad]) for (const row of r.data ?? []) mine.push([a, row.id])

    const edit = await a.backend.from('kolams').update({ artist: 'Edited' }).eq('id', add.data?.id ?? -1).select()
    check('A: cannot edit a row', Boolean(edit.error) || edit.data?.length === 0, why(edit))

    const seenByB = await b.backend.from('kolams').select('id').eq('id', add.data?.id ?? -1)
    check('B: can see A’s kolam', seenByB.data?.length === 1, why(seenByB))
    const seenByAnon = await anon.from('kolams').select('id').eq('id', add.data?.id ?? -1)
    check('signed out: can see A’s kolam', seenByAnon.data?.length === 1, why(seenByAnon))

    const steal = await b.backend.from('kolams').delete().eq('id', add.data?.id ?? -1).select('id')
    check('B: cannot remove A’s kolam', !steal.error && steal.data?.length === 0, why(steal))

    const same = await b.backend.from('kolams').insert({ code: CODE, artist: 'Check B' }).select().single()
    check('B: can add the same kolam as their own', !same.error && same.data?.owner_id === b.id, why(same))
    if (same.data) mine.push([b, same.data.id])
  } finally {
    // The test rows go, pass or fail, each by its key and as its owner.
    for (const [who, id] of mine) {
      const gone = await who.backend.from('kolams').delete().eq('id', id).select('id')
      check(`cleanup: removed test row ${id}`, gone.data?.length === 1, why(gone))
    }
  }
}

const failed = results.filter((ok) => !ok).length
console.log(failed ? `\n${failed} of ${results.length} checks FAILED` : `\nall ${results.length} checks passed`)
process.exitCode = failed ? 1 : 0
