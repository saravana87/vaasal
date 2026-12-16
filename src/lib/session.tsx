// Who is signed in. An account is needed for one thing only: putting a kolam
// on the public wall. Nothing is asked of the backend until a page that needs
// the answer (the gallery, the "add to gallery" page) is opened.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { backend, hasBackend } from './backend'

export interface Person {
  id: string
  name: string
  email: string
}

/**
 * off: this build has no backend. idle: not asked yet. unreachable: the
 * backend did not answer, for example while it is paused.
 */
export type SessionStatus = 'off' | 'idle' | 'checking' | 'out' | 'in' | 'unreachable'

export type AuthProblem = 'wrong' | 'exists' | 'password' | 'email' | 'wait' | 'unreachable' | 'failed'

interface Session {
  status: SessionStatus
  person: Person | null
  check: () => Promise<void>
  signIn: (email: string, password: string) => Promise<AuthProblem | null>
  signUp: (name: string, email: string, password: string) => Promise<AuthProblem | null>
  signOut: () => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

/** Turns the backend's error into one of the few things worth telling a person. */
export function problemOf(error: { code?: string; status?: number }): AuthProblem {
  if (error.status === 0) return 'unreachable'
  if (error.status === 429) return 'wait'
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'wrong'
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'exists'
    case 'PASSWORD_TOO_SHORT':
    case 'PASSWORD_TOO_LONG':
      return 'password'
    case 'INVALID_EMAIL':
      return 'email'
    default:
      return 'failed'
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>(hasBackend ? 'idle' : 'off')
  const [person, setPerson] = useState<Person | null>(null)
  const asked = useRef(false)

  /** Reads the session the backend holds and makes the page match it. */
  const refresh = useCallback(async (): Promise<'in' | 'out' | 'unreachable'> => {
    try {
      const db = await backend()
      const { data, error } = await db.auth.getSession()
      const user = data?.session?.user
      if (user) {
        setPerson({ id: user.id, name: user.name ?? '', email: user.email ?? '' })
        setStatus('in')
        return 'in'
      }
      setPerson(null)
      const next = error?.status === 0 ? 'unreachable' : 'out'
      setStatus(next)
      return next
    } catch {
      setPerson(null)
      setStatus('unreachable')
      return 'unreachable'
    }
  }, [])

  /** After a sign-in or sign-up the backend accepted: is the person really in? */
  const settle = useCallback(async (): Promise<AuthProblem | null> => {
    const now = await refresh()
    if (now === 'in') return null
    return now === 'unreachable' ? 'unreachable' : 'failed'
  }, [refresh])

  const check = useCallback(async () => {
    if (!hasBackend || asked.current) return
    asked.current = true
    setStatus('checking')
    await refresh()
  }, [refresh])

  const signIn = useCallback<Session['signIn']>(
    async (email, password) => {
      try {
        const db = await backend()
        const { error } = await db.auth.signIn.email({ email, password })
        if (error) return problemOf(error)
      } catch {
        return 'unreachable'
      }
      return settle()
    },
    [settle],
  )

  const signUp = useCallback<Session['signUp']>(
    async (name, email, password) => {
      try {
        const db = await backend()
        const { error } = await db.auth.signUp.email({ name, email, password })
        if (error) return problemOf(error)
      } catch {
        return 'unreachable'
      }
      return settle()
    },
    [settle],
  )

  const signOut = useCallback(async () => {
    try {
      const db = await backend()
      await db.auth.signOut()
    } catch {
      // Signed out on this page either way.
    }
    setPerson(null)
    setStatus('out')
  }, [])

  const value = useMemo<Session>(
    () => ({ status, person, check, signIn, signUp, signOut }),
    [status, person, check, signIn, signUp, signOut],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

/** For pages that need to know who is signed in. Asks the backend on first use. */
export function useSession(): Session {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  const { check } = ctx
  useEffect(() => {
    void check()
  }, [check])
  return ctx
}
