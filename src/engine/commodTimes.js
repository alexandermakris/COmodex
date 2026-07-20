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

  const variant = day % 10

  const HEADLINES = [
    'Markets digest softer tape ahead of OPEC and Fed week',
    'Commodity complex ends week mixed as macro crosscurrents persist',
    'Weekly wrap: crude and gold diverge as the dollar finds footing',
    'Freight markets steady; commodity bulls fade late-week gains',
    'Geopolitical premium fades; commodity traders shift to fundamentals',
    'Demand signals murky; supply side drives price action this week',
    'Week closes with the complex split down the middle',
    'Supply stories carry the week; macro takes the back page',
    'Positioning washes out into Friday; tape ends quieter than it began',
    'A week of small moves and smaller conclusions'
  ]

  const INTROS = [
    'The trading week closed with mixed signals across the commodity complex.',
    'A choppy week for commodity markets ended with more questions than answers.',
    'Price action was dominated by macro crosscurrents and thin summer liquidity.',
    'Traders spent much of the week repositioning ahead of key data releases.',
    'A week of two halves — early strength gave way to late-session selling.',
    'Supply-side developments drove most of the price action as the week closed.',
    'Few conclusions survived the week intact.',
    'The week rewarded patience and punished conviction, in that order.',
    'Whatever the market was waiting for, it did not arrive this week.',
    'The complex spent the week arguing with itself.'
  ]

  const MACRO_LINES = [
    `Real rates printed at ${v.realRate?.toFixed(2) ?? '—'}, OPEC compliance at ${v.opec?.toFixed(0) ?? '—'}%, and Chinese PMI at ${v.pmi?.toFixed(1) ?? '—'}. Traders on London and Geneva desks reported limited conviction into the close.`,
    `The USD index at ${v.usd?.toFixed(1) ?? '—'} continued to cap gains in gold and copper, while real yields at ${v.realRate?.toFixed(2) ?? '—'} offered modest support to haven assets.`,
    `OPEC compliance slipped to ${v.opec?.toFixed(0) ?? '—'}% as the week closed. The market is increasingly focused on whether the cartel can hold the line into Q4.`,
    `Freight rates at ${v.freight?.toFixed(0) ?? '—'} on the index remained elevated, adding a cost layer to European and Asian refiners. Energy traders on the Singapore desk noted LNG basis moves.`,
    `Chinese PMI at ${v.pmi?.toFixed(1) ?? '—'} remained the clearest macro signal for base metals. A sub-50 print would materially shift the demand outlook.`,
    `Central bank buying pace at ${v.cbBuying?.toFixed(0) ?? '—'} t/yr kept a floor under gold even as USD strength capped upside. The gold-rate relationship remains the defining trade of the quarter.`,
    `Freight at ${v.freight?.toFixed(0) ?? '—'} and USD at ${v.usd?.toFixed(1) ?? '—'} framed the week; neither moved enough to settle the argument.`,
    `Geopolitical risk index at ${v.geo?.toFixed(1) ?? '—'} kept a floor under crude even where demand data disappointed.`,
    `Harvest index at ${v.harvest?.toFixed(0) ?? '—'} and Black Sea logistics remain the grain market's twin anxieties heading into next week.`,
    `Real rates at ${v.realRate?.toFixed(2) ?? '—'} did most of the work in gold this week; everything else was noise around the carry.`
  ]

  const QUOTES = [
    '"The tape is taking its cues from macro data, not supply. You have to respect both sides."',
    '"Positioning is cleaner than it was. A data surprise either way could move the market 2%."',
    '"We are in a regime where fundamentals and technicals are both sending mixed signals. The desk is running lighter books."',
    '"Freight is the lead indicator this month. Everything else is lagging."',
    '"I have rarely seen a week where every commodity had a different story. That is either opportunity or noise."',
    '"The market is waiting for a catalyst. When it comes, it will move fast."',
    '"Nobody got hurt this week, which usually means nobody was positioned."',
    '"The physical market and the paper market are telling two different stories. One of them is lying."',
    '"Flat weeks build the moves. This one is building something."',
    '"Ask me Friday, I said on Monday. It is Friday and I still do not know."'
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
  const h = state.history?.priceHistory || {}

  const crudeTrend = trendPct(h.CRUDE)
  const goldTrend  = trendPct(h.GOLD)
  const copperTrend = trendPct(h.COPPER)
  const wheatTrend = trendPct(h.WHEAT)
  const natgasTrend = trendPct(h.NATGAS)

  const TEMPLATES = [
    {
      cond: Math.abs(crudeTrend) < 0.3,
      headline: 'Crude flat-lines as traders await direction from OPEC and macro prints',
      body: `WTI has been range-bound for the past week, with traders reluctant to take directional risk ahead of the OPEC meeting and a string of tier-one macro releases. Implied volatility on front-month options has compressed to multi-month lows.\n\n"Range markets are the hardest to trade. You get chopped both ways," a London-based crude options trader said.\n\nMost desks are running reduced book risk into the data window. The break — when it comes — could be sharp.`,
      section: 'Energy', importance: 2, commodity: 'CRUDE'
    },
    {
      cond: crudeTrend > 1.0,
      headline: 'Crude grinds higher; compliance and freight do the heavy lifting',
      body: `WTI extended its advance as OPEC discipline held and freight costs kept a floor under delivered prices. The move has been steady rather than spectacular, which some desks read as the more durable kind.\n\nCompliance at ${v.opec?.toFixed(0) ?? '—'}% and freight at ${v.freight?.toFixed(0) ?? '—'} on the index frame the bid. Neither number is dramatic; together they are enough.\n\n"Slow rallies get less press and take more money off the shorts," one Houston-based trader said.`,
      section: 'Energy', importance: 2, commodity: 'CRUDE'
    },
    {
      cond: crudeTrend < -1.0,
      headline: 'Crude leaks lower as supply-side news accumulates',
      body: `WTI declined for the week as shale guidance, maintenance schedules and softer compliance chatter stacked up on the supply side. No single item moved the market; the aggregate did.\n\nWith OPEC compliance at ${v.opec?.toFixed(0) ?? '—'}%, traders see limited appetite from the cartel to defend the current range verbally, let alone with barrels.\n\n"There is no panic in this move. That is what makes it uncomfortable," a Geneva desk head said.`,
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
      cond: (v.freight ?? 50) < 35,
      headline: 'Freight softens; the cost layer comes out of physical spreads',
      body: `Tanker and dry bulk rates eased to ${v.freight?.toFixed(0) ?? '—'} on the index as tonnage supply caught up with demand and route disruptions faded. Charterers who paid up last month are renegotiating.\n\nCheaper freight compresses delivered premiums, and arbitrage windows that were shut for weeks are reopening between Atlantic and Pacific basins.\n\n"Everyone talks about the commodity. The freight leg is where the P&L hides," a Geneva chartering manager said.`,
      section: 'Shipping', importance: 2, commodity: null
    },
    {
      cond: wheatTrend > 1.0,
      headline: 'Wheat futures bid; Black Sea concern and harvest uncertainty drive premium',
      body: `Grain markets firmed as traders factored in continued uncertainty over Black Sea shipment routes and a below-average harvest outlook in key growing regions. Chicago wheat pushed toward the top of its recent range.\n\nHarvest yield index at ${v.harvest?.toFixed(0) ?? '—'} remains a concern for importers. Geneva-based grain traders noted strong interest from North African and Middle Eastern buyers.\n\n"Physical buyers are covering risk aggressively. The paper market hasn't fully priced the supply risk."`,
      section: 'Agri', importance: 2, commodity: 'WHEAT'
    },
    {
      cond: wheatTrend < -1.0,
      headline: 'Wheat drifts lower; harvest pressure meets quiet demand',
      body: `Chicago wheat eased through the week as harvest supply arrived on schedule and importer demand stayed routine. The market that spent last month pricing scarcity is now pricing logistics.\n\nHarvest index at ${v.harvest?.toFixed(0) ?? '—'} suggests the supply side is adequate for now. Traders note that adequate is not the same as comfortable.\n\n"Grain markets are never boring for long. Enjoy the quiet," one Geneva merchant said.`,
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
      cond: copperTrend > 1.0,
      headline: 'Copper firms as supply worries outrun demand doubts',
      body: `Three-month copper pushed higher on the LME as disruption headlines from South America kept the supply side in focus. The demand picture has not improved; the supply picture has deteriorated faster.\n\nMining disruption index at ${v.mineDisrupt?.toFixed(1) ?? '—'} is the number desks are watching. Every point higher is tonnage the market has to find elsewhere.\n\n"You can argue about Chinese demand all day. You cannot argue with a closed mine."`,
      section: 'Metals', importance: 3, commodity: 'COPPER'
    },
    {
      cond: (v.opec ?? 85) < 78,
      headline: 'OPEC discipline frays at the margin; traders count the cheating',
      body: `Compliance with cartel quotas slipped to ${v.opec?.toFixed(0) ?? '—'}%, and the market has started to price the difference between what OPEC says and what its tankers do. Vessel-tracking desks report loadings running ahead of stated quotas from at least two members.\n\nHistorically, compliance below 80% precedes either a supply washout or an emergency meeting. Positioning suggests the market expects the latter.\n\n"Quota discipline is like any diet. It fails quietly, then all at once."`,
      section: 'Energy', importance: 3, commodity: 'CRUDE'
    },
    {
      cond: (v.risk ?? 0) < -25,
      headline: 'Risk appetite thins across the complex; books get smaller',
      body: `Trading desks across commodities reduced exposure this week as the risk backdrop deteriorated. Volumes in options markets skewed defensively, with put spreads dominant in crude and copper.\n\nRisk-off phases in commodities tend to compress correlations — everything trades as one asset, which punishes relative-value books hardest.\n\n"When correlation goes to one, diversification goes to zero. The desk is sized accordingly," one risk manager said.`,
      section: 'Markets', importance: 3, commodity: null
    },
    {
      cond: (v.hdd ?? 0) > 5 || natgasTrend > 2.0,
      headline: 'Heating demand draws storage; gas curve steepens at the front',
      body: `Natural gas firmed as heating degree days ran above seasonal norms and storage withdrawals outpaced the five-year average. The front of the curve is doing the work; deferred months barely moved.\n\nUtilities are covering prompt requirements in the spot market, a pattern that historically extends rallies rather than ending them.\n\n"Weather is the only fundamental that cannot be talked down," a Houston gas trader said.`,
      section: 'Energy', importance: 3, commodity: 'NATGAS'
    },
    {
      cond: (v.cbBuying ?? 0) > 70,
      headline: 'Official sector keeps buying gold; the flow nobody fades',
      body: `Central bank gold accumulation continued at a pace near ${v.cbBuying?.toFixed(0) ?? '—'} t/yr, according to desk estimates of official-sector flows. Unlike speculative positioning, this bid does not mark to market and does not stop out.\n\nDealers note that official buying tends to be executed patiently on dips, which has flattened every correction this quarter.\n\n"You can fade the funds. You cannot fade a reserve manager with a ten-year horizon."`,
      section: 'Metals', importance: 2, commodity: 'GOLD'
    },
    {
      cond: true,
      headline: 'Commodity markets steady as traders await catalyst',
      body: `Markets across the commodity complex were little changed in quiet pre-data trading. Participants cited a lack of near-term catalysts and thin volumes as the primary drivers of the subdued session.\n\nThe macro backdrop — with real rates at ${v.realRate?.toFixed(2) ?? '—'}, PMI at ${v.pmi?.toFixed(1) ?? '—'}, and OPEC compliance at ${v.opec?.toFixed(0) ?? '—'}% — has yet to resolve into a clear directional signal.\n\n"This is the quiet before something. Nobody knows what."`,
      section: 'Markets', importance: 1, commodity: null
    },
    {
      cond: true,
      headline: 'Quiet tape; desks tidy positions and wait',
      body: `A session without a story. Volumes ran below average across the complex and the ranges were narrow enough that several desks reported spending the afternoon on reconciliation rather than risk.\n\nOpen interest data suggests positioning is being trimmed rather than built — the classic footprint of a market between narratives.\n\n"Days like this pay the patient and bore everyone else," one veteran floor trader said.`,
      section: 'Markets', importance: 1, commodity: null
    },
    {
      cond: true,
      headline: 'Volumes thin as the market marks time between data points',
      body: `Commodity markets drifted through a featureless session with the next tier-one release still days away. Screen liquidity thinned into the close and dealers widened quotes accordingly.\n\nWith real rates at ${v.realRate?.toFixed(2) ?? '—'} and the USD at ${v.usd?.toFixed(1) ?? '—'}, the macro inputs are known; what the market lacks is a reason to act on them.\n\n"No edge, no trade. It is not complicated," a Singapore desk head said.`,
      section: 'Markets', importance: 1, commodity: null
    }
  ]

  const matches = TEMPLATES.filter(t => t.cond)
  const template = matches[seed % matches.length] || TEMPLATES[TEMPLATES.length - 1]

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

const SECTION_MAP = {
  Energy: [
    'opec_meeting', 'eia_weekly', 'refinery_fire', 'refinery_tx', 'hurricane_gom',
    'pipeline_kz', 'lng_aus', 'hormuz_collision', 'hormuz_incident', 'shale_guidance',
    'norway_strike', 'iran_sanctions', 'sanctions_announcement', 'cold_snap', 'mild_winter',
    'cyber_grid', 'venezuela_sanction', 'refiner_maintenance', 'opec_plus_collapse',
    'me_quake', 'sing_lng_auction', 'dubai_opec_rumour', 'houston_hurricane', 'houston_refinery_fire'
  ],
  Shipping: ['suez_closure', 'ship_strike', 'vlcc_collision'],
  Macro: [
    'china_pmi', 'fomc', 'fed_decision', 'boe_decision', 'bls_cpi', 'us_cpi',
    'usd_flash', 'em_crisis', 'pandemic_fear', 'eu_stimulus', 'cb_emergency_cut',
    'bank_insolvency', 'taiwan_crisis', 'world_war', 'snb_intervention', 'gbp_flash', 'asean_pmi'
  ],
  Metals: [
    'mine_disrupt', 'copper_strike', 'chile_mine', 'indo_nickel', 'pboc_gold', 'cb_sale',
    'zambia_disrupt', 'india_gold', 'peru_unrest', 'ev_boost', 'china_stim', 'chile_quake',
    'dubai_sovereign_fund'
  ],
  Agri: [
    'black_sea', 'blacksea_harvest', 'harvest_shock', 'food_alert', 'ukraine_drought',
    'argentina_tax', 'india_ban', 'locust_africa', 'russia_quota', 'us_bumper',
    'black_swan_ags', 'geneva_grain_conference', 'ukraine_quake'
  ],
  Careers: ['fca_review_quarter']
}

function sectionFor(src, commodity) {
  for (const [section, ids] of Object.entries(SECTION_MAP)) {
    if (ids.includes(src)) return section
  }
  if (commodity) {
    if (commodity === 'CRUDE' || commodity === 'NATGAS') return 'Energy'
    if (commodity === 'GOLD' || commodity === 'COPPER') return 'Metals'
    if (commodity === 'WHEAT') return 'Agri'
  }
  return 'Markets'
}

// Which way did this event actually cut for the article's commodity?
// Prefers the fired event's real priceImpact sign — the same numbers that
// moved the simulated market — falling back to variable-state reads for the
// recurring scheduled releases, then 'neutral'. This is what lets a bank in
// the {bull, bear, neutral} format print a headline that agrees with the
// tape instead of contradicting it.
function directionFor(src, event, commodity, v) {
  const impact = event?.result?.priceImpact?.[commodity]
  if (typeof impact === 'number' && Math.abs(impact) >= 0.005) {
    return impact > 0 ? 'bull' : 'bear'
  }
  switch (src) {
    case 'eia_weekly':       // negative = inventory draw = bullish crude
      if (typeof v.eia === 'number') return v.eia <= -1 ? 'bull' : v.eia >= 1 ? 'bear' : 'neutral'
      break
    case 'opec_meeting':     // compliance vs the 85 mean
      if (typeof v.opec === 'number') return v.opec >= 88 ? 'bull' : v.opec <= 79 ? 'bear' : 'neutral'
      break
    case 'china_pmi':
    case 'asean_pmi':
      if (typeof v.pmi === 'number') return v.pmi >= 51 ? 'bull' : v.pmi <= 49 ? 'bear' : 'neutral'
      break
    case 'blacksea_harvest': // disruption up or yields down = bullish wheat
      if (typeof v.blackSea === 'number' && v.blackSea >= 3) return 'bull'
      if (typeof v.harvest === 'number' && v.harvest <= -2) return 'bull'
      if (typeof v.blackSea === 'number' && v.blackSea <= 1 && (v.harvest ?? 0) >= 1) return 'bear'
      break
    case 'fomc':
    case 'fed_decision':
    case 'boe_decision':     // falling real rates = bullish gold
      if (typeof v.realRate === 'number') return v.realRate <= 0 ? 'bull' : v.realRate >= 2 ? 'bear' : 'neutral'
      break
    case 'us_cpi':
    case 'bls_cpi':          // hot inflation = bullish gold
      if (typeof v.inflation === 'number') return v.inflation >= 3 ? 'bull' : v.inflation <= 1.5 ? 'bear' : 'neutral'
      break
    case 'gas_storage_weekly': // storage below 5yr avg = tight = bullish gas
      if (typeof v.storage === 'number') return v.storage <= -8 ? 'bull' : v.storage >= 8 ? 'bear' : 'neutral'
      break
  }
  return 'neutral'
}

// Live number for a headline's {v} slot, per event source.
function headlineValueFor(src, v) {
  switch (src) {
    case 'opec_meeting':     return v.opec?.toFixed(0)
    case 'eia_weekly':       return v.eia?.toFixed(1)
    case 'china_pmi':
    case 'asean_pmi':        return v.pmi?.toFixed(1)
    case 'blacksea_harvest': return v.blackSea?.toFixed(1)
    case 'fomc':
    case 'fed_decision':
    case 'boe_decision':     return v.realRate?.toFixed(2)
    case 'us_cpi':
    case 'bls_cpi':          return v.inflation?.toFixed(1)
    case 'gas_storage_weekly':
      return typeof v.storage === 'number' ? Math.abs(v.storage).toFixed(0) : undefined
    default:                 return undefined
  }
}

// Pick from a bank. Banks come in two shapes: a flat array (legacy — picked
// at random regardless of what happened) or {bull, bear, neutral} sets, where
// the set matching the event's real direction is used. Headlines may carry a
// single {v} slot for a live number; ones whose number isn't available are
// filtered out rather than printed broken.
function pickHeadline(pool, dir, src, v) {
  let candidates = Array.isArray(pool)
    ? pool
    : (pool[dir] || pool.neutral || pool.bull || [])
  const liveValue = headlineValueFor(src, v)
  if (liveValue == null) candidates = candidates.filter(h => !h.includes('{v}'))
  if (candidates.length === 0) candidates = Array.isArray(pool) ? pool : Object.values(pool).flat()
  const chosen = candidates[Math.floor(Math.random() * candidates.length)]
  return liveValue != null ? chosen.replace('{v}', liveValue) : chosen
}

function headlineFor(src, event, commodity, v) {
  const FED = {
    bull: [
      'Fed signals cuts ahead; gold takes the invitation',
      "The statement drops one word; gold reads a whole paragraph into it",
      'Bullion desks report a busier afternoon than the statement strictly warranted',
      "Real yields slip; gold's patient longs finally get paid"
    ],
    bear: [
      'Fed holds and talks tough; gold pays for the privilege',
      'Higher for longer, repeated slowly; this time gold listens',
      'Bars stay in the vault; at these rates the carry does the arguing',
      'Gold length meets a dot plot with no mercy in it'
    ],
    neutral: [
      'Fed delivers as expected; gold barely blinks',
      "A statement drafted not to move markets, and for once it doesn't",
      'No news for the vaults; the metal trades sideways on light volume',
      'Priced, delivered, faded; gold closes where the futures said it would'
    ]
  }
  const CPI = {
    bull: [
      'CPI prints {v}%, ahead of forecasts; gold does the arithmetic',
      "Inflation runs hot; gold remembers what it's for",
      'Coin dealers report a brisk morning; the print did the advertising',
      "Real yields sag on the hot number; gold's longs add rather than argue"
    ],
    bear: [
      'Inflation cools more than forecast; gold gives back the week',
      'The disinflation trade works again; gold files a complaint no one reads',
      'Bars head back to the vault shelf; the hedge is suddenly less urgent',
      'A cool CPI, and the gold longs thin out by the close'
    ],
    neutral: [
      'CPI lands on consensus; gold little changed',
      'Core comes in as expected, which these days counts as news',
      'Nothing in the print to move metal; the vaults stay quiet',
      'An in-line CPI; rate bets hold, and gold holds with them'
    ]
  }
  const HEAD = {
    // --- scheduled ---
    opec_meeting: {
      bull: [
        'OPEC extends cuts through the quarter; crude takes the hint',
        'Compliance prints at {v}%; the curve believes it this time',
        'Fewer cargoes out of the Gulf; the loading programmes already show it',
        'Funds added length ahead of the communique and, for once, were rewarded'
      ],
      bear: [
        'OPEC loosens quotas; crude gives back the week',
        'Everyone agrees to cut; nobody agrees to go first',
        'More barrels on the water by Friday; the market counts them before the cartel does',
        'Length built for an extension meets a communique that reads like a truce'
      ],
      neutral: [
        'OPEC holds output steady; the decision is deferred to the next meeting',
        'Vienna meets, confers and adjourns; crude does much the same',
        'No change to quotas; the loading schedules were written last week anyway',
        'Options priced for fireworks get a press release instead'
      ]
    },
    eia_weekly: {
      bull: [
        'Crude stocks fall {v}m barrels; the draw was not in the forecasts',
        'Cushing empties a little more; somewhere a bear revises a thesis',
        'Refiners pull harder than expected; the tanks show it',
        'A draw where the street saw a build; the shorts file out'
      ],
      bear: [
        'Crude inventories build {v}m barrels; the front month wears it',
        'The barrels came from somewhere; the market would like to know where they stop',
        'Tanks fill along the Gulf Coast; imports did the damage',
        'Length runs into a build; the tape does the rest'
      ],
      neutral: [
        'Crude stocks broadly in line; crude ends where it began',
        "Wednesday's number lands on consensus, a rarer event than it sounds",
        "Nothing in the tanks the market didn't already know",
        'An in-line print on modest volume; positioning untouched'
      ]
    },
    gas_storage_weekly: {
      bull: [
        'Gas storage draw runs {v}% past the five-year norm; the front month notices',
        'The cold did the work; the traders will take the credit',
        'Salt caverns empty faster than scheduled; withdrawal season bites',
        'Gas shorts meet a deep draw; the scramble is audible'
      ],
      bear: [
        'Gas storage builds {v}% above the five-year norm; the front month takes it poorly',
        'Mild weather, full caverns; gas rediscovers gravity',
        'Injections run ahead of schedule; storage will be full before the cold arrives',
        'Length built on a cold map melts with the forecast'
      ],
      neutral: [
        'Gas storage in line with estimates; the front month shrugs',
        "Thursday's number matches the survey; the weather models remain the only story",
        'Caverns fill on schedule; nothing to see at the hub',
        'An in-line report; gas positioning waits on the ten-day forecast'
      ]
    },
    fomc: FED,
    fed_decision: FED,
    boe_decision: {
      bull: [
        'Bank of England cuts against consensus; gold obliges',
        'Threadneedle Street blinks first; gold sends its regards',
        'The busiest London fixing in weeks follows the MPC surprise',
        'A dovish split on the committee; gold longs did not need asking twice'
      ],
      bear: [
        'MPC hawks carry the vote; gold pays the bill',
        "Threadneedle Street rediscovers inflation; gold wishes it hadn't",
        'A quiet afternoon at the fixing; the metal has nowhere to go against a hawkish Bank',
        'Gold length trimmed as the minutes read hawkish end to end'
      ],
      neutral: [
        'Bank of England holds as expected; gold unbothered',
        'The MPC votes to do nothing, unanimously; the market had assumed as much',
        "No surprise from London; the vaults keep banker's hours",
        'A hold fully priced; gold positioning closes the day untouched'
      ]
    },
    china_pmi: {
      bull: [
        'China PMI prints {v}; copper takes it at face value',
        'The factory gauge beats; copper decides to believe the survey this month',
        'Orders firm in Shanghai; warehouse stocks start moving the right way',
        'Copper shorts meet an expansion print; the squeeze is brief but instructive'
      ],
      bear: [
        'China PMI slips below 50; copper wears it',
        "Contraction again; copper is tired of being the world's economist",
        'Shanghai warehouses fill; the import premium tells the same story',
        'Funds cut copper length on the print; the exit is orderly, barely'
      ],
      neutral: [
        'China PMI lands at consensus; copper unmoved',
        'Fifty point nothing; a number designed to settle no arguments',
        'Steady orders, steady stocks; the metal takes the day off',
        'An in-line PMI leaves positioning exactly where it stood'
      ]
    },
    blacksea_harvest: {
      bull: [
        'Black Sea yields disappoint; wheat firms on the estimates',
        'Another dry week on the steppe; the crop scouts stop arguing',
        'Fewer cargoes out of the Black Sea ports; buyers book early and pay up',
        'Wheat shorts meet a shrinking crop estimate; the exit is crowded'
      ],
      bear: [
        'Black Sea harvest comes in heavy; wheat gives ground',
        'Good weather, big crop, no story; wheat trades accordingly',
        'Cargoes queue at the export terminals; the wheat has to go somewhere',
        'A record harvest meets a market positioned for trouble'
      ],
      neutral: [
        'Black Sea crop conditions unchanged; wheat holds its range',
        'The crop is fine, the weather is fine; the market waits for either to change',
        'Ports load on schedule; nothing in the export line-up worth a headline',
        'Wheat drifts; the grain desks find other things to argue about'
      ]
    },

    // --- shocks: energy ---
    pipeline_kz: [
      'CPC pipeline rupture strips Kazakh barrels from the Black Sea',
      'Kazakh export artery down; Brent grades firm on the news',
      'Force majeure talk on the CPC line; buyers work the phones for cargoes'
    ],
    refinery_tx: [
      'Texas refinery offline; crack spreads do the talking',
      'Gulf Coast outage tightens products; crude reads it both ways',
      'Fire idles units on the Texas coast; restart timeline unclear'
    ],
    lng_aus: [
      'Australian LNG terminal down; JKM bid before Europe wakes',
      'Outage down under leaves a Gorgon-sized hole in Asian spot supply',
      'Asian gas buyers pay up for prompt cargoes after Australian trip'
    ],
    hurricane_gom: [
      'Category 3 storm threatens Gulf production; natgas jumps',
      'Hurricane warning shuts GOM platforms; crude draws accelerate',
      'Storm track holds the Gulf; evacuation notices do the pricing'
    ],
    hormuz_collision: [
      'Tanker collision in Hormuz; war-risk premiums reprice in minutes',
      'Hormuz incident puts a number on the unhedgeable',
      'Insurers move first on the Hormuz collision; crude follows'
    ],
    shale_guidance: [
      'Permian raises guidance; OPEC does the maths',
      'Shale patch promises more barrels; the curve believes it',
      'US producers lift output outlook; crude bulls check the thesis'
    ],
    norway_strike: [
      'Norwegian offshore strike notice; North Sea supply on the clock',
      'Platform workers walk; European gas finds a bid',
      'Oslo talks stall; Brent adds a quiet premium'
    ],
    iran_sanctions: [
      'Sanctions screw tightens on Tehran; the shadow fleet gets busier',
      'Iranian barrels squeezed; enforcement is the number that matters',
      'New designations hit Iranian crude; Asian buyers reread the fine print'
    ],
    cold_snap: [
      'Arctic air settles over the Midwest; Henry Hub does the rest',
      'Polar outbreak draws storage hard; gas curve steepens at the front',
      'Cold snap puts utilities in the spot market at any price'
    ],
    mild_winter: [
      'Forecast revision melts the cold premium out of gas',
      'Mild outlook leaves storage comfortable; gas curve flattens',
      'Winter fails to show; gas longs head for the exit'
    ],
    cyber_grid: [
      'European grid probed by attackers; gas prices the backup bid',
      'Grid cyberattack rattles utilities; dispatchable power back in fashion',
      'Attack on the European grid contained; the premium is not'
    ],
    venezuela_sanction: [
      'Washington eases Caracas licences; heavy grades cheapen',
      'Venezuelan barrels edge back; Gulf refiners run the blend maths',
      'Sanctions relief for Caracas complicates the OPEC arithmetic'
    ],
    refiner_maintenance: [
      'Turnaround season overruns; crude demand from refiners slips',
      'Extended maintenance idles US units; products tighten, crude softens',
      'Refinery restarts slip right; the crack spread notices'
    ],
    refinery_fire: [
      'Gulf Coast refinery fire halts 200kbd; gasoline futures spike',
      'Refinery outage tightens US product market ahead of drive season',
      'Plant fire removes capacity at the wrong moment for products'
    ],

    // --- shocks: metals ---
    chile_mine: [
      'Mine collapse in Chile; copper adds the outage premium',
      'Chilean shutdown pending investigation; LME stocks look thinner already',
      'Copper supply takes a Chilean hit; duration is the open question'
    ],
    indo_nickel: [
      'Jakarta restricts nickel exports; base metals reprice resource risk',
      'Indonesian ore ban ripples through the battery chain',
      'Nickel ban stirs substitution talk; copper catches the bid'
    ],
    pboc_gold: [
      'PBoC confirms gold programme; the structural bid goes official',
      'Beijing buys bullion; reserve diversification says the quiet part',
      'Chinese central bank adds gold; EM peers expected to follow'
    ],
    cb_sale: [
      'Central bank sale rumour leans on gold; nobody confirms, everybody sells',
      'Reserve sale talk pressures bullion; the denial is due Thursday',
      'Gold slips on CB sale chatter; the tonnage is hypothetical, the move is not'
    ],
    zambia_disrupt: [
      'Zambian rail outage strands copper concentrate inland',
      'African copper flows snarled; warehouse arrivals go quiet',
      'Rail failure in Zambia; the logistics chain shows its single point'
    ],
    india_gold: [
      'Delhi hikes gold import duty; Mumbai premiums invert',
      'Indian duty rise cools retail bullion demand',
      'Wedding-season maths change as India taxes gold imports'
    ],
    peru_unrest: [
      'Protests block Peruvian mine roads; copper adds a patience premium',
      'Las Bambas corridor closed again; concentrate shipments slip',
      'Peruvian unrest hits copper supply; nobody prices a quick fix'
    ],
    ev_boost: [
      'Brussels tightens EV mandates; copper demand models get redrawn',
      'Electrification decree lands; the long-dated copper deficit deepens'
    ],
    china_stim: [
      'Stimulus leak out of Beijing; copper trades the rumour',
      'Chinese package rumoured; SHFE speculators move first',
      'Beijing readies infrastructure spend; base metals take the hint'
    ],
    mine_disrupt: [
      'Chilean mine walkout threatens copper supply',
      'Escondida rumour flashes; LME three-month pops',
      'Labour talks break down at a major pit; copper firms',
      'Supply disruption index ticks higher; the market counts the tonnes'
    ],
    copper_strike: [
      'Copper strike enters third week; production loss now confirmed',
      'LME stocks fall as mine stoppage bites; prices extend rally',
      'Strike arithmetic hardens; every week is 20kt the market must find'
    ],

    // --- shocks: ags ---
    ukraine_drought: [
      'Drought declared across Ukrainian growing regions; wheat bid hard',
      'Chernozem runs dry; exportable surplus estimates come down',
      'Ukrainian yield outlook wilts; MENA importers move early'
    ],
    argentina_tax: [
      'Buenos Aires raises export levies; farmers sit on the grain',
      'Argentine tax move reroutes grain demand to US and Brazilian origins',
      'Retenciones rise again; the silo bags stay shut'
    ],
    india_ban: [
      'Delhi bans wheat exports overnight; buyers caught mid-tender',
      'Indian ban removes a supplier the market had just started counting',
      'Wheat export ban from India; food security beats trade policy again'
    ],
    locust_africa: [
      'Locust swarms cross East Africa; governments buy grain early',
      'Desert locust outbreak spreads; reserve-building lifts wheat demand'
    ],
    russia_quota: [
      'Moscow caps wheat exports; the world rebids the balance',
      'Russian quota lands; Black Sea offers thin out by afternoon',
      'Export quota from the top supplier; Chicago does the arithmetic'
    ],
    us_bumper: [
      'Kansas delivers; bumper US harvest sits on the wheat market',
      'US yields print above trend; the supply story writes itself',
      'Bumper crop confirmed; wheat bulls wait for the next weather map'
    ],
    black_sea: [
      'Black Sea grain corridor threatened anew',
      'Wheat futures bid as Black Sea shipping insurers pause',
      'Corridor risk returns; grain charterers demand war clauses',
      'Black Sea logistics wobble; importers lengthen their cover'
    ],
    harvest_shock: [
      'Harvest yield index at ' + (v.harvest?.toFixed(0) || '—') + '; wheat market reprices risk premium',
      'Growing conditions deteriorate in key producing region; grain bulls emerge',
      'Yield downgrades stack up; the wheat balance sheet tightens'
    ],
    food_alert: [
      'UN food security alert elevates wheat premium',
      'Food index at historic high; grain flows to North Africa accelerate',
      'Government buyers turn price-insensitive; wheat premium hardens'
    ],

    // --- shocks: macro ---
    usd_flash: [
      'Dollar flash crash sweeps the complex; commodities bid indiscriminately',
      'DXY air pocket; stops run, gold prints, nobody claims the order',
      'Greenback plunges without a headline; the algos take the blame'
    ],
    em_crisis: [
      'EM currency crisis pulls demand from under copper',
      'Emerging market rout lifts the dollar; commodities pay for it',
      'Contagion talk returns; risk desks cut EM-linked exposure first'
    ],
    ship_strike: [
      'Global shipping strike halts everything at once',
      'Crews walk worldwide; freight index goes vertical',
      'Strike closes the water; every physical book reprices together'
    ],
    pandemic_fear: [
      'Pandemic headlines return; cyclicals sold first, questions later',
      'Demand destruction trade back on; crude and copper take the hit',
      'Health scare hits the tape; the 2020 playbook comes off the shelf'
    ],
    eu_stimulus: [
      'Brussels signs off industrial stimulus; copper takes the long view',
      'EU spending package lands; green buildout maths favour the metals',
      'European stimulus confirmed; the demand is years out, the bid is today'
    ],

    // --- extremes ---
    world_war: [
      'Global conflict erupts; markets price the unthinkable',
      'War headlines everywhere; wheat, crude and gold gap higher',
      'Conflict spreads; the only bid left is the haven bid'
    ],
    bank_insolvency: [
      'Major bank fails; margin clerks run the market for a day',
      'Insolvency at a systemic lender; sell what you can, not what you want',
      'Bank collapse freezes credit; commodities liquidated into the shock'
    ],
    suez_closure: [
      'Suez chokepoint closes; tanker rates vault higher',
      'VLCCs divert south of the Cape; freight market convulses',
      'Red Sea disruption weeks out; Europe braces for oil'
    ],
    chile_quake: [
      'Earthquake hits the Chilean copper belt; export capacity dark',
      'Chile quake takes ports offline; copper gaps on the open'
    ],
    me_quake: [
      'Earthquake near Gulf oil infrastructure; crude prices the uncertainty',
      'Middle East quake rattles the barrel count; damage reports awaited'
    ],
    ukraine_quake: [
      'Black Sea quake damages port infrastructure; grain and gas disrupted',
      'Earthquake hits the export coast; insurers move before the surveyors'
    ],
    cb_emergency_cut: [
      'Emergency rate cut lands between meetings; gold does not wait',
      'Central bank blinks first; unscheduled cut ignites the complex'
    ],
    opec_plus_collapse: [
      'OPEC+ breaks; the barrels are coming and everyone knows it',
      'Riyadh and Moscow walk away; crude enters the price war',
      'Cartel collapse confirmed; market share is the only strategy left'
    ],
    taiwan_crisis: [
      'Taiwan Strait escalation; havens bid, chips and copper marked down',
      'Strait crisis deepens; gold up, growth trades abandoned'
    ],
    black_swan_ags: [
      'Swine fever spreads across Asia; grain flows rewired',
      'Agricultural pandemic declared; governments stockpile first, ask later'
    ],

    // --- city events ---
    fca_review_quarter: [
      'FCA quarterly review lands on desks; compliance reads it twice',
      'Regulator publishes risk review; the City parses the footnotes'
    ],
    gbp_flash: [
      'Sterling flash move in the thin hours; the fills tell the story',
      'Cable gaps on a BoE surprise; risk managers trim everything'
    ],
    sing_lng_auction: [
      'Singapore LNG tender clears; JKM takes its cue',
      'Spot auction shows the Asian gas balance in one number'
    ],
    asean_pmi: [
      'ASEAN factory gauge lands; copper reads the region first',
      'Regional PMI prints; the supply-chain shift shows in the data'
    ],
    dubai_opec_rumour: [
      'Gulf jets on the move; crude trades the seating chart',
      'Delegation traffic between Riyadh and Abu Dhabi; desks price the rumour'
    ],
    dubai_sovereign_fund: [
      'Quarter-end SWF flows find gold, as usual',
      'Gulf funds rebalance; bullion takes the allocation'
    ],
    snb_intervention: [
      'SNB steps into the franc; Geneva feels it first',
      'Swiss intervention rattles FX; gold pricing catches the wash'
    ],
    geneva_grain_conference: [
      'Geneva grain forecasts diverge from USDA; the trade backs its own numbers',
      'Conference estimates land; private data beats public, again'
    ],
    houston_hurricane: [
      'Gulf platforms evacuate ahead of the storm; crude and gas firm',
      'Hurricane track holds; Houston watches the spaghetti models'
    ],
    houston_refinery_fire: [
      'Ship Channel fire idles capacity; products tighten into the weekend',
      'Houston refinery outage; the air monitors knew before the wires'
    ],

    // --- legacy aliases (historical scenarios, league shocks) ---
    us_cpi: CPI,
    bls_cpi: CPI,
    hormuz_incident: [
      'Hormuz incident triggers oil risk premium; tankers divert',
      'Strait of Hormuz disruption: crude adds $3 risk premium overnight',
      'Transit doubt in Hormuz; the market prices the tail first'
    ],
    sanctions_announcement: [
      'New sanctions target crude exports; market prices in supply loss',
      'Sanctions regime tightens; compliance teams scramble on counterparty exposure',
      'Fresh designations land; the physical market pauses while legal reads'
    ],

    // --- expansion wave: energy ---
    us_lng_terminal_fire: [
      'Terminal fire leaves two billion cubic feet a day with nowhere to go',
      'Henry Hub discovers what happens when the export door shuts',
      'Europe counts the cargoes it was promised; Texas counts the ones it kept',
      'One fire, two markets: US gas sinks while TTF firms'
    ],
    spr_release_ordered: [
      'Caverns open on the Gulf Coast; the forward curve takes note',
      'A million barrels a day, courtesy of the taxpayer',
      'White House reaches for the emergency lever; OPEC reaches for its calculator',
      'Release now, refill later: the market prices the first half'
    ],
    eu_storage_target_early: [
      'Tanks full, ships queuing: Europe runs out of places to put it',
      'The injection season ends early; so does the risk premium',
      'Storage race won by October; TTF pays the price of victory',
      'Full stores make cheap winters, or so the market now believes'
    ],
    asian_lng_diversion: [
      'Cargoes booked for Rotterdam quietly file new coordinates',
      'JKM outbids TTF and the tankers do the arithmetic',
      'Europe learns the spot market has other suitors',
      'The arb flips east; Continental buyers reach deeper'
    ],
    german_coal_restarts: [
      'Lignite gets a curtain call; gas bulls file objections',
      'The Energiewende pauses for breath, again',
      'Reserve plants warm up; the switching channel does the rest',
      'Cheaper power, dearer permits: Berlin takes the trade'
    ],
    ets_supply_tightening: [
      'The reserve takes its cut; utilities take the hint',
      'Fewer permits at auction, more hands in the air',
      'Brussels tightens the cap and the screw in one motion',
      'Coal does the maths on two-for-one emissions and loses'
    ],
    kazakh_uranium_cut: [
      'No acid, no pounds: Astana trims the number',
      'Forty per cent of world supply clears its throat',
      'Utilities re-read their contract cover and dislike the answer',
      'Spot uranium does what thin markets do'
    ],
    japan_reactor_restarts: [
      'Reactors warm, cargo tenders cool',
      'Japan switches fuels and two markets change lanes',
      'The world\'s swing LNG buyer needs fewer boats',
      'Uranium finds a customer it lost a decade ago'
    ],
    russia_diesel_ban: [
      'A million barrels of diesel go home',
      'Moscow keeps the middle of the barrel for itself',
      'Cracks widen; hauliers wince',
      'The distillate market loses a supplier and its composure'
    ],
    gasoline_demand_miss: [
      'The great American road trip stays home',
      'Cracks narrow as the tanks refuse to drain',
      'Peak season arrives; the demand does not',
      'Refiners built it; nobody came'
    ],
    distillate_stocks_low: [
      'Winter approaches with the cupboard half-stocked',
      'Distillate cover thins; December takes notes',
      'The shoulder season forgot to build the buffer',
      'Ten days of cover and a cold front on the map'
    ],
    french_nuclear_outages: [
      'The fleet stays in dock; the Continent burns gas instead',
      'France, exporter of electricity, imports it for now',
      'Weld inspections in Normandy reprice Dutch gas',
      'Every idle reactor is a gas-fired station somewhere else'
    ],

    // --- expansion wave: shipping ---
    panama_draft_restrictions: [
      'The canal runs on rainwater, and it has not rained',
      'Fifty ships at anchor wait for a lake to refill',
      'Gatun Lake sets freight rates now',
      'The short cut gets longer'
    ],
    bosphorus_tanker_queue: [
      'Ankara asks for one more document per hull',
      'The world\'s most awkward waterway lives up to its name',
      'Black Sea barrels learn patience off Istanbul',
      'A strait seven hundred metres wide sets the price of wheat'
    ],
    malacca_piracy_surge: [
      'Small boats, large premiums',
      'The Phillips Channel narrows in more ways than one',
      'Underwriters do the pricing the pirates cannot',
      'Lombok enjoys unaccustomed popularity'
    ],
    shadow_fleet_crackdown: [
      'Treasury names the ships; brokers reprice the rest',
      'The shadow fleet loses a few more shadows',
      'Ageing tankers discover the cost of designation',
      'Compliance becomes the scarcest cargo afloat'
    ],
    tanker_newbuild_wave: [
      'The ships ordered in the good times arrive in the other times',
      'Yards deliver; rates duly surrender',
      'A record quarter for hulls, a poor one for owners',
      'The cobweb cycle completes another lap'
    ],
    port_congestion_unwinds: [
      'The queues disperse and take the rates with them',
      'Every cleared anchorage is a free ship',
      'Congestion, the shipowner\'s silent friend, departs',
      'Delivered premiums discover they were mostly waiting time'
    ],

    // --- expansion wave: metals ---
    nickel_short_squeeze: [
      'Nickel does in two sessions what it normally does in two years',
      'Margin calls, not fundamentals, set the nickel price this morning',
      'A large short meets a small exit; nickel goes vertical',
      'The LME weighs its options as the nickel board clears'
    ],
    yunnan_smelter_cuts: [
      'Yunnan reservoirs run low; aluminium pots go cold',
      'Beijing rations power and the LME does the arithmetic',
      'Smelter curtailments in the south-west; restart dates go quiet',
      'Hydropower fails the smelters; aluminium adds the premium'
    ],
    lme_copper_stocks: [
      'The sheds empty out; copper spreads do the talking',
      'Cash copper commands a premium nobody wants to pay',
      'Cancelled warrants pile up; the metal is leaving and not returning',
      'Visible copper stocks approach two days of consumption'
    ],
    pgm_autocat_downgrade: [
      'Every electric car sold is a catalyst never built',
      'Palladium meets its structural problem again',
      'Auto forecasts shift and the PGM complex reprices',
      'The ratio trade stirs as palladium takes the harder hit'
    ],
    gold_etf_redemptions: [
      'The opportunity cost of gold just went up again',
      'ETF tonnage walks out the door; the bid softens',
      'Real rates rise and bullion holders do the maths',
      'Fund flows turn against gold; silver takes the beta'
    ],
    silver_solar_demand: [
      'The panels want more silver than the mines produce',
      'Solar forecasts climb and the silver deficit widens',
      'Industrial demand takes the wheel from the monetary crowd',
      'Byproduct supply meets structural demand; silver firms'
    ],
    lithium_contract_reset: [
      'The cathode makers stop answering the phone at contract price',
      'Spodumene auction disappoints; the term book follows it down',
      'Lithium learns what spot means the hard way',
      'Buyers walk deliveries and the miners blink first'
    ],
    cobalt_hydroxide_glut: [
      'Byproduct supply does not read the demand forecasts',
      'Cobalt payables sag under the weight of Congolese hydroxide',
      'The diggers came back and the buyers did not',
      'LFP eats the story; the DRC supplies the ending'
    ],
    china_property_default: [
      'Another developer misses a coupon; the ore market pays for it',
      'Steel margins go negative and the restocking bid vanishes',
      'Port stockpiles rise; Chinese cranes do not',
      'Iron ore votes on the property sector, and votes no'
    ],
    zinc_tc_collapse: [
      'Treatment charges approach zero; someone is not getting fed',
      'The smelters bid for concentrate and lose money doing it',
      'Zinc\'s shortage starts upstream and works its way down',
      'Spot TCs go negative; refined output goes with them'
    ],

    // --- expansion wave: ags & softs ---
    cocoa_black_pod: [
      'The rains keep falling and the pods keep rotting',
      'Abidjan arrivals lag last year; the grinders start to fidget',
      'Black pod does its quiet work in the Ivorian bush',
      'Two countries grow the world\'s chocolate; both are wet'
    ],
    ivorian_arrivals_surge: [
      'The trucks keep arriving at San Pedro; the bulls thin out',
      'Main crop outruns the estimates; cocoa hands back the premium',
      'Origin selling meets a long market; prices give way',
      'Arrivals data does what the crop forecasts could not'
    ],
    brazil_ethanol_switch: [
      'The cane is fine; it is simply becoming fuel',
      'Ethanol pays the mills better and sugar pays the price',
      'Centre-South mix shifts and the world balance tightens',
      'Sugar discovers it competes with the petrol pump'
    ],
    india_sugar_release: [
      'A circular from Delhi and the world balance loosens',
      'The swing exporter swings; sugar shorts collect',
      'Quota politics resolve in favour of the bears this season',
      'Indian tonnage returns and the premium does not survive it'
    ],
    monsoon_deficit: [
      'The rains are late and the ministry is watching',
      'Reservoirs fall; the kharif sowing numbers follow',
      'A dry June in the Deccan reprices two markets at once',
      'Monsoon deficit widens; export policy becomes the trade'
    ],
    indo_palm_levy: [
      'Jakarta reaches for the levy and the oils complex reprices',
      'Palm flow throttled; soy oil takes the substitution bid',
      'The biodiesel mandate gets paid for at the border',
      'Export policy in Indonesia moves dinner prices everywhere'
    ],
    vietnam_robusta_drought: [
      'Dak Lak reservoirs run low; robusta does not come cheap',
      'The farmers hold their beans and the roasters hold their breath',
      'Instant coffee gets less instant as Vietnamese supply tightens',
      'A dry season in the highlands lifts the whole board'
    ],
    brazil_arabica_onyear: [
      'The trees remember it is their year even if the bulls do not',
      'Crop estimates climb again; certified stocks rebuild',
      'Brazil\'s on-year arrives on schedule and on top of the market',
      'The biennial cycle does what it always does to a long position'
    ],
    china_soy_cancellations: [
      'The weekly export sales print a negative number',
      'Cargoes washed out; the Gulf basis feels it first',
      'Brazilian premiums widen — that is where the business went',
      'Beijing shops elsewhere and Chicago marks it down'
    ],
    corn_pollination_heat: [
      'Two weeks in July decide the crop; this is one of them',
      'The models agree on heat and the pit agrees on higher',
      'Warm nights in Iowa do quiet damage to the yield',
      'The market trades the six-to-ten day like scripture'
    ]
  }
  const pool = HEAD[src] || [
    `${COMMODITIES[commodity]?.name || 'Market'} moves on ${event.label || 'unconfirmed flow'}`,
    `Traders focus on ${COMMODITIES[commodity]?.symbol || 'cross-market'} reaction`,
    `${COMMODITIES[commodity]?.name || 'The complex'} reprices as ${event.label || 'fresh flow'} hits the tape`,
    `Desks mark ${COMMODITIES[commodity]?.name?.toLowerCase() || 'the book'} on ${event.label || 'unattributed flow'}`
  ]
  return pickHeadline(pool, directionFor(src, event, commodity, v), src, v)
}

function bodyFor(src, event, commodity, v, state) {
  const c = commodity && COMMODITIES[commodity]
  const name = c?.name || 'the market'
  const lead = `${name} reacted to ${event.label || 'fresh flow'} on ${calendarFor(state.dayIndex).label}.`
  const CONTEXT = {
    opec_meeting: `The cartel's compliance figure at ${v.opec?.toFixed(0) ?? '—'}% remains the swing factor for the physical curve. A compliance miss below 80% would likely prompt the market to fade any verbal commitment.`,
    fomc: `Real rates printed at ${v.realRate?.toFixed(2) ?? '—'}, with inflation expectations near ${v.inflation?.toFixed(2) ?? '—'}%. The market is repricing the pace of the easing cycle.`,
    fed_decision: `Real rates printed at ${v.realRate?.toFixed(2) ?? '—'}, with inflation expectations near ${v.inflation?.toFixed(2) ?? '—'}%. The market is repricing the pace of the easing cycle.`,
    boe_decision: `Sterling's reaction feeds directly into dollar-denominated commodity pricing for UK-based hedgers. The vote split matters more than the decision; the guidance matters more than both.`,
    china_pmi: `The official PMI at ${v.pmi?.toFixed(1) ?? '—'} is the clearest forward signal on China's industrial demand. New orders and output sub-indices diverged, complicating the interpretation.`,
    blacksea_harvest: `Yield index at ${v.harvest?.toFixed(0) ?? '—'} against a Black Sea disruption reading of ${v.blackSea?.toFixed(1) ?? '—'}. The region supplies roughly a quarter of world wheat exports; small revisions move large flows.`,
    suez_closure: `Freight index already at ${v.freight?.toFixed(0) ?? '—'} — any sustained Suez closure has historically added 10-15 days and $2-3/bbl to European crude import costs.`,
    hurricane_gom: `Gulf of Mexico production accounts for approximately 15% of US crude output. A major storm forcing platform evacuations typically removes 500-800kbd for 5-10 days.`,
    houston_hurricane: `Gulf of Mexico production accounts for approximately 15% of US crude output. A major storm forcing platform evacuations typically removes 500-800kbd for 5-10 days.`,
    refinery_fire: `The incident removed an estimated 180-220kbd of refining capacity at a tight time for the US product market. Gasoline crack spreads widened immediately on the news.`,
    refinery_tx: `The incident removed an estimated 180-220kbd of refining capacity at a tight time for the US product market. Gasoline crack spreads widened immediately on the news.`,
    houston_refinery_fire: `The Ship Channel hosts one of the densest refining complexes in the world. Every outage there is a products story first and a crude story second.`,
    pipeline_kz: `The CPC line moves roughly 1.4m b/d to the Black Sea. There is no spare pipeline; the alternative is rail, and rail is not an alternative at that volume.`,
    lng_aus: `Australia supplies around a fifth of global LNG, most of it under long-term contract to North Asia. The spot market absorbs the outage, which is why JKM moves first and furthest.`,
    hormuz_collision: `Around 20% of global oil passes through the Strait of Hormuz daily. War-risk insurance reprices within hours of any incident; charter rates follow within the day.`,
    iran_sanctions: `Enforcement, not designation, sets the market impact. The shadow fleet has absorbed previous rounds; each new round makes the discount on Iranian barrels wider and the logistics slower.`,
    cold_snap: `Storage cover at ${v.storage?.toFixed(0) ?? '—'} on the index against heating demand running above seasonal norms. Gas is the one market where weather overrides every other input.`,
    mild_winter: `A mild revision removes the scarcity scenario the front of the curve was pricing. Storage comfort into spring flattens the whole strip, not just prompt.`,
    chile_mine: `Chile accounts for roughly a quarter of mined copper supply. Disruption index at ${v.mineDisrupt?.toFixed(0) ?? '—'}; the market prices outage duration against visible LME inventory.`,
    mine_disrupt: `LME warehouse stocks at ${v.mineDisrupt?.toFixed(0) ?? '—'} on the disruption index provide limited buffer. Analysts estimate the strike could remove 50-80kt of refined copper over a 30-day stoppage.`,
    copper_strike: `LME warehouse stocks at ${v.mineDisrupt?.toFixed(0) ?? '—'} on the disruption index provide limited buffer. Analysts estimate the strike could remove 50-80kt of refined copper over a 30-day stoppage.`,
    peru_unrest: `Community disputes in Peru resolve slowly when they resolve at all. The market treats Peruvian outages as persistent and prices a larger, stickier premium than for weather events.`,
    pboc_gold: `Official-sector buying at ${v.cbBuying?.toFixed(0) ?? '—'} t/yr is the structural story under gold. Reserve managers buy patiently, on dips, for years; the flow does not stop out.`,
    cb_sale: `Central banks hold around 35,000 tonnes of gold between them. Sale rumours rarely survive contact with a press office, but the positioning damage is done before the denial lands.`,
    black_sea: `Black Sea disruption index at ${v.blackSea?.toFixed(1) ?? '—'}. The region accounts for around 30% of global wheat exports. Any prolonged closure reshapes trade flows to South America and Australia.`,
    ukraine_drought: `Harvest index at ${v.harvest?.toFixed(0) ?? '—'} with the growing season already committed. Yield lost to drought cannot be recovered; the question is only how much and who covers the gap.`,
    russia_quota: `Russia ships roughly 40-45m tonnes of wheat in a normal year. A quota does not remove grain from the world; it removes certainty, and importers pay up for certainty.`,
    india_ban: `India's export flip-flops catch the market off guard precisely because it is a marginal supplier. The tonnage is modest; the signal about food-security politics is not.`,
    us_bumper: `Above-trend yields in hard red winter country set the tone for global benchmarks. Supply comfort in Kansas is priced in Cairo and Jakarta within the session.`,
    harvest_shock: `Harvest yield index at ${v.harvest?.toFixed(0) ?? '—'}. Two consecutive poor harvests in the northern hemisphere have drawn stocks to multi-year lows, leaving the market vulnerable to any further supply shock.`,
    us_cpi: `The CPI print shifted the probability distribution for Fed action. Traders recalibrated real rate expectations — a key input for gold, commodities, and EM currencies simultaneously.`,
    bls_cpi: `The CPI print shifted the probability distribution for Fed action. Traders recalibrated real rate expectations — a key input for gold, commodities, and EM currencies simultaneously.`,
    usd_flash: `Commodities are priced in dollars; when the denominator gaps, every numerator moves at once. Flash moves reverse as fast as they arrive, which is exactly why nobody wants to fade this one yet.`,
    em_crisis: `EM economies drive the marginal tonne of demand in copper and the marginal barrel in crude. A currency crisis is demand destruction with a lag the market prices immediately.`,
    ship_strike: `Seaborne trade carries roughly 80% of world commerce. A coordinated stoppage is the rare shock that tightens every commodity simultaneously — and grain cargoes have delivery deadlines.`,
    pandemic_fear: `The complex still carries the memory of April 2020. Cyclicals get sold on the headline; the stimulus trade gets built on the follow-through.`,
    eu_stimulus: `Multi-year infrastructure spending is copper-intensive by design. The purchases are years away; the repricing of the long-dated deficit happens today.`,
    china_stim: `Every Chinese stimulus package runs through rail, grid and construction — copper's three largest end-uses. SHFE trades the leak; the LME confirms it at the open.`,
    hormuz_incident: `Around 20% of global oil passes through the Strait of Hormuz daily. Even a temporary disruption to transit flows has an outsized impact on physical pricing and freight.`,
    opec_plus_collapse: `The precedent is March 2020: a failed meeting, a market-share war, and Brent below $20 within weeks. The market is not waiting to see whether history rhymes.`,
    bank_insolvency: `Margin calls do not discriminate by asset class. The first phase is indiscriminate liquidation; the second is the haven bid returning to gold; the third is the central bank response.`,
    world_war: `The initial spike is a supply story. The weeks that follow are a demand-destruction story. Traders who remember the sequence are already planning the fade.`,
    taiwan_crisis: `The strait carries the energy imports of North Asia and the semiconductor supply of everyone. Havens catch the bid; anything priced off Chinese industrial activity is marked down.`,
    cb_emergency_cut: `Unscheduled cuts signal that the central bank knows something the market was still debating. Real rates fall immediately; gold does not wait for the press conference.`
  }
  const context = CONTEXT[src] ??
    `Variable flow over the session: freight ${v.freight?.toFixed(0) ?? '—'}, USD ${v.usd?.toFixed(1) ?? '—'}, real rates ${v.realRate?.toFixed(2) ?? '—'}. The tape has been led by the usual suspects.`
  const quote = `"${pickQuote(src)}"`
  const close = `Further updates in tomorrow's edition.`
  return `${lead}\n\n${context}\n\n${quote}\n\n${close}`
}

function pickQuote(src) {
  const Q = {
    opec_meeting:         'The market will take its time to digest this — compliance numbers matter more than headline quotas.',
    fomc:                 'You can read this two ways. I read it as a hold with an asterisk.',
    fed_decision:         'You can read this two ways. I read it as a hold with an asterisk.',
    boe_decision:         'The Bank is threading a needle. Growth versus inflation — something has to give.',
    eia_weekly:           'Builds into product is the story, not the headline.',
    suez_closure:         'Anyone who thinks this is a 48-hour story has not watched freight markets before.',
    china_pmi:            'The new orders component is what matters. Everything else is noise.',
    blacksea_harvest:     'Yield reports do not move markets. Revisions to yield reports move markets.',
    mine_disrupt:         'It always comes back to labour negotiations. Always.',
    copper_strike:        'A strike of this duration removes meaningful tonnage. The physical market will feel it before the paper market admits it.',
    chile_mine:           'Copper supply is a list of single points of failure. Today one of them failed.',
    peru_unrest:          'Road blockades do not show up in warehouse data for six weeks. Then they show up all at once.',
    zambia_disrupt:       'Concentrate that cannot reach a port might as well still be in the ground.',
    indo_nickel:          'Resource nationalism is a trend, not an event. Price it accordingly.',
    pboc_gold:            'When a reserve manager talks, you listen to the tonnage, not the statement.',
    cb_sale:              'Sale rumours are cheap. The sellers of gold on them usually find out how cheap.',
    india_gold:           'Indian demand is elastic to duty and inelastic to weddings. The weddings usually win.',
    ev_boost:             'The mines that will supply this demand have not been permitted yet. That is the whole trade.',
    china_stim:           'Beijing does not leak by accident. Someone wanted copper higher today.',
    black_sea:            'Insurance underwriting is the leading indicator here.',
    ukraine_drought:      'You cannot irrigate your way out of a continental drought. The yield is gone.',
    argentina_tax:        'Argentine farmers have seen this movie. The grain stays in the bag until the peso or the policy moves.',
    india_ban:            'A supplier that can leave the market overnight was never really in it.',
    locust_africa:        'Governments that fear shortage buy early and buy big. That flow is already in motion.',
    russia_quota:         'The quota is the headline. The export tax formula is where the real tightening happens.',
    us_bumper:            'Big crops get bigger. It is the oldest rule in grain and it is holding.',
    harvest_shock:        'Two bad years in a row changes the structural balance. We are not at equilibrium anymore.',
    food_alert:           'When the UN flags food security, the buying from governments becomes non-price-sensitive. That changes everything.',
    refinery_fire:        'The product market was already tight. This is the wrong outage at the wrong time.',
    refinery_tx:          'The product market was already tight. This is the wrong outage at the wrong time.',
    houston_refinery_fire:'Ship Channel outages are always bigger than the first estimate. Always.',
    refiner_maintenance:  'Turnarounds always run long. The schedule is a work of fiction with a budget attached.',
    hurricane_gom:        'The last time a storm like this moved through, gasoline jumped 15 cents in a week. Memory is a useful tool.',
    houston_hurricane:    'Platforms evacuate on the forecast, not the landfall. The barrels are already gone.',
    pipeline_kz:          'There is no plan B for a pipeline that size. That is what the price is telling you.',
    lng_aus:              'Asian buyers do not haggle when the heating season is close. They pay and they remember.',
    norway_strike:        'North Sea strikes settle eventually. European gas cannot wait for eventually.',
    shale_guidance:       'Shale is the swing producer now, whatever Vienna prefers to believe.',
    iran_sanctions:       'Watch the enforcement, not the announcement. The announcement is free.',
    venezuela_sanction:   'Those barrels are heavy, discounted and very real. The maths change today.',
    cold_snap:            'Weather is the one input the desk cannot argue with.',
    mild_winter:          'A warm January does more damage to gas longs than any bearish report.',
    cyber_grid:           'Grid security is now an energy price input. That is new and it is permanent.',
    us_cpi:               'The inflation trade is not over. The market just needed a reminder.',
    bls_cpi:              'One print does not make a trend, but this one will be remembered.',
    usd_flash:            'Nobody knows who sold. Everybody knows who got stopped out.',
    em_crisis:            'EM crises move in chapters. This is chapter one and the book is never short.',
    ship_strike:          'You can find another supplier. You cannot find another ocean.',
    pandemic_fear:        'The market has muscle memory from 2020. It sells first and models the caseload later.',
    eu_stimulus:          'Announced demand is still demand. The copper curve agrees.',
    hormuz_incident:      'You cannot hedge Hormuz risk cheaply. That is the point.',
    hormuz_collision:     'You cannot hedge Hormuz risk cheaply. That is the point.',
    sanctions_announcement: 'Compliance teams were on calls all night. The physical market stops until legal catches up.',
    world_war:            'There is no playbook for this. There is only risk reduction and patience.',
    bank_insolvency:      'In a margin call, you sell what has a bid. Today everything had a seller.',
    opec_plus_collapse:   'The cartel is dead until it is needed again. Both are priced in barrels.',
    taiwan_crisis:        'The strait is a chokepoint for oil, chips and confidence. Confidence broke first.',
    cb_emergency_cut:     'Central banks do not cut between meetings because things are fine.',
    chile_quake:          'Earthquake risk in Chile is priced at zero until the ground moves. Then it is priced everywhere.',
    me_quake:             'The infrastructure is built for heat and sand, not seismic shock. Assessment will take days.',
    ukraine_quake:        'Ports can be rebuilt. Sailing schedules cannot be rewound.',
    black_swan_ags:       'When herds die, grain flows change shape for years, not quarters.',
    fca_review_quarter:   'A clean review is not news on the floor. An unclean one is a career event.',
    gbp_flash:            'Flash moves are liquidity events, not information events. The fills prove it.',
    sing_lng_auction:     'The tender result is the market. Everything else is commentary.',
    asean_pmi:            'The supply chain moved south years ago. The data is finally catching up.',
    dubai_opec_rumour:    'In this town, the flight plans are the research.',
    dubai_sovereign_fund: 'Quarter-end flows are the closest thing this market has to a timetable.',
    snb_intervention:     'The SNB moves rarely, hugely, and without warning. Geneva remembers 2015.',
    geneva_grain_conference: 'The trading houses count the crop with satellites and ship bookings. USDA counts it with forms.',
  }
  return Q[src] || 'The tape speaks for itself.'
}

function importanceFor(src, event) {
  const BIG = {
    opec_meeting: 4, fomc: 4, fed_decision: 4, suez_closure: 5, black_sea: 4,
    refinery_fire: 3, mine_disrupt: 3,
    hormuz_collision: 4, usd_flash: 4, ship_strike: 4, pandemic_fear: 4,
    em_crisis: 3, iran_sanctions: 3, chile_mine: 3, cold_snap: 3,
    ukraine_drought: 3, russia_quota: 3, india_ban: 3, china_stim: 3,
    world_war: 5, bank_insolvency: 5, opec_plus_collapse: 5, taiwan_crisis: 5,
    chile_quake: 4, me_quake: 4, ukraine_quake: 4, cb_emergency_cut: 4, black_swan_ags: 4
  }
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
    opec_meeting: 'CRUDE', eia_weekly: 'CRUDE', refinery_fire: 'CRUDE', refinery_tx: 'CRUDE',
    hurricane_gom: 'NATGAS', houston_hurricane: 'CRUDE', houston_refinery_fire: 'CRUDE',
    suez_closure: 'CRUDE', ship_strike: 'CRUDE', pipeline_kz: 'CRUDE', hormuz_collision: 'CRUDE',
    hormuz_incident: 'CRUDE', shale_guidance: 'CRUDE', norway_strike: 'CRUDE',
    iran_sanctions: 'CRUDE', venezuela_sanction: 'CRUDE', refiner_maintenance: 'CRUDE',
    opec_plus_collapse: 'CRUDE', me_quake: 'CRUDE', dubai_opec_rumour: 'CRUDE',
    lng_aus: 'NATGAS', cold_snap: 'NATGAS', mild_winter: 'NATGAS', cyber_grid: 'NATGAS',
    sing_lng_auction: 'NATGAS', gas_storage_weekly: 'NATGAS',
    black_sea: 'WHEAT', blacksea_harvest: 'WHEAT', harvest_shock: 'WHEAT', food_alert: 'WHEAT',
    ukraine_drought: 'WHEAT', argentina_tax: 'WHEAT', india_ban: 'WHEAT', locust_africa: 'WHEAT',
    russia_quota: 'WHEAT', us_bumper: 'WHEAT', black_swan_ags: 'WHEAT', ukraine_quake: 'WHEAT',
    geneva_grain_conference: 'WHEAT',
    mine_disrupt: 'COPPER', copper_strike: 'COPPER', china_pmi: 'COPPER', chile_mine: 'COPPER',
    indo_nickel: 'COPPER', zambia_disrupt: 'COPPER', peru_unrest: 'COPPER', ev_boost: 'COPPER',
    china_stim: 'COPPER', eu_stimulus: 'COPPER', em_crisis: 'COPPER', chile_quake: 'COPPER',
    asean_pmi: 'COPPER',
    fomc: 'GOLD', fed_decision: 'GOLD', boe_decision: 'GOLD', bls_cpi: 'GOLD', us_cpi: 'GOLD',
    pboc_gold: 'GOLD', cb_sale: 'GOLD', india_gold: 'GOLD', cb_emergency_cut: 'GOLD',
    taiwan_crisis: 'GOLD', bank_insolvency: 'GOLD', usd_flash: 'GOLD', world_war: 'GOLD',
    dubai_sovereign_fund: 'GOLD', snb_intervention: 'GOLD', gbp_flash: 'GOLD'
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
