// Single source of truth for Career-mode top-level navigation.
// Consumed by TopBar.jsx (desktop) and BottomNav.jsx (mobile). The ~30
// legacy sub-routes now live inside four tabbed hubs (Weekly, Me, World,
// Guide) — see App.jsx's Game route switch. This consolidation replaces
// the earlier Simple/Deep depth model: with 11 destinations, complexity
// management moved inside the hubs. Unlock gating lives in engine/unlocks.js.
//
// Scenarios ('historical') stays a standalone core destination on purpose —
// real historical events, fully built, previously buried and unfindable.

export const CAREER_NAV = [
  // The Career Hub is the landing surface (see DeskHub.jsx). 'day' is the old
  // per-day loop, kept reachable so the two pacings can be compared directly.
  { key: 'hub',        label: 'Desk' },
  { key: 'day',        label: 'Day loop' },
  { key: 'markets',    label: 'Markets' },
  { key: 'intel',      label: 'Intel' },
  { key: 'stats',      label: 'Stats' },
  { key: 'weekly',     label: 'Weekly' },
  { key: 'me',         label: 'Me' },
  { key: 'historical', label: 'Scenarios' },
  { key: 'journal',    label: 'Journal' },
  { key: 'times',      label: 'CommodTimes' },
  { key: 'map',        label: 'World' },
  { key: 'guide',      label: 'Guide' },
]

// Desktop TopBar shows these inline; the remainder collapse into the ⋯ menu.
export const TOP_PRIMARY_KEYS = ['hub', 'markets', 'intel', 'stats', 'me', 'weekly']

// Mobile BottomNav shows these as fixed tabs; the remainder live in the More sheet.
export const BOTTOM_PRIMARY_KEYS = ['hub', 'markets', 'intel', 'me']
