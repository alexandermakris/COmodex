// CommodTimes article generator. Builds broadsheet articles from actual
// game events + variable state. Articles are produced:
//   - on every event fire (event → article),
//   - weekly markets summary (Monday morning, written Sunday night),
//   - occasional career pieces triggered by permanent consequences.
// Each article has: id, day, headline, section, body (paragraphs), tags,
// importance (1..5), relatedCommodity, relatedEventSource.

import { COMMODITIES } from './commodities.js'
import { calendarFor } from '../state/calendar.js'

const SECTIONS = ['Markets', 'Macro', 'Shipping', 'Energy', 'Metals', 'Agri', 'Careers', 'Opinion']

let _seq = 0
function nextId(day) {
  _seq = (_seq + 1) % 1e9
  return `ct-${day}-${_seq}-${Math.floor(Math.random() * 1e5)}`
}

// Main entrypoint — build an article from a fired event.
export function articleFromEvent(event, state) {
  const day = state.dayIndex
  const cal = calendarFor(day)
  const v = state.variables
  const id = event.source || event.id || 'unknown'
  const commodity = detectCommodity(event, state)
  const section = sectionFor(id, commodity)
  const headline = headlineFor(id, event, commodity, v)
  const body = bodyFor(id, event, commodity, v, state)
  const importance = importanceFor(id, event)
  const tags = buildTags(id, commodity, event)

  return {
    id: nextId(day),
    day,
    dateLabel: cal.label,
    headline,
    section,
    body,
    excerpt: body.split('\n')[0].slice(0, 240),
    importance,
    relatedCommodity: commodity,
    relatedEventSource: id,
    byline: bylineFor(section),
    tags
  }
}

// Weekly markets summary — fires Sunday evening, published Monday morning.
export function weeklyMarketsArticle(state) {
  const day = state.dayIndex
  const cal = calendarFor(day)
  const v = state.variables || {}
  const commodityNotes = Object.values(COMMODITIES).map(c => {
    const h = (state.history?.priceHistory?.[c.id]) || []
    const recent = h.slice(-7)
    if (recent.length < 2) return null
    const open = recent[0].price
    const close = recent[recent.length - 1].price
    const pct = (close - open) / open * 100
    return `${c.name} ${pct >= 0 ? 'rose' : 'fell'} ${Math.abs(pct).toFixed(2)}% on the week.`
  }).filter(Boolean)

  const variant = day % 6

  const HEADLINES = [
    'Markets digest softer tape ahead of OPEC and Fed week',
    'Commodity complex ends week mixed as macro crosscurrents persist',
    'Weekly wrap: crude and gold diverge as the dollar finds footing',
    'Freight markets steady; commodity bulls fade late-week gains',
    'Geopolitical premium fades — commodity traders shift to fundamentals',
    'Demand signals murky; supply side drives price action this week'
  ]

  const INTROS = [
    'The trading week closed with mixed signals across the commodity complex.',
    'A choppy week for commodity markets ended with more questions than answers.',
    'Price action was dominated by macro crosscurrents and thin summer liquidity.',
    'Traders spent much of the week repositioning ahead of key data releases.',
    'A week of two halves — early strength gave way to late-session selling.',
    'Supply-side developments drove most of the price action as the week closed.'
  ]

  const MACRO_LINES = [
    `Real rates printed at ${v.realRate?.toFixed(2) ?? '—'}, OPEC compliance at ${v.opec?.toFixed(0) ?? '—'}%, and Chinese PMI at ${v.pmi?.toFixed(1) ?? '—'}. Traders on London and Geneva desks reported limited conviction into the close.`,
    `The USD index at ${v.usd?.toFixed(1) ?? '—'} continued to cap gains in gold and copper, while real yields at ${v.realRate?.toFixed(2) ?? '—'} offered modest support to haven assets.`,
    `OPEC compliance slipped to ${v.opec?.toFixed(0) ?? '—'}% as the week closed. The market is increasingly focused on whether the cartel can hold the line into Q4.`,
    `Freight rates at ${v.freight?.toFixed(0) ?? '—'} on the index remained elevated, adding a cost layer to European and Asian refiners. Energy traders on the Singapore desk noted LNG basis moves.`,
    `Chinese PMI at ${v.pmi?.toFixed(1) ?? '—'} remained the clearest macro signal for base metals. A sub-50 print would materially shift the demand outlook.`,
    `Central bank buying pace at ${v.cbBuying?.toFixed(0) ?? '—'} t/yr kept a floor under gold even as USD strength capped upside. The gold-rate relationship remains the defining trade of the quarter.`
  ]

  const QUOTES = [
    '"The tape is taking its cues from macro data, not supply. You have to respect both sides."',
    '"Positioning is cleaner than it was. A data surprise either way could move the market 2%."',
    '"We are in a regime where fundamentals and technicals are both sending mixed signals. The desk is running lighter books."',
    '"Freight is the lead indicator this month. Everything else is lagging."',
    '"I have rarely seen a week where every commodity had a different story. That is either opportunity or noise."',
    '"The market is waiting for a catalyst. When it comes, it will move fast."'
  ]

  const body = `${INTROS[variant]}\n\n${commodityNotes.join(' ')}\n\n${MACRO_LINES[variant]}\n\n${QUOTES[variant]}\n\nFull commodity analysis continues in the Monday markets edition.`

  return {
    id: nextId(day),
    day, dateLabel: cal.label,
    headline: HEADLINES[variant],
    section: 'Markets',
    body,
    excerpt: INTROS[variant],
    importance: 3,
    relatedCommodity: null,
    relatedEventSource: 'weekly_summary',
    byline: 'CommodTimes Markets Desk',
    tags: ['weekly', 'markets']
  }
}

