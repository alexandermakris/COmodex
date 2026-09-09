// contracts.js — futures contract specifications.
//
// You don't trade "wheat", you trade a wheat CONTRACT: a specific month, a
// standard lot size, a minimum tick, and a fixed margin per lot set by the
// exchange. This file is the specification layer that makes that true.
//
//   csize    units per lot (wheat 5,000 bu, crude 1,000 bbl, gold 100 oz)
//   cents    true when the market is quoted in cents rather than dollars —
//            notional divides by 100 (wheat 580 means $5.80/bu)
//   tick     minimum price increment, in quote units
//   tickVal  $ per tick per lot  =  csize × tick ÷ (cents ? 100 : 1)
//   im       initial margin, FIXED DOLLARS PER LOT (SPAN-style) — never a
//            percentage of notional, and the reason futures need no leverage
//            selector: they are already leveraged
//   limit    daily price limit from prior settlement (grains only), or null
//
// Notional = lots × csize × price ÷ (cents ? 100 : 1). Deriving notional from
// the tick multiplier instead is the classic error — it makes margin exceed
// notional.

// Month codes, the exchange standard. MAY → K, so wheat May '27 is ZWK7.
export const MONTH_CODE = {
  JAN: 'F', FEB: 'G', MAR: 'H', APR: 'J', MAY: 'K', JUN: 'M',
  JUL: 'N', AUG: 'Q', SEP: 'U', OCT: 'V', NOV: 'X', DEC: 'Z',
}
export const MONTHS = Object.keys(MONTH_CODE)

// Exchange sessions, in exchange-local time.
export const SESSIONS = {
  CBOT: { tz: 'CT', pre: '19:00', open: '08:30', settle: '13:20', label: 'CBOT · CHICAGO' },
  KCBT: { tz: 'CT', pre: '19:00', open: '08:30', settle: '13:20', label: 'KCBT · KANSAS CITY' },
  NYMEX: { tz: 'ET', pre: '18:00', open: '09:00', settle: '14:30', label: 'NYMEX · NEW YORK' },
  COMEX: { tz: 'ET', pre: '18:00', open: '08:20', settle: '13:30', label: 'COMEX · NEW YORK' },
  ICE: { tz: 'GMT', pre: '01:00', open: '08:00', settle: '18:30', label: 'ICE · LONDON' },
  LME: { tz: 'GMT', pre: '07:45', open: '11:40', settle: '12:35', label: 'LME · LONDON' },
  'ICE ENDEX': { tz: 'CET', pre: '07:00', open: '08:00', settle: '17:30', label: 'ICE ENDEX · AMSTERDAM' },
  SGX: { tz: 'SGT', pre: '07:15', open: '08:00', settle: '18:00', label: 'SGX · SINGAPORE' },
  CME: { tz: 'CT', pre: '17:00', open: '08:30', settle: '13:20', label: 'CME · CHICAGO' },
  BURSA: { tz: 'MYT', pre: '10:00', open: '10:30', settle: '18:00', label: 'BURSA · KUALA LUMPUR' },
}

// Quarterly and monthly listing cycles — which months actually trade.
const Q = ['MAR', 'JUN', 'SEP', 'DEC']
const GRAIN = ['MAR', 'MAY', 'JUL', 'SEP', 'DEC']
const SOY = ['JAN', 'MAR', 'MAY', 'JUL', 'AUG', 'SEP', 'NOV']
const ALL_M = MONTHS
const SOFT = ['MAR', 'MAY', 'JUL', 'SEP', 'DEC']
const METAL = ['FEB', 'APR', 'JUN', 'AUG', 'OCT', 'DEC']

