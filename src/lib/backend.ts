// The one connection to the Amplify backend: the gallery table and sign-in.
//
// Drawing, the one-line check, playback and share links never touch it. When
// the address and key are missing (a laptop with no backend) or the backend
// does not answer, only the public wall is switched off.

const url = import.meta.env.AMPLIFY_BACKEND_URL
const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY

/** False when this build was made without a backend. */
export const hasBackend = Boolean(url && key)

type Sdk = typeof import('@aws-amplifygen3/backend-client-js')
export type Backend = ReturnType<Sdk['createClient']>

let client: Promise<Backend> | undefined

/**
 * The client, made on first use. The SDK is loaded only then, so pages that
 * never open the wall do not download it. Call only when hasBackend is true.
 */
export function backend(): Promise<Backend> {
  client ??= import('@aws-amplifygen3/backend-client-js').then(({ createClient }) =>
    createClient(url, key, { db: { timeout: 12000 } }),
  )
  return client
}
