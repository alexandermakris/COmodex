/**
 * leagueThemes.js — League theme registry.
 *
 * A theme shapes a league's world: which commodities are in the spotlight,
 * which event categories fire more often, and a colour accent for UI surfaces.
 *
 * The league seed is derived from (leagueId, themeId) so two leagues with
 * different themes generate genuinely different markets — see themeSeed().
 */

export const LEAGUE_THEMES = [
  {
    id: 'energy_crisis',
    name: 'Energy Crisis',
    vibe: 'Oil & gas dominate. OPEC moves the world, geopolitics calls the shots.',
    starring: ['CRUDE', 'NATGAS'],
    sampleHeadline: 'OPEC stuns market with surprise output cut',
    accent: '#E07F3A',
    glyph: '◆',
    eventBias: { energy: 2.6, macro: 0.8, metals: 0.4, ags: 0.35 },
  },
  {
    id: 'replay_2008',
    name: 'The 2008 Replay',
    vibe: 'Contagion. Commodity crash. The financial system on the brink.',
    starring: ['CRUDE', 'COPPER', 'GOLD'],
    sampleHeadline: 'Major investment bank files for bankruptcy protection',
    accent: '#B43A4D',
    glyph: '✕',
    eventBias: { macro: 2.6, metals: 0.75, energy: 0.75, ags: 0.4 },
  },
  {
    id: 'green_transition',
    name: 'Green Transition',
    vibe: 'Lithium and copper boom. Fossil-fuel exposure decays.',
    starring: ['COPPER'],
    sampleHeadline: 'EU mandates 60% EV sales by 2030',
    accent: '#3FA68A',
    glyph: '◈',
    eventBias: { metals: 2.2, macro: 0.95, energy: 0.55, ags: 0.55 },
  },
  {
    id: 'inflation_era',
    name: 'Inflation Era',
    vibe: 'Gold rallies, rates whipsaw, ags grind higher. CBs behind the curve.',
    starring: ['GOLD', 'WHEAT'],
    sampleHeadline: 'CPI prints +8.7% — Fed credibility tested',
    accent: '#EEB765',
    glyph: '◇',
    eventBias: { macro: 2.1, metals: 1.3, ags: 1.2, energy: 0.7 },
  },
  {
    id: 'soft_commodities',
    name: 'Soft Commodities',
    vibe: "Weather is the boss. Crop reports decide everything. El Niño rolls.",
    starring: ['WHEAT'],
    sampleHeadline: 'El Niño confirmed — Black Sea harvest at risk',
    accent: '#7A9D54',
    glyph: '✦',
    eventBias: { ags: 3.0, energy: 0.6, metals: 0.55, macro: 0.7 },
  },
  {
    id: 'wildcard',
    name: 'Wildcard',
    vibe: 'Anything can happen. The full event pool, no bias.',
    starring: ['CRUDE', 'GOLD', 'COPPER', 'WHEAT', 'NATGAS'],
    sampleHeadline: 'Markets brace as every desk lights up at once',
    accent: '#7B68C4',
    glyph: '◉',
    eventBias: { energy: 1, metals: 1, ags: 1, macro: 1 },
  },
]

export const DEFAULT_THEME_ID = 'wildcard'

export function getTheme(id) {
  return LEAGUE_THEMES.find(t => t.id === id)
    || LEAGUE_THEMES.find(t => t.id === DEFAULT_THEME_ID)
}

// FNV-1a hash → uint32 seed. Deterministic across machines.
export function themeSeed(leagueId, themeId) {
  const str = `${leagueId || 'unknown'}::${themeId || DEFAULT_THEME_ID}`
  let hash = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return hash >>> 0
}

export function themeCategoryMultiplier(themeId, category) {
  const theme = getTheme(themeId)
  if (!theme || !theme.eventBias) return 1
  return theme.eventBias[category] ?? 1
}