// Ambient article — context-driven mini-article with no specific event trigger.
// Called opportunistically to add texture to the newspaper.
export function generateAmbientArticle(state) {
  const day = state.dayIndex
  const cal = calendarFor(day)
  const v = state.variables || {}
  const seed = (state.seed || 0) + day
  const pick = seed % 12
  const h = state.history?.priceHistory || {}

  const crudeTrend = trendPct(h.CRUDE)
  const goldTrend  = trendPct(h.GOLD)
  const copperTrend = trendPct(h.COPPER)
  const wheatTrend = trendPct(h.WHEAT)

  const TEMPLATES = [
    {
      cond: Math.abs(crudeTrend) < 0.3,
      headline: 'Crude flat-lines as traders await direction from OPEC and macro prints',
      body: `WTI has been range-bound for the past week, with traders reluctant to take directional risk ahead of the OPEC meeting and a string of tier-one macro releases. Implied volatility on front-month options has compressed to multi-month lows.\n\n"Range markets are the hardest to trade. You get chopped both ways," a London-based crude options trader said.\n\nMost desks are running reduced book risk into the data window. The break — when it comes — could be sharp.`,
      section: 'Energy', importance: 2, commodity: 'CRUDE'
    },
    {
      cond: goldTrend > 0.5,
      headline: 'Gold extends rally as haven demand and CB buying converge',
      body: `Bullion pushed higher for a third consecutive session as central bank purchases and safe-haven inflows combined to overwhelm USD headwinds. The physical market in Dubai and Singapore reported premium bids.\n\nCB buying pace running near ${v.cbBuying?.toFixed(0) ?? '—'} t/yr has provided a structural bid beneath the market.\n\n"The street is still underweight gold relative to where the flow is pointing," said one metals desk head.`,
      section: 'Metals', importance: 3, commodity: 'GOLD'
    },
    {
      cond: goldTrend < -0.5,
      headline: 'Gold slips as real yields firm and dollar finds support',
      body: `Bullion retreated as real rates moved off their lows and the dollar caught a bid on better-than-expected macro data. The move pushed gold through a key technical level, triggering stop-loss selling.\n\nReal rates at ${v.realRate?.toFixed(2) ?? '—'} remain the primary driver. A sustained move above 1.5% would materially test the gold bull thesis.\n\n"The relationship between real rates and gold is the clearest trade in the book right now," one analyst said.`,
      section: 'Metals', importance: 2, commodity: 'GOLD'
    },
    {
      cond: (v.pmi ?? 50) > 52,
      headline: 'Chinese PMI beats expectations; copper and industrial metals lift',
      body: `The official PMI at ${v.pmi?.toFixed(1) ?? '—'} surprised to the upside, sparking a rally in base metals led by copper. Three-month copper on the LME moved higher in early Asian trading before pulling back.\n\nThe new orders sub-index was the standout component, with traders interpreting it as a signal that infrastructure demand is holding up.\n\n"One PMI print doesn't make a trend, but this is the right direction."`,
      section: 'Metals', importance: 3, commodity: 'COPPER'
    },
    {
      cond: (v.pmi ?? 50) < 49,
      headline: 'PMI miss darkens industrial demand outlook; base metals under pressure',
      body: `China's official PMI slipped below 50 for the second month running, heightening concern about the pace of industrial activity. Copper and aluminium both declined on the data.\n\nThe reading at ${v.pmi?.toFixed(1) ?? '—'} was the weakest in six months. Traders on the Singapore desk said physical buyers were hanging back, waiting for a clearer signal.\n\n"The demand side of the copper story is the problem. Supply hasn't changed."`,
      section: 'Metals', importance: 3, commodity: 'COPPER'
    },
    {
      cond: (v.realRate ?? 1) < 0.8,
      headline: 'Real yields soften; gold and commodities attract haven buyers',
      body: `Real yields fell to ${v.realRate?.toFixed(2) ?? '—'}, reigniting interest in inflation-protected assets and commodities broadly. Gold led the move, with silver and platinum following.\n\nThe Federal Reserve's most recent communications have been interpreted as cautiously dovish, reducing the premium on real rate-sensitive assets.\n\n"When real rates fall, the opportunity cost of holding gold drops to near zero. That's the whole thesis."`,
      section: 'Macro', importance: 2, commodity: 'GOLD'
    },
    {
      cond: (v.freight ?? 50) > 70,
      headline: 'Freight markets tighten; tanker earnings at multi-month highs',
      body: `Freight rates on key crude and LNG routes have surged to ${v.freight?.toFixed(0) ?? '—'} on the index, driven by vessel diversions and port delays in the Red Sea corridor. VLCC earnings moved sharply higher.\n\nThe tightening is adding a cost premium to European and Asian importers. Traders in Geneva and Singapore noted the impact on physical cargo economics.\n\n"When freight spikes like this, every FOB calculation changes. The desk is repricing everything."`,
      section: 'Shipping', importance: 3, commodity: 'CRUDE'
    },
    {
      cond: wheatTrend > 1.0,
      headline: 'Wheat futures bid; Black Sea concern and harvest uncertainty drive premium',
      body: `Grain markets firmed as traders factored in continued uncertainty over Black Sea shipment routes and a below-average harvest outlook in key growing regions. Chicago wheat pushed toward the top of its recent range.\n\nHarvest yield index at ${v.harvest?.toFixed(0) ?? '—'} remains a concern for importers. Geneva-based grain traders noted strong interest from North African and Middle Eastern buyers.\n\n"Physical buyers are covering risk aggressively. The paper market hasn't fully priced the supply risk."`,
      section: 'Agri', importance: 2, commodity: 'WHEAT'
    },
    {
      cond: (v.geo ?? 5) > 7,
      headline: 'Geopolitical premium back in crude as tensions flare in key corridors',
      body: `Crude oil markets added a geopolitical risk premium as tension in transit corridors rose to elevated levels. Options desks reported a spike in demand for out-of-money calls on front-month WTI.\n\nGeopolitical risk index at ${v.geo?.toFixed(1) ?? '—'} is the highest reading in several weeks. Physical traders in Dubai and Houston said counterparties were seeking firm supply assurances.\n\n"The market underprices geopolitical risk until it can't."`,
      section: 'Energy', importance: 4, commodity: 'CRUDE'
    },
    {
      cond: (v.usd ?? 102) > 106,
      headline: 'Dollar strength weighs on commodities; DXY near multi-month high',
      body: `A firming US dollar capped gains across the commodity complex as the DXY pushed higher on stronger domestic data and hawkish central bank commentary. Gold and copper bore the brunt of the move.\n\nUSD index at ${v.usd?.toFixed(1) ?? '—'} represents the tightest financial conditions for commodity importers this quarter. Emerging market buyers face a double squeeze of higher prices and currency depreciation.\n\n"The USD is the single biggest macro variable for this complex right now."`,
      section: 'Macro', importance: 3, commodity: null
    },
    {
      cond: copperTrend < -1.0,
      headline: 'Copper under pressure as demand signals and China PMI disappoint',
      body: `Three-month copper on the LME fell for a third session, led lower by soft Chinese PMI data and a broader retreat in industrial commodities. Warehouse stocks in Shanghai rose modestly, adding to the bearish tone.\n\nMining disruption index at ${v.mineDisrupt?.toFixed(1) ?? '—'} remains relatively contained, meaning the price slide is demand-driven rather than supply-supported.\n\n"The copper market is waiting on China. Everyone is waiting on China."`,
      section: 'Metals', importance: 2, commodity: 'COPPER'
    },
    {
      cond: true, // fallback
      headline: 'Commodity markets steady as traders await catalyst',
      body: `Markets across the commodity complex were little changed in quiet pre-data trading. Participants cited a lack of near-term catalysts and thin volumes as the primary drivers of the subdued session.\n\nThe macro backdrop — with real rates at ${v.realRate?.toFixed(2) ?? '—'}, PMI at ${v.pmi?.toFixed(1) ?? '—'}, and OPEC compliance at ${v.opec?.toFixed(0) ?? '—'}% — has yet to resolve into a clear directional signal.\n\n"This is the quiet before something. Nobody knows what."`,
      section: 'Markets', importance: 1, commodity: null
    }
  ]

  const template = TEMPLATES.find(t => t.cond) || TEMPLATES[TEMPLATES.length - 1]

  return {
    id: nextId(day),
    day, dateLabel: cal.label,
    headline: template.headline,
    section: template.section,
    body: template.body,
    excerpt: template.body.split('\n')[0].slice(0, 200),
    importance: template.importance,
    relatedCommodity: template.commodity,
    relatedEventSource: 'ambient',
    byline: bylineFor(template.section),
    tags: ['ambient', template.commodity?.toLowerCase() || 'macro'].filter(Boolean)
  }
}

