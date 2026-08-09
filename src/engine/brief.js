// Procedurally-generated morning brief. Reads current variable state and
// recent price action and writes a desk-voice paragraph that is *actually*
// consistent with what the simulation is doing.

import { COMMODITIES } from './commodities.js'
import { VARIABLES } from './variables.js'
import { deskPoolForFirm } from '../data/firms.js'
import { briefConsequenceLine, activeConsequences } from './consequences.js'
import { characterByRole, CHARACTERS } from '../data/characters.js'
import { leaderboard } from './rivals.js'
import { playerSpecialisation, generateEdgeIntel } from './specialisation.js'
import { getEra } from '../data/eras.js'
import { pickLegacyTraderByCommodity, pickLegacyTrader } from './legacyTraders.js'

function trend(history, n = 7) {
  const arr = history.slice(-n)
  if (arr.length < 2) return 0
  return (arr[arr.length-1].price - arr[0].price) / arr[0].price
}

function fmt(p) { return p >= 100 ? p.toFixed(2) : p.toFixed(3) }

const HEADLINES = {
  CRUDE: [
    s => `Crude ${trendVerb(s.trend.CRUDE)} into the open. ${s.opec < 80 ? 'Compliance signals out of Baghdad are slipping.' : s.opec > 90 ? 'Compliance is unusually tight.' : 'Compliance is mid-range.'} ${s.geo > 6 ? 'Geopolitical premium remains elevated.' : 'Geopolitical premium is contained.'}`,
    s => `WTI ${trendVerb(s.trend.CRUDE)} on the week. Refinery utilisation at ${s.refinery.toFixed(0)}%. ${s.eia > 1 ? 'Inventory builds are starting to weigh.' : s.eia < -1 ? 'Inventory draws are bullish on the surface.' : 'Inventory data is mixed.'}`
  ],
  NATGAS: [
    s => `Henry Hub ${trendVerb(s.trend.NATGAS)}. Storage is ${s.storage > 5 ? 'comfortable' : s.storage < -5 ? 'tight versus seasonal norms' : 'in line with average'}. HDD index reading ${s.hdd.toFixed(0)} suggests ${s.hdd > 25 ? 'firm heating demand' : 'soft heating demand'}.`,
    s => `Gas markets ${trendVerb(s.trend.NATGAS)}. LNG export utilisation at ${s.lng.toFixed(0)}%. ${s.indDemand > 105 ? 'Industrial demand is firm.' : 'Industrial demand is unremarkable.'}`
  ],
  GOLD: [
    s => `Gold ${trendVerb(s.trend.GOLD)} as real rates ${s.realRate < 1 ? 'soften' : 'stay firm'}. CB buying pace running ${s.cbBuying.toFixed(0)} t/yr. ${s.geo > 6 ? 'Safe-haven bid is active.' : 'No major safe-haven catalyst overnight.'}`,
    s => `Bullion ${trendVerb(s.trend.GOLD)} into the open. Inflation expectations at ${s.inflation.toFixed(2)}%. The trade is ${s.usd > 105 ? 'fighting a strong USD' : 'helped by a softer USD'}.`
  ],
  COPPER: [
    s => `Copper ${trendVerb(s.trend.COPPER)} with Chinese PMI at ${s.pmi.toFixed(1)}. Mining disruption index at ${s.mineDisrupt.toFixed(1)}. ${s.infra > 105 ? 'Infrastructure spending is supportive.' : 'Infrastructure backdrop is muted.'}`
  ],
  WHEAT: [
    s => `Wheat ${trendVerb(s.trend.WHEAT)} on the week. Black Sea disruption reading ${s.blackSea.toFixed(1)}. Harvest yield index at ${s.harvest.toFixed(0)}. ${s.foodAlert > 2 ? 'Food security alert is elevated.' : ''}`.trim()
  ]
}

function trendVerb(t) {
  if (t > 0.025) return 'has rallied'
  if (t > 0.005) return 'has drifted higher'
  if (t < -0.025) return 'has slumped'
  if (t < -0.005) return 'has drifted lower'
  return 'is range-bound'
}

// Every variable the HEADLINES templates read, with sane mid-range
// defaults. Older or partially-migrated saves can miss entries in
// state.variables; without these, template interpolation crashes on
// undefined.toFixed (seen as "[DailyLoop] render error" on fresh saves).
export const VARIABLE_DEFAULTS = {
  opec: 85, geo: 5, refinery: 90, eia: 0, storage: 0, hdd: 20, lng: 85,
  indDemand: 100, realRate: 1.5, cbBuying: 800, inflation: 2.5, usd: 100,
  pmi: 50, mineDisrupt: 2, infra: 100, blackSea: 3, harvest: 100, foodAlert: 1,
}

