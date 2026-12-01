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

    // Pasted text / PDF text. No page fetch is needed.
    if (text) {
      const pageUrl = normalizeUrl(payload.sourceUrl ?? '') ?? new URL('https://recipe.local/')
      const sourceUrl = pageUrl.hostname === 'recipe.local' ? '' : pageUrl.toString()
      const recipe = parseRecipeText(text, sourceUrl) ?? (await llmExtract(text, sourceUrl))
      if (!recipe) {
        return json({ error: 'Could not find ingredients or instructions in that text.' }, 422)
      }
      return json(recipe)
    }

    // URL / HTML.
    const target = normalizeUrl(payload.url ?? '')
    if (!target) return json({ error: 'Enter a valid recipe URL.' }, 400)

    const html = await fetchHtml(target)
    const recipe =
      parseJsonLd(html, target) ?? (await llmExtract(htmlToText(html), target.toString()))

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
  if (Array.isArray(type)) {
    return type.some((item) => typeof item === 'string' && item.toLowerCase() === 'recipe')
  }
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

// ---------------------------------------------------------------------------
// Tier 1b: pasted text / PDF text. Heuristic extraction, no API key needed.
// Handles plain text and Jina Reader markdown.
// ---------------------------------------------------------------------------

function parseRecipeText(rawText: string, sourceUrl: string): ParsedRecipe | null {
  const raw = rawText.replace(/\r\n?/g, '\n')
  const lines = raw.split('\n').map(cleanLine).filter(Boolean)
  if (lines.length === 0) return null

  const titleMeta = lines.find((line) => /^title\s*:/i.test(line))
  const title = titleMeta
    ? stripMarker(titleMeta.replace(/^title\s*:\s*/i, ''))
    : stripMarker(lines.find((line) => !isMetadataLine(line) && !isHeading(line)) ?? lines[0])

  if (!title) return null

  const sourceMeta = lines.find((line) => /^url source\s*:/i.test(line))
  const finalSource = sourceUrl || (sourceMeta ? stripMarker(sourceMeta.replace(/^url source\s*:\s*/i, '')) : '')

  const description =
    stripMarker(lines.find((line) => /^description\s*:/i.test(line))?.replace(/^description\s*:\s*/i, '') ?? '') ||
    stripMarker(lines.find((line) => /^_[^_]+_$/.test(line)) ?? '') ||
    stripMarker(
      lines
        .slice(1, Math.max(1, lines.findIndex(isHeading)))
        .find(
          (line) =>
            !isMetadataLine(line) &&
            !isHeading(line) &&
            !isMarkedLine(line) &&
            line.length >= 20 &&
            line.length <= 300 &&
            /[.!?]$/.test(line),
        ) ?? '',
    )

  const image =
    raw.match(/https?:\/\/[^\s)]+?\.(?:jpe?g|png|webp)(?:\?[^\s)]*)?/i)?.[0] ?? ''

  const foundIngredients = findIngredients(lines)
  const steps = findSteps(lines, foundIngredients.endIndex)

  if (foundIngredients.items.length === 0 && steps.length === 0) return null

  return {
    title,
    description,
    source_url: finalSource,
    image_url: image,
    ingredients: foundIngredients.items,
    steps,
    servings: servingsFromText(raw),
    prep_minutes: minutesFromText(raw, 'prep'),
    cook_minutes: minutesFromText(raw, 'cook'),
  }
}

function findIngredients(lines: string[]): { items: string[]; endIndex: number } {
  const checkboxIndex = lines.findIndex((line) => /^\s*(?:[*•-]\s*)?[▢☐✅]\s+/.test(line))
  if (checkboxIndex >= 0) {
    const run = collectRun(lines, checkboxIndex, (line) =>
      /^\s*(?:[*•-]\s*)?[▢☐✅]\s+/.test(line),
    )
    if (run.items.length > 0) return { items: run.items, endIndex: run.endIndex }
  }

  const headingIndex = findHeading(lines, /^(ingredients?|what you(?:'|’)?ll need|you will need|shopping list)\b/i)
  if (headingIndex >= 0) {
    const section = collectSection(lines, headingIndex + 1, 'ingredients')
    if (section.length > 0) return { items: section, endIndex: headingIndex + section.length }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!/^\s*(?:\d+[.)]|[*•-])\s+/.test(line) || !looksLikeIngredient(line)) continue
    const run = collectRun(
      lines,
      i,
      (candidate) => /^\s*(?:\d+[.)]|[*•-])\s+/.test(candidate) && looksLikeIngredient(candidate),
    )
    if (run.items.length >= 2) return { items: run.items, endIndex: run.endIndex }
  }

  return { items: [], endIndex: -1 }
}

