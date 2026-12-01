import { useState, type FormEvent } from 'react'
import { parseRecipe, parseText } from '../lib/api'
import type { ParsedRecipe, Recipe } from '../lib/types'

type InputMode = 'url' | 'text' | 'manual'

interface AddRecipeProps {
  onSave: (recipe: ParsedRecipe) => Promise<void>
  onClose: () => void
  initialRecipe?: Recipe
}

const emptyManual: ParsedRecipe = {
  title: '',
  description: '',
  source_url: '',
  image_url: '',
  ingredients: [],
  steps: [],
  servings: 1,
  prep_minutes: 0,
  cook_minutes: 0,
}

export function AddRecipe({ onSave, onClose, initialRecipe }: AddRecipeProps) {
  const isEditing = Boolean(initialRecipe)
  const [mode, setMode] = useState<InputMode>(isEditing ? 'manual' : 'url')
  const [url, setUrl] = useState(initialRecipe?.source_url ?? '')
  const [text, setText] = useState('')
  const [sourceUrl, setSourceUrl] = useState(initialRecipe?.source_url ?? '')
  const [manual, setManual] = useState<ParsedRecipe>(toParsedRecipe(initialRecipe))
  const [ingredientsText, setIngredientsText] = useState(initialRecipe?.ingredients.join('\n') ?? '')
  const [stepsText, setStepsText] = useState(initialRecipe?.steps.join('\n') ?? '')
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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read that recipe.')
    } finally {
      setBusy(false)
    }
  }

  async function saveParsed() {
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

  async function saveManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')

    const recipe: ParsedRecipe = {
      ...manual,
      title: manual.title.trim() || 'Untitled recipe',
      description: manual.description.trim(),
      source_url: manual.source_url.trim(),
      image_url: manual.image_url.trim(),
      ingredients: splitLines(ingredientsText),
      steps: splitLines(stepsText),
      servings: Math.max(1, Math.floor(manual.servings) || 1),
      prep_minutes: Math.max(0, Math.floor(manual.prep_minutes) || 0),
      cook_minutes: Math.max(0, Math.floor(manual.cook_minutes) || 0),
    }

    try {
      await onSave(recipe)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the recipe.')
      setSaving(false)
    }
  }

  const canSubmit =
    !busy && (mode === 'url' ? Boolean(url.trim()) : mode === 'text' ? Boolean(text.trim()) : false)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section className="sheet" onClick={(event) => event.stopPropagation()}>
        <header className="sheet-header">
          <h2>{isEditing ? 'Edit recipe' : 'Add a recipe'}</h2>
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
          <button
            className={mode === 'manual' ? 'chip active' : 'chip'}
            onClick={() => switchMode('manual')}
          >
            Manual
          </button>
        </div>

        {mode !== 'manual' ? (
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
                  placeholder="Paste the recipe here — ingredients, steps, whatever you have."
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
                <p className="muted">
                  Paste plain recipe text, or paste a page&apos;s HTML source to try the free
                  structured-data parser first.
                </p>
              </>
            )}

            <button type="submit" disabled={!canSubmit}>
              {busy ? 'Reading recipe…' : mode === 'url' ? 'Fetch recipe' : 'Parse text'}
            </button>
          </form>
        ) : (
          <form onSubmit={saveManual}>
            <label htmlFor="manual-title">Title</label>
            <input
              id="manual-title"
              value={manual.title}
              onChange={(event) => setManual({ ...manual, title: event.target.value })}
              placeholder="Recipe name"
              required
            />

            <label htmlFor="manual-description">Description (optional)</label>
            <textarea
              id="manual-description"
              className="short"
              value={manual.description}
              onChange={(event) => setManual({ ...manual, description: event.target.value })}
              placeholder="Short note about the recipe"
            />

            <label htmlFor="manual-source">Original link (optional)</label>
            <input
              id="manual-source"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              value={manual.source_url}
              onChange={(event) => setManual({ ...manual, source_url: event.target.value })}
              placeholder="https://example.com/recipe"
            />

            <label htmlFor="manual-image">Image URL (optional)</label>
            <input
              id="manual-image"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              value={manual.image_url}
              onChange={(event) => setManual({ ...manual, image_url: event.target.value })}
              placeholder="https://example.com/image.jpg"
            />

            <label htmlFor="manual-ingredients">Ingredients (one per line)</label>
            <textarea
              id="manual-ingredients"
              value={ingredientsText}
              onChange={(event) => setIngredientsText(event.target.value)}
              placeholder={'1 cup flour\n2 eggs\n1/2 tsp salt'}
              required
            />

            <label htmlFor="manual-steps">Steps (one per line)</label>
            <textarea
              id="manual-steps"
              value={stepsText}
              onChange={(event) => setStepsText(event.target.value)}
              placeholder={'Mix dry ingredients.\nAdd eggs and stir.\nBake until golden.'}
              required
            />

            <div className="field-row">
              <div>
                <label htmlFor="manual-servings">Servings</label>
                <input
                  id="manual-servings"
                  type="number"
                  min={1}
                  value={manual.servings}
                  onChange={(event) => setManual({ ...manual, servings: Number(event.target.value) })}
                />
              </div>
              <div>
                <label htmlFor="manual-prep">Prep min</label>
                <input
                  id="manual-prep"
                  type="number"
                  min={0}
                  value={manual.prep_minutes}
                  onChange={(event) =>
                    setManual({ ...manual, prep_minutes: Number(event.target.value) })
                  }
                />
              </div>
              <div>
                <label htmlFor="manual-cook">Cook min</label>
                <input
                  id="manual-cook"
                  type="number"
                  min={0}
                  value={manual.cook_minutes}
                  onChange={(event) =>
                    setManual({ ...manual, cook_minutes: Number(event.target.value) })
                  }
                />
              </div>
            </div>

            <button className="primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save recipe'}
            </button>
          </form>
        )}

        {parsed && mode !== 'manual' && (
          <div className="preview">
            <h3>{parsed.title}</h3>
            {parsed.description && <p className="muted">{parsed.description}</p>}
            <p className="muted">
              {parsed.ingredients.length} ingredients · {parsed.steps.length} steps
            </p>
            <button className="primary" onClick={saveParsed} disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save recipe'}
            </button>
          </div>
        )}

        {error && <p className="error">{error}</p>}
      </section>
    </div>
  )
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
}

function toParsedRecipe(recipe?: Recipe): ParsedRecipe {
  if (!recipe) return emptyManual
  return {
    title: recipe.title,
    description: recipe.description,
    source_url: recipe.source_url,
    image_url: recipe.image_url,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    servings: recipe.servings,
    prep_minutes: recipe.prep_minutes,
    cook_minutes: recipe.cook_minutes,
  }
}
