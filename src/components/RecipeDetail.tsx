import { useState } from 'react'
import { Icon } from './Icon'
import { RecipeImage } from './RecipeImage'
import type { Recipe } from '../lib/types'

interface RecipeDetailProps {
  recipe: Recipe
  onBack: () => void
  onFavorite: (recipe: Recipe) => void
  onEdit: (recipe: Recipe) => void
  onDelete: (recipe: Recipe) => void
}

export function RecipeDetail({ recipe, onBack, onFavorite, onEdit, onDelete }: RecipeDetailProps) {
  const [checked, setChecked] = useState<Set<number>>(() => new Set())
  const [confirmDelete, setConfirmDelete] = useState(false)
  const host = sourceHost(recipe.source_url)

  function toggleIngredient(index: number) {
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <div className="detail">
      <header className="detail-bar">
        <button className="back-link" onClick={onBack}>
          <Icon name="arrow-left" size={18} />
          All recipes
        </button>
        <button
          className="icon-button"
          onClick={() => onFavorite(recipe)}
          aria-label={recipe.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={recipe.is_favorite}
        >
          <Icon name="star" size={21} filled={recipe.is_favorite} />
        </button>
      </header>

      <article className="detail-page">
        {recipe.image_url && (
          <figure className="recipe-photo">
            <RecipeImage
              src={recipe.image_url}
              className="recipe-photo__image"
              alt={`Photo of ${recipe.title}`}
              fallback={
                <div className="recipe-photo__image recipe-photo__image--empty">
                  <Icon name="pot" size={36} />
                </div>
              }
            />
            {host && <figcaption>via {host}</figcaption>}
          </figure>
        )}

        <h1>{recipe.title}</h1>

        {(recipe.prep_minutes > 0 || recipe.cook_minutes > 0) && (
          <div className="recipe-meta">
            {recipe.prep_minutes > 0 && (
              <span>
                <Icon name="clock" size={15} />
                {recipe.prep_minutes} min prep
              </span>
            )}
            {recipe.cook_minutes > 0 && (
              <span>
                <Icon name="clock" size={15} />
                {recipe.cook_minutes} min cook
              </span>
            )}
          </div>
        )}

        {recipe.ingredients.length > 0 && (
          <section className="recipe-section" aria-labelledby="ingredients-heading">
            <div className="section-head">
              <h2 id="ingredients-heading">Ingredients</h2>
              <span className="section-count" aria-live="polite">
                {checked.size} of {recipe.ingredients.length} checked
              </span>
            </div>
            <ul className="checklist">
              {recipe.ingredients.map((ingredient, index) => {
                const inputId = `ingredient-${index}`
                return (
                  <li key={`${ingredient}-${index}`}>
                    <label className="check-row" htmlFor={inputId}>
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={checked.has(index)}
                        onChange={() => toggleIngredient(index)}
                      />
                      <span className="check-box" aria-hidden="true">
                        <Icon name="check" size={15} />
                      </span>
                      <span className="check-text">{ingredient}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {recipe.steps.length > 0 && (
          <section className="recipe-section" aria-labelledby="steps-heading">
            <div className="section-head">
              <h2 id="steps-heading">Instructions</h2>
            </div>
            <ol className="steps">
              {recipe.steps.map((step, index) => (
                <li key={`${step}-${index}`}>
                  <span className="step-num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <footer className="detail-actions">
          {recipe.source_url && (
            <a
              className="source-link"
              href={recipe.source_url}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="external" size={15} />
              View original
            </a>
          )}
          <div className="action-row">
            <button type="button" className="text-action" onClick={() => onEdit(recipe)}>
              <Icon name="pencil" size={15} />
              Edit
            </button>
            {confirmDelete ? (
              <div className="confirm">
                <span>Delete this recipe?</span>
                <button
                  type="button"
                  className="text-action text-action--danger"
                  onClick={() => onDelete(recipe)}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="text-action text-action--danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Icon name="trash" size={15} />
                Delete
              </button>
            )}
          </div>
        </footer>
      </article>
    </div>
  )
}

function sourceHost(url: string): string {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
