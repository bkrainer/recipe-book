import { useState } from 'react'
import { scaleIngredient } from '../lib/scale'
import type { Recipe } from '../lib/types'

interface RecipeDetailProps {
  recipe: Recipe
  onBack: () => void
  onFavorite: (recipe: Recipe) => void
  onEdit: (recipe: Recipe) => void
  onDelete: (recipe: Recipe) => void
}

export function RecipeDetail({ recipe, onBack, onFavorite, onEdit, onDelete }: RecipeDetailProps) {
  const [servings, setServings] = useState(recipe.servings)
  const factor = servings / Math.max(recipe.servings, 1)

  return (
    <div className="detail">
      <header className="detail-header">
        <button className="text-button" onClick={onBack}>
          ← Recipes
        </button>
        <button
          className="icon-button"
          onClick={() => onFavorite(recipe)}
          aria-label={recipe.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          {recipe.is_favorite ? '★' : '☆'}
        </button>
      </header>

      {recipe.image_url && (
        <img className="hero" src={recipe.image_url} alt="" referrerPolicy="no-referrer" />
      )}

      <div className="detail-body">
        <h1>{recipe.title}</h1>
        {recipe.description && <p className="muted">{recipe.description}</p>}

        <div className="meta">
          {recipe.prep_minutes > 0 && <span>⏱ {recipe.prep_minutes} min prep</span>}
          {recipe.cook_minutes > 0 && <span>🔥 {recipe.cook_minutes} min cook</span>}
        </div>

        <div className="stepper">
          <button onClick={() => setServings((value) => Math.max(1, value - 1))}>−</button>
          <span>{servings} servings</span>
          <button onClick={() => setServings((value) => Math.min(99, value + 1))}>+</button>
        </div>

        {recipe.ingredients.length > 0 && (
          <section>
            <h2>Ingredients</h2>
            <ul className="ingredients">
              {recipe.ingredients.map((ingredient, index) => (
                <li key={`${ingredient}-${index}`}>{scaleIngredient(ingredient, factor)}</li>
              ))}
            </ul>
          </section>
        )}

        {recipe.steps.length > 0 && (
          <section>
            <h2>Instructions</h2>
            <ol className="steps">
              {recipe.steps.map((step, index) => (
                <li key={`${step}-${index}`}>{step}</li>
              ))}
            </ol>
          </section>
        )}

        <div className="detail-actions">
          {recipe.source_url && (
            <a href={recipe.source_url} target="_blank" rel="noreferrer">
              View original ↗
            </a>
          )}
          <div className="detail-action-buttons">
            <button className="secondary" onClick={() => onEdit(recipe)}>
              Edit
            </button>
            <button className="danger" onClick={() => onDelete(recipe)}>
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
