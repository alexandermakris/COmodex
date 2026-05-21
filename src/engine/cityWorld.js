// cityWorld.js — Career 50 Tier 5: city + world mechanics.
//
// #29 Per-city annual events (OTC, Metals Week, etc.)
// #30 City commodity boards (visual only; data lives here)
// #31 Travel between cities (multi-day trip)
// #32 Local night-out events (handled in cohortChatter already)
// #33 Apartment / lifestyle

// Annual events — each fires once per game-year roughly at its calendar slot.
export const CITY_ANNUAL_EVENTS = {
  HOUSTON:   { id: 'otc',         label: 'OTC Conference',         daySlot: 60,  durationDays: 5, boost: { sector: 'energy', multiplier: 1.15 } },
  GENEVA:    { id: 'ft_commod',   label: 'FT Commodities Summit',  daySlot: 90,  durationDays: 4, boost: { sector: 'physical', multiplier: 1.10 } },
  LONDON:    { id: 'metals_week', label: 'London Metals Week',     daySlot: 250, durationDays: 5, boost: { sector: 'metals', multiplier: 1.12 } },
  SINGAPORE: { id: 'apac_week',   label: 'APAC Petroleum Week',    daySlot: 180, durationDays: 5, boost: { sector: 'energy', multiplier: 1.10 } },
  NEW_YORK:  { id: 'milken',      label: 'Milken Global Conference',daySlot: 110, durationDays: 4, boost: { sector: 'macro', multiplier: 1.08 } },
  DUBAI:     { id: 'gulftrade',   label: 'Gulftrade Conference',    daySlot: 30, durationDays: 3, boost: { sector: 'energy', multiplier: 1.10 } },
  CHICAGO:   { id: 'cme_global',  label: 'CME Global Markets Forum',daySlot: 160, durationDays: 3, boost: { sector: 'grains', multiplier: 1.10 } },
  SHANGHAI:  { id: 'shfe_summit', label: 'SHFE International Energy Summit', daySlot: 200, durationDays: 4, boost: { sector: 'metals', multiplier: 1.08 } },
  SAO_PAULO: { id: 'safra',       label: 'Brazilian Safra Conference',daySlot: 140, durationDays: 4, boost: { sector: 'softs', multiplier: 1.10 } },
  LAGOS:     { id: 'oando',       label: 'NAPE Oil & Gas Conference',daySlot: 220, durationDays: 3, boost: { sector: 'energy', multiplier: 1.08 } },
}

export function activeCityEvent(state) {
  if (!state.cityId) return null
  const event = CITY_ANNUAL_EVENTS[state.cityId]
  if (!event) return null
  const today = state.dayIndex || 0
  const yearStart = today - (today % 252)
  const eventStart = yearStart + event.daySlot
  if (today >= eventStart && today < eventStart + event.durationDays) {
    return { ...event, daysRemaining: eventStart + event.durationDays - today }
  }
  // Upcoming
  if (today < eventStart && eventStart - today < 30) {
    return { ...event, upcoming: true, daysUntil: eventStart - today }
  }
  return null
}

// ─── Travel ─────────────────────────────────────────────────────────────

const TRAVEL_DESTINATIONS = {
  LONDON: ['GENEVA', 'NEW_YORK', 'DUBAI'],
  GENEVA: ['LONDON', 'DUBAI', 'NEW_YORK'],
  HOUSTON: ['NEW_YORK', 'CHICAGO', 'LONDON'],
  SINGAPORE: ['DUBAI', 'SHANGHAI', 'LONDON'],
  NEW_YORK: ['LONDON', 'CHICAGO', 'HOUSTON'],
  DUBAI: ['LONDON', 'SINGAPORE', 'GENEVA'],
  CHICAGO: ['NEW_YORK', 'HOUSTON', 'LONDON'],
  SHANGHAI: ['SINGAPORE', 'DUBAI', 'LONDON'],
  SAO_PAULO: ['NEW_YORK', 'LONDON', 'CHICAGO'],
  LAGOS: ['LONDON', 'DUBAI', 'NEW_YORK'],
}

export function travelDestinationsFor(cityId) {
  return (TRAVEL_DESTINATIONS[cityId] || []).slice(0, 3)
}

export function travelPayload(cityId, destinationId) {
  return {
    id: `travel_${cityId}_${destinationId}`,
    fromCity: cityId,
    toCity: destinationId,
    durationDays: 3,
    energyCost: 15,
    reward: { knowledge: 2, lpRelationship: 5 },
    pitch: `Three days in ${destinationId.replace('_', ' ')}. Meeting with a local LP. You'll lose a market window but gain a relationship + market intel.`,
  }
}

// ─── Apartment ─────────────────────────────────────────────────────────

export const APARTMENTS = {
  LONDON:   [{ id: 'mayfair_loft',   label: 'Mayfair loft',          cost: 750_000, moodBoost: 8 }, { id: 'shoreditch_flat', label: 'Shoreditch flat', cost: 350_000, moodBoost: 4 }],
  NEW_YORK: [{ id: 'tribeca_loft',   label: 'Tribeca loft',          cost: 1_200_000, moodBoost: 10 }, { id: 'brooklyn_brownstone', label: 'Brooklyn brownstone', cost: 600_000, moodBoost: 6 }],
  GENEVA:   [{ id: 'lakeside_villa', label: 'Lakeside villa',        cost: 1_800_000, moodBoost: 12 }, { id: 'eaux_vives_flat',  label: 'Eaux-Vives flat',    cost: 500_000, moodBoost: 5 }],
  HOUSTON:  [{ id: 'river_oaks',     label: 'River Oaks house',      cost: 800_000, moodBoost: 9 }, { id: 'midtown_condo',    label: 'Midtown condo',      cost: 250_000, moodBoost: 4 }],
  SINGAPORE:[{ id: 'sentosa_cove',   label: 'Sentosa Cove villa',    cost: 1_500_000, moodBoost: 10 }, { id: 'tiong_bahru',     label: 'Tiong Bahru walk-up', cost: 400_000, moodBoost: 5 }],
  DUBAI:    [{ id: 'palm_villa',     label: 'Palm Jumeirah villa',   cost: 2_000_000, moodBoost: 11 }, { id: 'difc_apartment',  label: 'DIFC apartment',      cost: 450_000, moodBoost: 5 }],
  CHICAGO:  [{ id: 'lincoln_park',   label: 'Lincoln Park house',    cost: 700_000, moodBoost: 8 }, { id: 'west_loop',        label: 'West Loop loft',      cost: 300_000, moodBoost: 4 }],
  SHANGHAI: [{ id: 'french_concession', label: 'French Concession flat', cost: 600_000, moodBoost: 7 }, { id: 'pudong_high_rise', label: 'Pudong high-rise',  cost: 320_000, moodBoost: 4 }],
  SAO_PAULO:[{ id: 'jardins',        label: 'Jardins penthouse',     cost: 500_000, moodBoost: 8 }, { id: 'vila_madalena',    label: 'Vila Madalena flat',  cost: 220_000, moodBoost: 4 }],
  LAGOS:    [{ id: 'banana_island',  label: 'Banana Island villa',   cost: 900_000, moodBoost: 9 }, { id: 'ikoyi_apartment',  label: 'Ikoyi apartment',     cost: 280_000, moodBoost: 4 }],
}

export function apartmentsFor(cityId) {
  return APARTMENTS[cityId] || []
}
