import { supabase } from './supabase'
import type { ParsedRecipe } from './types'

export async function parseRecipe(url: string): Promise<ParsedRecipe> {
  return callParse({ url }, 'Could not read that page.')
}

export async function parseText(text: string, sourceUrl = ''): Promise<ParsedRecipe> {
  return callParse({ text: text.slice(0, 100_000), sourceUrl }, 'Could not read that text.')
}

export async function parsePdf(file: File, sourceUrl = ''): Promise<ParsedRecipe> {
  if (file.size > 10 * 1024 * 1024) throw new Error('That PDF is too large. Use one under 10 MB.')
  return parseText(await extractPdfText(file), sourceUrl)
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

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default

  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
  }

  return pages.join('\n\n')
}
