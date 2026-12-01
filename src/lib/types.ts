export interface ParsedRecipe {
  title: string
  description: string
  source_url: string
  image_url: string
  ingredients: string[]
  steps: string[]
  servings: number
  prep_minutes: number
  cook_minutes: number
}

export interface Recipe extends ParsedRecipe {
  id: string
  user_id: string
  is_favorite: boolean
  created_at: string
  updated_at: string
}
