import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useI18n } from '../i18n'
import { useSession } from '../lib/session'
import type { AuthProblem } from '../lib/session'

/** Create an account, or sign in to one. Shown only on the way to the gallery. */
export function AuthForm() {
  const { t } = useI18n()
  const { signIn, signUp } = useSession()
  const [mode, setMode] = useState<'new' | 'returning'>('new')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<AuthProblem | null>(null)
  const id = useId()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setProblem(null)
    const result =
      mode === 'new' ? await signUp(name.trim(), email.trim(), password) : await signIn(email.trim(), password)
    setBusy(false)
    setProblem(result)
    // The address already has an account: the same form, one field fewer, signs them in.
    if (result === 'exists') setMode('returning')
  }

  const pick = (next: 'new' | 'returning') => {
    setMode(next)
    setProblem(null)
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="form-help">{t('auth.why')}</p>

      <div className="segmented" role="group">
        <button type="button" aria-pressed={mode === 'new'} onClick={() => pick('new')}>
          {t('auth.new')}
        </button>
        <button type="button" aria-pressed={mode === 'returning'} onClick={() => pick('returning')}>
          {t('auth.returning')}
        </button>
      </div>

      {mode === 'new' && (
        <div className="form-field">
          <label htmlFor={`${id}-name`}>{t('auth.name')}</label>
          <input
            id={`${id}-name`}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={40}
            required
          />
        </div>
      )}

      <div className="form-field">
        <label htmlFor={`${id}-email`}>{t('auth.email')}</label>
        <input
          id={`${id}-email`}
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          inputMode="email"
          required
        />
      </div>

      <div className="form-field">
        <label htmlFor={`${id}-password`}>{t('auth.password')}</label>
        <input
          id={`${id}-password`}
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'new' ? 'new-password' : 'current-password'}
          minLength={8}
          maxLength={128}
          aria-describedby={mode === 'new' ? `${id}-password-help` : undefined}
          required
        />
        {mode === 'new' && (
          <span id={`${id}-password-help`} className="form-help">
            {t('auth.passwordHelp')}
          </span>
        )}
      </div>

      <p className="form-error" role="alert">
        {problem && t(`auth.err.${problem}`)}
      </p>

      <button type="submit" className="btn btn-primary btn-wide" disabled={busy}>
        {busy ? t('auth.working') : mode === 'new' ? t('auth.signUp') : t('auth.signIn')}
      </button>
    </form>
  )
}
