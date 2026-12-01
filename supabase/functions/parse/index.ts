import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface ParsedRecipe {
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

interface ParsePayload {
  url?: string
  text?: string
  sourceUrl?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Missing authorization.' }, 401)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    )

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) return json({ error: 'Unauthorized.' }, 401)

    const payload = (await req.json().catch(() => ({}))) as ParsePayload
    const text = payload.text?.trim()

    if (text) {
      const sourceUrl = payload.sourceUrl?.trim() ?? ''
      const recipe = looksLikeHtml(text)
        ? parseJsonLd(text, sourceUrl) ?? (await llmExtract(htmlToText(text), sourceUrl))
        : await llmExtract(text, sourceUrl)

      if (!recipe) return json({ error: 'Could not parse that text into a recipe.' }, 422)
      return json(recipe)
    }

    const target = normalizeUrl(payload.url ?? '')
    if (!target) return json({ error: 'Enter a valid recipe URL.' }, 400)

    const html = await fetchHtml(target)
    const recipe =
      parseJsonLd(html, target.toString()) ?? (await llmExtract(htmlToText(html), target.toString()))

    if (!recipe) {
      return json(
        {
          error:
            'No recipe data found on that page. If the site blocks fetching, paste the recipe text instead.',
        },
        422,
      )
    }

    return json(recipe)
  } catch (error) {
    return json(
      { error: error instanceof Error ? error.message : 'Something went wrong.' },
      500,
    )
  }
})

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function normalizeUrl(input: string): URL | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
  } catch {
    return null
  }
}

function resolveUrl(value: string, base: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    return new URL(trimmed).toString()
  } catch {
    if (!base) return null
    try {
      return new URL(trimmed, base).toString()
    } catch {
      return null
    }
  }
}

function looksLikeHtml(text: string): boolean {
  return /<(?:!doctype|html|head|body|script|main|article|div)\b/i.test(text)
}

async function fetchHtml(url: URL): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      Accept: 'text/html,application/xhtml+xml',
    },
    redirect: 'follow',
  })

  if (!response.ok) throw new Error(`That site returned HTTP ${response.status}.`)

  const buffer = await response.arrayBuffer()
  if (buffer.byteLength > 2_000_000) throw new Error('That page is too large to parse.')
  return new TextDecoder().decode(buffer)
}

// ---------------------------------------------------------------------------
// Tier 1: schema.org Recipe JSON-LD. Deterministic, free, covers most sites.
// ---------------------------------------------------------------------------

function parseJsonLd(html: string, sourceUrl: string): ParsedRecipe | null {
  const scriptPattern =
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi

  let match: RegExpExecArray | null
  while ((match = scriptPattern.exec(html))) {
    let parsed: unknown
    try {
      parsed = JSON.parse(match[1].trim())
    } catch {
      continue
    }
    const recipe = findRecipe(parsed)
    if (recipe) return normalize(recipe, sourceUrl)
  }
  return null
}

function findRecipe(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipe(item)
      if (found) return found
    }
    return null
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (isRecipe(record)) return record
    for (const nested of Object.values(record)) {
      const found = findRecipe(nested)
      if (found) return found
    }
  }
  return null
}

function isRecipe(record: Record<string, unknown>): boolean {
  const type = record['@type']
  if (typeof type === 'string') return type.toLowerCase() === 'recipe'
  if (Array.isArray(type)) {
    return type.some((item) => typeof item === 'string' && item.toLowerCase() === 'recipe')
  }
  return false
}

function normalize(value: Record<string, unknown>, fallbackSource: string): ParsedRecipe {
  const source = resolveUrl(str(value.url) ?? str(value.source_url) ?? '', fallbackSource) ?? fallbackSource
  return {
    title: str(value.name) ?? 'Untitled recipe',
    description: str(value.description) ?? '',
    source_url: source,
    image_url: resolveUrl(imageUrl(value.image) ?? str(value.image_url) ?? '', source) ?? '',
    ingredients: strings(value.recipeIngredient ?? value.ingredients),
    steps: instructions(value.recipeInstructions ?? value.steps),
    servings: servings(value.recipeYield ?? value.servings),
    prep_minutes: minutes(value.prepTime ?? value.prep_minutes),
    cook_minutes: minutes(value.cookTime ?? value.cook_minutes),
  }
}

function str(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}

function imageUrl(value: unknown): string | null {
  const direct = str(value)
  if (direct) return direct
  if (Array.isArray(value)) return imageUrl(value[0])
  if (value && typeof value === 'object') return str((value as Record<string, unknown>).url)
  return null
}

function strings(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : value != null ? [value] : []
  return raw.map((item) => clean(str(item) ?? '')).filter(Boolean)
}

function instructions(value: unknown): string[] {
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map(clean)
      .filter(Boolean)
  }
  if (!Array.isArray(value)) return []

  return value
    .map((item) => {
      if (typeof item === 'string') return clean(item)
      if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>
        return clean(str(record.text) ?? str(record.name) ?? '')
      }
      return ''
    })
    .filter(Boolean)
}

function servings(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(1, Math.floor(value))
  const text = str(value) ?? ''
  const match = text.match(/\d+/)
  return match ? Math.max(1, Number(match[0])) : 1
}

function minutes(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value))
  const text = str(value)?.toUpperCase() ?? ''
  const hours = text.match(/(\d+)\s*H/)
  const mins = text.match(/(\d+)\s*M/)
  const total = (hours ? Number(hours[1]) * 60 : 0) + (mins ? Number(mins[1]) : 0)
  if (total > 0) return total
  const fallback = text.match(/\d+/)
  return fallback ? Number(fallback[0]) : 0
}

function clean(text: string): string {
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .slice(0, 60_000)
}

// ---------------------------------------------------------------------------
// Tier 2: LLM fallback for pasted text or pages without structured data.
// Set LLM_API_KEY as an Edge Function secret. Optionally set LLM_API_URL and
// LLM_MODEL to use an OpenAI-compatible provider such as Gemini.
// ---------------------------------------------------------------------------

async function llmExtract(text: string, sourceUrl: string): Promise<ParsedRecipe | null> {
  const apiKey = Deno.env.get('LLM_API_KEY')
  if (!apiKey) return null

  const apiUrl = Deno.env.get('LLM_API_URL') ?? 'https://api.openai.com/v1/chat/completions'
  const model = Deno.env.get('LLM_MODEL') ?? 'gpt-4o-mini'

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Extract recipe data from the provided text. Ignore navigation, ads, and stories. Return only JSON with keys: title, description, source_url, image_url, ingredients (string array), steps (string array), servings (number), prep_minutes (number), cook_minutes (number). Use empty string/array/0 when unknown.',
        },
        { role: 'user', content: `Source URL: ${sourceUrl || 'unknown'}\n\n${text.slice(0, 60_000)}` },
      ],
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`LLM request failed (${response.status}): ${detail.slice(0, 300)}`)
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = data.choices?.[0]?.message?.content
  if (!content) return null

  const parsed = JSON.parse(content) as Record<string, unknown>
  return normalize(parsed, sourceUrl)
}
