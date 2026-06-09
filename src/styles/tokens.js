// Design tokens for the Modern Luxury Fintech refresh.
//
// Scope: consumed by refreshed Competitions components. Other modes are
// untouched in this pass — they'll adopt these in a later round.
//
// Two consumption patterns:
//   1) Inline style({ color: tokens.gold.base })  ← when Tailwind class
//      isn't expressive enough or we need raw hex
//   2) Tailwind class strings exported as `cls.*` recipes ← when a small
//      cluster of repeated classes pays off

// ─── Palette ─────────────────────────────────────────────────────────────────

export const gold = {
  base:    '#A07D18',    // brand gold — accents, hero numerals
  warm:    '#B8922F',    // hover / hero-on-hover
  bright:  '#C9A227',    // win-state, badge unlocked
  glow:    'rgba(160, 125, 24, 0.18)',  // soft outer shadow / focus ring
  faint:   'rgba(160, 125, 24, 0.08)',  // panel tint
  edge:    'rgba(160, 125, 24, 0.30)',  // border accent
}

// Brand green — headings, primary CTAs, structural accents.
export const green = {
  base:    '#1F5C3A',
  deep:    '#143F28',
  bright:  '#2E7D4F',
  glow:    'rgba(31, 92, 58, 0.16)',
  faint:   'rgba(31, 92, 58, 0.07)',
  edge:    'rgba(31, 92, 58, 0.28)',
}

export const surface = {
  deep:     '#F5EEDC',   // cream page background
  raised:   '#FCF8EE',   // card background
  raisedHi: '#F1E9D2',   // card hover
  warm:     '#F3E9CE',   // warm cream for ceremonial moments (end card hero)
  border:   '#E0D6BB',   // subtle hairline
  borderHi: '#D9CDAC',   // standard divider
}

export const text = {
  hi:       '#17271B',   // headline / number — near-black deep green
  body:     '#2E3C30',   // primary body copy
  muted:    '#586A5B',   // secondary copy
  faint:    '#7B8B7C',   // tertiary / metadata
  ghost:    '#A2AE9F',   // far-back labels
}

export const status = {
  profit:     '#1F7A43',
  profitHi:   '#2E9D5A',
  loss:       '#BE3A2B',
  lossHi:     '#D9624F',
  warn:       '#B5791E',
  info:       '#2C6FB0',
}

// ─── Type ramp ───────────────────────────────────────────────────────────────
// The refresh's central typographic move: bigger body, generous numbers.

export const type = {
  serif: "'Playfair Display', Georgia, serif",
  mono:  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",

  // body sizes (px)
  micro:  11,    // genuine metadata: timestamps, secondary labels
  meta:   12,    // tertiary copy
  body:   14,    // body copy — the new default
  bodyLg: 16,    // primary copy on hero surfaces
  lead:   18,    // section leads

  // numerals
  numSm:  16,    // table cells
  numMd:  20,    // panel headline numbers
  numLg:  28,    // hero numbers
  numXl:  44,    // celebration numbers
}

// ─── Spacing ─────────────────────────────────────────────────────────────────
// Old: p-3 / gap-3. New: p-5/p-6 / gap-4/gap-6.

export const space = {
  cardPad:   'p-6',
  cardPadSm: 'p-5',
  stackLg:   'gap-6',
  stackMd:   'gap-4',
  stackSm:   'gap-3',
}

// ─── Radius ──────────────────────────────────────────────────────────────────

export const radius = {
  card:    'rounded-2xl',
  cardLg:  'rounded-3xl',
  input:   'rounded-xl',
  pill:    'rounded-full',
}

// ─── Motion presets ──────────────────────────────────────────────────────────
// framer-motion props — short, composable.

export const motion = {
  fadeUp: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.4 },
  },
  springIn: {
    initial: { opacity: 0, scale: 0.94, y: 18 },
    animate: { opacity: 1, scale: 1, y: 0 },
    transition: { type: 'spring', stiffness: 280, damping: 24 },
  },
  hoverLift: {
    whileHover: { y: -2, scale: 1.005 },
    whileTap: { scale: 0.992 },
    transition: { type: 'spring', stiffness: 320, damping: 22 },
  },
  pressPill: {
    whileHover: { scale: 1.02 },
    whileTap: { scale: 0.97 },
    transition: { type: 'spring', stiffness: 360, damping: 20 },
  },
  stagger: (i = 0) => ({
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] },
  }),
}

