// Shared Career navigation config — one source of truth for the desktop
// TopBar and the mobile BottomNav so they never drift apart.
//
// CORE_NAV is always visible (Simple mode = a clean, fun, low-friction bar).
// NAV_GROUPS hold the deeper tools, shown only in Deep mode and organised
// into labelled sections instead of one endless list.

export const CORE_NAV = [
  { key: 'day',        label: 'Day',        icon: '📋' },
  { key: 'markets',    label: 'Markets',    icon: '📈' },
  { key: 'intel',      label: 'Intel',      icon: '🔍' },
  { key: 'stats',      label: 'Career',     icon: '👤' },
  { key: 'objectives', label: 'Objectives', icon: '✓'  },
]

export const NAV_GROUPS = [
  {
    label: 'Desk & People',
    items: [
      { key: 'md',         label: 'MD',           icon: '👔' },
      { key: 'mentor',     label: 'Mentor',       icon: '✉️' },
      { key: 'skills',     label: 'My Skills',    icon: '⭐' },
      { key: 'psychology', label: 'Psychology',   icon: '🧠' },
      { key: 'focus',      label: 'Weekly Focus', icon: '🎯' },
      { key: 'apply',      label: 'Apply',        icon: '📝' },
    ],
  },
  {
    label: 'Analysis',
    items: [
      { key: 'correlations', label: 'Correlations', icon: '🔗' },
      { key: 'heatmap',      label: 'Heat Map',     icon: '🟥' },
      { key: 'timeline',     label: 'Timeline',     icon: '📅' },
      { key: 'benchmark',    label: 'Benchmark',    icon: '📊' },
      { key: 'mastery',      label: 'Mastery',      icon: '🎖' },
    ],
  },
  {
    label: 'Records',
    items: [
      { key: 'journal',       label: 'Journal',       icon: '📓' },
      { key: 'archive',       label: 'Trades',        icon: '📂' },
      { key: 'reports',       label: 'Reports',       icon: '🧾' },
      { key: 'annual-letter', label: 'Annual Letter', icon: '📜' },
      { key: 'career-card',   label: 'Career Card',   icon: '🎴' },
      { key: 'achievements',  label: 'Achievements',  icon: '🏆' },
    ],
  },
  {
    label: 'World',
    items: [
      { key: 'map',        label: 'World Map',   icon: '🌍' },
      { key: 'city',       label: 'City',        icon: '🏙' },
      { key: 'times',      label: 'CommodTimes', icon: '📰' },
      { key: 'historical', label: 'Scenarios',   icon: '🎬' },
    ],
  },
  {
    label: 'Learn',
    items: [
      { key: 'glossary',  label: 'Glossary',     icon: '📖' },
      { key: 'guide',     label: 'Career Guide', icon: '🏢' },
      { key: 'classroom', label: 'Classroom',    icon: '🏫' },
    ],
  },
]

export const CORE_KEYS = CORE_NAV.map((i) => i.key)
