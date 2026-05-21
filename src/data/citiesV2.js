// citiesV2.js — Career v2 Phase 6: city mechanics.
//
// Sidecar metadata added on top of CITIES from cities.js. Keeps the
// existing data untouched (so existing saves and UI flow are unaffected)
// while exposing the new v2 mechanical fields: regulator, market hours,
// cost of living, local events.

export const CITY_V2 = {
  LONDON: {
    regulator: 'FCA',
    marketHours: { open: '07:00', close: '16:30', tz: 'Europe/London' },
    costOfLivingMultiplier: 1.40,
    localEvents: [
      { id: 'lme_inventory', label: 'LME inventory release', cadence: 'weekly', affects: ['COPPER','ALUMINIUM','ZINC','NICKEL'] },
      { id: 'boe_minutes',   label: 'BoE policy minutes',     cadence: 'monthly', affects: ['GOLD','CRUDE'] },
      { id: 'brexit_letter', label: 'Brexit-era regulator letter', cadence: 'rare', affects: ['*'] },
    ],
    flavour: 'Tube to the desk, pint after close. The Square Mile still runs on relationships and lunch.',
  },
  GENEVA: {
    regulator: 'FINMA',
    marketHours: { open: '08:00', close: '17:00', tz: 'Europe/Zurich' },
    costOfLivingMultiplier: 1.55,
    localEvents: [
      { id: 'finma_inspection', label: 'FINMA on-site inspection', cadence: 'rare', affects: ['*'] },
      { id: 'physical_letter',  label: 'Physical commodity letter of credit',  cadence: 'monthly', affects: ['CRUDE','COPPER','WHEAT'] },
      { id: 'opec_geneva_meet', label: 'OPEC delegation in Geneva', cadence: 'occasional', affects: ['CRUDE','BRENT'] },
    ],
    flavour: 'Lake-side, Swiss-quiet. The trades are paper but the deals are physical.',
  },
  SINGAPORE: {
    regulator: 'MAS',
    marketHours: { open: '09:00', close: '17:00', tz: 'Asia/Singapore' },
    costOfLivingMultiplier: 1.10,
    localEvents: [
      { id: 'palm_oil_drought', label: 'Indonesian palm-oil drought',  cadence: 'occasional', affects: ['PALM_OIL'] },
      { id: 'mopj_swap',         label: 'Mean of Platts Japan swap',     cadence: 'weekly',    affects: ['CRUDE','BRENT'] },
      { id: 'iron_china_pmi',    label: 'China PMI data',                cadence: 'monthly',   affects: ['IRON_ORE','COPPER'] },
    ],
    flavour: '24-hour desk. APAC opens first, closes last. Coffee, then dinner with the brokers.',
  },
  DUBAI: {
    regulator: 'DFSA',
    marketHours: { open: '08:00', close: '17:00', tz: 'Asia/Dubai' },
    costOfLivingMultiplier: 1.20,
    localEvents: [
      { id: 'opec_compliance', label: 'OPEC compliance audit', cadence: 'monthly', affects: ['CRUDE','BRENT'] },
      { id: 'gold_souk',       label: 'Dubai gold souk premium shift', cadence: 'weekly', affects: ['GOLD','SILVER'] },
      { id: 'gulf_tension',    label: 'Gulf geopolitical tension', cadence: 'occasional', affects: ['CRUDE','BRENT','GOLD'] },
    ],
    flavour: 'No tax, no winter, no end of the trading day. Sovereign capital sets the room.',
  },
  HOUSTON: {
    regulator: 'CFTC',
    marketHours: { open: '08:00', close: '17:00', tz: 'America/Chicago' },
    costOfLivingMultiplier: 0.85,
    localEvents: [
      { id: 'eia_inventory', label: 'EIA crude inventory release', cadence: 'weekly', affects: ['CRUDE','BRENT','GASOLINE','HEATING_OIL'] },
      { id: 'refinery_fire',  label: 'Gulf-coast refinery fire',   cadence: 'occasional', affects: ['GASOLINE','CRUDE'] },
      { id: 'hurricane_alert',label: 'Hurricane in the Gulf',       cadence: 'occasional', affects: ['CRUDE','NATGAS','GASOLINE'] },
    ],
    flavour: 'Boots under the desk. The barrel matters more than the spreadsheet.',
  },
  CHICAGO: {
    regulator: 'CFTC',
    marketHours: { open: '08:30', close: '15:00', tz: 'America/Chicago' },
    costOfLivingMultiplier: 0.95,
    localEvents: [
      { id: 'usda_wasde',      label: 'USDA WASDE release', cadence: 'monthly', affects: ['CORN','WHEAT','SOYBEAN','RICE'] },
      { id: 'cbot_open',       label: 'CBOT grain open', cadence: 'daily', affects: ['WHEAT','CORN','SOYBEAN'] },
      { id: 'drought_belt',    label: 'Corn-belt drought forecast', cadence: 'occasional', affects: ['CORN','SOYBEAN'] },
    ],
    flavour: 'Old floor traders in the rebuilt CBOT. Coffee at 6, market open at 8:30, lunch is a sandwich.',
  },
  NEW_YORK: {
    regulator: 'SEC',
    marketHours: { open: '09:30', close: '16:00', tz: 'America/New_York' },
    costOfLivingMultiplier: 1.50,
    localEvents: [
      { id: 'fomc_minutes',  label: 'FOMC minutes release',        cadence: 'monthly',   affects: ['GOLD','SILVER','CRUDE'] },
      { id: 'comex_settle',  label: 'COMEX precious metals settle', cadence: 'daily',    affects: ['GOLD','SILVER','PLATINUM','PALLADIUM'] },
      { id: 'nymex_crude',   label: 'NYMEX crude expiry',          cadence: 'monthly',   affects: ['CRUDE'] },
    ],
    flavour: 'Cab to the office, walk home from work. Macro talks faster here than anywhere else.',
  },
  SHANGHAI: {
    regulator: 'CSRC',
    marketHours: { open: '09:00', close: '15:00', tz: 'Asia/Shanghai' },
    costOfLivingMultiplier: 1.00,
    localEvents: [
      { id: 'shfe_settle',  label: 'SHFE metals daily settle', cadence: 'daily',   affects: ['COPPER','ALUMINIUM','ZINC','NICKEL'] },
      { id: 'caixin_pmi',   label: 'Caixin PMI release',       cadence: 'monthly', affects: ['COPPER','IRON_ORE'] },
      { id: 'pboc_rate',    label: 'PBOC rate decision',       cadence: 'occasional', affects: ['IRON_ORE','COPPER','COAL'] },
    ],
    flavour: 'Yangtze delta on one side, the world on the other. Paper trades by day, baijiu after.',
  },
  SAO_PAULO: {
    regulator: 'CVM',
    marketHours: { open: '10:00', close: '17:00', tz: 'America/Sao_Paulo' },
    costOfLivingMultiplier: 0.75,
    localEvents: [
      { id: 'conab_safra',   label: 'CONAB safra estimate',  cadence: 'monthly', affects: ['SOYBEAN','COFFEE','SUGAR','COTTON'] },
      { id: 'santos_basis',  label: 'Santos port basis shift', cadence: 'weekly',  affects: ['SOYBEAN','COFFEE','SUGAR'] },
      { id: 'brazil_drought',label: 'Brazilian drought alert', cadence: 'occasional', affects: ['COFFEE','SUGAR','COCOA'] },
    ],
    flavour: 'Pinheiros at sunset. Weather matters more than the central bank.',
  },
  LAGOS: {
    regulator: 'SEC-NG',
    marketHours: { open: '09:00', close: '17:00', tz: 'Africa/Lagos' },
    costOfLivingMultiplier: 0.65,
    localEvents: [
      { id: 'niger_disruption', label: 'Niger Delta pipeline disruption', cadence: 'occasional', affects: ['CRUDE','BRENT'] },
      { id: 'cbn_fx_window',    label: 'CBN FX window adjustment',         cadence: 'rare',       affects: ['*'] },
      { id: 'sahel_tensions',   label: 'Sahel security alert',             cadence: 'occasional', affects: ['CRUDE'] },
    ],
    flavour: 'Boots-and-suit hybrid culture. Big books, fast moves, the room knows the score.',
  },
}