// ─── Tailwind class recipes ──────────────────────────────────────────────────
// Reusable joins — avoid sprinkling identical class soups across files.

export const cls = {
  page: 'min-h-screen bg-[#F5EEDC] text-[#17271B]',

  card:
    'bg-[#FCF8EE] border border-[#E0D6BB] rounded-2xl ' +
    'shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset]',

  cardHover:
    'bg-[#FCF8EE] border border-[#E0D6BB] rounded-2xl ' +
    'transition-all duration-300 ' +
    'hover:bg-[#F1E9D2] hover:border-[#A07D18]/45 ' +
    'hover:shadow-[0_8px_28px_-12px_rgba(90,74,30,0.25)]',

  // Primary pill button — the "Place trade" / hero CTA. Brand green.
  ctaPrimary:
    'inline-flex items-center justify-center gap-2 ' +
    'px-6 py-3.5 rounded-full ' +
    'bg-gradient-to-b from-[#2E7D4F] to-[#1F5C3A] ' +
    'text-[#F5EEDC] font-semibold text-[15px] tracking-tight ' +
    'shadow-[0_4px_24px_-4px_rgba(31,92,58,0.45),0_0_0_1px_rgba(46,125,79,0.35)_inset] ' +
    'hover:from-[#368C5A] hover:to-[#256B45] ' +
    'transition-all duration-200 ' +
    'disabled:opacity-40 disabled:cursor-not-allowed disabled:from-[#9DB3A4] disabled:to-[#9DB3A4] ' +
    'disabled:shadow-none',

  // Secondary button — rounded-xl, ghost surface. Gold accent.
  ctaSecondary:
    'inline-flex items-center justify-center gap-2 ' +
    'px-4 py-2.5 rounded-xl ' +
    'bg-[#A07D18]/10 border border-[#A07D18]/35 ' +
    'text-[#876814] font-medium text-sm ' +
    'hover:bg-[#A07D18]/18 hover:border-[#A07D18]/55 ' +
    'transition-colors duration-200',

  // Tertiary / quiet button.
  ctaQuiet:
    'inline-flex items-center justify-center gap-2 ' +
    'px-3.5 py-2 rounded-xl ' +
    'text-[#586A5B] font-medium text-sm ' +
    'hover:text-[#876814] hover:bg-[#17271B]/[0.04] ' +
    'transition-colors duration-200',

  // Segmented toggle (Long / Short, etc).
  segmentGroup:
    'inline-flex p-1 rounded-full bg-[#EBE0C6] border border-[#E0D6BB]',
  segmentItem:
    'px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200',

  // Input + numeric input.
  input:
    'w-full px-4 py-2.5 rounded-xl ' +
    'bg-[#FCF8EE] border border-[#D9CDAC] ' +
    'text-[#17271B] text-[15px] ' +
    'focus:outline-none focus:border-[#A07D18]/60 focus:ring-2 focus:ring-[#A07D18]/15 ' +
    'transition-colors duration-150',

  // Headline serif — brand green.
  hSerif: "font-serif text-[#1F5C3A]",

  // Sentence-case section label (replaces ALL-CAPS tracking-widest).
  sectionLabel:
    'text-[12px] font-medium text-[#586A5B]',

  // Ceremonial label (rare — section dividers only).
  ceremonialLabel:
    'text-[10px] uppercase tracking-[0.32em] text-[#A07D18]/70',
}

// ─── Format colour tokens ────────────────────────────────────────────────────
// Refined: lower-saturation chip tints. Old set was electric-vivid; new set is
// muted but still distinct. Used in CompetitionList & ScenarioBanner.

export const formatChip = {
  standard:        'text-emerald-800 border-emerald-600/30 bg-emerald-500/12',
  'all-in':        'text-amber-800 border-amber-600/30 bg-amber-500/12',
  lms:             'text-rose-800 border-rose-600/30 bg-rose-500/12',
  'time-travel':   'text-sky-800 border-sky-600/30 bg-sky-500/12',
  'inverse-week':  'text-fuchsia-800 border-fuchsia-600/30 bg-fuchsia-500/12',
  'pairs-week':    'text-indigo-800 border-indigo-600/30 bg-indigo-500/12',
  speedrun:        'text-lime-800 border-lime-600/30 bg-lime-500/12',
}

// ─── Defaults bundle (handy import) ─────────────────────────────────────────

export default { gold, green, surface, text, status, type, space, radius, motion, cls, formatChip }
