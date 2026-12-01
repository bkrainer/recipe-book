import { supabase } from './supabase'
import type { ParsedRecipe } from './types'

export async function parseRecipe(url: string): Promise<ParsedRecipe> {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) throw new Error('Sign in before adding a recipe.')

  const base = import.meta.env.VITE_SUPABASE_URL.replace(/\/$/, '')
  const response = await fetch(`${base}/functions/v1/parse`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ url }),
  })

  const body = (await response.json().catch(() => ({}))) as ParsedRecipe & {
    error?: string
  }

  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`)
  return body
}
