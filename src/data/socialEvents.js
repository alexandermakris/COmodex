// Social calendar events — appear 1-2x/week, player chooses to attend or decline.
// Attending costs energy but builds relationships, surfaces intel, boosts social capital.

export const SOCIAL_EVENTS = [
  {
    id: 'industry_dinner',
    title: 'Commodities Desk Dinner',
    type: 'Dinner',
    description: 'The desk has booked a table. Brokers, a couple of clients, and the senior traders will be there. These dinners are where the real conversations happen.',
    energyCost: 20,
    relBonus: 2,
    socialBonus: 8,
    intelChance: true,
    knowledgeBonus: 0
  },
  {
    id: 'conference_panel',
    title: 'Energy Markets Forum — Panel Discussion',
    type: 'Conference',
    description: 'A full-day conference. You\'ve been given a seat at the afternoon panel on supply disruption risk. Half the London trading community will be in the audience.',
    energyCost: 25,
    relBonus: 3,
    socialBonus: 12,
    intelChance: true,
    knowledgeBonus: 3
  },
  {
    id: 'broker_golf',
    title: 'Golf Day — Prestige Broker Invite',
    type: 'Golf',
    description: 'An invitation to a broker golf day. Eighteen holes, then dinner. You\'ll spend four hours with a portfolio manager and two senior traders from rival desks.',
    energyCost: 30,
    relBonus: 4,
    socialBonus: 10,
    intelChance: true,
    knowledgeBonus: 0
  },
  {
    id: 'client_lunch',
    title: 'Client Lunch — One-on-One',
    type: 'Lunch',
    description: 'Your client has asked for a one-on-one. A quiet restaurant near their office. They want your unfiltered view on the market, not a deck.',
    energyCost: 15,
    relBonus: 3,
    socialBonus: 5,
    intelChance: false,
    knowledgeBonus: 1
  },
  {
    id: 'desk_drinks',
    title: 'Friday Floor Drinks',
    type: 'Social',
    description: 'It\'s been a long week. The desk is heading to the pub — nothing formal, nothing required. But these are the conversations you can\'t have in the office.',
    energyCost: 10,
    relBonus: 1,
    socialBonus: 6,
    intelChance: false,
    knowledgeBonus: 0
  },
  {
    id: 'alumni_event',
    title: 'University Alumni Evening',
    type: 'Networking',
    description: 'Your alumni association has organised a drinks evening. Fifteen people from your graduating year now work in finance. Unexpected connections always emerge at these.',
    energyCost: 15,
    relBonus: 2,
    socialBonus: 7,
    intelChance: false,
    knowledgeBonus: 2
  },
  {
    id: 'book_launch',
    title: 'Market Memoir Launch Event',
    type: 'Cultural',
    description: 'A former Goldman MD has written a book about the 2008 crisis. The launch is tonight — drinks, a short reading, and a Q&A. The guest list is serious.',
    energyCost: 12,
    relBonus: 1,
    socialBonus: 4,
    intelChance: false,
    knowledgeBonus: 4
  },
  {
    id: 'charity_gala',
    title: 'Finance Industry Charity Gala',
    type: 'Gala',
    description: 'Black tie. Three hundred people. The who\'s-who of London commodities. Attending signals you\'re part of the ecosystem. Not attending signals nothing.',
    energyCost: 20,
    relBonus: 2,
    socialBonus: 15,
    intelChance: false,
    knowledgeBonus: 0
  },
  {
    id: 'morning_run',
    title: 'Desk Morning Run — Regents Park',
    type: 'Sport',
    description: 'Your desk analyst has organised a 6am run. Twelve people said yes. Running 5k with someone tells you more about them than six months of morning meetings.',
    energyCost: 8,
    relBonus: 2,
    socialBonus: 3,
    intelChance: false,
    knowledgeBonus: 0
  },
  {
    id: 'research_briefing',
    title: 'Private Research Briefing',
    type: 'Research',
    description: 'An independent energy research house has invited you to a closed-door briefing on their supply outlook. Off the record. No press. The data isn\'t public.',
    energyCost: 10,
    relBonus: 0,
    socialBonus: 2,
    intelChance: true,
    knowledgeBonus: 5
  }
]

// Roll a social event for today (~15% chance, once per day)
export function rollSocialEvent(state, rng = Math.random) {
  if (state.socialEventToday) return null
  // Don't fire on weekends (optional — we can fire anyway)
  if (rng() > 0.15) return null
  const pool = SOCIAL_EVENTS
  const idx = Math.floor((state.seed + state.dayIndex * 7) % pool.length)
  const rotated = pool[idx]
  // Avoid repeating the same event within 5 days
  const recentIds = (state.recentSocialEvents || []).slice(-5)
  if (recentIds.includes(rotated.id)) {
    const alt = pool[(idx + 1) % pool.length]
    return alt
  }
  return rotated
}
