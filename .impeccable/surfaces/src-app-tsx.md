---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface: Recipe index, recipe detail, and add sheet

## Scope

The authenticated app: recipe index (header, search, list, empty and search-empty states), recipe detail (hero, meta, ingredients, steps, actions), add/edit sheet (Link / Paste / Manual plus preview), the auth entry screen, and loading / unconfigured / error states. Existing Supabase auth, Dexie cache, parser calls, and recipe data behavior stay intact.

## Visitor mode

Operate.

## Audience and job

The owner, on an iPhone in the kitchen, one-handed. They need to find a saved recipe, confirm quantities, and read the next step without fighting the interface.

## Constraints

iPhone-first at 320–720px and up through desktop. Offline-capable. Preserve every existing capability and the plain product voice. Hotlinked photos may fail and must degrade to a drawn fallback. Touch targets at least 44px, text contrast at least 4.5:1, visible keyboard focus, and `prefers-reduced-motion` respected.

## Direction contract

THESIS: A working recipe notebook page, not a card feed: ruled writing lines, a red margin, and the owner's own hand in the recipe titles do the character work; everything else stays quiet and fast.

OWN-WORLD: Oat paper (#F7F2E6) on a deeper desk ground (#E7DFCE); cool blue-grey rules; near-black brown ink; one oxblood accent (#9A3A2E). Literata carries the tool; Kalam carries titles and hand annotations. Flat square photo thumbnails, hairline rules instead of card borders, soft paper shadows, no rounded pills.

STORY: The owner opens to a page of saved recipes, recognizes the one they want by its handwritten name and photo, opens it, and checks off ingredients as they cook.

FIRST VIEWPORT: Phone: a single paper sheet with a narrow red margin. "Recipe Book" in hand lettering at top left, a small-cap sync line under it, then a search line, then ruled recipe rows — 60px thumbnail, hand-lettered title, small serif meta — running to the fold. A full-width oxblood "Add recipe" bar sits fixed within thumb reach at the bottom.

FORM: pinned world, no roll — seed: none (pinned) — "handwritten, lined-paper vibe (like a recipe notebook that nana would have had back in the day)", "a whisper of it", "Just me, on my phone".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Unresolved decisions

None blocking. Recipe photography stays hotlinked and optional; the drawn fallback ships with the app.