export function generateBrief(state) {
  const v = { ...VARIABLE_DEFAULTS, ...(state.variables || {}) }
  // recent trends
  const trend = {}
  for (const k of Object.keys(COMMODITIES)) {
    trend[k] = trend7(state.history?.priceHistory?.[k] || [])
  }
  const ctx = { ...v, trend }
  // pick commodities to comment on. HEADLINES only covers the original 5
  // (CRUDE, NATGAS, GOLD, COPPER, WHEAT) — filter both focus and "others"
  // through HEADLINES so newer commodities (which the roster grew to 30)
  // don't crash here when picked.
  //
  // Career v2 — also constrain to the player's firm commodity pool when
  // present, so the brief stops mentioning commodities the player can't
  // actually trade at their desk.
  // Career v2 — derive pool from the player's firm; null means no filter
  // (older saves without firmId fall through unchanged).
  const pool = state.firmId
    ? deskPoolForFirm(state.firmId)
    : null
  const inPool = (k) => !pool || pool.includes(k)
  const focus = (state.city.focus || ['CRUDE','GOLD']).filter(k => HEADLINES[k] && inPool(k))
  const picks = []
  for (const f of focus) picks.push(f)
  const others = Object.keys(HEADLINES).filter(k => !picks.includes(k) && inPool(k))
  // Sort others by absolute trend, take the most interesting one
  others.sort((a,b) => Math.abs(trend[b] || 0) - Math.abs(trend[a] || 0))
  if (others.length > 0) picks.push(others[0])
  // If pool filtering left us with nothing, fall back to whatever HEADLINES
  // has so the brief never renders empty.
  if (picks.length === 0) picks.push('CRUDE')

  const lines = picks.map(k => {
    const opts = HEADLINES[k]
    const idx = Math.floor((state.dayIndex + k.length) % opts.length)
    return opts[idx](ctx)
  })

  // City-specific market context line
  const cityContextLines = {
    LONDON:    `Brent and metals dominate the desk this morning. Geneva macro desks are watching USD closely.`,
    GENEVA:    `Macro flows from Zurich are shaping the cross-commodity picture. Watch real rates.`,
    SINGAPORE: `Asian session set the tone. LNG spot pricing and copper premiums led overnight.`,
    DUBAI:     `Gulf production signals and OPEC compliance are the primary lens today.`,
    HOUSTON:   `WTI basis and refinery crack spreads are front of mind on the energy desk.`,
  }
  const cityCtx = cityContextLines[state.cityId] || cityContextLines.LONDON
  // Only add city line every 3 days to avoid repetition
  if ((state.dayIndex % 3) === 0) lines.push(cityCtx)

  // ---- Position commentary ----
  const positions = state.positions || []
  if (positions.length > 0) {
    const posLines = positions.slice(0, 2).map(p => {
      const cur = state.prices?.[p.commodityId] ?? p.entryPrice
      const move = ((cur - p.entryPrice) / p.entryPrice) * 100
      const dir = p.direction === 'long' ? 'long' : 'short'
      const verb = move > 1 ? 'working well' : move < -1 ? 'under water' : 'roughly flat'
      return `Your ${dir} ${p.commodityId} is ${verb} (${move >= 0 ? '+' : ''}${move.toFixed(1)}%).`
    })
    lines.push(posLines.join(' '))
  }

  // ---- Pattern detection: losing streak commentary ----
  try {
    const streaks = state.commodityStreaks || {}
    const cityId2 = state.cityId || 'LONDON'
    const mentorChar2 = characterByRole(cityId2, 'mentor')
    const mentorName = mentorChar2?.name || 'The MD'

    // Find a commodity where the player has ≥5 trades and win rate < 35%
    const losingCommodity = Object.entries(streaks).find(([cid, s]) =>
      s.total >= 5 && (s.wins / s.total) < 0.35
    )
    // Find a commodity where the player is on a hot streak (≥5 trades, win rate > 70%)
    const winningCommodity = Object.entries(streaks).find(([cid, s]) =>
      s.total >= 5 && (s.wins / s.total) > 0.70
    )

    if (losingCommodity && (state.dayIndex % 3) === 1) {
      const [cid, s] = losingCommodity
      const winPct = Math.round((s.wins / s.total) * 100)
      const patternLines = [
        `${mentorName} catches your eye: "Your ${cid.toLowerCase()} book is ${winPct}% win rate over the last ${s.total} trades. Something's off — are you fighting the trend?"`,
        `The data doesn't lie: ${winPct}% win rate on ${cid.toLowerCase()} over ${s.total} trades. Consider whether your framework for this market is right.`,
        `You've taken ${s.total - s.wins} losses in ${cid.toLowerCase()} out of ${s.total} trades. ${mentorName} hasn't said anything yet. He doesn't have to.`,
      ]
      lines.push(patternLines[Math.floor(state.dayIndex / 3) % patternLines.length])
    } else if (winningCommodity && (state.dayIndex % 5) === 2) {
      const [cid, s] = winningCommodity
      const winPct = Math.round((s.wins / s.total) * 100)
      lines.push(`${winPct}% win rate in ${cid.toLowerCase()} over ${s.total} trades. That's a genuine edge — ${mentorName} has noticed.`)
    }
  } catch {}

  // ---- Character colour ----
  const cityId = state.cityId || 'LONDON'
  const colleague = characterByRole(cityId, 'colleague')
  const mentor = characterByRole(cityId, 'mentor')
  const rng2 = (state.dayIndex || 0) % 5
  if (rng2 === 0 && colleague) {
    lines.push(`${colleague.name} catches your eye as you sit down. "${colleague.greeting}"`)
  } else if (rng2 === 2 && mentor) {
    lines.push(`${mentor.name} is already at the far end of the desk. ${mentor.flavour?.split('.')[0] || ''}.`)
  }

  // Structured tomorrow event warning (returned separately, not in text)
  const upcomingWarning = (() => {
    const ev = state.calendar?.upcoming?.find(e => e.daysAway <= 2)
    if (!ev) return null
    // Generate positioning advice based on event type
    const advice = (() => {
      const t = (ev.title || '').toLowerCase()
      if (t.includes('opec') || t.includes('oil')) return 'Consider sizing down crude positions before the release.'
      if (t.includes('eia') || t.includes('inventory')) return 'EIA data can move crude ±3% — manage exposure accordingly.'
      if (t.includes('fed') || t.includes('fomc') || t.includes('rate')) return 'Rate decisions affect gold and USD pairs most.'
      if (t.includes('pmi') || t.includes('manufacturing')) return 'PMI surprise moves copper hard — watch your book.'
      if (t.includes('harvest') || t.includes('crop')) return 'Crop data can gap wheat — consider your position size.'
      return 'Event risk tomorrow — review your open positions.'
    })()
    return { title: ev.title, daysAway: ev.daysAway, advice }
  })()

  // Pending promotion: quiet hint from the assistant
  if (state.pendingPromotion) {
    const admin = characterByRole(cityId, 'admin')
    const adminName = admin ? admin.name : "The MD's assistant"
    lines.push(`${adminName} asked if you had five minutes at end-of-day. Nothing in the diary, apparently.`)
  }

  // ---- Identity callback ----
  // Every 4 days, add a line that reflects the player's chosen archetype.
  const identity = state.identity || state.trait
  if (identity && (state.dayIndex % 4) === 3) {
    const IDENTITY_LINES = {
      disciplined: [
        'Your process says wait for confirmation before adding to this position.',
        'Risk first, returns second. That is how you got here.',
        'The setup is not clean enough yet. Your rules exist for a reason.',
        'Drawdowns are tolerable. Blowing the book is not. Stay disciplined.'
      ],
      instinctive: [
        'Something in the tape this morning feels off. Trust it before you trust the screen.',
        'The data is saying one thing. The price action is saying another. You know which one to follow.',
        'You have seen this pattern before. You might be early. That is fine.',
        'The market is not behaving rationally right now. That is information.'
      ],
      relationship: [
        'A quiet word from the floor is worth two analyst reports. You know this.',
        'Your edge is not in the model. Keep the conversations going.',
        'The people around this desk know things the screens will not show until tomorrow.',
        'A good relationship is a long-term trade. Play it accordingly.'
      ],
      ambitious: [
        'Keep the eye on where you want to be. The work compounds.',
        'Every clean trade is a step closer. Every sloppy one sets you back twice as far.',
        'You are building a book. A reputation. Both take time and both can be lost fast.',
        'The next rank is in range. Do not rush it, but do not let comfort slow you down either.'
      ]
    }
    const pool = IDENTITY_LINES[identity] || []
    if (pool.length > 0) {
      const pick = pool[Math.floor(state.dayIndex / 4) % pool.length]
      lines.push(pick)
    }
  }

  // Consequence lead-in: always cite if at least 3 days since last citation,
  // otherwise with a softer probability so relevant events still bubble up.
  const log = state.consequenceLog || []
  const active = activeConsequences(log, state.dayIndex, 6)
  let citedConsequence = false
  if (active.length > 0) {
    const daysSince = state.lastConsequenceReferenceDay == null
      ? 999
      : state.dayIndex - state.lastConsequenceReferenceDay
    const mustCite = daysSince >= 3
    if (mustCite || Math.random() < 0.45) {
      const consLine = briefConsequenceLine(log, state.dayIndex)
      if (consLine) {
        lines.unshift(consLine)
        citedConsequence = true
      }
    }
  }

  // ---- F4: Rival desk commentary ----
  // Mention the top rival (if they're ahead) or congratulate the player (if they lead).
  try {
    const board = leaderboard(state)
    const playerPos = board.findIndex(r => r.isYou)
    if (playerPos > 0 && (state.dayIndex % 3) !== 0) {
      const leader = board[0]
      const rival = (state.rivals || []).find(r => r.id === leader.id)
      if (rival) {
        const quips = {
          momentum: `${rival.name} has been riding the tape well — she's top of the desk right now.`,
          macro: `${rival.name} called the macro turn early. He's ahead on the book.`,
          contrarian: `${rival.name} faded the move and got paid for it. She's leading the desk.`
        }
        lines.push(quips[rival.style] || `${rival.name} is ahead on the book right now.`)
      }
    } else if (playerPos === 0 && board.length > 1 && (state.dayIndex % 4) === 0) {
      const second = board[1]
      const rival = (state.rivals || []).find(r => r.id === second.id)
      if (rival) {
        const gapPct = ((board[0].pct - second.pct) * 100).toFixed(1)
        lines.push(`You're top of the desk — ${rival.name} is ${gapPct}% behind. Don't let up.`)
      }
    }
  } catch {}

  // ---- F1: Narrative trade loss / win reference ----
  const recentClosed = (state.closedTrades || []).slice(-6)
  const bigLoss = recentClosed.find(t => t.pnl < -3000 && (state.dayIndex - (t.exitDay || 0)) <= 4)
  const bigWin  = recentClosed.find(t => t.pnl > 8000  && (state.dayIndex - (t.exitDay || 0)) <= 4)
  if (bigLoss && !bigWin) {
    const mentorChar = characterByRole(cityId, 'mentor')
    const daysAgo = state.dayIndex - (bigLoss.exitDay || state.dayIndex)
    const lossLines = [
      `${mentorChar?.name || 'The MD'} mentioned the ${bigLoss.commodityId} book in passing this morning. Nothing more, nothing less.`,
      `The desk remembers how the ${bigLoss.commodityId} position ended ${daysAgo > 0 ? `${daysAgo} days ago` : 'yesterday'}. So do you.`,
      `Nobody's said anything about the ${bigLoss.commodityId} trade directly. That's almost worse.`
    ]
    lines.push(lossLines[Math.floor((state.dayIndex + (bigLoss.exitDay || 0)) % lossLines.length)])
  } else if (bigWin) {
    const winLines = [
      `Word travels fast on the desk. That ${bigWin.commodityId} trade is already being discussed at the coffee machine.`,
      `The ${bigWin.commodityId} call is getting attention. Clean work like that gets noticed.`
    ]
    lines.push(winLines[state.dayIndex % winLines.length])
  }

  // ---- F5: Commodity specialisation mention (every 20 days after threshold) ----
  if ((state.dayIndex % 20) === 5) {
    try {
      const spec = playerSpecialisation(state)
      if (spec && spec.count >= 10) {
        const mentorChar = characterByRole(cityId, 'mentor')
        lines.push(`${mentorChar?.name || 'The MD'} noted you've built real ${spec.commodityId.toLowerCase()} instincts — ${spec.count} trades deep. That's a genuine edge now.`)
      }
    } catch {}
  }

  // ---- F8: Edge progression intel (specialisation milestone perks) ----
  try {
    const edgeIntel = generateEdgeIntel(state)
    if (edgeIntel) lines.push(edgeIntel)
  } catch {}

  // ---- F2: MD relationship mode commentary ----
  try {
    const mdRel = state.flags?.mdRel?.[cityId] ?? 0
    const mentorChar = characterByRole(cityId, 'mentor')
    const mdName = mentorChar?.name || 'The MD'
    if (mdRel >= 6 && (state.dayIndex % 7) === 0) {
      const mentorLines = [
        `${mdName} stopped by your desk this morning. "You're reading this market well. Keep it up."`,
        `${mdName} flagged your last trade in the internal summary. Positive context. You're on his radar.`,
        `Quick word from ${mdName}: "The book looks clean. That matters up here."`
      ]
      lines.push(mentorLines[Math.floor(state.dayIndex / 7) % mentorLines.length])
    } else if (mdRel <= -5 && (state.dayIndex % 5) === 0) {
      const adversarialLines = [
        `${mdName} walked past your desk without eye contact. The tension hasn't gone anywhere.`,
        `Word from the floor: ${mdName} reviewed your P&L this morning in the risk meeting. Nothing said directly.`,
        `You notice ${mdName} copied the head of risk on his last email to you. That's a pattern.`
      ]
      lines.push(adversarialLines[Math.floor(state.dayIndex / 5) % adversarialLines.length])
    }
  } catch {}

  // ---- F1: Crisis mode morning note ----
  try {
    if (state.crisisMode) {
      const daysLeft = state.crisisMode.recoveryDeadline - state.dayIndex
      if (daysLeft > 0) {
        lines.push(`Recovery window: ${daysLeft} day${daysLeft !== 1 ? 's' : ''} to bring the book back above the threshold. Focus.`)
      } else {
        lines.push('The MD has requested a conversation at end of day. The drawdown has not gone unnoticed.')
      }
    }
  } catch {}

  // ---- F10: Historical seed opening note (first day only) ----
  try {
    if (state.seedNote && state.daysPlayed <= 1) {
      lines.unshift(state.seedNote)
    }
  } catch {}

  // ---- Career bible Feature 18: Legacy Trader Web ----
  // Surface a retired/blown-up trader from a prior save on this device
  // as a named market participant. Once per ~9 days, with relevance
  // bias: if the player has an open position whose commodity matches a
  // legacy trader's signature, pull THAT trader. Otherwise random pick.
  try {
    if ((state.dayIndex % 9) === 4) {
      const openPos = (state.positions || []).filter(p => !p.type || p.type === 'normal' || p.type == null)
      let trader = null
      for (const p of openPos) {
        trader = pickLegacyTraderByCommodity(state.name, p.commodityId, state.seed + state.dayIndex)
        if (trader) break
      }
      if (!trader) trader = pickLegacyTrader(state.name, state.seed + state.dayIndex)
      if (trader) {
        const sig = trader.signatureCommodity || 'commodities'
        const note = trader.reason === 'retirement'
          ? `${trader.name} — the ${sig.toLowerCase()} specialist who retired a few seasons back — is reportedly back in the conversation on the floor today.`
          : `${trader.name} — last seen blowing up their book on ${sig.toLowerCase()} — has surfaced at a smaller shop. Mentioned in passing in this morning's call.`
        lines.push(note)
      }
    }
  } catch {}

  // ---- Career bible Feature 17: Era-voice opener ----
  // Pull a per-era opening line every 4 days. Makes the brief feel like
  // it's from a Peak Oil desk vs a Sanctions desk vs a Soft Commodities
  // desk. Data lives on the era object (eras.js .voice.briefOpeners).
  try {
    const era = getEra(state.era)
    const openers = era?.voice?.briefOpeners
    if (openers && openers.length > 0 && (state.dayIndex % 4) === 1) {
      const pick = openers[Math.floor((state.dayIndex / 4) + (state.seed || 0)) % openers.length]
      lines.unshift(pick)
    }
  } catch {}

  // ---- Career bible Feature 7: position-aware brief opener ----
  // If the player has open positions, lead the brief with a directly-
  // personal acknowledgement before the generic market lines. Fires on
  // days the player isn't already getting an era opener.
  try {
    const positions = state.positions || []
    if (positions.length > 0 && (state.dayIndex % 4) !== 1 && (state.dayIndex % 3) !== 0) {
      const totalNotional = positions.reduce((s, p) => s + (p.notional || 0), 0)
      const lead = positions[0]
      const cur = state.prices?.[lead.commodityId] ?? lead.entryPrice
      const move = lead.entryPrice ? ((cur - lead.entryPrice) / lead.entryPrice * 100) : 0
      const tone = positions.length === 1
        ? `One position open: ${lead.direction} ${lead.commodityId} (${move >= 0 ? '+' : ''}${move.toFixed(1)}%). The brief below is the world you're trading into.`
        : `${positions.length} positions open, ~$${(totalNotional / 1000).toFixed(0)}k notional. The brief below is the world they're sitting in.`
      lines.unshift(tone)
    }
  } catch {}

  // ---- Character relationship intel (≥7 relationship → market colour from trusted contact) ----
  // Only fires every 5 days per character to keep it rare and meaningful
  try {
    const rels = state.characterRelationships || {}
    const cityChars = CHARACTERS[cityId] || []
    for (const char of cityChars) {
      const rel = rels[char.id] ?? 0
      if (rel < 7) continue
      // Fire on a staggered schedule based on character id hash
      const hash = char.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0)
      if (((state.dayIndex + hash) % 5) !== 0) continue
      // Generate role-specific intel line
      const ROLE_INTEL = {
        colleague: [
          `${char.name} forwarded you a broker note this morning — the kind that doesn't go to everyone. Worth reading.`,
          `${char.name} mentioned something in passing: "The flow yesterday was unusual. Bigger than normal."`,
          `${char.name} leaned over before the open: "I wouldn't be short into the close today."`,
        ],
        mentor: [
          `${char.name} dropped something in your inbox — a note on the supply picture. "Don't share this."`,
          `${char.name} mentioned the setup that preceded the last big move in this market. History doesn't repeat, but it rhymes.`,
          `${char.name} gave you a quiet heads-up: "The desk at Goldman has been accumulating. Watch the open."`,
        ],
        client: [
          `${char.name} called ahead of the open. Their fund is changing positioning. They told you before the rest of the market knows.`,
          `${char.name} flagged that their supply contracts are being renegotiated. That conversation usually precedes a price move.`,
          `${char.name} mentioned that three other clients have been asking about the same commodity this week.`,
        ],
        desk_rival: [
          `${char.name} was quiet this morning. When she's quiet, she's positioned. Worth noting.`,
          `${char.name} put on a trade before the open and didn't mention it. You noticed.`,
        ],
        admin: [
          `${char.name} mentioned a senior meeting scheduled for this afternoon — not on the official calendar.`,
          `${char.name} let slip that the MD has been on the phone to Geneva all morning. Something is being decided.`,
        ]
      }
      const pool = ROLE_INTEL[char.role]
      if (!pool) continue
      const pick = pool[Math.floor((state.dayIndex + hash) / 5) % pool.length]
      lines.push(pick)
      break  // Only one character intel per brief
    }
  } catch {}

  // ---- Block 9: Dark pool / unusual flow alert (1-2x per week) ----
  try {
    const dpSeed = (state.seed + state.dayIndex * 13) | 0
    const dpRng = ((dpSeed ^ (dpSeed >>> 16)) * 0x45d9f3b) >>> 0
    if ((dpRng % 7) < 2) {  // ~2/7 days = ~2x per week
      const cmKeys = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
      const cm = cmKeys[dpRng % cmKeys.length]
      const currentPrice = state.prices?.[cm]
      const v = state.variables || {}
      // Only fire if at least one variable is meaningfully off mean
      const varMap = { CRUDE: v.opec, NATGAS: v.storage, GOLD: v.realRate, COPPER: v.pmi, WHEAT: v.harvest }
      const varVal = varMap[cm]
      if (currentPrice && varVal != null) {
        const strike = (currentPrice * (0.97 + (dpRng % 7) / 100)).toFixed(2)
        const expiry = 5 + (dpRng % 10)
        const flowDir = (dpRng % 2) === 0 ? 'call' : 'put'
        lines.push(`Unusual options flow: heavy ${flowDir} buying in ${cm} at the $${strike} strike, ${expiry}-day expiry. Smart money or noise — you decide.`)
      }
    }
  } catch {}

  // ---- Block 9: Insider information test ----
  try {
    if (state.insiderOfferPending && state.insiderOfferPending.day === state.dayIndex - 1) {
      const offer = state.insiderOfferPending
      const contactNames = { colleague: 'Your colleague', mentor: 'Your mentor', client: 'A client contact' }
      const contact = contactNames[Object.keys(contactNames)[offer.day % 3]] || 'A contact'
      lines.unshift(`[CONFIDENTIAL] ${contact} pulled you aside before the open: "Don't trade on this — but ${offer.commodity} is moving ${offer.direction === 'long' ? 'higher' : 'lower'} tomorrow. Something's happening that isn't public yet." Accept or decline?`)
    }
  } catch {}

  // ---- Block 9: Price alert triggered note ----
  try {
    const triggered = (state.priceAlerts || []).filter(a => a.triggered && a.triggeredDay === state.dayIndex - 1)
    for (const alert of triggered.slice(0, 1)) {
      lines.push(`Price alert: ${alert.commodity} ${alert.direction === 'above' ? 'broke above' : 'fell below'} your $${alert.targetPrice.toFixed(2)} level overnight.`)
    }
  } catch {}

  // ---- Block 4: Rival deep stories (weekly narrative beats) ----
  // Every 7 days, pick one rival and generate a narrative beat about them
  try {
    if ((state.dayIndex % 7) === 3 && (state.rivals || []).length > 0) {
      const board = leaderboard(state)
      const rivals = state.rivals || []
      // Pick rival by rotating through them each week
      const pick = rivals[Math.floor(state.dayIndex / 7) % rivals.length]
      if (pick) {
        const rivalInBoard = board.find(r => r.id === pick.id)
        const pct = rivalInBoard ? rivalInBoard.pct : 0
        const isUp = pct > 0
        const isWayUp = pct > 0.08
        const isDown = pct < -0.02
        const isWayDown = pct < -0.08
        const RIVAL_BEATS = [
          isWayUp   ? `${pick.name} had a strong week — up ${(pct*100).toFixed(1)}% on the book. The desk has noticed. There's talk of early promotion.`
          : isUp    ? `${pick.name} is quietly building a run — up ${(pct*100).toFixed(1)}% since the year started. Not flashy, but consistent.`
          : isWayDown ? `${pick.name} is under real pressure. The MD asked for an explanation on the ${pick.style === 'contrarian' ? 'copper' : 'crude'} book. Two more down weeks and it gets serious.`
          : isDown  ? `${pick.name} has had a difficult stretch — down ${(Math.abs(pct)*100).toFixed(1)}%. She's still in the market but the confidence isn't there.`
          : `${pick.name} is flat on the year — range-trading without a clear thesis. The desk is watching to see what she does next.`
        ]
        lines.push(RIVAL_BEATS[0])
      }
    }
  } catch {}

  // ---- Block 4: Position staleness note (5+ day positions) ----
  try {
    const stale = (state.positions || []).filter(p => p.type !== 'option' && (state.dayIndex - (p.entryDay || p.openedDay || state.dayIndex)) >= 5)
    if (stale.length > 0) {
      const p = stale[0]
      const daysOpen = state.dayIndex - (p.entryDay || p.openedDay || state.dayIndex)
      const cur = state.prices?.[p.commodityId] ?? p.entryPrice
      const move = p.entryPrice ? ((cur - p.entryPrice) / p.entryPrice * 100) : 0
      lines.push(`Your ${p.direction} ${p.commodityId} has been open ${daysOpen} days (${move >= 0 ? '+' : ''}${move.toFixed(1)}%). Is the thesis still intact?`)
    }
  } catch {}

  // ---- Block 4: Hot take result reference ----
  try {
    const lastHot = (state.hotTakeHistory || []).slice(-1)[0]
    if (lastHot && (state.dayIndex - lastHot.dayIndex) === 1) {
      const movePct = lastHot.priceAfter && lastHot.priceBefore
        ? ((lastHot.priceAfter - lastHot.priceBefore) / lastHot.priceBefore * 100).toFixed(1)
        : null
      if (lastHot.correct) {
        lines.push(`Yesterday's hot take on ${lastHot.commodity} paid off — moved ${movePct ? (movePct + '%') : 'in your direction'}.`)
      } else {
        lines.push(`Yesterday's hot take on ${lastHot.commodity} didn't play out. ${movePct ? `Moved ${movePct}% the other way.` : 'File it away.'}`)
      }
    }
  } catch {}

  // Cap brief at 5 lines — prioritise market lines (first 3) then one position/pattern line
  // Keep the consequence line if present (it was unshifted to the front)
  if (lines.length > 5) {
    // Always keep the first 3 (market headlines) and the last 1 (most recently added flavour)
    // Drop middle content (rivalry, MD commentary, identity callbacks)
    const kept = [
      ...lines.slice(0, 3),          // market headlines
      ...lines.slice(3).filter(l =>   // keep only high-signal additions
        l.includes('%') ||           // has a number/stat
        l.includes('position') ||    // position-related
        l.includes('tomorrow') ||    // forward-looking
        l.includes('warning') ||     // warnings
        l.includes('win rate')       // pattern commentary
      ).slice(0, 2)
    ]
    lines.length = 0
    kept.forEach(l => lines.push(l))
  }

  // Quant archetype ("Algorithm"): one extra data point per day — a real
  // variable reading pulled straight off the terminal. Deterministic on
  // (seed, day) so the reading is stable within a day and rotates across days.
  try {
    if (state.runState?.archetypeId === 'quant') {
      const keys = Object.keys(VARIABLES)
      const key = keys[(state.dayIndex + (state.seed || 0)) % keys.length]
      const spec = VARIABLES[key]
      const val = v[key]
      if (spec && typeof val === 'number') {
        const dev = val - spec.mean
        const posture = Math.abs(dev) < spec.vol
          ? 'right at its mean'
          : `${Math.abs(dev).toFixed(1)} ${dev > 0 ? 'above' : 'below'} mean`
        lines.push(`Algo read — ${spec.label}: ${val.toFixed(2)} (${posture}).`)
      }
    }
  } catch {}

  // Networker archetype ("Inside Track"): surface the freshest colleague tip
  // (generated in the START_DAY reducer) as desk colour. Added after the cap
  // so the once-a-week edge always lands in the brief.
  try {
    if (state.runState?.archetypeId === 'networker') {
      const tip = [...(state.intelHints || [])].reverse()
        .find(h => h.source === 'Inside Track' && (state.dayIndex - h.day) <= 5)
      if (tip) {
        const colleague2 = characterByRole(cityId, 'colleague')
        const who = colleague2?.name || 'A colleague'
        lines.push(`${who} caught you before the open: "Word on ${tip.commodity} is it's set to go ${tip.direction === 'long' ? 'higher' : 'lower'}. Do what you like with that."`)
      }
    }
  } catch {}

  // Career v2 Batch B — cohort delta line. Once every 3 days, mentions
  // where the player sits in their firm's cohort.
  try {
    const cohort = state.careerCohort
    if (cohort && state.dayIndex % 3 === 0) {
      const me = cohort.members?.find(m => m.isPlayer)
      const others = (cohort.members || []).filter(m => !m.isPlayer).sort((a, b) => b.equity - a.equity)
      if (me && others.length > 0) {
        const ahead = others.filter(o => o.equity > me.equity).length
        const position = ahead + 1
        const total = (cohort.members || []).length
        if (position === 1) {
          lines.push(`You're top of the rail this week. ${(others[0]?.name || 'The next name')} is closest behind.`)
        } else if (position === total) {
          lines.push(`Bottom of the rail. ${(others[others.length - 2]?.name || 'The trader above you')} is the one to catch.`)
        } else {
          lines.push(`You sit #${position} of ${total} in the cohort this week. ${(others[Math.max(0, ahead - 1)]?.name || 'The trader above')} is the next seat to take.`)
        }
      }
    }
  } catch {}

  return { text: lines.join(' '), citedConsequence, tomorrowEvent: upcomingWarning }
}

