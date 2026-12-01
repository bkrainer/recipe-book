import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Mode = 'signin' | 'signup' | 'magic' | 'forgot' | 'reset'

export function Auth() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset')
        setSent(false)
        setError('')
        setNotice('Enter a new password for your account.')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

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
      else {
        setSent(true)
        setNotice('Check your email for a password reset link.')
      }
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
      setNotice('Password updated. You can sign in now.')
      setMode('signin')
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

  return (
    <main className="auth">
      <div className="auth-card">
        <div className="brand-mark">📖</div>
        <h1>Recipe Book</h1>
        <p className="muted">Your recipes, without the ads and the life story.</p>

        {sent && mode === 'magic' ? (
          <div className="notice">
            Check your email and tap the sign-in link. It will open this app again.
          </div>
        ) : sent && mode === 'forgot' ? (
          <div className="notice">Check your email for a password reset link.</div>
        ) : (
          <form onSubmit={submit}>
            {mode !== 'reset' && (
              <>
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </>
            )}

            {mode !== 'magic' && mode !== 'forgot' && (
              <>
                <label htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</label>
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
              </>
            )}

            <button type="submit" disabled={busy}>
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

        {error && <p className="error">{error}</p>}
        {notice && !sent && <div className="notice">{notice}</div>}

        {!sent && (
          <div className="auth-switch">
            {mode !== 'signin' && (
              <button type="button" className="text-button" onClick={() => setMode('signin')}>
                Sign in with password
              </button>
            )}
            {mode !== 'signup' && (
              <button type="button" className="text-button" onClick={() => setMode('signup')}>
                Create account
              </button>
            )}
            {mode === 'signin' && (
              <button type="button" className="text-button" onClick={() => setMode('forgot')}>
                Forgot password
              </button>
            )}
            {mode !== 'magic' && (
              <button type="button" className="text-button" onClick={() => setMode('magic')}>
                Email me a magic link
              </button>
            )}
          </div>
        )}

        <p className="fine-print">
          Use the same account on every device to see the same recipes.
        </p>
      </div>
    </main>
  )
}
