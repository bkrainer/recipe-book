import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Mode = 'signin' | 'signup' | 'magic' | 'forgot' | 'reset'

interface AuthProps {
  initialMode?: Mode
  onRecoveryDone?: () => void
}

export function Auth({ initialMode = 'signin', onRecoveryDone }: AuthProps) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const tagline =
    mode === 'reset'
      ? 'Choose a new password for your account.'
      : 'Your recipes, without the ads and the life story.'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    if (mode !== 'reset') setNotice('')

    if (mode === 'magic') {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      })
      setBusy(false)
      if (error) setError(error.message)
      else setSent(true)
      return
    }

    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      setBusy(false)
      if (error) setError(error.message)
      else setSent(true)
      return
    }

    if (mode === 'reset') {
      const { error } = await supabase.auth.updateUser({ password })
      setBusy(false)
      if (error) {
        setError(error.message)
        return
      }
      setPassword('')
      onRecoveryDone?.()
      return
    }

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      })
      setBusy(false)
      if (error) {
        setError(error.message)
        return
      }
      if (data.session) return
      setNotice('Account created. If email confirmation is enabled, check your email to confirm.')
      return
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setBusy(false)
    if (error) setError(error.message)
  }

  function backToSignIn() {
    setSent(false)
    setMode('signin')
    setNotice('')
    setError('')
    setPassword('')
  }

  return (
    <main className="auth">
      <section className="auth-sheet" aria-labelledby="auth-title">
        <h1 id="auth-title">Recipe Book</h1>
        <Flourish />
        <p className="auth-tagline">{tagline}</p>

        {sent && (mode === 'magic' || mode === 'forgot') ? (
          <>
            <div className="notice auth-note">
              {mode === 'magic'
                ? 'Check your email and tap the sign-in link. It will open this app again.'
                : 'Check your email for a password reset link.'}
            </div>
            <button type="button" className="text-link" onClick={backToSignIn}>
              Back to sign in
            </button>
          </>
        ) : (
          <form onSubmit={submit}>
            {mode !== 'reset' && (
              <div className="field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            )}

            {mode !== 'magic' && mode !== 'forgot' && (
              <div className="field">
                <label htmlFor="password">
                  {mode === 'reset' ? 'New password' : 'Password'}
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  required
                />
              </div>
            )}

            <button type="submit" className="button button--primary button--block" disabled={busy}>
              {busy
                ? 'Working…'
                : mode === 'magic'
                  ? 'Send magic link'
                  : mode === 'signup'
                    ? 'Create account'
                    : mode === 'forgot'
                      ? 'Send reset link'
                      : mode === 'reset'
                        ? 'Update password'
                        : 'Sign in'}
            </button>
          </form>
        )}

        {error && (
          <p className="form-error auth-note" role="alert">
            {error}
          </p>
        )}
        {notice && !sent && <div className="notice auth-note">{notice}</div>}

        {!sent && mode !== 'reset' && (
          <div className="auth-switch">
            {mode !== 'signin' && (
              <button type="button" className="text-link" onClick={() => setMode('signin')}>
                Sign in with password
              </button>
            )}
            {mode !== 'signup' && (
              <button type="button" className="text-link" onClick={() => setMode('signup')}>
                Create account
              </button>
            )}
            {mode === 'signin' && (
              <button type="button" className="text-link" onClick={() => setMode('forgot')}>
                Forgot password
              </button>
            )}
            {mode !== 'magic' && (
              <button type="button" className="text-link" onClick={() => setMode('magic')}>
                Email me a magic link
              </button>
            )}
          </div>
        )}

        <p className="fine-print">
          Use the same account on every device to see the same recipes.
        </p>
      </section>
    </main>
  )
}

function Flourish() {
  return (
    <svg
      className="flourish"
      width="118"
      height="10"
      viewBox="0 0 118 10"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 6.5C14 2.5 25 8 38 5.2 51 2.4 62 7.2 76 4.8 89 2.5 104 6.8 116 3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}
