import Dexie, { type Table } from 'dexie'
import type { Recipe } from './types'

class RecipeBookDB extends Dexie {
  recipes!: Table<Recipe, string>

  constructor() {
    super('recipe-book')
    this.version(1).stores({
      recipes: 'id, is_favorite, created_at, updated_at',
    })
  }
}

export const db = new RecipeBookDB()

export async function cacheRecipes(rows: Recipe[]) {
  await db.transaction('rw', db.recipes, async () => {
    await db.recipes.clear()
    if (rows.length > 0) await db.recipes.bulkPut(rows)
  })
}

export async function cacheRecipe(row: Recipe) {
  await db.recipes.put(row)
}
