import { supabase } from './supabase'
import type { ParsedRecipe } from './types'

export async function parseRecipe(url: string): Promise<ParsedRecipe> {
  return callParse({ url }, 'Could not read that page.')
}

export async function parseText(text: string, sourceUrl = ''): Promise<ParsedRecipe> {
  return callParse({ text: text.slice(0, 100_000), sourceUrl }, 'Could not read that text.')
}

async function callParse(
  body: { url?: string; text?: string; sourceUrl?: string },
  fallbackError: string,
): Promise<ParsedRecipe> {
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
    body: JSON.stringify(body),
  })

  const payload = (await response.json().catch(() => ({}))) as ParsedRecipe & {
    error?: string
  }

  if (!response.ok) throw new Error(payload.error || fallbackError)
  return payload
}
