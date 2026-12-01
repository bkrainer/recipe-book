import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export function Auth() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    })

    setBusy(false)
    if (error) setError(error.message)
    else setSent(true)
  }

  return (
    <main className="auth">
      <div className="auth-card">
        <div className="brand-mark">📖</div>
        <h1>Recipe Book</h1>
        <p className="muted">
          Your recipes, without the ads and the life story.
        </p>

        {sent ? (
          <div className="notice">
            Check your email and tap the sign-in link. It will open this app again.
          </div>
        ) : (
          <form onSubmit={submit}>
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
            <button type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send magic link'}
            </button>
          </form>
        )}

        {error && <p className="error">{error}</p>}

        <p className="fine-print">
          No password. Use the same email on every device to see the same recipes.
        </p>
      </div>
    </main>
  )
}
