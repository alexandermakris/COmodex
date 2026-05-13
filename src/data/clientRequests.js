// Client request templates — F6
// Physical market players call the desk with hedging / trading requests.
// Player can accept (opens a position target) or decline.
// If fulfilled profitably by deadline, bonus cash + prestige.

export const CLIENT_REQUEST_TEMPLATES = [
  {
    id: 'airline_jet',
    clientName: 'Emirates Aviation Treasury',
    commodity: 'CRUDE',
    direction: 'short',   // they want downside protection on jet fuel (inverse crude proxy)
    description: 'Emirates needs crude downside protection ahead of their Q2 fuel budget. They\'re asking us to run a short crude hedge on their behalf.',
    bonus: 8000,
    deadlineDays: 7,
    minSize: 10
  },
  {
    id: 'refiner_crude',
    clientName: 'BP Refining Desk',
    commodity: 'CRUDE',
    direction: 'long',
    description: 'BP\'s Rotterdam refinery is looking to lock in crude at current prices before the OPEC window. They want a long crude position established this week.',
    bonus: 6000,
    deadlineDays: 5,
    minSize: 8
  },
  {
    id: 'copper_manufacturer',
    clientName: 'Siemens Energy Procurement',
    commodity: 'COPPER',
    direction: 'long',
    description: 'Siemens procurement is nervous about copper availability for their transformer build program. They want a forward long established before the PMI print.',
    bonus: 5000,
    deadlineDays: 6,
    minSize: 8
  },
  {
    id: 'gold_sovereign',
    clientName: 'Gulf Sovereign Wealth Fund',
    commodity: 'GOLD',
    direction: 'long',
    description: 'A Gulf SWF is looking to rotate reserve allocations into gold ahead of a Fed decision. They want the trade established quietly.',
    bonus: 7000,
    deadlineDays: 8,
    minSize: 10
  },
  {
    id: 'wheat_food',
    clientName: 'UN World Food Programme',
    commodity: 'WHEAT',
    direction: 'long',
    description: 'WFP is looking to hedge wheat costs for their procurement program. They need long exposure established before the Black Sea disruption report.',
    bonus: 5500,
    deadlineDays: 5,
    minSize: 8
  },
  {
    id: 'gas_utility',
    clientName: 'National Grid Treasury',
    commodity: 'NATGAS',
    direction: 'long',
    description: 'National Grid wants to hedge winter gas procurement costs. They\'re asking for a long natgas position established before the EIA storage print.',
    bonus: 6500,
    deadlineDays: 7,
    minSize: 10
  },
  {
    id: 'copper_ev',
    clientName: 'Tesla Procurement',
    commodity: 'COPPER',
    direction: 'long',
    description: 'Tesla\'s battery procurement team wants copper exposure locked in ahead of their gigafactory expansion announcement. Discreet, no front-running.',
    bonus: 7500,
    deadlineDays: 6,
    minSize: 10
  }
]

// Roll for a new client request (called from STEP_MARKET every ~15 days on average)
export function rollClientRequest(state) {
  if (state.clientRequest) return null  // one at a time
  if (Math.random() > 1/15) return null  // ~1/15 chance per day
  const pool = CLIENT_REQUEST_TEMPLATES
  const req = pool[Math.floor(Math.random() * pool.length)]
  return {
    ...req,
    id: `cr-${req.id}-${state.dayIndex}`,
    issuedDay: state.dayIndex,
    deadline: state.dayIndex + req.deadlineDays,
    accepted: false
  }
}