function trend7(h) {
  const tail = h.slice(-7)
  if (tail.length < 2) return 0
  return (tail[tail.length-1].price - tail[0].price) / tail[0].price
}

export function extractSignal(state) {
  // Returns the single clearest directional signal for today, or null if mixed.
  // Format: { commodity, direction: 'long'|'short'|'neutral', strength: 'strong'|'moderate', reason, colour }
  const v = state.variables || {}
  const prices = state.prices || {}
  const hist = state.history?.priceHistory || {}

  const candidates = []

  // CRUDE
  const crudeScore = (v.opec > 88 ? 2 : v.opec < 78 ? -2 : 0)
    + (v.eia < -1 ? 1 : v.eia > 1 ? -1 : 0)
    + (v.geo > 6 ? 1 : 0)
  if (Math.abs(crudeScore) >= 2) {
    const long = crudeScore > 0
    candidates.push({
      commodity: 'CRUDE', direction: long ? 'long' : 'short',
      strength: Math.abs(crudeScore) >= 3 ? 'strong' : 'moderate',
      reason: long
        ? `OPEC compliance is ${v.opec > 90 ? 'unusually high' : 'solid'} and inventory draws are${v.eia < -2 ? ' accelerating' : ' supportive'}`
        : `OPEC compliance is slipping${v.eia > 1 ? ' and inventory builds are weighing on price' : ''}`,
      context: `OPEC compliance ${v.opec?.toFixed(0)}% (bullish >88%, bearish <78%) · EIA ${v.eia?.toFixed(1)}M bbls (bullish draws <-1, bearish builds >+1)`,
      score: Math.abs(crudeScore), colour: '#E8A838'
    })
  }

  // NATGAS
  const gasScore = (v.storage < -5 ? 2 : v.storage > 5 ? -2 : 0)
    + (v.hdd > 28 ? 1 : v.hdd < 15 ? -1 : 0)
    + (v.lng > 95 ? 1 : 0)
  if (Math.abs(gasScore) >= 2) {
    const long = gasScore > 0
    candidates.push({
      commodity: 'NATGAS', direction: long ? 'long' : 'short',
      strength: Math.abs(gasScore) >= 3 ? 'strong' : 'moderate',
      reason: long
        ? `Storage is ${Math.abs(v.storage).toFixed(0)}% below seasonal norms${v.hdd > 28 ? ' and heating demand is firm' : ''}`
        : `Storage is comfortable and heating demand is soft`,
      context: `Storage ${v.storage?.toFixed(0)}% vs seasonal (bullish <-5%, bearish >+5%) · HDD ${v.hdd?.toFixed(0)} (heating demand, bullish >28)`,
      score: Math.abs(gasScore), colour: '#63B3ED'
    })
  }

  // GOLD
  const goldScore = (v.realRate < -1 ? 2 : v.realRate < 0 ? 1 : v.realRate > 2 ? -2 : v.realRate > 1 ? -1 : 0)
    + (v.geo > 7 ? 1 : 0)
    + (v.usd < 100 ? 1 : v.usd > 106 ? -1 : 0)
  if (Math.abs(goldScore) >= 2) {
    const long = goldScore > 0
    candidates.push({
      commodity: 'GOLD', direction: long ? 'long' : 'short',
      strength: Math.abs(goldScore) >= 3 ? 'strong' : 'moderate',
      reason: long
        ? `Real rates are negative (${v.realRate?.toFixed(1)}%) — gold's sweet spot${v.geo > 7 ? ' with geopolitical safe-haven demand active' : ''}`
        : `Rising real rates (${v.realRate?.toFixed(1)}%) are headwind for gold${v.usd > 106 ? ' and USD strength adds pressure' : ''}`,
      context: `Real rates ${v.realRate?.toFixed(1)}% (bullish <0%, bearish >+2%) · USD ${v.usd?.toFixed(0)} (bullish <100, bearish >106)`,
      score: Math.abs(goldScore), colour: '#EEB765'
    })
  }

  // COPPER
  const copperScore = (v.pmi > 53 ? 2 : v.pmi > 51 ? 1 : v.pmi < 47 ? -2 : v.pmi < 49 ? -1 : 0)
    + (v.infra > 108 ? 1 : 0)
    + (v.mineDisrupt > 4 ? 1 : 0)
  if (Math.abs(copperScore) >= 2) {
    const long = copperScore > 0
    candidates.push({
      commodity: 'COPPER', direction: long ? 'long' : 'short',
      strength: Math.abs(copperScore) >= 3 ? 'strong' : 'moderate',
      reason: long
        ? `Chinese PMI at ${v.pmi?.toFixed(1)} signals expanding manufacturing${v.mineDisrupt > 4 ? ' with supply disruptions tightening the market' : ''}`
        : `PMI at ${v.pmi?.toFixed(1)} points to contraction in Chinese demand`,
      context: `PMI ${v.pmi?.toFixed(1)} (bullish >53, bearish <47) · infrastructure spending ${v.infra?.toFixed(0)} (bullish >108)`,
      score: Math.abs(copperScore), colour: '#FC8181'
    })
  }

  // WHEAT
  const wheatScore = (v.blackSea > 5 ? 2 : v.blackSea > 2 ? 1 : 0)
    + (v.harvest < 90 ? 1 : v.harvest > 110 ? -1 : 0)
    + (v.foodAlert > 2 ? 1 : 0)
  if (Math.abs(wheatScore) >= 2) {
    const long = wheatScore > 0
    candidates.push({
      commodity: 'WHEAT', direction: long ? 'long' : 'short',
      strength: Math.abs(wheatScore) >= 3 ? 'strong' : 'moderate',
      reason: long
        ? `Black Sea disruption index elevated (${v.blackSea?.toFixed(1)})${v.harvest < 90 ? ' and harvest yields are disappointing' : ''}`
        : `Bumper harvest and easing supply concerns`,
      context: `Black Sea disruption ${v.blackSea?.toFixed(1)} (bullish >5) · harvest yield ${v.harvest?.toFixed(0)} (bullish <90, bearish >110)`,
      score: Math.abs(wheatScore), colour: '#F6AD55'
    })
  }

  if (candidates.length === 0) return null
  // Return the strongest signal
  candidates.sort((a, b) => b.score - a.score)
  const top = candidates[0]
  return {
    commodity: top.commodity,
    direction: top.direction,
    strength: top.strength,
    reason: top.reason,
    context: top.context,
    colour: top.colour,
    emoji: top.direction === 'long' ? '🟢' : '🔴',
    label: top.direction === 'long' ? 'Bullish' : 'Bearish',
  }
}
