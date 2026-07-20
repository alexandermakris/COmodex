// Economic Surprise System — scheduled data releases (CPI, NFP, GDP etc.)
// that beat or miss consensus, triggering variable and price shocks.

// varDelta keys matched to real variables (see engine/variables.js) and
// priceImpact to real commodity ids (engine/commodities.js). Every entry
// used to reference 'OIL' (real id: CRUDE) and phantom keys
// (equity_risk/demand_shock/supply_shock) that don't exist anywhere in the
// variable registry — see commodityArcs.js for the full failure mode this
// causes. Some map onto an exact real variable already sitting there
// unused: 'opec' is literally what the OPEC release describes; 'pmi's real
// label is "Chinese Manufacturing PMI", matching both the PMI release and
// china_trade; 'inflation' matches CPI directly.
const RELEASES = [
  // { id, name, shortName, frequency (days), varImpact, priceImpact }
  {
    id: 'nfp',
    name: 'US Non-Farm Payrolls',
    shortName: 'NFP',
    frequency: 28,          // roughly monthly
    beatImpact:  { varDelta: { risk: 2, indDemand: 3 },   priceImpact: { CRUDE: 0.02, COPPER: 0.025 } },
    missImpact:  { varDelta: { risk: -4, indDemand: -2 }, priceImpact: { GOLD: 0.03, CRUDE: -0.02 } },
    beatLine:  'Payrolls smashed expectations, signalling robust economic momentum.',
    missLine:  'Jobs data badly missed. Recession fears are back on the desk.',
  },
  {
    id: 'cpi',
    name: 'US CPI Inflation',
    shortName: 'CPI',
    frequency: 28,
    beatImpact:  { varDelta: { inflation: 3 },            priceImpact: { GOLD: 0.03, CRUDE: 0.015 } },
    missImpact:  { varDelta: { inflation: -2 },           priceImpact: { GOLD: -0.02, CRUDE: -0.01 } },
    beatLine:  'Inflation came in hotter than forecast. Rate hike expectations surge.',
    missLine:  'CPI undershot. Markets are repricing rate-cut timelines sharply.',
  },
  {
    id: 'pmi',
    name: 'Global Manufacturing PMI',
    shortName: 'PMI',
    frequency: 21,
    beatImpact:  { varDelta: { pmi: 4 },                  priceImpact: { COPPER: 0.03, CRUDE: 0.015 } },
    missImpact:  { varDelta: { pmi: -4 },                 priceImpact: { COPPER: -0.03, CRUDE: -0.02 } },
    beatLine:  'Manufacturing PMI surprised to the upside — global growth still has legs.',
    missLine:  'PMI contracted sharply. Industrial demand outlook is deteriorating.',
  },
  {
    id: 'gdp',
    name: 'GDP Growth Rate',
    shortName: 'GDP',
    frequency: 90,
    beatImpact:  { varDelta: { risk: 3, indDemand: 4 },   priceImpact: { CRUDE: 0.02, COPPER: 0.03 } },
    missImpact:  { varDelta: { risk: -5, indDemand: -6 }, priceImpact: { GOLD: 0.04, CRUDE: -0.03 } },
    beatLine:  'GDP growth beat estimates handily. Risk assets are rallying hard.',
    missLine:  'GDP missed badly. Stagflation fears are dominating market chatter.',
  },
  {
    id: 'opec',
    name: 'OPEC Production Decision',
    shortName: 'OPEC',
    frequency: 45,
    beatImpact:  { varDelta: { opec: 5 },                 priceImpact: { CRUDE: 0.06, NATGAS: 0.03 } },
    missImpact:  { varDelta: { opec: -5 },                priceImpact: { CRUDE: -0.06, NATGAS: -0.02 } },
    beatLine:  'OPEC surprised with a deeper-than-expected production cut.',
    missLine:  'OPEC agreed a larger output increase than markets anticipated.',
  },
  {
    id: 'china_trade',
    name: 'China Trade Balance',
    shortName: 'China Trade',
    frequency: 30,
    beatImpact:  { varDelta: { pmi: 3 },                  priceImpact: { COPPER: 0.04, CRUDE: 0.02 } },
    missImpact:  { varDelta: { pmi: -3 },                 priceImpact: { COPPER: -0.04, CRUDE: -0.015 } },
    beatLine:  'Chinese exports surged past estimates — demand for industrial metals is heating up.',
    missLine:  'China trade data disappointed. Commodity demand outlook weakens.',
  },
]

/**
 * Get the release due today (if any). Returns release metadata or null.
 * Uses dayIndex and seed to stagger releases so they don't all cluster.
 */
export function getDueRelease(dayIndex, seed) {
  for (const r of RELEASES) {
    // Offset each release by its position in the list to stagger them
    const offset = (RELEASES.indexOf(r) * 7 + (seed % 13)) % r.frequency
    if ((dayIndex + offset) % r.frequency === 0) return r
    }
  return null
}

/**
 * Score the release — beat or miss — using seeded RNG.
 * Returns { beat: bool, magnitude: 'slight'|'notable'|'large', release }
 */
export function scoreRelease(release, rng) {
  const roll = rng()
  const beat = roll > 0.45          // slight skew toward beats for fun
  const mag = roll < 0.15 || roll > 0.85 ? 'large' : roll < 0.30 || roll > 0.70 ? 'notable' : 'slight'
  return { beat, magnitude: mag, release }
}

/**
 * Build the event object from a scored release.
 */
export function buildSurpriseEvent(scored, dayIndex) {
  const { beat, magnitude, release } = scored
  const impact = beat ? release.beatImpact : release.missImpact
  const magScale = magnitude === 'large' ? 1.5 : magnitude === 'notable' ? 1.0 : 0.5

  // Scale the impacts by magnitude
  const varDelta = {}
  for (const [k, v] of Object.entries(impact.varDelta || {})) varDelta[k] = v * magScale
  const priceImpact = {}
  for (const [k, v] of Object.entries(impact.priceImpact || {})) priceImpact[k] = v * magScale

  return {
    id: `surprise-${release.id}-${dayIndex}`,
    kind: 'economic_surprise',
    title: `${release.shortName} ${beat ? 'Beat' : 'Miss'} — ${magnitude.charAt(0).toUpperCase() + magnitude.slice(1)}`,
    release: release.name,
    beat,
    magnitude,
    varDelta,
    priceImpact,
    narrative: `${beat ? release.beatLine : release.missLine} (${magnitude} ${beat ? 'beat' : 'miss'})`,
    category: magnitude === 'large' ? 'major' : 'minor',
  }
}