function trendPct(history) {
  if (!history || history.length < 7) return 0
  const tail = history.slice(-7)
  const open = tail[0].price
  const close = tail[tail.length - 1].price
  if (!open) return 0
  return (close - open) / open * 100
}

// Career piece — generated when a major consequence gets flagged.
// Career bible Feature 21 — The Bloomberg Moment.
// Once per in-game year, if the player has a notable trade (biggestWin
// above a threshold), CommodTimes runs a "Profile" piece about them.
// Caller (engine/store.js STEP_MARKET or DailyLoop EOD) gates by checking
// state.lastBloombergMomentDay vs state.dayIndex to avoid re-firing.
//
// Returns null if no qualifying trade or already fired this year.
export function bloombergMomentArticle(state) {
  if (!state) return null
  const day = state.dayIndex || 0
  const cal = calendarFor(day)
  const lastFiredDay = state.lastBloombergMomentDay || 0
  const daysSince = day - lastFiredDay
  // Once per ~252 trading days (a year). First-time threshold also 252.
  if (daysSince < 252) return null
  const biggestWin = state.personalBests?.biggestWin || 0
  if (biggestWin < 15000) return null  // need a real win to write about
  const name = state.name || 'A junior trader'
  const city = cityNice(state.cityId)
  // Find the specific trade that hit the biggest-win mark, if logged
  const bigTrade = (state.closedTrades || [])
    .filter(t => t.pnl > 0)
    .reduce((best, t) => (!best || t.pnl > best.pnl ? t : best), null)
  const commodity = bigTrade?.commodityId || 'a key commodity'
  const winK = Math.round(biggestWin / 1000)
  const rankLabel = state.rank ? String(state.rank).replace(/_/g, ' ') : 'trader'

  const headline = winK >= 100
    ? `Profile: ${name}, the ${rankLabel} who quietly printed $${winK}k on ${commodity}`
    : `Profile: ${name}, ${city}'s ${rankLabel} catches the desk's eye`
  const body = `[Profile] ${name}, a ${rankLabel} on the ${city} desk, has emerged in recent quarters as one of the more interesting names on the floor.

The ${commodity.toLowerCase()} trade earlier this year — printing $${winK}k closed — is the move colleagues now reference when asked who is in form. ${bigTrade?.thesis ? `${name}'s written thesis at the time read, in part: "${bigTrade.thesis.slice(0, 120)}..."` : ''}

"Quiet, prepared, and not easily rattled." That was the assessment of one veteran on the same desk, who asked not to be named. "If you'd told me a year ago this name would be here, I might have hedged. Not now."

${name} declined to comment for this article. The desk's MD did the same.`

  return {
    id: nextId(day),
    day,
    dateLabel: cal.label,
    headline,
    section: 'Profiles',
    body,
    excerpt: `Profile: ${name}, the ${rankLabel} on the ${city} desk who is quietly running form.`,
    importance: 3,
    relatedCommodity: bigTrade?.commodityId || null,
    relatedEventSource: 'bloomberg_moment',
    byline: 'CommodTimes Profiles',
    tags: ['career', 'profile', 'bloomberg_moment'],
  }
}

