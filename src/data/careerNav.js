// Single source of truth for Career-mode navigation.
// Consumed by TopBar.jsx (desktop nav + menu drawer) and BottomNav.jsx
// (mobile tabs + More sheet). Unlock gating lives in engine/unlocks.js.
//
// The player sees FOUR permanent destinations. Everything else is grouped
// underneath one of them in the menu, rather than competing for equal
// navigational weight:
//
//   Desk     — the game: today's decisions, events, trading.
//   Markets  — prices, commodity detail, desk intel, news, physical world.
//   Career   — rank, objectives, people, skills, weekly review, history.
//   Record   — your book, trade archive, journal, statistics.
//
// Depth comes from decisions, not from menus: the ~30 legacy sub-routes
// still exist and stay reachable, but they live inside the four hubs (or
// the menu drawer) instead of being top-level places the player hunts for.

export const CAREER_NAV = [
  // The four permanent destinations, in nav order.
  { key: 'day',        label: 'Desk',    section: 'desk',    primary: true },
  { key: 'markets',    label: 'Markets', section: 'markets', primary: true },
  { key: 'me',         label: 'Career',  section: 'career',  primary: true },
  { key: 'stats',      label: 'Record',  section: 'record',  primary: true },

  // Secondary destinations — grouped under a primary in the menu.
  { key: 'intel',      label: 'Desk Intel',   section: 'markets' },
  { key: 'times',      label: 'CommodTimes',  section: 'markets' },
  { key: 'map',        label: 'World',        section: 'markets' },

  { key: 'people',     label: 'People & Desk', section: 'career' },
  { key: 'weekly',     label: 'Weekly Review', section: 'career' },

  { key: 'journal',    label: 'Journal',       section: 'record' },
  { key: 'historical', label: 'Scenarios',     section: 'record' },
  { key: 'guide',      label: 'Guide',         section: 'record' },
]

// The four permanent destinations (desktop nav + mobile tabs).
export const PRIMARY_NAV = CAREER_NAV.filter(n => n.primary)
export const TOP_PRIMARY_KEYS = PRIMARY_NAV.map(n => n.key)
export const BOTTOM_PRIMARY_KEYS = TOP_PRIMARY_KEYS

// Section headings used by the menu drawer / More sheet.
export const NAV_SECTIONS = [
  { key: 'desk',    label: 'Desk' },
  { key: 'markets', label: 'Markets' },
  { key: 'career',  label: 'Career' },
  { key: 'record',  label: 'Record' },
]

// Everything that is not one of the four permanent destinations, grouped
// by section — what the menu drawer lists under each heading.
export function secondaryBySection(isUnlocked = () => true) {
  return NAV_SECTIONS.map(sec => ({
    ...sec,
    items: CAREER_NAV.filter(n => !n.primary && n.section === sec.key && isUnlocked(n.key)),
  })).filter(sec => sec.items.length > 0)
}
