import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useLiveQuery } from 'dexie-react-hooks'
import { AddRecipe } from './components/AddRecipe'
import { Auth } from './components/Auth'
import { Icon } from './components/Icon'
import { RecipeDetail } from './components/RecipeDetail'
import { RecipeImage } from './components/RecipeImage'
import { cacheRecipe, cacheRecipes, db } from './lib/db'
import { supabase, supabaseConfigured } from './lib/supabase'
import type { ParsedRecipe, Recipe } from './lib/types'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) return <AppSkeleton />

  if (!supabaseConfigured) {
    return (
      <main className="gate">
        <section className="auth-sheet">
          <h1>Recipe Book</h1>
          <p className="auth-tagline">Almost ready.</p>
          <div className="notice">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to a{' '}
            <code>.env</code> file, then restart the dev server.
          </div>
        </section>
      </main>
    )
  }

  if (recovery) return <Auth initialMode="reset" onRecoveryDone={() => setRecovery(false)} />
  if (!session) return <Auth />

  return <RecipeApp userId={session.user.id} />
}

function AppSkeleton() {
  return (
    <div className="app app--loading" aria-busy="true">
      <span className="visually-hidden">Loading recipes</span>
      <header className="topbar" aria-hidden="true">
        <div className="topbar__title">
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--meta" />
        </div>
      </header>
      <div className="skeleton skeleton--search" aria-hidden="true" />
      <div className="list" aria-hidden="true">
        {[0, 1, 2, 3].map((row) => (
          <div className="recipe-row recipe-row--skeleton" key={row}>
            <div className="skeleton skeleton--thumb" />
            <div className="recipe-row__body">
              <div className="skeleton skeleton--text" />
              <div className="skeleton skeleton--meta" />
            </div>
          </div>
        ))}
      </div>
      <p className="loading-note" aria-hidden="true">
        Opening the notebook…
      </p>
    </div>
  )
}

function RecipeApp({ userId }: { userId: string }) {
  const recipes =
    useLiveQuery(() => db.recipes.orderBy('created_at').reverse().toArray(), []) ?? []
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [query, setQuery] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')

  async function refresh() {
    setSyncing(true)
    setError('')
    const { data, error: fetchError } = await supabase
      .from('recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (fetchError) setError(fetchError.message)
    else await cacheRecipes(data as Recipe[])

    setSyncing(false)
  }

  useEffect(() => {
    void refresh()
  }, [userId])

  const selected = recipes.find((recipe) => recipe.id === selectedId) ?? null
  const normalizedQuery = query.trim().toLowerCase()
  const visible = recipes
    .filter((recipe) => {
      if (!normalizedQuery) return true
      const haystack = [recipe.title, ...recipe.ingredients].join(' ').toLowerCase()
      return haystack.includes(normalizedQuery)
    })
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))

  async function saveRecipe(parsed: ParsedRecipe) {
    const now = new Date().toISOString()
    const row: Recipe = {
      ...parsed,
      id: crypto.randomUUID(),
      user_id: userId,
      is_favorite: false,
      created_at: now,
      updated_at: now,
    }

    const { data, error: insertError } = await supabase
      .from('recipes')
      .insert(row)
      .select()
      .single()

    if (insertError) throw new Error(insertError.message)
    await cacheRecipe(data as Recipe)
    setShowAdd(false)
  }

  async function updateRecipe(parsed: ParsedRecipe) {
    if (!editingRecipe) return
    const { data, error: updateError } = await supabase
      .from('recipes')
      .update({ ...parsed, updated_at: new Date().toISOString() })
      .eq('id', editingRecipe.id)
      .select()
      .single()

    if (updateError) throw new Error(updateError.message)
    await cacheRecipe(data as Recipe)
    setEditingRecipe(null)
  }

  async function toggleFavorite(recipe: Recipe) {
    const { data, error: updateError } = await supabase
      .from('recipes')
      .update({ is_favorite: !recipe.is_favorite, updated_at: new Date().toISOString() })
      .eq('id', recipe.id)
      .select()
      .single()

    if (updateError) {
      setError(updateError.message)
      return
    }
    await cacheRecipe(data as Recipe)
  }

  async function removeRecipe(recipe: Recipe) {
    const { error: deleteError } = await supabase.from('recipes').delete().eq('id', recipe.id)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    await db.recipes.delete(recipe.id)
    setSelectedId(null)
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__title">
          <h1>Recipe Book</h1>
          <p className="sync" aria-live="polite">
            {syncing ? 'Syncing…' : `${recipes.length} ${recipes.length === 1 ? 'recipe' : 'recipes'}`}
          </p>
        </div>
        <button className="quiet-button" onClick={signOut}>
          Sign out
        </button>
      </header>

      {error && (
        <div className="banner banner--error" role="alert">
          <Icon name="alert" size={17} />
          <span className="banner__text">{error}</span>
          <button
            className="banner__dismiss"
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      <div className="search">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search recipes or ingredients"
          aria-label="Search recipes or ingredients"
        />
        {query && (
          <button
            className="search__clear"
            onClick={() => setQuery('')}
            aria-label="Clear search"
          >
            <Icon name="x" size={17} />
          </button>
        )}
      </div>

      <main className="list" aria-label="Saved recipes">
        {visible.length === 0 ? (
          <div className="empty">
            <Icon name="pot" size={42} className="empty__mark" />
            <h2>{normalizedQuery ? 'Nothing matches' : 'No recipes yet'}</h2>
            <p>
              {normalizedQuery
                ? `Nothing in the book matches “${query.trim()}”.`
                : 'Paste a link, paste the text, or write one in by hand.'}
            </p>
            {normalizedQuery ? (
              <button className="text-link" onClick={() => setQuery('')}>
                Clear search
              </button>
            ) : (
              <button className="text-link" onClick={() => setShowAdd(true)}>
                Add your first recipe
              </button>
            )}
          </div>
        ) : (
          visible.map((recipe) => (
            <button
              className="recipe-row"
              key={recipe.id}
              onClick={() => setSelectedId(recipe.id)}
            >
              <RecipeImage
                src={recipe.image_url}
                className="recipe-thumb"
                fallback={
                  <span className="recipe-thumb recipe-thumb--empty">
                    <Icon name="pot" size={26} />
                  </span>
                }
              />
              <span className="recipe-row__body">
                <span className="recipe-row__title">{recipe.title}</span>
                <span className="recipe-row__meta">
                  {recipe.ingredients.length} ingredients · serves {recipe.servings}
                  {recipe.is_favorite && (
                    <Icon name="star" size={15} filled className="recipe-row__star" />
                  )}
                </span>
              </span>
              <Icon name="chevron-right" size={18} className="recipe-row__chevron" />
            </button>
          ))
        )}
      </main>

      <div className="add-dock">
        <button className="button button--primary add-button" onClick={() => setShowAdd(true)}>
          <Icon name="plus" size={20} />
          Add recipe
        </button>
      </div>

      {showAdd && <AddRecipe onSave={saveRecipe} onClose={() => setShowAdd(false)} />}

      {editingRecipe && (
        <AddRecipe
          initialRecipe={editingRecipe}
          onSave={updateRecipe}
          onClose={() => setEditingRecipe(null)}
        />
      )}

      {selected && (
        <RecipeDetail
          key={selected.id}
          recipe={selected}
          onBack={() => setSelectedId(null)}
          onFavorite={toggleFavorite}
          onEdit={(recipe) => setEditingRecipe(recipe)}
          onDelete={removeRecipe}
        />
      )}
    </div>
  )
}