export function careerArticle(state, consequence) {
  const day = state.dayIndex
  const cal = calendarFor(day)
  const headline = consequence.kind === 'compliance'
    ? 'Regulator eyes trading desk following late-session anomaly'
    : consequence.kind === 'trade_win'
    ? `${state.name || 'Junior trader'} pockets career-defining win`
    : consequence.kind === 'trade_loss'
    ? `${state.name || 'A junior trader'} swings and misses on oversized bet`
    : `${state.name || 'A trader'} makes headlines`

  const body = `A source on the ${cityNice(state.cityId)} desk confirmed details overnight. ${consequence.text}

The desk declined to comment on the record.`

  return {
    id: nextId(day),
    day, dateLabel: cal.label,
    headline,
    section: 'Careers',
    body,
    excerpt: body.split('\n')[0],
    importance: 2,
    relatedCommodity: null,
    relatedEventSource: consequence.kind,
    byline: 'CommodTimes Careers',
    tags: ['career', consequence.kind]
  }
}

// --- section / headline / body generators ---

function sectionFor(src, commodity) {
  if (['opec_meeting','eia_weekly','refinery_fire','hurricane_gom'].includes(src)) return 'Energy'
  if (['suez_closure','ship_strike','vlcc_collision'].includes(src)) return 'Shipping'
  if (['china_pmi','fomc','boe_decision','bls_cpi'].includes(src)) return 'Macro'
  if (['mine_disrupt','copper_strike'].includes(src)) return 'Metals'
  if (['black_sea','harvest_shock','food_alert'].includes(src)) return 'Agri'
  if (commodity) {
    if (commodity === 'CRUDE' || commodity === 'NATGAS') return 'Energy'
    if (commodity === 'GOLD' || commodity === 'COPPER') return 'Metals'
    if (commodity === 'WHEAT') return 'Agri'
  }
  return 'Markets'
}

