import { useEffect, useRef, useState, type FormEvent } from 'react'
import { parseRecipe, parseText } from '../lib/api'
import type { ParsedRecipe, Recipe } from '../lib/types'
import { Icon } from './Icon'

type InputMode = 'url' | 'text' | 'manual'

interface AddRecipeProps {
  onSave: (recipe: ParsedRecipe) => Promise<void>
  onClose: () => void
  initialRecipe?: Recipe
}

const emptyManual: ParsedRecipe = {
  title: '',
  source_url: '',
  image_url: '',
  ingredients: [],
  steps: [],
  servings: 1,
  prep_minutes: 0,
  cook_minutes: 0,
}

const modeLabels: Record<InputMode, string> = {
  url: 'Link',
  text: 'Paste',
  manual: 'Manual',
}

export function AddRecipe({ onSave, onClose, initialRecipe }: AddRecipeProps) {
  const isEditing = Boolean(initialRecipe)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const sheetRef = useRef<HTMLElement>(null)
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

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    sheetRef.current?.focus()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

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
    <dialog
      ref={dialogRef}
      className="sheet-dialog"
      aria-labelledby="sheet-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <section className="sheet" ref={sheetRef} tabIndex={-1}>
        <header className="sheet-header">
          <h2 id="sheet-title">{isEditing ? 'Edit recipe' : 'Add a recipe'}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <Icon name="x" size={20} />
          </button>
        </header>

        <div className="mode-tabs" role="group" aria-label="Recipe source">
          {(['url', 'text', 'manual'] as InputMode[]).map((value) => (
            <button
              key={value}
              type="button"
              className="mode-tab"
              aria-pressed={mode === value}
              onClick={() => switchMode(value)}
            >
              {modeLabels[value]}
            </button>
          ))}
        </div>

        {mode !== 'manual' ? (
          <form onSubmit={load}>
            {mode === 'url' && (
              <div className="field">
                <label htmlFor="recipe-url">Recipe link</label>
                <input
                  id="recipe-url"
                  type="url"
                  inputMode="url"
                  enterKeyHint="go"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  placeholder="https://example.com/recipe"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  required
                />
              </div>
            )}

            {mode === 'text' && (
              <>
                <div className="field">
                  <label htmlFor="recipe-text">Paste recipe text</label>
                  <textarea
                    id="recipe-text"
                    className="ruled"
                    placeholder="Paste the recipe here — ingredients, steps, whatever you have."
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="text-source">Original link (optional)</label>
                  <input
                    id="text-source"
                    type="url"
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="off"
                    placeholder="https://example.com/recipe"
                    value={sourceUrl}
                    onChange={(event) => setSourceUrl(event.target.value)}
                  />
                </div>
                <p className="muted">
                  Paste plain recipe text, or paste a page&apos;s HTML source to try the free
                  structured-data parser first.
                </p>
              </>
            )}

            <button type="submit" className="button button--primary button--block" disabled={!canSubmit}>
              {busy ? 'Reading recipe…' : mode === 'url' ? 'Fetch recipe' : 'Parse text'}
            </button>
          </form>
        ) : (
          <form onSubmit={saveManual}>
            <div className="field">
              <label htmlFor="manual-title">Title</label>
              <input
                id="manual-title"
                value={manual.title}
                onChange={(event) => setManual({ ...manual, title: event.target.value })}
                placeholder="Recipe name"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="manual-source">Original link (optional)</label>
              <input
                id="manual-source"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                value={manual.source_url}
                onChange={(event) => setManual({ ...manual, source_url: event.target.value })}
                placeholder="https://example.com/recipe"
              />
            </div>

            <div className="field">
              <label htmlFor="manual-image">Photo link (optional)</label>
              <input
                id="manual-image"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                value={manual.image_url}
                onChange={(event) => setManual({ ...manual, image_url: event.target.value })}
                placeholder="https://example.com/photo.jpg"
              />
            </div>

            <div className="field">
              <label htmlFor="manual-ingredients">Ingredients (one per line)</label>
              <textarea
                id="manual-ingredients"
                className="ruled"
                value={ingredientsText}
                onChange={(event) => setIngredientsText(event.target.value)}
                placeholder={'1 cup flour\n2 eggs\n1/2 tsp salt'}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="manual-steps">Steps (one per line)</label>
              <textarea
                id="manual-steps"
                className="ruled"
                value={stepsText}
                onChange={(event) => setStepsText(event.target.value)}
                placeholder={'Mix dry ingredients.\nAdd eggs and stir.\nBake until golden.'}
                required
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="manual-servings">Servings</label>
                <input
                  id="manual-servings"
                  type="number"
                  min={1}
                  value={manual.servings}
                  onChange={(event) => setManual({ ...manual, servings: Number(event.target.value) })}
                />
              </div>
              <div className="field">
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
              <div className="field">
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

            <button
              className="button button--primary button--block"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save recipe'}
            </button>
          </form>
        )}

        {parsed && mode !== 'manual' && (
          <div className="preview">
            <h3>{parsed.title}</h3>
            <p>
              {parsed.ingredients.length} ingredients · {parsed.steps.length} steps
            </p>
            <button
              type="button"
              className="button button--primary button--block"
              onClick={saveParsed}
              disabled={saving}
            >
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save recipe'}
            </button>
          </div>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </dialog>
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
    source_url: recipe.source_url,
    image_url: recipe.image_url,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    servings: recipe.servings,
    prep_minutes: recipe.prep_minutes,
    cook_minutes: recipe.cook_minutes,
  }
}