// Helpers
export function v2ForCity(cityId) {
  return CITY_V2[cityId] || null
}

export function regulatorForCity(cityId) {
  return v2ForCity(cityId)?.regulator || 'FCA'
}

export function marketHoursForCity(cityId) {
  return v2ForCity(cityId)?.marketHours || { open: '09:00', close: '17:00', tz: 'UTC' }
}

export function costOfLivingForCity(cityId) {
  return v2ForCity(cityId)?.costOfLivingMultiplier || 1.0
}

export function localEventsForCity(cityId) {
  return v2ForCity(cityId)?.localEvents || []
}

// Returns the salary's effective buying power adjusted for city COL.
export function effectiveSalary(annualSalary, cityId) {
  const col = costOfLivingForCity(cityId)
  return Math.round(annualSalary / col)
}

// Returns true if the city's local market is currently open. Pure date math
// using the city's tz from marketHours. No timezone library dependency —
// uses Intl.DateTimeFormat which is built-in.
export function isMarketOpen(cityId, now = new Date()) {
  const hours = marketHoursForCity(cityId)
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: hours.tz,
      hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
    })
    const parts = fmt.formatToParts(now)
    const weekday = parts.find(p => p.type === 'weekday')?.value || ''
    if (['Sat', 'Sun'].includes(weekday)) return false
    const hour = parts.find(p => p.type === 'hour')?.value || '00'
    const minute = parts.find(p => p.type === 'minute')?.value || '00'
    const local = `${hour}:${minute}`
    return local >= hours.open && local < hours.close
  } catch {
    return true  // best-effort fallback
  }
}