function headlineFor(src, event, commodity, v) {
  const HEAD = {
    opec_meeting: [
      'OPEC leaves quotas unchanged; market braces for extensions debate',
      'Riyadh signals patience on cuts as compliance softens',
      'Compliance slips to ' + (v.opec?.toFixed(0) || '??') + '%; traders reprice crude risk'
    ],
    eia_weekly: [
      'US crude inventories print above consensus',
      'Refinery runs steady; gasoline draws offset distillate build',
      'EIA data lands in line; product markets unmoved'
    ],
    fomc: [
      'Fed holds; statement language shifts modestly hawkish',
      'Powell leans into patience; real yields firm',
      'FOMC meets, market pricing drifts'
    ],
    suez_closure: [
      'Suez chokepoint closes; tanker rates vault higher',
      'VLCCs divert south of Cape; freight market convulses',
      'Red Sea disruption weeks out; Europe braces for oil'
    ],
    china_pmi: [
      'China PMI prints ' + (v.pmi?.toFixed(1) || '?') + '; industrials wobble',
      'Factory gauge slips back below 50',
      'PMI beats on output; new orders soft'
    ],
    mine_disrupt: [
      'Chilean mine walkout threatens copper supply',
      'Escondida rumour flashes; LME three-month pops'
    ],
    copper_strike: [
      'Copper strike enters third week; production loss now confirmed',
      'LME stocks fall as mine stoppage bites; prices extend rally'
    ],
    black_sea: [
      'Black Sea grain corridor threatened anew',
      'Wheat futures bid as Black Sea shipping insurers pause'
    ],
    refinery_fire: [
      'Gulf Coast refinery fire halts 200kbd; gasoline futures spike',
      'Refinery outage tightens US product market ahead of drive season'
    ],
    hurricane_gom: [
      'Category 3 storm threatens Gulf production; natgas jumps',
      'Hurricane warning shuts GOM platforms; crude draws accelerate'
    ],
    us_cpi: [
      'US CPI surprises higher; commodities rally on inflation read',
      'Hot inflation print lifts gold; real yield narrative shifts',
      'CPI data complicates Fed path; traders adjust commodity positioning'
    ],
    bls_cpi: [
      'US CPI surprises higher; commodities rally on inflation read',
      'Inflation data lands softer than feared; gold gives up early gains'
    ],
    harvest_shock: [
      'Harvest yield index at ' + '—' + '; wheat market reprices risk premium',
      'Growing conditions deteriorate in key producing region; grain bulls emerge'
    ],
    food_alert: [
      'UN food security alert elevates wheat premium',
      'Food index at historic high; grain flows to North Africa accelerate'
    ],
    hormuz_incident: [
      'Hormuz incident triggers oil risk premium; tankers divert',
      'Strait of Hormuz disruption: crude adds $3 risk premium overnight'
    ],
    sanctions_announcement: [
      'New sanctions target crude exports; market prices in supply loss',
      'Sanctions regime tightens; compliance teams scramble on counterparty exposure'
    ]
  }
  const pool = HEAD[src] || [
    `${COMMODITIES[commodity]?.name || 'Market'} moves on ${event.label || 'unconfirmed flow'}`,
    `Traders focus on ${COMMODITIES[commodity]?.symbol || 'cross-market'} reaction`
  ]
  return pool[Math.floor(Math.random() * pool.length)]
}

