# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person — the owner — using their own iPhone, usually one-handed in the kitchen while cooking. They clip recipes from the web, paste recipe text from sites that block scraping, or type a recipe in by hand. They come back to a recipe mid-cook to check quantities and read the next step.

## Product Purpose

A private recipe clipper. Paste a URL, paste text, or enter a recipe manually; keep the title, ingredients, steps, servings, times, source, and photo; then cook from it without ads, autoplay video, or the author's life story. Success is finding a saved recipe and getting the information needed in a glance, even with wet or floury hands and a poor connection.

## Positioning

A personal, ad-free recipe notebook with real import options and no social layer. It is not a recipe network, a meal planner, or a public collection: the value is what the owner chose to keep, structured well enough to cook from.

## Operating Context

- Installed from Safari to the iPhone home screen as a PWA; launches standalone.
- Used in the kitchen, on a phone, at arm's length or propped on a counter.
- Needs to keep working offline; IndexedDB caches recipes, Supabase is the source of truth.
- Sign-in is a personal account (password or magic link). The same account on another device shows the same recipes.
- Import happens away from the stove; cooking happens later, often with the phone unlocked on the recipe detail screen.

## Capabilities and Constraints

- Add a recipe from a URL, pasted text/HTML, or manual entry.
- Server-side parser reads schema.org Recipe JSON-LD; optional LLM fallback for pages without structured data.
- Recipe fields: title, source URL, image URL, ingredients, steps, servings, prep minutes, cook minutes.
- Favorite, edit, delete, and search by title or ingredient.
- Supabase auth, Postgres row-level security, and sync; Dexie offline cache; Cloudflare Pages static hosting.
- No PDF import or iOS Shortcut yet (both are backlog, not shipped).
- The Supabase anon key is public by design; RLS protects data.
- Recipe photos are hotlinked from source sites and may fail; the app must degrade gracefully when they do.

## Brand Commitments

- The product name is "Recipe Book."
- The owner asked for a handwritten, lined-paper vibe like a recipe notebook Nana would have kept, "not literally" — and then chose "a whisper of it": a clean, fast app with notebook cues in type, rules, color, and small details. Warm and tactile, never kitsch or scrapbook-literal.
- The existing voice is plain, dry, and useful ("Your recipes, without the ads and the life story"). Keep it. No hype, no exclamation marks, no invented claims.

## Evidence on Hand

- Working app source in `src/`, Supabase schema and parser function in `supabase/`, setup and deployment docs in `README.md`.
- No real recipe collection, photography, testimonials, or usage metrics are committed to the repository. Do not fabricate them.

## Product Principles

1. The recipe is the artifact; the interface recedes until you need it.
2. Kitchen legibility outranks decoration: large targets, strong contrast, one-handed reach.
3. Private by default, synced invisibly, usable offline.
4. Import from anywhere, but keep only what helps you cook.
5. Warmth lives in craft — the handwriting, rules, and paper — not in novelty controls.

## Accessibility & Inclusion

- Touch targets at least 44px; body and placeholder text at least 4.5:1 contrast.
- Full keyboard operability and visible focus on every control.
- Respect `prefers-reduced-motion`; no motion required to understand state.
- Works at iPhone widths down to 320px and up through desktop.
