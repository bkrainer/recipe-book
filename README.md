# Recipe Book

A personal recipe clipper: paste a URL, keep the parts you actually need, and skip the
ads and the author's life story.

## Plan

- **PWA** hosted on Cloudflare Pages — installable on iPhone from Safari, never expires.
- **Supabase** for magic-link auth, recipe storage, and favorites (Postgres + RLS).
- **Supabase Edge Function** for `/parse`: fetch a recipe page, extract `schema.org`
  JSON-LD, with a deterministic fallback and an optional LLM fallback for sites
  without structured data.
- **Local IndexedDB cache** so the app works offline.

## Repository layout

- `ios/` — the original SwiftUI prototype, kept for reference. Not the active app.
- (PWA source will live at the repository root.)

## Repo notes

Private repository. Commits use `Brian <7905637+bkrainer@users.noreply.github.com>`
so the personal email stays hidden.
