// Ambient city events. Low-stakes flavour lines that appear in a ticker/feed
// to make cities feel inhabited. Pulled by the daily step with ~50% probability.
// These never directly change variables/prices — they hook into the consequence
// log as 'ambient' kind so the morning brief can occasionally reference them.

import { mulberry32 } from './prng.js'

const AMBIENT = {
  LONDON: [
    'A Tube strike closes the Central line. Analysts trudge in from Liverpool Street.',
    'Rain on Leadenhall. The Lloyd\'s coffee queue is longer than the cashflow statement.',
    'A Mayfair MD posts a Porsche. Three junior traders screenshot it to WhatsApp.',
    'The FT runs a think-piece on the end of hedge funds. Nobody reads past the headline.',
    'Canary Wharf is quiet. Half the book is in Verbier.',
    'A black cab driver lectures a Goldman VP on gilts.',
    'BoE leaks a deputy governor speech — sparse on surprises.',
    'Borough Market truffles have doubled year-on-year.'
  ],
  GENEVA: [
    'Fog over the lake. The jet d\'eau is off again.',
    'A Glencore trader is spotted buying a Patek without checking the price.',
    'An OPEC delegate\'s plane is on the Ge airport tarmac — nobody confirms who.',
    'A shipping broker faxes — yes, faxes — a letter of credit.',
    'Fondue night at Chez Boubier. Half the trading floor, no phones.',
    'The SECO revises GDP. The franc shrugs.',
    'A bank holiday we all forgot about halves the trading floor.',
    'UN Geneva hosts a climate side-event. A lobbyist buys thirty coffees.'
  ],
  SINGAPORE: [
    'Sentosa bay is quiet. A VLCC idles at anchor waiting for discharge.',
    'Humidity at 92%. The office AC rattles.',
    'A Shenton Way rumour: a Chinese teapot refinery is undercutting Dated Brent.',
    'A Tanjong Pagar durian stall has a queue of four hedge-fund analysts.',
    'PSA port handles record container volume. Freight desk is buzzing.',
    'A late-night call from Shanghai about coking coal. Nobody sleeps well.',
    'Raffles Place lunchtime: someone orders fifteen laksas for the desk.',
    'A typhoon warning for the South China Sea. Voyage desk reroutes.'
  ],
  DUBAI: [
    'DMCC tower hums. A trader orders a bespoke suit to his desk.',
    '45°C outside. Marina cafés are empty until 8pm.',
    'A Saudi delegation lands at DXB — rumour, no press.',
    'The call to prayer from Business Bay. The office goes briefly quiet.',
    'A Riyadh-sourced tanker cargo is "missing." It shows up in Ras Tanura.',
    'Gold souk dealers swap stories about a 400kg Swiss bar run.',
    'Emirates flies a new cargo route Dubai-Nairobi. Freight rates soften.',
    'A Bahraini counterparty insists on closing the trade over shisha.'
  ],
  HOUSTON: [
    'Oil & Gas Council at the St. Regis. Half the Permian is there.',
    'A Cushing tank farm sends a notice of delayed receipts.',
    'Thunderstorm warning for LaPorte. The terminal pauses loading.',
    'A Midland rancher calls. He\'s got 800 acres and wants to lease mineral rights.',
    'The Texas ERCOT grid wobbles. NatGas desk grows hair.',
    'Houston Rodeo week. Nothing official gets done.',
    'A Louisiana LNG cargo gets diverted mid-ocean — buyer default.',
    'An EIA drilling report comes in 4 rigs below consensus.'
  ]
}

export function pickAmbientEvent(cityId, seed, day) {
  const pool = AMBIENT[cityId] || []
  if (pool.length === 0) return null
  const rng = mulberry32((seed + day * 13) >>> 0)
  return pool[Math.floor(rng() * pool.length)]
}

// Roll once per day per city: 55% chance an ambient line fires for the
// player's current city, 18% for each other city (kept shorter in UI).
export function rollAmbient(state) {
  const rng = mulberry32((state.seed + state.dayIndex * 19) >>> 0)
  const entries = []
  for (const cityId of Object.keys(AMBIENT)) {
    const prob = cityId === state.cityId ? 0.55 : 0.18
    if (rng() < prob) {
      const text = pickAmbientEvent(cityId, state.seed + cityId.length, state.dayIndex)
      if (text) entries.push({ day: state.dayIndex, cityId, text })
    }
  }
  return entries
}
