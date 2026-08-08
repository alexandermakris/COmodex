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
  base:    '#EEB765',    // brand gold — primary CTAs, hero numerals
  warm:    '#F2C778',    // hover / hero-on-hover
  bright:  '#FFE066',    // win-state, badge unlocked
  glow:    'rgba(238,183,101, 0.18)',  // soft outer shadow / focus ring
  faint:   'rgba(238,183,101, 0.08)',  // panel tint
  edge:    'rgba(238,183,101, 0.30)',  // border accent
}

export const surface = {
  deep:     '#050B13',   // page background
  raised:   '#071017',   // card background
  raisedHi: '#0C141C',   // card hover
  warm:     '#14110A',   // warm-dark for ceremonial moments (end card hero)
  border:   '#181D22',   // subtle hairline
  borderHi: '#282D33',   // standard divider
}

export const text = {
  hi:       '#FCFBFA',   // headline / number
  body:     '#D3D2D2',   // primary body copy
  muted:    '#A6A5A9',   // secondary copy
  faint:    '#85858A',   // tertiary / metadata
  ghost:    '#5F6165',   // far-back labels
}

export const status = {
  profit:     '#48BB78',
  profitHi:   '#68D391',
  loss:       '#FC8181',
  lossHi:     '#FEB2B2',
  warn:       '#F6AD55',
  info:       '#63B3ED',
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
  // Horizontal crossfade for tab/pane swaps (AnimatePresence mode="wait").
  // `dir` is the pane's entry direction: 1 slides in from the left / exits
  // right, -1 the reverse — pass whichever matches the tab order so panes
  // read as sliding past each other.
  slideSwap: (dir = 1) => ({
    initial: { opacity: 0, x: -8 * dir },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 8 * dir },
    transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
  }),
  // `slideSwap`'s prefers-reduced-motion form: the swap still reads, but
  // opacity only — no travel, no easing curve worth noticing. Lives here
  // so degraded states aren't re-invented inline per component.
  slideSwapReduced: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.12 },
  },
  // `fadeUp`'s prefers-reduced-motion form: mount straight into the settled
  // state, no entrance at all.
  fadeUpReduced: {
    initial: false,
    animate: { opacity: 1, y: 0 },
  },
}

// ─── Tailwind class recipes ──────────────────────────────────────────────────
// Reusable joins — avoid sprinkling identical class soups across files.

// The single inset top-edge highlight every raised surface wears. Declared
// once and composed into `cls.card` / re-exported as `cls.insetHighlight`
// so a surface that needs a different border (e.g. the auth card's
// `surface.border` hairline) never re-types the rgba literal.
const insetHighlight = 'shadow-[0_1px_0_0_rgba(255,255,255,0.02)_inset]'

export const cls = {
  page: 'min-h-screen bg-[#050B13] text-[#FCFBFA]',

  insetHighlight,

  card: 'bg-[#071017] border border-[#282D33] rounded-2xl ' + insetHighlight,

  cardHover:
    'bg-[#071017] border border-[#282D33] rounded-2xl ' +
    'transition-all duration-300 ' +
    'hover:bg-[#0C141C] hover:border-[#EEB765]/45 ' +
    'hover:shadow-[0_8px_28px_-12px_rgba(238,183,101,0.25)]',

  // Primary pill button — the "Place trade" / hero CTA.
  ctaPrimary:
    'inline-flex items-center justify-center gap-2 ' +
    'px-6 py-3.5 rounded-full ' +
    'bg-gradient-to-b from-[#F2C778] to-[#EEB765] ' +
    'text-[#050B13] font-semibold text-[15px] tracking-tight ' +
    'shadow-[0_4px_24px_-4px_rgba(238,183,101,0.45),0_0_0_1px_rgba(255,224,102,0.30)_inset] ' +
    'hover:from-[#FFE066] hover:to-[#F2C778] ' +
    'transition-all duration-200 ' +
    'disabled:opacity-40 disabled:cursor-not-allowed disabled:from-[#6B5B2B] disabled:to-[#6B5B2B] ' +
    'disabled:shadow-none',

  // Secondary button — rounded-xl, ghost surface.
  ctaSecondary:
    'inline-flex items-center justify-center gap-2 ' +
    'px-4 py-2.5 rounded-xl ' +
    'bg-[#EEB765]/10 border border-[#EEB765]/35 ' +
    'text-[#F2C778] font-medium text-sm ' +
    'hover:bg-[#EEB765]/18 hover:border-[#EEB765]/55 ' +
    'transition-colors duration-200',

  // Quiet inline link — text-only affordance (demo link, forgot password,
  // "back" returns). CSS hover transition, no JS style mutation. Colors are
  // the text.faint / gold.base token values; Tailwind's arbitrary-value
  // syntax needs literals rather than JS refs, so they're spelled out here
  // once instead of per component.
  linkQuiet: 'transition-colors duration-200 text-[#85858A] hover:text-[#EEB765]',

  // Tertiary / quiet button.
  ctaQuiet:
    'inline-flex items-center justify-center gap-2 ' +
    'px-3.5 py-2 rounded-xl ' +
    'text-[#A6A5A9] font-medium text-sm ' +
    'hover:text-[#F2C778] hover:bg-white/[0.03] ' +
    'transition-colors duration-200',

  // Segmented toggle (Long / Short, etc).
  segmentGroup:
    'inline-flex p-1 rounded-full bg-[#050B13] border border-[#181D22]',
  segmentItem:
    'px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200',

  // Input + numeric input.
  input:
    'w-full px-4 py-2.5 rounded-xl ' +
    'bg-[#050B13] border border-[#282D33] ' +
    'text-[#FCFBFA] text-[15px] ' +
    'focus:outline-none focus:border-[#EEB765]/60 focus:ring-2 focus:ring-[#EEB765]/15 ' +
    'transition-colors duration-150',

  // Headline serif.
  hSerif: "font-serif text-[#EEB765]",

  // Sentence-case section label (replaces ALL-CAPS tracking-widest).
  sectionLabel:
    'text-[12px] font-medium text-[#A6A5A9]',

  // Ceremonial label (rare — section dividers only).
  ceremonialLabel:
    'text-[10px] uppercase tracking-[0.32em] text-[#EEB765]/60',
}

// ─── Format colour tokens ────────────────────────────────────────────────────
// Refined: lower-saturation chip tints. Old set was electric-vivid; new set is
// muted but still distinct. Used in CompetitionList & ScenarioBanner.

export const formatChip = {
  standard:        'text-emerald-200 border-emerald-300/30 bg-emerald-400/8',
  'all-in':        'text-amber-200 border-amber-300/30 bg-amber-400/8',
  lms:             'text-rose-200 border-rose-300/30 bg-rose-400/8',
  'time-travel':   'text-sky-200 border-sky-300/30 bg-sky-400/8',
  'inverse-week':  'text-fuchsia-200 border-fuchsia-300/30 bg-fuchsia-400/8',
  'pairs-week':    'text-indigo-200 border-indigo-300/30 bg-indigo-400/8',
  speedrun:        'text-lime-200 border-lime-300/30 bg-lime-400/8',
}

// ─── Defaults bundle (handy import) ─────────────────────────────────────────

export default { gold, surface, text, status, type, space, radius, motion, cls, formatChip }
