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
  ],
  // Career bible Feature 12 — City Flair. The 5 newer cities (added when
  // the roster grew from 5 → 10) needed their own ambient pools so each
  // city feels physically different to play in.
  CHICAGO: [
    'A bitter wind off the lake. Half the floor wears the office puffer.',
    'A trader\'s burrito from Antique Taco gets passed around the desk.',
    'A CME bell-ringing photo lands in the Tribune feed. Old guard groans.',
    'A Cubs day game half-empties the floor at 13:00.',
    'The CME risk team requests a position drawdown — voluntary, of course.',
    'A WGN reporter spotted in the lobby. Nobody admits to giving the quote.',
    'A Sears Tower hotdog vendor recommends a soybean trade. Nobody bets against him.',
    'A snowstorm halves the floor. The L is suspended again.',
  ],
  NEW_YORK: [
    'A car-service driver claims to have driven all the heads of NYMEX.',
    'A One World Trade view: a sea of red on the screens — copper got hit.',
    'A Citi MD is at the corner deli ordering the same egg-and-cheese as the analyst.',
    'A NYC marathon Sunday. Three traders have hangovers and one has bib pride.',
    'The G train is down. Three Brooklyn-based analysts work remote and nobody notices.',
    'A Bryant Park reading-room rumour: PIMCO is rotating into commodities.',
    'A pre-FOMC silence in the office. You can hear the AC.',
    'An ICE US power-traders private dinner uptown. Half the floor is invited; none confirm.',
  ],
  SHANGHAI: [
    'Lujiazui at sunset. The Pearl Tower pulses. Iron ore is bid.',
    'A Tier-1 city official\'s schedule leaks — a refinery inspection in Shandong.',
    'A teahouse meeting near Xintiandi runs long. Two desks are absent until 16:00.',
    'A typhoon track shifts south. The CFRA reroutes a copper cargo.',
    'A SHFE morning auction sets the day. Three desks read it the same way and lose.',
    'A state-bank desk is bid copper in size. Nobody asks why.',
    'A Pudong floor leases a new building. Rivals notice.',
    'An evening rain. A bowl of xiao long bao for a junior who survived month-end.',
  ],
  SAO_PAULO: [
    'Avenida Paulista traffic. A trader gives up and works from a café.',
    'A B3 morning call — the BRL fixed weaker than the desk modelled.',
    'A surprise CONAB report on soy yields. Three desks pivot inside an hour.',
    'A barbecue rumour that a Mato Grosso fazendeiro is hedging early. Sugar gets bid.',
    'A Vale earnings whisper at the lift. The iron-ore book breathes in.',
    'A bossa nova drifts from a Vila Madalena bar. Two traders take the long way home.',
    'A flight to Asunción delayed. A Paraguay grains trip is rescheduled.',
    'A Carnaval week. Volume drops 40% but nobody says it out loud.',
  ],
  LAGOS: [
    'A Bonny Light cargo loading at the export terminal. The premium narrows overnight.',
    'A Third Mainland Bridge jam. The MD calls in for the meeting from a stationary car.',
    'A generator hiccup. The trading floor goes dark for nine seconds.',
    'A Victoria Island lunch at the same spot as the NNPC desk. Nobody pretends not to notice.',
    'A power-cut overnight in Apapa delays a barge. The crude desk swears in three languages.',
    'A heavy harmattan haze rolls in from the Sahara. Flight delays compound.',
    'A Nollywood crew is shooting on the floor next door. The crude desk stares.',
    'A Naira fix surprise. The MD asks for a 30-minute position freeze.',
  ],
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
