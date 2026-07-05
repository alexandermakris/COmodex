# Decisions Log — completion pass

AMBER-tier calls made autonomously. What / why / alternative considered.

---

## 2026-07-05 — Identity system: monograms replace illustrated avatars (operator-directed)

**What.** New `TraderMonogram` (initials, Playfair serif, deterministic
muted ground, gold ring for self) is now the only identity mark on
MainMenu, CareerHub, DailyRitual, and TraderProfilePage. The illustrated
SVG portrait no longer appears in the app shell.

**Why.** Operator direction: cartoon avatars undermine trust on a
finance platform; Slack/Notion/Linear-style initials read professional.
Also converges with the four surfaces' existing initials fallbacks.

**Open fork (needs operator call).** The character builder's
Appearance/Style stages still exist and render the illustrated portrait
as in-game fiction. Either (a) keep them as the Career-mode "trader
persona" feature with monograms owning all identity UI, or (b) strip the
builder to Identity + Attributes and delete the illustration engine.
Recommendation: (a) — the wardrobe work is shippable game flavour and
costs nothing while monograms own every trust-sensitive surface.

---

## 2026-07-05 — Wardrobe data model: additive `garment` axis, not a rework

**What.** New `style.garment` key (10 garments) with `garmentColour` +
`pattern`; `style.suitColour` kept as a legacy fallback and
`SUIT_COLOURS` kept as an exported alias.

**Why.** Existing saves and 10 call sites (CareerHub, MainMenu, Tycoon
files, TraderProfilePage…) render `style` objects with the old shape.
An additive axis means zero migration and zero risk to saves.

**Alternative considered.** A clean break (`style.v2` object with a
migrator). Rejected: migration cost lands on every localStorage save
and every caller for no player-visible gain.

## 2026-07-05 — Gendered-garment approach: garments are unisex options

**What.** Blouse and dress are garments in the same flat list as suits
and hoodies — no "gender" toggle in the builder.

**Why.** Simplest inclusive model: any face can wear any garment.
Avoids a gender field the game does not otherwise use (pronouns are
already a separate choice in the Body stage).

## 2026-07-05 — Builder: surgical upgrade, not a rewrite

**What.** Kept the existing 4-stage flow and SwatchGrid architecture in
CharacterCreation.jsx; upgraded the Style stage, labels, swatches, and
added randomize + presets.

**Why.** The file's structure was sound; a rewrite would churn 1,000
lines for identical UX and risk regressions in the attributes math
(point-pool scaler) which is already correct.

## 2026-07-05 — Mini swatches render the real avatar

**What.** Replaced hand-drawn `MiniHairPreview` icons with a cropped
real `CharacterAvatar` per option (hairstyles and garments).

**Why.** The hand-drawn icons only covered the original 8 hairstyles
and would silently break for every future style. Rendering the engine
itself is self-maintaining and always accurate. Cost: a few extra SVGs
per open tab of the builder — negligible.
