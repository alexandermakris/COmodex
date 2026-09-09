// Career Mode roguelite — character archetypes.
// Each archetype shapes starting stats, capital, MD relationship, event affinities,
// and grants a unique "specialAbility" mechanic.
//
// Consumed by:
//   - src/state/store.jsx (newCareer applies startStats, startCash, startMdRel)
//   - src/components/RunSetup.jsx (selector grid — shows emoji/name/tagline/
//     description/stats only; specialAbility text is NOT rendered there, so
//     an unwired ability below is unused content, not a broken promise)
//   - src/engine/careerEventEngine.js can read eventAffinity to weight categories.
//
// specialAbility wiring status:
//   networker "Inside Track" — WIRED. store.jsx gates START_DAY's tip push
//     (into intelHints, every 5+ days) behind a direct
//     `state.runState?.archetypeId === 'networker'` check.
//   mercenary "Cold Blooded" — WIRED. engine/dayStep/personalMetricsStep.js
//     halves the loss-driven wellbeing hit for mercenaries.
//   analyst   "Deep Dive"    — NOT WIRED. No reducer, UI, or research
//     surface currently applies an energy discount for analysts.
//   instinct  "Sixth Sense"  — NOT WIRED. No reducer or UI currently surfaces
//     this ability.
//   quant     "Algorithm"    — NOT WIRED. No morning-brief display of
//     archetype perks exists anywhere in the UI yet.

export const ARCHETYPES = [
  {
    id: 'instinct',
    name: 'The Instinct Trader',
    tagline: 'Trades the gut. Lives the swing.',
    description:
      "You don't read 50-page reports. You read the tape. P&L is volatile, but when you're hot, nobody touches you. Gut-feel events fire more often, and you naturally start with more risk appetite — and less academic baggage.",
    emoji: '🎯',
    startStats: { ret: 0, risk: 18, decision: 14, knowledge: 8 },
    startCash: 0,
    startMdRel: 0,
    traits: ['gut', 'aggressive', 'volatile'],
    eventAffinity: { gut: 1.5, analytical: 0.7, people: 1.0 },
    specialAbility: {
      name: 'Sixth Sense',
      description: "Once per run, peek at tomorrow's price move on a single commodity.",
      unlockRank: 'intern'
    }
  },
  {
    id: 'analyst',
    name: 'The Analyst',
    tagline: 'Models first. Conviction always.',
    description:
      "You start slow. The desk laughs at your spreadsheets. But knowledge compounds 1.5x faster, and by mid-career nobody can match your edge. Late-game powerhouse — if you survive the early days.",
    emoji: '📊',
    startStats: { ret: 0, risk: 8, decision: 10, knowledge: 30 },
    startCash: 0,
    startMdRel: 0,
    traits: ['analytical', 'methodical', 'patient'],
    eventAffinity: { analytical: 1.5, gut: 0.7, people: 0.9 },
    specialAbility: {
      name: 'Deep Dive',
      description: 'Research actions cost 50% less energy.',
      unlockRank: 'intern'
    }
  },
  {
    id: 'networker',
    name: 'The Networker',
    tagline: 'Edge is who, not what.',
    description:
      "Your book is thin, but your phone never stops. Every colleague knows your name on day one. Relationship events fire 2x more often. The desk runs on rumours — and you start most of them.",
    emoji: '🤝',
    startStats: { ret: 0, risk: 10, decision: 12, knowledge: 6 },
    startCash: -5_000,
    startMdRel: 1,
    traits: ['social', 'relationship', 'connected'],
    eventAffinity: { people: 2.0, analytical: 0.8, gut: 1.0 },
    specialAbility: {
      name: 'Inside Track',
      description: 'Once per week, get a tip from a colleague on an active commodity.',
      unlockRank: 'intern'
    }
  },
  {
    id: 'mercenary',
    name: 'The Mercenary',
    tagline: 'Money in. Money out. No friends.',
    description:
      "You walked in with a fat signing bonus and zero illusions. Extra capital, but the MD doesn't trust you — every move is watched. Your edge is detachment: losses don't break you the way they break others.",
    emoji: '💰',
    startStats: { ret: 0, risk: 14, decision: 12, knowledge: 10 },
    startCash: 25_000,
    startMdRel: -3,
    traits: ['cold', 'opportunist', 'detached'],
    eventAffinity: { gut: 1.1, analytical: 1.0, people: 0.6 },
    specialAbility: {
      name: 'Cold Blooded',
      description: 'Trading losses inflict 50% less mood/wellbeing damage.',
      unlockRank: 'intern'
    }
  },
  {
    id: 'quant',
    name: 'The Quant',
    tagline: 'The market is a function. You wrote it.',
    description:
      "Numbers, not narratives. People-events bore you (and barely move the needle), but every successful trade teaches you 50% more. Methodical, mathematical, and a little inhuman.",
    emoji: '🧮',
    startStats: { ret: 0, risk: 9, decision: 11, knowledge: 22 },
    startCash: 0,
    startMdRel: 0,
    traits: ['mathematical', 'systematic', 'cold'],
    eventAffinity: { analytical: 1.4, gut: 0.9, people: 0.5 },
    specialAbility: {
      name: 'Algorithm',
      description: 'See one extra hint variable per day in the morning brief.',
      unlockRank: 'intern'
    }
  }
]

export function getArchetype(id) {
  return ARCHETYPES.find(a => a.id === id) || ARCHETYPES[0]
}
