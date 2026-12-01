import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useLiveQuery } from 'dexie-react-hooks'
import { AddRecipe } from './components/AddRecipe'
import { Auth } from './components/Auth'
import { RecipeDetail } from './components/RecipeDetail'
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

  if (loading) return <div className="center">Loading…</div>

  if (!supabaseConfigured) {
    return (
      <div className="center">
        <div className="notice">
          Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to a{' '}
          <code>.env</code> file, then restart the dev server.
        </div>
      </div>
    )
  }

  if (recovery) return <Auth initialMode="reset" onRecoveryDone={() => setRecovery(false)} />
  if (!session) return <Auth />

  return <RecipeApp userId={session.user.id} />
}

function RecipeApp({ userId }: { userId: string }) {
  const recipes =
    useLiveQuery(() => db.recipes.orderBy('created_at').reverse().toArray(), []) ?? []
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [filter, setFilter] = useState<'all' | 'favorites'>('all')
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
    .filter((recipe) => (filter === 'favorites' ? recipe.is_favorite : true))
    .filter((recipe) => {
      if (!normalizedQuery) return true
      const haystack = [recipe.title, recipe.description, ...recipe.ingredients]
        .join(' ')
        .toLowerCase()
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
        <div>
          <h1>Recipe Book</h1>
          <p className="sync">{syncing ? 'Syncing…' : `${recipes.length} saved`}</p>
        </div>
        <button className="icon-button" onClick={signOut} aria-label="Sign out" title="Sign out">
          ⇥
        </button>
      </header>

      {error && (
        <div className="banner error" onClick={() => setError('')}>
          {error} <span>✕</span>
        </div>
      )}

      <div className="filters">
        <button
          className={filter === 'all' ? 'chip active' : 'chip'}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          className={filter === 'favorites' ? 'chip active' : 'chip'}
          onClick={() => setFilter('favorites')}
        >
          ★ Favorites
        </button>
      </div>

      <div className="search">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search recipes…"
          aria-label="Search recipes"
        />
      </div>

      <main className="list">
        {visible.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🍳</div>
            <h2>
              {normalizedQuery
                ? 'No matching recipes'
                : filter === 'favorites'
                  ? 'No favorites yet'
                  : 'No recipes yet'}
            </h2>
            <p>
              {normalizedQuery
                ? 'Try a different search.'
                : 'Paste a recipe link and keep only the parts you need.'}
            </p>
          </div>
        ) : (
          visible.map((recipe) => (
            <button className="card" key={recipe.id} onClick={() => setSelectedId(recipe.id)}>
              {recipe.image_url ? (
                <img className="card-image" src={recipe.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
              ) : (
                <div className="card-image placeholder">🍽️</div>
              )}
              <div className="card-body">
                <div className="card-title">{recipe.title}</div>
                <div className="card-meta">
                  {recipe.ingredients.length} ingredients · {recipe.servings} servings
                </div>
              </div>
              <span className="star">{recipe.is_favorite ? '★' : '☆'}</span>
            </button>
          ))
        )}
      </main>

      <button className="add-button" onClick={() => setShowAdd(true)}>
        ＋ Add recipe
      </button>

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