function bodyFor(src, event, commodity, v, state) {
  const c = commodity && COMMODITIES[commodity]
  const name = c?.name || 'the market'
  const lead = `${name} reacted to ${event.label || 'fresh flow'} on ${calendarFor(state.dayIndex).label}.`
  const context =
    src === 'opec_meeting'          ? `The cartel's compliance figure at ${v.opec?.toFixed(0) ?? '—'}% remains the swing factor for the physical curve. A compliance miss below 80% would likely prompt the market to fade any verbal commitment.`
    : src === 'fomc' || src === 'boe_decision' ? `Real rates printed at ${v.realRate?.toFixed(2) ?? '—'}, with inflation expectations near ${v.inflation?.toFixed(2) ?? '—'}%. The market is repricing the pace of the easing cycle.`
    : src === 'china_pmi'           ? `The official PMI at ${v.pmi?.toFixed(1) ?? '—'} is the clearest forward signal on China's industrial demand. New orders and output sub-indices diverged, complicating the interpretation.`
    : src === 'suez_closure'        ? `Freight index already at ${v.freight?.toFixed(0) ?? '—'} — any sustained Suez closure has historically added 10-15 days and $2-3/bbl to European crude import costs.`
    : src === 'hurricane_gom'       ? `Gulf of Mexico production accounts for approximately 15% of US crude output. A major storm forcing platform evacuations typically removes 500-800kbd for 5-10 days.`
    : src === 'refinery_fire'       ? `The incident removed an estimated 180-220kbd of refining capacity at a tight time for the US product market. Gasoline crack spreads widened immediately on the news.`
    : src === 'mine_disrupt' || src === 'copper_strike' ? `LME warehouse stocks at ${v.mineDisrupt?.toFixed(0) ?? '—'} on the disruption index provide limited buffer. Analysts estimate the strike could remove 50-80kt of refined copper over a 30-day stoppage.`
    : src === 'black_sea'           ? `Black Sea disruption index at ${v.blackSea?.toFixed(1) ?? '—'}. The region accounts for around 30% of global wheat exports. Any prolonged closure reshapes trade flows to South America and Australia.`
    : src === 'harvest_shock'       ? `Harvest yield index at ${v.harvest?.toFixed(0) ?? '—'}. Two consecutive poor harvests in the northern hemisphere have drawn stocks to multi-year lows, leaving the market vulnerable to any further supply shock.`
    : src === 'us_cpi' || src === 'bls_cpi' ? `The CPI print shifted the probability distribution for Fed action. Traders recalibrated real rate expectations — a key input for gold, commodities, and EM currencies simultaneously.`
    : src === 'hormuz_incident'     ? `Around 20% of global oil passes through the Strait of Hormuz daily. Even a temporary disruption to transit flows has an outsized impact on physical pricing and freight.`
    : `Variable flow over the session: freight ${v.freight?.toFixed(0) ?? '—'}, USD ${v.usd?.toFixed(1) ?? '—'}, real rates ${v.realRate?.toFixed(2) ?? '—'}. The tape has been led by the usual suspects.`
  const quote = `"${pickQuote(src)}"`
  const close = `Further updates in tomorrow's edition.`
  return `${lead}\n\n${context}\n\n${quote}\n\n${close}`
}

