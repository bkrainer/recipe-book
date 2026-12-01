# Recipe Book

A personal recipe clipper: paste a URL, keep the parts you actually need, and skip the
ads and the author's life story.

Install it on an iPhone from Safari as a PWA — no App Store, no Apple Developer Program,
and nothing that expires after seven days.

## Stack

- **Vite + React + TypeScript** for the PWA
- **Supabase** for magic-link auth, Postgres storage, Row Level Security, and the parser API
- **IndexedDB (Dexie)** as an offline cache — Supabase is the source of truth
- **Cloudflare Pages** for free static hosting

## Local development

```bash
npm install
cp .env.example .env
# put your Supabase project URL and anon key in .env
npm run dev
```

Then open <http://localhost:5173>. `npm run build` type-checks and outputs `dist/`.

## Supabase setup

1. Create a project at <https://supabase.com>.
2. Run `supabase/migrations/0001_recipes.sql` in the SQL editor. It creates the
   `recipes` table and RLS policies so users can only see and change their own rows.
3. Enable email auth, and add these redirect URLs under **Authentication → URL Configuration**:
   - `http://localhost:5173/**`
   - your deployed URL, e.g. `https://recipe-book.pages.dev/**`
4. Copy the project URL and anon key into `.env`.
5. Deploy the parser function from the Supabase CLI, or paste
   `supabase/functions/parse/index.ts` into a new Edge Function named `parse` in the dashboard:

   ```bash
   supabase functions deploy parse
   ```

The function requires a valid Supabase JWT, fetches the page server-side (avoiding browser
CORS limits), and extracts `schema.org Recipe` JSON-LD. Optional LLM fallback for sites
without structured data: set the Edge Function secret `LLM_API_KEY` (and optionally
`LLM_MODEL`, default `gpt-4o-mini`). Without that key, unsupported sites return a clear
error instead of a made-up recipe.

## Deploy the frontend

### Cloudflare Pages (recommended)

Create a Cloudflare Pages site from this repo:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Leave the deploy command empty — Pages handles the upload. `wrangler.toml` configures SPA
fallback for static-asset deploys, and `public/sw.js` plus the web manifest make it
installable and available offline.

## Use it on an iPhone

Open the deployed URL in Safari → **Share** → **Add to Home Screen**. Sign in with a magic
link once. Use the same email on another device and you'll see the same recipes and
favorites.

## Adding recipes

The **Add recipe** sheet has three modes:

- **Link** — fetches the page server-side and reads schema.org recipe data. If the page
  has no structured data and `LLM_API_KEY` is set, the Edge Function uses the LLM as a
  fallback.
- **Paste** — paste recipe text from anywhere (including bot-protected sites). If you paste
  HTML source and it contains schema.org recipe data, the parser uses that cheap path first;
  otherwise it falls back to the LLM.
- **Manual** — enter a title, ingredients, steps, and optional metadata directly.

For LLM parsing, set Edge Function secrets:

- `LLM_API_KEY` — required for paste parsing / LLM fallback
- `LLM_API_URL` — optional; defaults to OpenAI chat completions
- `LLM_MODEL` — optional; defaults to `gpt-4o-mini`

Gemini example (OpenAI-compatible endpoint):

```text
LLM_API_KEY=your-gemini-key
LLM_API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
LLM_MODEL=gemini-2.5-flash
```

## Backlog

- PDF upload/import.
- Optional iOS Shortcut to hand a page from Safari to the app.

## Notes

- The Supabase anon key is meant to be public. RLS is what protects your data.
- The free Supabase plan pauses a project after a week of inactivity; using the app keeps it active.
- The original Swift prototype was removed in favor of this PWA.
