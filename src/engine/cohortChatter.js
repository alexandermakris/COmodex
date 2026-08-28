// cohortChatter.js — Career 50 #1, #5: cohort NPC voice + gossip.
//
// Mid-day flash messages and weekly gossip. NPCs say things about the
// player's trades, their own trades, and each other. Personality-keyed.
// All client-side, deterministic from cohort + day.

import { mulberry32 } from './prng.js'

// Per-personality message banks. Each pulled randomly on trigger.
const TRADE_REACTIONS = {
  steady: {
    you_win: ["Nice tape read.", "Conservatively done.", "That's the right size for that conviction."],
    you_loss: ["Tough one. Walk it off.", "Stop should've been tighter. You know that.", "These happen."],
    self_win: ["Quiet win. I'll take it.", "Stayed disciplined. That's the only way I know how.", "Boring works."],
    self_loss: ["Knew the size was right. Trade was wrong.", "Small loss. Tomorrow.", "Cost of doing business."],
  },
  cowboy: {
    you_win: ["NICE. Big one!", "Now THAT is a trade.", "You sized it. That's why."],
    you_loss: ["Should've doubled down.", "Hesitated. Don't.", "Conviction or get out, that's it."],
    self_win: ["MASSIVE.", "Told you I was right.", "Pressed it. Worked."],
    self_loss: ["Took it on the chin. Next one's bigger.", "Wrong, but loudly.", "Cost of being aggressive."],
  },
  contrarian: {
    you_win: ["Lucky. The crowd was on your side.", "Don't get used to consensus working.", "I'd have faded you."],
    you_loss: ["The consensus broke. I told you.", "Crowd trades fail.", "You were positioned with everyone else."],
    self_win: ["Faded the herd. As I always do.", "Everyone else was wrong.", "The crowd is the trade I take the other side of."],
    self_loss: ["Early. Not wrong.", "The market is irrational longer than I'd hoped.", "I'll fade them again tomorrow."],
  },
  trend: {
    you_win: ["Trend was clear. Good follow.", "You read the moving average.", "Riding the wave."],
    you_loss: ["Trend was breaking. You missed the signal.", "Got chopped.", "These reversals always cut deepest."],
    self_win: ["The SMA crossed. I followed.", "Trend-followed into the win.", "Simple system. Works most days."],
    self_loss: ["False breakout. Filter wasn't tight enough.", "Trend lied today.", "Re-fit the system tonight."],
  },
  erratic: {
    you_win: ["Coin came up heads.", "I had no idea what was happening.", "Random win for both of us."],
    you_loss: ["I was about to do the opposite.", "Coin was tails today.", "Neither of us saw that coming."],
    self_win: ["I made a trade. It worked!", "Beginner's luck again.", "No idea why that worked."],
    self_loss: ["I made a trade. It didn't work.", "Will I learn? Probably not.", "Coin came up tails."],
  },
}

const GOSSIP_TEMPLATES = [
  (a, b) => `${a}: "${b} has been quiet this week. I think they're trying something new."`,
  (a, b) => `${a}: "${b} keeps doubling down on metals. Going to blow up one of these days."`,
  (a, b) => `${a}: "Have you seen ${b}'s book this quarter? Half the position size of the rest of us."`,
  (a, b) => `${a}: "${b} is having lunch with the MD again. Watch that one."`,
  (a, b) => `${a}: "Don't trust ${b}'s recommendations. Last three were chop."`,
  (a, b) => `${a}: "${b} stayed late on Friday. Either they've got a thesis or they're in trouble."`,
  (a, b) => `${a}: "I heard ${b} is getting calls from a competitor."`,
  (a, b) => `${a}: "${b} called the move on copper. Don't mention it though, they're insufferable about it."`,
]

const LUNCH_INVITATIONS = [
  (a) => `${a} swings by your desk: "Pret? I'm starving."`,
  (a) => `${a} pings you: "Lunch downstairs in ten?"`,
  (a) => `${a} catches you at the lift: "Grab a sandwich with me — I want to ask you something."`,
  (a) => `${a} texts: "Drinks Friday? The Lyon's at 6."`,
]