function pickQuote(src) {
  const Q = {
    opec_meeting:         'The market will take its time to digest this — compliance numbers matter more than headline quotas.',
    fomc:                 'You can read this two ways. I read it as a hold with an asterisk.',
    boe_decision:         'The Bank is threading a needle. Growth versus inflation — something has to give.',
    eia_weekly:           'Builds into product is the story, not the headline.',
    suez_closure:         'Anyone who thinks this is a 48-hour story has not watched freight markets before.',
    china_pmi:            'The new orders component is what matters. Everything else is noise.',
    mine_disrupt:         'It always comes back to labour negotiations. Always.',
    copper_strike:        'A strike of this duration removes meaningful tonnage. The physical market will feel it before the paper market admits it.',
    black_sea:            'Insurance underwriting is the leading indicator here.',
    harvest_shock:        'Two bad years in a row changes the structural balance. We are not at equilibrium anymore.',
    food_alert:           'When the UN flags food security, the buying from governments becomes non-price-sensitive. That changes everything.',
    refinery_fire:        'The product market was already tight. This is the wrong outage at the wrong time.',
    hurricane_gom:        'The last time a storm like this moved through, gasoline jumped 15 cents in a week. Memory is a useful tool.',
    us_cpi:               'The inflation trade is not over. The market just needed a reminder.',
    bls_cpi:              'One print does not make a trend, but this one will be remembered.',
    hormuz_incident:      'You cannot hedge Hormuz risk cheaply. That is the point.',
    sanctions_announcement: 'Compliance teams were on calls all night. The physical market stops until legal catches up.'
  }
  return Q[src] || 'The tape speaks for itself.'
}

function importanceFor(src, event) {
  const BIG = { opec_meeting: 4, fomc: 4, suez_closure: 5, black_sea: 4, refinery_fire: 3, mine_disrupt: 3 }
  return BIG[src] || 2
}

function buildTags(src, commodity, event) {
  const tags = []
  if (commodity) tags.push(commodity.toLowerCase())
  if (src) tags.push(src)
  if (event.label) tags.push(...event.label.toLowerCase().split(/\s+/).slice(0, 3).filter(w => w.length > 3))
  return Array.from(new Set(tags))
}

function detectCommodity(event, state) {
  // Prefer explicit varDelta/priceImpact keys
  if (event.result?.priceImpact) {
    const [k] = Object.keys(event.result.priceImpact)
    return k
  }
  // heuristic by source
  const M = {
    opec_meeting: 'CRUDE', eia_weekly: 'CRUDE', refinery_fire: 'CRUDE', hurricane_gom: 'NATGAS',
    suez_closure: 'CRUDE', ship_strike: 'CRUDE', black_sea: 'WHEAT', harvest_shock: 'WHEAT',
    mine_disrupt: 'COPPER', copper_strike: 'COPPER', china_pmi: 'COPPER',
    fomc: 'GOLD', boe_decision: 'GOLD', bls_cpi: 'GOLD', food_alert: 'WHEAT'
  }
  return M[event.source || event.id] || null
}

function bylineFor(section) {
  const BY = {
    Markets: 'J. Harrow, Markets Editor',
    Macro: 'S. Dowd, Economics Desk',
    Shipping: 'R. Ortega, Shipping Correspondent',
    Energy: 'K. Patel, Energy Desk',
    Metals: 'D. Chen, Metals Desk',
    Agri: 'M. Olofsson, Agri Correspondent',
    Careers: 'CommodTimes Careers',
    Opinion: 'The Desk'
  }
  return BY[section] || 'CommodTimes Staff'
}

function cityNice(cityId) {
  return { LONDON: 'London', GENEVA: 'Geneva', SINGAPORE: 'Singapore', DUBAI: 'Dubai', HOUSTON: 'Houston' }[cityId] || cityId
}
