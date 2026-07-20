// Shared Career navigation config — one source of truth for the desktop
// TopBar and the mobile BottomNav so they never drift apart.
//
// CORE_NAV is always visible (Simple mode = a clean, fun, low-friction bar).
// NAV_GROUPS hold the deeper tools, shown only in Deep mode and organised
// into labelled sections instead of one endless list.

export const CORE_NAV = [
  { key: 'day',        label: 'Day' },
  { key: 'markets',    label: 'Markets' },
  { key: 'intel',      label: 'Intel' },
  { key: 'stats',      label: 'Career' },
  { key: 'objectives', label: 'Objectives'  },
  // Scenarios (real historical events, ~7-day compressed replays) used to be
  // buried in Deep mode's "World" dropdown — good, fully-built content
  // nobody could find. Promoted to core nav so it's visible as soon as it
  // unlocks (day 3+, see engine/unlocks.js).
  { key: 'historical', label: 'Scenarios' },
]

export const NAV_GROUPS = [
  {
    label: 'Desk & People',
    items: [
      { key: 'md',         label: 'MD' },
      { key: 'mentor',     label: 'Mentor' },
      { key: 'skills',     label: 'My Skills' },
      { key: 'psychology', label: 'Psychology' },
      { key: 'focus',      label: 'Weekly Focus' },
      { key: 'apply',      label: 'Apply' },
    ],
  },
  {
    label: 'Analysis',
    items: [
      { key: 'correlations', label: 'Correlations' },
      { key: 'heatmap',      label: 'Heat Map' },
      { key: 'timeline',     label: 'Timeline' },
      { key: 'benchmark',    label: 'Benchmark' },
      { key: 'mastery',      label: 'Mastery' },
    ],
  },
  {
    label: 'Records',
    items: [
      { key: 'journal',       label: 'Journal' },
      { key: 'archive',       label: 'Trades' },
      { key: 'reports',       label: 'Reports' },
      { key: 'annual-letter', label: 'Annual Letter' },
      { key: 'career-card',   label: 'Career Card' },
      { key: 'achievements',  label: 'Achievements' },
    ],
  },
  {
    label: 'World',
    items: [
      { key: 'map',        label: 'World Map' },
      { key: 'city',       label: 'City' },
      { key: 'times',      label: 'CommodTimes' },
    ],
  },
  {
    label: 'Learn',
    items: [
      { key: 'glossary',  label: 'Glossary' },
      { key: 'guide',     label: 'Career Guide' },
      { key: 'classroom', label: 'Classroom' },
    ],
  },
]

export const CORE_KEYS = CORE_NAV.map((i) => i.key)