// Specs are calibrated to this game's own price scale (engine/commodities.js
// base prices), not to a real quote screen — so notional and margin stay in
// honest proportion to the book a player is actually given.
export const CONTRACTS = {
  // ── energy ───────────────────────────────────────────────────────────────
  CRUDE:       { csize: 1000,  cents: false, tick: 0.01,   im: 6240,  dec: 2, months: ALL_M, size: '1,000 bbl',  limit: null },
  BRENT:       { csize: 1000,  cents: false, tick: 0.01,   im: 6100,  dec: 2, months: ALL_M, size: '1,000 bbl',  limit: null },
  NATGAS:      { csize: 10000, cents: false, tick: 0.001,  im: 4180,  dec: 3, months: ALL_M, size: '10,000 MMBtu', limit: null },
  TTF_GAS:     { csize: 720,   cents: false, tick: 0.01,   im: 5400,  dec: 2, months: ALL_M, size: '720 MWh',    limit: null },
  GASOLINE:    { csize: 42000, cents: false, tick: 0.0001, im: 7920,  dec: 4, months: ALL_M, size: '42,000 gal', limit: null },
  HEATING_OIL: { csize: 42000, cents: false, tick: 0.0001, im: 7480,  dec: 4, months: ALL_M, size: '42,000 gal', limit: null },
  COAL:        { csize: 1000,  cents: false, tick: 0.05,   im: 5600,  dec: 2, months: Q,     size: '1,000 t',    limit: null },
  URANIUM:     { csize: 250,   cents: false, tick: 0.05,   im: 3900,  dec: 2, months: Q,     size: '250 lb',     limit: null },
  CARBON:      { csize: 1000,  cents: false, tick: 0.01,   im: 4700,  dec: 2, months: Q,     size: '1,000 t',    limit: null },

  // ── metals ───────────────────────────────────────────────────────────────
  GOLD:        { csize: 100,   cents: false, tick: 0.1,    im: 12650, dec: 1, months: METAL, size: '100 oz',     limit: null },
  SILVER:      { csize: 5000,  cents: false, tick: 0.005,  im: 16500, dec: 3, months: SOFT,  size: '5,000 oz',   limit: null },
  PLATINUM:    { csize: 50,    cents: false, tick: 0.1,    im: 4180,  dec: 1, months: Q,     size: '50 oz',      limit: null },
  PALLADIUM:   { csize: 100,   cents: false, tick: 0.5,    im: 12100, dec: 1, months: Q,     size: '100 oz',     limit: null },
  COPPER:      { csize: 25,    cents: false, tick: 0.5,    im: 11000, dec: 0, months: ALL_M, size: '25 t',       limit: null },
  ALUMINIUM:   { csize: 25,    cents: false, tick: 0.5,    im: 4300,  dec: 0, months: ALL_M, size: '25 t',       limit: null },
  NICKEL:      { csize: 6,     cents: false, tick: 5,      im: 9800,  dec: 0, months: ALL_M, size: '6 t',        limit: null },
  ZINC:        { csize: 25,    cents: false, tick: 0.5,    im: 4600,  dec: 0, months: ALL_M, size: '25 t',       limit: null },
  IRON_ORE:    { csize: 100,   cents: false, tick: 0.01,   im: 1900,  dec: 2, months: ALL_M, size: '100 t',      limit: null },
  LITHIUM:     { csize: 1,     cents: false, tick: 5,      im: 3300,  dec: 0, months: Q,     size: '1 t',        limit: null },
  COBALT:      { csize: 1,     cents: false, tick: 5,      im: 4500,  dec: 0, months: Q,     size: '1 t',        limit: null },

  // ── grains (the only markets with daily price limits) ────────────────────
  WHEAT:       { csize: 5000,  cents: true,  tick: 0.25,   im: 2310,  dec: 2, months: GRAIN, size: '5,000 bu',   limit: 45 },
  WHEAT_KS:    { csize: 5000,  cents: true,  tick: 0.25,   im: 2200,  dec: 2, months: GRAIN, size: '5,000 bu',   limit: 45 },
  CORN:        { csize: 5000,  cents: true,  tick: 0.25,   im: 1650,  dec: 2, months: GRAIN, size: '5,000 bu',   limit: 30 },
  SOYBEAN:     { csize: 5000,  cents: true,  tick: 0.25,   im: 3080,  dec: 2, months: SOY,   size: '5,000 bu',   limit: 90 },
  RICE:        { csize: 2000,  cents: false, tick: 0.005,  im: 2200,  dec: 3, months: GRAIN, size: '2,000 cwt',  limit: 1.5 },

  // ── softs ────────────────────────────────────────────────────────────────
  COFFEE:      { csize: 37500, cents: true,  tick: 0.05,   im: 9240,  dec: 2, months: SOFT,  size: '37,500 lb',  limit: null },
  COCOA:       { csize: 10,    cents: false, tick: 1,      im: 7150,  dec: 0, months: SOFT,  size: '10 t',       limit: null },
  SUGAR:       { csize: 112000, cents: false, tick: 0.0001, im: 1290, dec: 4, months: SOFT,  size: '112,000 lb', limit: null },
  COTTON:      { csize: 50000, cents: false, tick: 0.0001, im: 3300,  dec: 4, months: SOFT,  size: '50,000 lb',  limit: null },
  PALM_OIL:    { csize: 25,    cents: false, tick: 1,      im: 1800,  dec: 0, months: ALL_M, size: '25 t',       limit: null },
}

