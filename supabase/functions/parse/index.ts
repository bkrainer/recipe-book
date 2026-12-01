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

    const payload = (await req.json().catch(() => ({}))) as { url?: string }
    const target = normalizeUrl(payload.url ?? '')
    if (!target) return json({ error: 'Enter a valid recipe URL.' }, 400)

    const html = await fetchHtml(target)
    const recipe = parseJsonLd(html, target) ?? (await llmFallback(html, target))

    if (!recipe) {
      return json(
        { error: 'No Recipe data found on that page. Try a different recipe site.' },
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
    if (/^https?:\/\//i.test(trimmed)) return new URL(trimmed)
    return new URL(`https://${trimmed}`)
  } catch {
    return null
  }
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

function parseJsonLd(html: string, pageUrl: URL): ParsedRecipe | null {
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
    if (recipe) return normalize(recipe, pageUrl)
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
  if (Array.isArray(type)) return type.some((item) => typeof item === 'string' && item.toLowerCase() === 'recipe')
  return false
}

function normalize(value: Record<string, unknown>, pageUrl: URL): ParsedRecipe {
  return {
    title: str(value.name) ?? 'Untitled recipe',
    description: str(value.description) ?? '',
    source_url: str(value.url) ?? pageUrl.toString(),
    image_url: imageUrl(value.image) ?? '',
    ingredients: strings(value.recipeIngredient),
    steps: instructions(value.recipeInstructions),
    servings: servings(value.recipeYield),
    prep_minutes: minutes(value.prepTime),
    cook_minutes: minutes(value.cookTime),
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

// ---------------------------------------------------------------------------
// Tier 2: optional LLM fallback for sites without structured data.
// Set LLM_API_KEY (and optionally LLM_MODEL) as Edge Function secrets.
// ---------------------------------------------------------------------------

async function llmFallback(html: string, pageUrl: URL): Promise<ParsedRecipe | null> {
  const apiKey = Deno.env.get('LLM_API_KEY')
  if (!apiKey) return null

  const text = clean(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  ).slice(0, 60_000)

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: Deno.env.get('LLM_MODEL') ?? 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Extract recipe data from page text. Ignore navigation, ads, and stories. Return only JSON with keys: title, description, source_url, image_url, ingredients (string array), steps (string array), servings (number), prep_minutes (number), cook_minutes (number).',
        },
        { role: 'user', content: `Page URL: ${pageUrl}\n\n${text}` },
      ],
    }),
  })

  if (!response.ok) throw new Error(`LLM request failed (${response.status}).`)

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = data.choices?.[0]?.message?.content
  if (!content) return null

  const parsed = JSON.parse(content) as Record<string, unknown>
  return normalize({ ...parsed, url: pageUrl.toString() }, pageUrl)
}