const NIGHT_OUT = [
  (a) => `${a}: "Pub after close? The Cock & Bull, like usual."`,
  (a, r = Math.random) => `${a}: "Drinks at the Lyon's. ${r() > 0.5 ? 'Eleni' : 'Marcus'} is buying."`,
  (a) => `${a}: "Karaoke night. I know, I know. But the desk needs it."`,
]

function pick(arr, rng = Math.random) { return arr[Math.floor(rng() * arr.length)] }

// Generate a flash reaction from a random cohort member to a player trade close.
// payload: { pnl, direction, commodityId }
export function chatterForPlayerTrade(cohort, payload, rng = Math.random) {
  if (!cohort?.members?.length) return null
  const others = cohort.members.filter(m => !m.isPlayer)
  if (others.length === 0) return null
  const speaker = pick(others, rng)
  const bank = TRADE_REACTIONS[speaker.personality] || TRADE_REACTIONS.steady
  const lines = payload.pnl >= 0 ? bank.you_win : bank.you_loss
  return {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    speakerId: speaker.id,
    speakerName: speaker.name,
    speakerPersonality: speaker.personality,
    text: pick(lines),
    kind: payload.pnl >= 0 ? 'you_win' : 'you_loss',
    at: Date.now(),
  }
}

// Generate a flash about a cohort NPC's own trade (occasional ambient).
export function chatterForNpcSelf(cohort, npcId = null, rng = Math.random) {
  if (!cohort?.members?.length) return null
  const others = cohort.members.filter(m => !m.isPlayer)
  if (others.length === 0) return null
  const speaker = npcId ? others.find(m => m.id === npcId) : pick(others, rng)
  if (!speaker) return null
  const bank = TRADE_REACTIONS[speaker.personality] || TRADE_REACTIONS.steady
  const win = rng() > 0.5
  const lines = win ? bank.self_win : bank.self_loss
  return {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    speakerId: speaker.id,
    speakerName: speaker.name,
    speakerPersonality: speaker.personality,
    text: pick(lines),
    kind: win ? 'self_win' : 'self_loss',
    at: Date.now(),
  }
}

// Weekly gossip — speaker talks about another cohort member.
export function gossipForWeek(cohort, weekIndex) {
  if (!cohort?.members?.length || cohort.members.length < 3) return null
  const rng = mulberry32(cohort.seed + weekIndex * 7)
  const others = cohort.members.filter(m => !m.isPlayer)
  if (others.length < 2) return null
  const speaker = pick(others, rng)
  const target = pick(others.filter(o => o.id !== speaker.id), rng)
  const template = pick(GOSSIP_TEMPLATES, rng)
  return {
    id: `gossip_${weekIndex}`,
    speakerId: speaker.id,
    speakerName: speaker.name,
    targetId: target.id,
    targetName: target.name,
    text: template(speaker.name.split(' ')[0], target.name.split(' ')[0]),
    weekIndex,
    at: Date.now(),
  }
}

export function lunchInvitation(cohort, weekIndex) {
  if (!cohort?.members?.length) return null
  const rng = mulberry32(cohort.seed + weekIndex * 3 + 11)
  const others = cohort.members.filter(m => !m.isPlayer)
  if (others.length === 0) return null
  const inviter = pick(others, rng)
  const template = pick(LUNCH_INVITATIONS, rng)
  return {
    id: `lunch_${weekIndex}`,
    inviterId: inviter.id,
    inviterName: inviter.name,
    text: template(inviter.name.split(' ')[0]),
    kind: 'lunch',
    weekIndex,
  }
}

export function nightOutInvitation(cohort, weekIndex) {
  if (!cohort?.members?.length) return null
  const rng = mulberry32(cohort.seed + weekIndex * 5 + 17)
  const others = cohort.members.filter(m => !m.isPlayer)
  if (others.length === 0) return null
  const inviter = pick(others, rng)
  const template = pick(NIGHT_OUT, rng)
  return {
    id: `night_${weekIndex}`,
    inviterId: inviter.id,
    inviterName: inviter.name,
    text: template(inviter.name.split(' ')[0], rng),
    kind: 'drinks',
    weekIndex,
  }
}