/** $ per tick per lot — derived, never authored, so it can't contradict the spec. */
export function tickValue(spec) {
  if (!spec) return 0
  return spec.csize * spec.tick / (spec.cents ? 100 : 1)
}

/** Notional for a lot count at a price — the one true formula. */
export function notionalFor(spec, lots, price) {
  if (!spec) return 0
  return lots * spec.csize * price / (spec.cents ? 100 : 1)
}

// ── physical differentials ─────────────────────────────────────────────────
// Physical cargo is quoted as paper ± a differential by origin. These are the
// merchant layer, and the link to the trade globe: the same Santos strike that
// stops vessels there widens the Santos differential here.
// `event` names the world event that moves the differential when it is live.
export const DIFFERENTIALS = {
  WHEAT: [
    { port: 'Santos FOB', base: 45, event: 'ship_strike', note: 'Routine loading' },
    { port: 'Rouen FOB', base: 18, event: null, note: 'Routine' },
    { port: 'Novorossiysk FOB', base: -12, event: 'black_sea', note: 'Discount to Matif' },
    { port: 'Qingdao CFR', base: 92, event: null, note: 'Import demand firm' },
  ],
  CORN: [
    { port: 'NOLA FOB', base: 62, event: 'hurricane_gom', note: 'Barge freight steady' },
    { port: 'Up-river FOB', base: 41, event: null, note: 'Harvest pressure' },
    { port: 'Qingdao CFR', base: 118, event: null, note: 'Quota watch' },
  ],
  SOYBEAN: [
    { port: 'Paranaguá FOB', base: 78, event: 'ship_strike', note: 'Line-up 42 days' },
    { port: 'NOLA FOB', base: 55, event: 'hurricane_gom', note: 'Crush margins soft' },
    { port: 'Dalian CFR', base: 140, event: null, note: 'Reserve buying' },
  ],
  CRUDE: [
    { port: 'Midland WTI', base: 1.35, event: null, note: 'Pipeline space tight' },
    { port: 'LLS St. James', base: 2.80, event: 'hurricane_gom', note: 'Refinery runs' },
    { port: 'Mars Blend', base: 1.10, event: null, note: 'Routine' },
  ],
  BRENT: [
    { port: 'Forties Dated', base: -0.45, event: null, note: 'North Sea maintenance' },
    { port: 'Murban Dubai', base: 0.95, event: 'hormuz_incident', note: 'Gulf grades steady' },
    { port: 'Bonny Light', base: 1.60, event: null, note: 'Nigerian exports steady' },
  ],
  COPPER: [
    { port: 'Shanghai bonded', base: 84, event: null, note: 'Stocks low' },
    { port: 'Rotterdam in-whs', base: 31, event: null, note: 'Queues normalised' },
    { port: 'Valparaíso FOB', base: -12, event: 'mine_disruption', note: 'Mine talks' },
  ],
  NATGAS: [
    { port: 'Waha Hub', base: -0.42, event: null, note: 'Permian takeaway tight' },
    { port: 'Algonquin CG', base: 1.15, event: null, note: 'New England basis' },
    { port: 'Sabine Pass FOB', base: 0.28, event: null, note: 'LNG feedgas steady' },
  ],
}

// News sources for the squawk — every headline carries a stamp.
export const SOURCES = ['PLATTS', 'ARGUS', 'REUTERS', 'USDA', 'EIA', 'BLOOMBERG']
