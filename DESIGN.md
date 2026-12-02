---
name: Recipe Book
description: A private, ad-free recipe notebook that reads like a well-used paper page.
colors:
  paper: "#f7f2e6"
  paper-raised: "#fbf7ee"
  paper-shade: "#efe7d6"
  desk: "#e6ddcb"
  ink: "#27211a"
  ink-soft: "#5a5245"
  ink-faint: "#6f6655"
  rule: "#cbd3d1"
  rule-strong: "#a9b6b4"
  paper-edge: "#d8cdb8"
  oxblood: "#9a3a2e"
  oxblood-deep: "#7d2b22"
  oxblood-wash: "#f1ded7"
  brass: "#a97822"
  danger: "#962d25"
  danger-wash: "#f8e8e3"
typography:
  display:
    fontFamily: "Kalam, Segoe Print, Bradley Hand, cursive"
    fontSize: "2.2rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "0.005em"
  title:
    fontFamily: "Kalam, Segoe Print, Bradley Hand, cursive"
    fontSize: "1.35rem"
    fontWeight: 400
    lineHeight: 1.12
  body:
    fontFamily: "Literata, Iowan Old Style, Palatino Linotype, Georgia, serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Literata, Iowan Old Style, Palatino Linotype, Georgia, serif"
    fontSize: "0.72rem"
    fontWeight: 600
    letterSpacing: "0.13em"
  # supporting steps used by compact UI components
  fine:
    fontSize: "0.76rem"
  meta-sm:
    fontSize: "0.78rem"
  meta:
    fontSize: "0.82rem"
  action:
    fontSize: "0.85rem"
  action-sm:
    fontSize: "0.86rem"
  notice:
    fontSize: "0.9rem"
  button:
    fontSize: "0.95rem"
  lede:
    fontSize: "0.96rem"
  value:
    fontSize: "1.05rem"
  title-sm:
    fontSize: "1.24rem"
  title-lg:
    fontSize: "1.45rem"
  heading-sm:
    fontSize: "1.5rem"
  heading-xs:
    fontSize: "1.7rem"
  heading:
    fontSize: "1.8rem"
  heading-lg:
    fontSize: "1.9rem"
  display-sm:
    fontSize: "2rem"
  display-lg:
    fontSize: "2.6rem"
  display-xl:
    fontSize: "2.8rem"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.85em"
rounded:
  sm: "2px"
  md: "3px"
  lg: "4px"
  sheet: "10px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.oxblood}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.oxblood-deep}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.lg}"
  button-secondary:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "48px"
  button-add:
    backgroundColor: "{colors.oxblood}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.lg}"
    height: "54px"
    width: "100%"
  text-action:
    textColor: "{colors.ink-soft}"
    height: "44px"
    padding: "0 8px"
  input:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    height: "44px"
    padding: "11px 2px"
  recipe-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    height: "78px"
    padding: "12px 0"
  check-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    height: "46px"
    padding: "10px 0"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "18px 22px 26px 38px"
---

# Design System: Recipe Book

## Overview

**Creative North Star: "The Working Recipe Notebook"**

This is the notebook the owner actually cooks from: a single oat-paper sheet on a darker desk, a red margin rule down the left, and the owner's own hand naming each recipe. It is a tool first. The paper, rules, and handwriting carry all the warmth, so the controls can stay quiet, flat, and fast under a thumb.

The world is deliberately restrained: a whisper of the notebook, never a scrapbook. There is no torn paper, no tape, no skeuomorphic binding, no decorative food doodles. What survives from Nana's notebook is the useful grammar — ruled lines, a margin, a handwritten name, an ingredient checked off with a stroke — applied to a modern, offline-capable app.

**Key Characteristics:**

- Oat paper sheet on a deeper desk ground, with a fine grain and a single oxblood margin line.
- Two typefaces only: Literata for the tool, Kalam for names and hand annotations.
- Hairline rules organize everything; cards and pill shapes are absent.
- One accent, oxblood, rationed to actions, step numbers, and checked ingredients.
- Kitchen-first ergonomics: 44px targets, strong contrast, thumb-reach action bar.

## Colors

A warm paper palette cooled by blue-grey rules, with a single oxblood voice and a brass note for favorites.

### Primary

