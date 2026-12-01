import { useState, type FormEvent } from 'react'
import { parseRecipe } from '../lib/api'
import type { ParsedRecipe } from '../lib/types'

interface AddRecipeProps {
  onSave: (recipe: ParsedRecipe) => Promise<void>
  onClose: () => void
}

export function AddRecipe({ onSave, onClose }: AddRecipeProps) {
  const [url, setUrl] = useState('')
  const [parsed, setParsed] = useState<ParsedRecipe | null>(null)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function load(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setParsed(null)

    try {
      setParsed(await parseRecipe(url.trim()))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read that page.')
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!parsed) return
    setSaving(true)
    setError('')
    try {
      await onSave(parsed)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the recipe.')
      setSaving(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section className="sheet" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-header">
          <h2>Add a recipe</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <form onSubmit={load}>
          <label htmlFor="recipe-url">Recipe URL</label>
          <input
            id="recipe-url"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="https://example.com/recipe"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            required
          />
          <button type="submit" disabled={busy || !url.trim()}>
            {busy ? 'Reading page…' : 'Fetch recipe'}
          </button>
        </form>

        {parsed && (
          <div className="preview">
            <h3>{parsed.title}</h3>
            {parsed.description && <p className="muted">{parsed.description}</p>}
            <p className="muted">
              {parsed.ingredients.length} ingredients · {parsed.steps.length} steps
            </p>
            <button className="primary" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save recipe'}
            </button>
          </div>
        )}

        {error && <p className="error">{error}</p>}
      </section>
    </div>
  )
}
