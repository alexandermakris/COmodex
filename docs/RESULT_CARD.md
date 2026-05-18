# Shareable result card — design spec

One template, used by every mode. The image a member screenshots and posts
to Discord, Instagram, or LinkedIn at the end of a session.

This is the single highest-leverage marketing surface in the product. Every
share is free acquisition. Design it well.

---

## What it has to do

1. **Look great unmuted.** Members will post it without commentary; the
   card needs to communicate without context.
2. **Make the recipient curious.** Anyone seeing it on Discord should want
   to know what COmodex is.
3. **Work across all 4 modes.** Same template, different content. No mode
   needs its own card design.
4. **Render fast.** Generated client-side, exported as PNG, shareable in
   under 1 second.

---

## Layout (1:1 square, 1080×1080)

```
┌──────────────────────────────────────────┐
│                                          │
│  COMODEX · [MODE BADGE]         [season] │   ← 80px top band
│                                          │
├──────────────────────────────────────────┤
│                                          │
│            [headline number]             │   ← The hero — biggest type
│         e.g. $128,420 · +156.8%          │     mode-coloured accent
│                                          │
│         [headline label]                 │   ← Small caps under hero
│         FINAL EQUITY · OPEC WEEK         │
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  [avatar]  Aiden Walsh                   │
│            Energy Crisis League · Rank 3 │   ← Player block, left aligned
│                                          │
├──────────────────────────────────────────┤
│                                          │
│  ┌─stat──┐  ┌─stat──┐  ┌─stat──┐        │
│  │ +$78k │  │  47   │  │  2.4x │        │   ← 3 stat tiles, equal width
│  │  pnl  │  │trades │  │ best  │        │     small caps labels
│  └───────┘  └───────┘  └───────┘        │
│                                          │
├──────────────────────────────────────────┤
│  comodex.app · Built by Exeter CTS       │   ← 60px bottom band
└──────────────────────────────────────────┘
```

---

## Per-mode content

| Mode         | Hero number       | Headline label              | 3 stats                          |
|--------------|-------------------|-----------------------------|----------------------------------|
| Career       | Final equity      | RETIRED · 14 YEARS          | P&L · Cities · Best trade        |
| Tycoon       | Final AUM         | YEAR-END · FIRM NAME        | YoY growth · Hires · Prestige    |
| Leagues      | Final equity      | LEAGUE NAME · SEASON END    | P&L · Rank · Trades              |
| Competitions | Final equity      | COMP NAME · FORMAT          | P&L · Rank · Best day            |

---

## Per-mode accent colour

| Mode         | Primary accent       | Why                                   |
|--------------|----------------------|---------------------------------------|
| Career       | The current gold     | The depth mode. Stays house-canonical |
| Tycoon       | Deep emerald         | Firm money. Wealth and patience       |
| Leagues      | Royal blue           | Social. Trophy energy                 |
| Competitions | Bright crimson       | Live, urgent, weekly                  |

For league themes (Energy Crisis, Inflation Era, etc.) — override the
accent further with the theme accent specified in
`COmodex-leagues-themes/CONTENT_THEMES.md`. Each league theme has its own
colour identity.

---

## Typography

- **Hero number:** Playfair Display, 96-120px, italic, accent colour
- **Headline label:** Inter, 11px, all caps, letter-spacing 0.3em, muted
- **Player name:** Playfair Display, 24px, white
- **Player subtitle:** Inter, 13px, muted grey
- **Stat numbers:** JetBrains Mono, 28px, white
- **Stat labels:** Inter, 9px, all caps, letter-spacing 0.25em, muted

These match the rest of the app's typography system — read `tailwind.config.js`
for the actual font stack and adjust if anything's renamed.

---

## Image export

- **Format:** PNG with transparent option, JPEG fallback
- **Resolution:** 1080×1080 base. Export at 2x for retina (2160×2160).
- **File size target:** under 400kb
- **Method:** `html-to-image` library or canvas-based render. Avoid
  server-side rendering — generate client-side from a React component.
- **Filename pattern:** `comodex-<mode>-<player-slug>-<YYYY-MM-DD>.png`

---

## Copy guidance

The card has very little text — every word has to earn its place. Voice
guide:

- **Headline label:** factual, slightly understated. "Final equity" not
  "Your incredible profits!"
- **Player subtitle:** specific. "Energy Crisis League · Rank 3 of 18"
  beats "Top finisher".
- **Stat labels:** short, glanceable. "P&L" not "Profit and loss".
- **Footer:** Always `comodex.app · Built by Exeter CTS` — never tagline-y
  marketing copy. The card sells itself.

---

## When to surface the card

- **Career:** at retirement, and at every promotion (smaller variant).
- **Tycoon:** at year-end firm letter time, and after major scandal
  decisions.
- **Leagues:** at season end. Weekly Friday digests get their own
  variant (still using this template).
- **Competitions:** at competition end.

A "save card" button on the final screen of any of these should:
1. Show the card preview
2. Offer "Download" and "Copy image" buttons
3. Not block the user — they should be able to close it and move on

---

## Don't

- Don't add a QR code. Members won't scan it from a Discord screenshot.
- Don't add social handles or hashtags. Looks like marketing.
- Don't crowd the card. White space is the design.
- Don't put the COmodex logo as the hero. The number is the hero.
- Don't auto-share to social platforms — that's creepy. Just download.

---

## Build sequencing

1. Build the React component for the card first, hardcoded sample data.
2. Add the per-mode prop interface.
3. Wire it into one mode (recommend Competitions, since the skeleton is
   fresh and there's no existing "result" screen to refactor).
4. Roll out to the other 3 modes.
5. Add the html-to-image PNG export only after the rendered preview
   already looks great.

---

*Design spec draft 1, 2026-05-14. Iterate freely.*