- **Oxblood** (#9a3a2e): The only accent. Primary buttons, the add bar, step numerals, active mode tabs, checked ingredient states, and the margin line (at 30% strength). It is a writing-ink red, not a warning red.
- **Oxblood Deep** (#7d2b22): Hover and pressed state for primary actions, and the border on the primary button.

### Secondary

- **Brass** (#a97822): Favorites only. The star icon is the one place gold is allowed; it never becomes a button background or a heading color.

### Neutral

- **Paper** (#f7f2e6): The app sheet, detail page, and sheet background.
- **Paper Raised** (#fbf7ee): Inputs at rest, secondary buttons, photo mats, and preview panels — a half-step lighter than the page.
- **Paper Shade** (#efe7d6): Pressed rows, thumbnail fallbacks, and hover washes.
- **Desk** (#e6ddcb): The ground the paper sits on, visible at desktop edges and behind the auth sheet.
- **Ink** (#27211a): Body text, titles, and primary labels — a near-black warm brown, never pure black.
- **Ink Soft** (#5a5245): Meta lines, labels, secondary actions, and captions.
- **Ink Faint** (#6f6655): Placeholders and completed/checked text. Still passes 4.5:1 on paper.
- **Rule** (#cbd3d1): Default hairline between rows and sections — a cool blue-grey that keeps the paper from going sepia.
- **Rule Strong** (#a9b6b4): Input underlines and the search baseline.
- **Paper Edge** (#d8cdb8): Photo borders, sheet top edge, and preview outlines.
- **Danger** (#962d25): Destructive actions and error text, distinguished from oxblood by context and its wash.
- **Danger Wash** (#f8e8e3): Error banners and the delete confirmation only.

### Named Rules

**The One Voice Rule.** Oxblood covers at most a tenth of any screen. Its rarity is what makes the margin, the add bar, and a checked ingredient read as the same hand.

**The Cool Rule Rule.** Dividers are blue-grey, not brown. This is what keeps a warm paper world from collapsing into kitsch.

## Typography

**Display Font:** Kalam (with Segoe Print, Bradley Hand, cursive)
**Body Font:** Literata (with Iowan Old Style, Palatino Linotype, Georgia, serif)

**Character:** A humanist reading serif does the work; a felt-tip handwriting face signs it. Literata keeps long ingredient and step text calm and legible at arm's length. Kalam appears only where a person would have written by hand — the app name, recipe names, section headings, and step numbers.

### Hierarchy

- **Display** (Kalam 700, 2.2rem mobile / 2.6rem desktop, 1.02): The app name in the top bar and the auth headline. One per screen.
- **Headline** (Kalam 700, 1.8–2rem, 1.04–1.1): Recipe detail title, section headings ("Ingredients", "Steps"), and empty-state headings.
- **Title** (Kalam 400, 1.35rem, 1.12): Recipe names in the index. Regular weight, because a list of names should read as handwriting, not shouting.
- **Body** (Literata 400, 1rem, 1.55): Ingredient text, step text, and all prose. Detail body runs at 1.02rem for kitchen distance.
- **Label** (Literata 600, 0.72rem, 0.13em tracking, uppercase): Field labels, sync counts, section counts, and photo captions. Labels are the only uppercase type.

### Named Rules

**The Handwriting Signs, It Doesn't Speak Rule.** Kalam is for names, headings, numerals, and small annotations. Never set body copy, buttons, inputs, or metadata in it.

**The Reading Serif Rule.** Anything the owner reads while cooking — ingredients, steps, meta — is Literata at 1rem or larger, with generous line height.

## Layout

The app is a single column that behaves like one sheet of paper. It fills the phone edge to edge, capped at 780px on desktop, where it floats centered on the desk with a soft shadow and a 1px edge. Page padding is asymmetric on purpose: 44px left (clearing the red margin at 23px) and 18px right; on desktop the margin moves to 44px and padding to 72px/44px; below 380px it tightens to 38px/14px with a 19px margin.

Vertical rhythm is 8px inside tight groups, 16px between related controls, 24–32px between sections. The index is a ruled list: each row is 78px minimum, separated by a 1px rule, with a 64px square thumbnail (70px desktop, 56px narrow). A fixed bottom dock holds a full-width, max-420px oxblood "Add recipe" bar with a paper fade above it. Detail pages are fixed full-screen scroll surfaces with a sticky 44px back bar. The add/edit sheet is a bottom sheet up to 92dvh, with 10px top corners; on desktop it caps at 780px and 88dvh.

## Elevation & Depth

Depth is paper, not glass. The system is flat at rest: rows and sections sit directly on the page, separated by hairlines. Shadows are reserved for objects that are physically a sheet or a photograph — the desktop app sheet, the auth card, the bottom sheet, photo mats, and thumbnails. There are no hover-lift cards, no glowing halos, and no zero-offset colored rings. Active and focus states change color or rule weight, not elevation.

### Shadow Vocabulary

- **Desk sheet** (`0 0 0 1px rgba(90,73,48,0.06), 0 30px 80px rgba(56,42,24,0.12)`): The paper app on desktop, and the auth card at a slightly tighter spread.
- **Sheet lift** (`0 -18px 60px rgba(40,30,18,0.22)`): The bottom add/edit sheet above the backdrop.
- **Photo mat** (`0 10px 26px rgba(70,52,30,0.12)`): The detail photo frame.
- **Thumbnail** (`0 2px 5px rgba(70,55,35,0.1)`): Small image tiles in the index.

### Named Rules

**The Paper-Not-Glass Rule.** A shadow means "this is a separate sheet or a photo." If it is page content, it has no shadow.

## Shapes

Square is the default and the point. Thumbnails and checkboxes are 2px; banners and previews are 3px; buttons are 4px; the bottom sheet is the one soft form at 10px top corners. There are no pill buttons, no circular controls except the 44px search clear and banner dismiss, and no card containers around list items. Icons are 1.6–1.8px stroke line drawings with round caps, never filled emoji or glyph substitutes.

## Components

### Buttons

- **Shape:** 4px radius, 48px minimum height, 20px horizontal padding, 600 weight in Literata.
- **Primary:** Oxblood fill, paper-raised text, oxblood-deep border, a low warm shadow, and a 1px inner top highlight. Hover darkens to oxblood-deep; pressed moves down 1px.
- **Secondary:** Paper-raised fill, rule-strong border, ink text.
- **Text actions:** 44px tall, no box, ink-soft, underline only where the action leaves the app (source links) or in the quiet header control. Destructive text actions use danger.
- **Add bar:** A primary button widened to the dock (max 420px, 54px tall) and fixed within thumb reach.

### Inputs / Fields

- **Style:** No boxes. A single 1px rule-strong underline on paper, 44px minimum height, transparent background, 1rem Literata. Labels sit above in uppercase 0.72rem ink-soft.
- **Focus:** The underline turns oxblood with a 1px oxblood echo; no glow, no outline on the input itself.
- **Textareas:** Ruled writing lines every 28px via a repeating linear-gradient, turning oxblood while focused. Long fields use `background-attachment: local` so the lines scroll with the text.
- **Error:** A danger-wash banner or inline message with a danger border; inputs themselves keep the same form and rely on copy plus the banner.

### Navigation

Top bar: the app name in Kalam at left, a small-caps sync/count line under it, and a quiet underlined "Sign out" at right. Row navigation is the row itself; each row ends with a chevron. Detail uses a sticky back link at 44px. The add/edit sheet uses three uppercase text tabs (Link / Paste / Manual) with an oxblood underline on the active one. There is no bottom tab bar.

### Recipe Row

A ruled list item, not a card: 64px square photo (or a drawn pot fallback), Kalam name at 1.35rem, a Literata meta line ("11 ingredients · serves 8"), a brass star when favorited, and a chevron. Hover washes the row with paper-shade; pressed uses full paper-shade. No border radius, no shadow on the row itself.

### Ingredient Check-Off (signature)

A 22px square box with a 1.5px rule-strong border on paper-raised. Checking it fills the box with a 7% oxblood wash, turns the border and check oxblood, fades the text to ink-faint, and draws a hand-tilted 1.5px oxblood strike from left to right over 0.2s. The whole row is the target (minimum 46px). This is the one authored motion in the cooking surface and the clearest expression of the notebook metaphor.

### Sheet

Bottom sheet on paper with grain, a 10px top edge, and a 20px margin line. Header uses a Kalam heading and a 44px close button. Mode tabs sit on a 1px rule. Fields are underlined; ingredient and step textareas are ruled. The submit button is full width and primary.

## Do's and Don'ts

### Do:

- **Do** keep the sheet flat and let hairlines and whitespace do the separating.
- **Do** use Kalam for every recipe name, section heading, and step number, and Literata for everything read as prose.
- **Do** keep every tap target at 44px or taller and every body/placeholder color at 4.5:1 or better on paper.
- **Do** ration oxblood to the primary action, the margin, active tabs, step numbers, and checked ingredients.
- **Do** preserve the paper grain and the red margin on every full-page surface, including auth and the bottom sheet.
- **Do** degrade a failed photo to the drawn pot fallback instead of an empty box or a broken image.

### Don't:

- **Don't** add torn edges, tape, spiral binding, stickers, food doodles, or other scrapbook literalism.
- **Don't** put content in rounded cards or pill buttons; the ruled list and square thumbnail are the identity.
- **Don't** set body copy, controls, or metadata in Kalam.
- **Don't** introduce a second accent color; brass is for the favorite star only.
- **Don't** use elevation on ordinary content or animate anything beyond the check-off strike, sheet entry, and page fade.
- **Don't** gray secondary text on oxblood; tint it from the paper foreground instead (paper-raised at 6.6:1 on oxblood).
