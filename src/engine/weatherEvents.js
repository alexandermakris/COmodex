// Weather Events — seasonal climate shocks affecting commodity prices.
// Called from STEP_MARKET each day; returns an event object or null.

// varDelta keys matched to real variables (engine/variables.js) and
// priceImpact to real commodity ids (engine/commodities.js) — this used to
// reference 'OIL' (real id: CRUDE) and phantom demand_shock/supply_shock
// keys, same failure mode as commodityArcs.js and economicSurprises.js.
// Month → typical weather risk window (1-indexed months)
const WEATHER_CALENDAR = [
  // { months, commodity, kind, title, varDelta, priceImpact, probability, narrative }
  {
    months: [12, 1, 2],
    commodity: 'NATGAS',
    kind: 'cold_snap',
    title: 'Arctic Cold Snap',
    varDelta: { hdd: 6 },
    priceImpact: { NATGAS: 0.09 },
    probability: 0.018,
    narrative: 'A deep Arctic freeze is gripping the northern hemisphere. Natural gas demand is spiking as heating systems run at full capacity. Utilities are scrambling for supply.'
  },
  {
    months: [6, 7, 8],
    commodity: 'NATGAS',
    kind: 'heat_wave',
    title: 'Extreme Heat Wave',
    varDelta: { indDemand: 4 },
    priceImpact: { NATGAS: 0.06 },
    probability: 0.014,
    narrative: 'Record temperatures are driving power grid demand to seasonal highs. Air conditioning load is straining natural gas supply for electricity generation.'
  },
  {
    months: [4, 5, 6],
    commodity: 'WHEAT',
    kind: 'drought',
    title: 'Plains Drought Warning',
    varDelta: { harvest: -5 },
    priceImpact: { WHEAT: 0.08, CORN: 0.05 },
    probability: 0.015,
    narrative: 'Severe drought conditions are threatening winter wheat and spring corn crops across key growing regions. USDA has issued crop stress advisories.'
  },
  {
    months: [3, 4, 5],
    commodity: 'WHEAT',
    kind: 'late_frost',
    title: 'Late Frost Crop Damage',
    varDelta: { harvest: -4 },
    priceImpact: { WHEAT: 0.07 },
    probability: 0.012,
    narrative: 'Unseasonable frost has damaged winter wheat at the critical heading stage. Early estimates put crop losses at 8-12% in affected regions.'
  },
  {
    months: [8, 9, 10],
    commodity: 'CRUDE',
    kind: 'hurricane',
    title: 'Gulf Hurricane Disruption',
    varDelta: { geo: 3, eia: -2 },
    priceImpact: { CRUDE: 0.06, NATGAS: 0.04 },
    probability: 0.016,
    narrative: 'A major hurricane is threatening Gulf of Mexico production platforms. Operators are evacuating rigs ahead of the storm. Up to 1.2m bbl/day of output at risk.'
  },
  {
    months: [11, 12, 1],
    commodity: 'CRUDE',
    kind: 'freeze_disruption',
    title: 'Permian Freeze Disruption',
    varDelta: { eia: -2 },
    priceImpact: { CRUDE: 0.05 },
    probability: 0.011,
    narrative: 'Freezing temperatures in the Permian Basin are causing wellhead freeze-offs. Production has been curtailed as operators shut in equipment to prevent damage.'
  },
  {
    months: [4, 5, 6, 7],
    commodity: 'COFFEE',
    kind: 'frost_brazil',
    title: 'Brazil Coffee Frost',
    varDelta: { harvest: -6 },
    priceImpact: { COFFEE: 0.12 },
    probability: 0.008,
    narrative: 'An unexpected frost has struck the Minas Gerais coffee belt in Brazil. Initial estimates suggest significant damage to the arabica crop. ICE futures are limit up.'
  },
  {
    months: [1, 2, 3],
    commodity: 'COPPER',
    kind: 'mine_strike',
    title: 'Chilean Mine Disruption',
    varDelta: { mineDisrupt: 4 },
    priceImpact: { COPPER: 0.07, SILVER: 0.03 },
    probability: 0.010,
    narrative: 'Labour disputes at a major Chilean copper mine have escalated to a full strike. The mine accounts for ~3% of global copper output. LME inventories are already tight.'
  },
]

/**
 * Roll for a weather event. Returns an event-like object or null.
 * rng: seeded RNG function returning 0-1
 * dayIndex: current game day
 */
export function rollWeatherEvent(rng, dayIndex) {
  // Month 1-12 from dayIndex (approximate: each 365-day year, 30.4 days/month)
  const month = Math.floor((dayIndex % 365) / 30.4) + 1
  const clampedMonth = Math.max(1, Math.min(12, month))

  const candidates = WEATHER_CALENDAR.filter(e => e.months.includes(clampedMonth))
  if (candidates.length === 0) return null

  for (const ev of candidates) {
    if (rng() < ev.probability) {
      return {
        id: `weather-${ev.kind}-${dayIndex}`,
        kind: 'weather',
        weatherKind: ev.kind,
        title: ev.title,
        commodity: ev.commodity,
        varDelta: ev.varDelta,
        priceImpact: ev.priceImpact,
        narrative: ev.narrative,
        category: 'weather',
      }
    }
  }
  return null
}
