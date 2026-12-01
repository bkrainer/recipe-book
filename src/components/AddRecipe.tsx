import { useState, type FormEvent } from 'react'
import { parsePdf, parseRecipe, parseText } from '../lib/api'
import type { ParsedRecipe } from '../lib/types'

type InputMode = 'url' | 'text' | 'pdf'

interface AddRecipeProps {
  onSave: (recipe: ParsedRecipe) => Promise<void>
  onClose: () => void
}

export function AddRecipe({ onSave, onClose }: AddRecipeProps) {
  const [mode, setMode] = useState<InputMode>('url')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [parsed, setParsed] = useState<ParsedRecipe | null>(null)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function switchMode(next: InputMode) {
    setMode(next)
    setParsed(null)
    setError('')
  }

  async function load(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setParsed(null)

    try {
      if (mode === 'url') setParsed(await parseRecipe(url.trim()))
      else if (mode === 'text') setParsed(await parseText(text, sourceUrl.trim()))
      else {
        if (!file) throw new Error('Choose a PDF first.')
        setParsed(await parsePdf(file, sourceUrl.trim()))
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read that recipe.')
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

  const busyLabel =
    mode === 'url' ? 'Reading page…' : mode === 'pdf' ? 'Reading PDF…' : 'Reading text…'
  const canSubmit =
    !busy && (mode === 'url' ? Boolean(url.trim()) : mode === 'text' ? Boolean(text.trim()) : Boolean(file))

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section className="sheet" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-header">
          <h2>Add a recipe</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="filters">
          <button className={mode === 'url' ? 'chip active' : 'chip'} onClick={() => switchMode('url')}>
            Link
          </button>
          <button className={mode === 'text' ? 'chip active' : 'chip'} onClick={() => switchMode('text')}>
            Paste
          </button>
          <button className={mode === 'pdf' ? 'chip active' : 'chip'} onClick={() => switchMode('pdf')}>
            PDF
          </button>
        </div>

        <form onSubmit={load}>
          {mode === 'url' && (
            <>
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
            </>
          )}

          {mode === 'text' && (
            <>
              <label htmlFor="recipe-text">Paste recipe text</label>
              <textarea
                id="recipe-text"
                placeholder={'Title\n\nIngredients\n1 cup flour\n...\n\nInstructions\nMix and bake.'}
                value={text}
                onChange={(event) => setText(event.target.value)}
                required
              />
              <label htmlFor="text-source">Original link (optional)</label>
              <input
                id="text-source"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="https://example.com/recipe"
                value={sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
              />
            </>
          )}

          {mode === 'pdf' && (
            <>
              <label htmlFor="recipe-pdf">Choose a PDF</label>
              <input
                id="recipe-pdf"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                required
              />
              <p className="muted">
                Export a recipe page to PDF from Safari, then pick it here. The PDF stays on your
                device; only the extracted text is sent for parsing.
              </p>
              <label htmlFor="pdf-source">Original link (optional)</label>
              <input
                id="pdf-source"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="https://example.com/recipe"
                value={sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
              />
            </>
          )}

          <button type="submit" disabled={!canSubmit}>
            {busy ? busyLabel : 'Find recipe'}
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