function findSteps(lines: string[], afterIndex: number): string[] {
  for (let i = afterIndex + 1; i < lines.length; i++) {
    const marker = lines[i].match(/^\s*(\d+[.)]|[*•-])\s+/)?.[1]
    if (!marker || stripMarker(lines[i]).length < 20) continue
    const run = collectRun(lines, i, (line) => {
      const nextMarker = line.match(/^\s*(\d+[.)]|[*•-])\s+/)?.[1]
      return nextMarker === marker && stripMarker(line).length >= 20
    })
    if (run.items.length > 0) return run.items
  }

  const headingIndex = findHeading(
    lines,
    /^(instructions?|directions?|method|steps?|how to make|preparation)\b/i,
    Math.max(0, afterIndex),
  )
  if (headingIndex >= 0) return collectSection(lines, headingIndex + 1, 'steps')

  return []
}

function collectRun(
  lines: string[],
  start: number,
  predicate: (line: string) => boolean,
): { items: string[]; endIndex: number } {
  const items: string[] = []
  let blanks = 0
  let endIndex = start

  for (let i = start; i < lines.length; i++) {
    const line = lines[i]
    if (!line) {
      blanks += 1
      if (items.length > 0 && blanks > 1) break
      continue
    }
    blanks = 0
    if (!predicate(line)) {
      if (items.length > 0) break
      continue
    }
    items.push(stripMarker(line))
    endIndex = i
  }

  return { items, endIndex }
}

function collectSection(lines: string[], start: number, kind: 'ingredients' | 'steps'): string[] {
  const items: string[] = []

  for (let i = start; i < lines.length; i++) {
    const line = lines[i]
    if (isHeading(line) && i !== start) break
    if (kind === 'ingredients') {
      if (looksLikeIngredient(line) || isMarkedLine(line)) items.push(stripMarker(line))
    } else if (/^\s*(?:\d+[.)]|[*•-])\s+/.test(line) || line.length >= 12) {
      items.push(stripMarker(line))
    }
  }

  return items
}

function findHeading(lines: string[], pattern: RegExp, start = 0): number {
  return lines.findIndex((line, index) => index >= start && pattern.test(line) && isHeading(line))
}

function isHeading(line: string): boolean {
  if (/^#{1,6}\s/.test(line)) return true
  if (line.length > 60) return false
  return /^(ingredients?|instructions?|directions?|method|steps?|how to make|preparation|notes?|nutrition|serving|why|equipment)\b/i.test(
    line,
  )
}

function isMetadataLine(line: string): boolean {
  return /^(title|url source|published time|markdown content|description)\s*:/i.test(line)
}

function isMarkedLine(line: string): boolean {
  return /^\s*(?:[▢☐✅*•-]|\d+[.)])\s+/.test(line)
}

function looksLikeIngredient(line: string): boolean {
  const value = stripMarker(line)
  return (
    value.length >= 2 &&
    (/\d|\//.test(value) ||
      /\b(cup|tbsp|tsp|ounce|oz|gram|g|kg|ml|l|clove|pinch|salt|pepper|oil|tofu|milk|sugar)\b/i.test(
        value,
      ))
  )
}

function stripMarker(line: string): string {
  return cleanLine(
    line
      .replace(/^#{1,6}\s*/, '')
      .replace(/^\s*(?:[*•-]\s+)?/, '')
      .replace(/^\s*[▢☐✅]\s+/, '')
      .replace(/^\s*\d+[.)]\s+/, '')
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/^_|_$/g, '')
      .replace(/^["']|["']$/g, ''),
  )
}

function servingsFromText(text: string): number {
  const match = text.match(/\b(?:servings?|serves|yield)\s*:?\s*(\d+)/i)
  return match ? Math.max(1, Number(match[1])) : 1
}

function minutesFromText(text: string, kind: 'prep' | 'cook'): number {
  const match = text.match(
    new RegExp(`\\b${kind}(?:\\s+time)?\\s*:?\\s*(\\d+)\\s*(min|mins|minutes|h|hour|hours)`, 'i'),
  )
  if (!match) return 0
  const amount = Number(match[1])
  return /^h/i.test(match[2]) ? amount * 60 : amount
}

// ---------------------------------------------------------------------------
// Shared helpers.
// ---------------------------------------------------------------------------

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

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function cleanLine(text: string): string {
  return decodeEntities(text)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function clean(text: string): string {
  return cleanLine(text)
}

function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .slice(0, 60_000)
}

// ---------------------------------------------------------------------------
// Tier 2: optional LLM fallback for text without useful structure.
// Set LLM_API_KEY (and optionally LLM_MODEL) as Edge Function secrets.
// ---------------------------------------------------------------------------

async function llmExtract(text: string, sourceUrl: string): Promise<ParsedRecipe | null> {
  const apiKey = Deno.env.get('LLM_API_KEY')
  if (!apiKey) return null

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
            'Extract recipe data from text. Ignore navigation, ads, and stories. Return only JSON with keys: title, description, source_url, image_url, ingredients (string array), steps (string array), servings (number), prep_minutes (number), cook_minutes (number).',
        },
        { role: 'user', content: `Page URL: ${sourceUrl || 'unknown'}\n\n${text.slice(0, 60_000)}` },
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
  return normalize({ ...parsed, url: sourceUrl }, new URL('https://recipe.local/'))
}
