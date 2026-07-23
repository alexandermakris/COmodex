// News events that fire randomly during a tycoon run.
// Each event affects ONE commodity with a temporary revenue multiplier.
// Original headlines for COmodex's fictional commodity world.

export const NEWS_EVENTS = [
  // CRUDE
  { id: 'opec_cut',         commodity: 'crude',  multiplier: 1.8, duration: 90,  emoji: '🛢️', headline: 'OPEC announces surprise 2m bpd supply cut',           tone: 'good' },
  { id: 'pipeline_outage',  commodity: 'crude',  multiplier: 1.6, duration: 70,  emoji: '🛢️', headline: 'Major pipeline rupture takes 800k bpd offline',      tone: 'good' },
  { id: 'middle_east_risk', commodity: 'crude',  multiplier: 1.5, duration: 110, emoji: '🛢️', headline: 'Tanker incident in the Strait of Hormuz',           tone: 'good' },
  { id: 'demand_warning',   commodity: 'crude',  multiplier: 0.7, duration: 80,  emoji: '🛢️', headline: 'IEA cuts 2026 oil demand forecast',                   tone: 'bad'  },

  // NATGAS
  { id: 'cold_snap',        commodity: 'natgas', multiplier: 2.0, duration: 75,  emoji: '🔥', headline: 'Polar vortex sends US gas to a five-year high',     tone: 'good' },
  { id: 'lng_outage',       commodity: 'natgas', multiplier: 1.7, duration: 90,  emoji: '🔥', headline: 'Major LNG export terminal halts operations',         tone: 'good' },
  { id: 'mild_winter',      commodity: 'natgas', multiplier: 0.65,duration: 100, emoji: '🔥', headline: 'Mild winter forecast crushes gas demand',           tone: 'bad'  },

  // GOLD
  { id: 'fed_dovish',       commodity: 'gold',   multiplier: 1.7, duration: 95,  emoji: '🥇', headline: 'Fed signals rate cuts — gold rallies on dollar slip', tone: 'good' },
  { id: 'central_bank_buy', commodity: 'gold',   multiplier: 1.5, duration: 120, emoji: '🥇', headline: 'Emerging-market central banks load up on bullion',   tone: 'good' },
  { id: 'risk_off',         commodity: 'gold',   multiplier: 1.6, duration: 80,  emoji: '🥇', headline: 'Equity sell-off drives safe-haven bid for gold',     tone: 'good' },
  { id: 'real_yields',      commodity: 'gold',   multiplier: 0.7, duration: 90,  emoji: '🥇', headline: 'Real yields jump — gold drops 4% on the session',   tone: 'bad'  },

  // COPPER
  { id: 'china_stimulus',   commodity: 'copper', multiplier: 1.8, duration: 100, emoji: '🟫', headline: 'Beijing unveils infrastructure stimulus package',   tone: 'good' },
  { id: 'mine_strike',      commodity: 'copper', multiplier: 1.6, duration: 85,  emoji: '🟫', headline: 'Strike at major Chilean copper mine enters week 3',  tone: 'good' },
  { id: 'recession_fears',  commodity: 'copper', multiplier: 0.7, duration: 90,  emoji: '🟫', headline: 'PMI prints flag global slowdown — copper sells off', tone: 'bad'  },

  // WHEAT / GRAINS
  { id: 'black_sea_risk',   commodity: 'wheat',  multiplier: 1.8, duration: 95,  emoji: '🌾', headline: 'Black Sea export corridor disrupted',                tone: 'good' },
  { id: 'drought',          commodity: 'wheat',  multiplier: 1.6, duration: 110, emoji: '🌾', headline: 'Severe drought hits North American wheat belt',     tone: 'good' },
  { id: 'bumper_crop',      commodity: 'wheat',  multiplier: 0.7, duration: 100, emoji: '🌾', headline: 'Record harvest pushes wheat to 18-month low',       tone: 'bad'  },

  // GENERAL — affects all (rare)
  { id: 'risk_rally',       commodity: '*',      multiplier: 1.4, duration: 60,  emoji: '📈', headline: 'Risk-on rally — every commodity book is green',     tone: 'good' },
  { id: 'broad_correction', commodity: '*',      multiplier: 0.75,duration: 70,  emoji: '📉', headline: 'Across-the-board sell-off — desks taking pain',     tone: 'bad'  },

  // ─── ADDED PASS ────────────────────────────────────────────────────────────
  // CRUDE (6)
  { id: 'refinery_fire_tx',     commodity: 'crude',  multiplier: 1.7,  duration: 80,  emoji: '🛢️', headline: 'Texas refinery fire takes 600k bpd offline',         tone: 'good' },
  { id: 'urals_discount',       commodity: 'crude',  multiplier: 1.5,  duration: 95,  emoji: '🛢️', headline: 'Urals discount blows out — sour grades bid hard',    tone: 'good' },
  { id: 'wti_backwardation',    commodity: 'crude',  multiplier: 1.6,  duration: 100, emoji: '🛢️', headline: 'WTI prompt rips into deep backwardation',            tone: 'good' },
  { id: 'spr_release',          commodity: 'crude',  multiplier: 0.65, duration: 110, emoji: '🛢️', headline: 'White House announces 30m barrel SPR release',       tone: 'bad'  },
  { id: 'inventory_glut',       commodity: 'crude',  multiplier: 0.7,  duration: 90,  emoji: '🛢️', headline: 'Cushing tanks brimming — storage trade unwinds',     tone: 'bad'  },
  { id: 'china_demand_soft',    commodity: 'crude',  multiplier: 0.7,  duration: 80,  emoji: '🛢️', headline: 'China runs cut imports — Asian crude bid evaporates', tone: 'bad' },

  // NATGAS (5)
  { id: 'henry_hub_squeeze',    commodity: 'natgas', multiplier: 1.8,  duration: 75,  emoji: '🔥', headline: 'Henry Hub squeeze — front month dislocates',         tone: 'good' },
  { id: 'norway_pipeline_trip', commodity: 'natgas', multiplier: 1.6,  duration: 85,  emoji: '🔥', headline: 'Norwegian pipeline trips — TTF gaps higher',         tone: 'good' },
  { id: 'asia_lng_grab',        commodity: 'natgas', multiplier: 1.7,  duration: 100, emoji: '🔥', headline: 'JKM premium widens — Asia outbids Europe for cargoes', tone: 'good' },
  { id: 'storage_overhang',     commodity: 'natgas', multiplier: 0.7,  duration: 90,  emoji: '🔥', headline: 'EU storage 92% full — bears press the curve',        tone: 'bad'  },
  { id: 'shoulder_season',      commodity: 'natgas', multiplier: 0.7,  duration: 110, emoji: '🔥', headline: 'Shoulder-season demand collapses — gas drifts lower', tone: 'bad' },

  // GOLD (5)
  { id: 'cpi_surprise_low',     commodity: 'gold',   multiplier: 1.6,  duration: 85,  emoji: '🥇', headline: 'CPI prints soft — gold catches a sharp dollar bid',  tone: 'good' },
  { id: 'reserve_diversify',    commodity: 'gold',   multiplier: 1.5,  duration: 115, emoji: '🥇', headline: 'Asian reserve managers add to gold allocation',     tone: 'good' },
  { id: 'geopolitical_flare',   commodity: 'gold',   multiplier: 1.7,  duration: 90,  emoji: '🥇', headline: 'Border incident lights a haven bid in bullion',     tone: 'good' },
  { id: 'dxy_jump',             commodity: 'gold',   multiplier: 0.7,  duration: 80,  emoji: '🥇', headline: 'Dollar index breaks out — gold loses $50 in a session', tone: 'bad' },
  { id: 'etf_outflows',         commodity: 'gold',   multiplier: 0.65, duration: 95,  emoji: '🥇', headline: 'Gold ETFs see eighth straight week of outflows',    tone: 'bad'  },

  // COPPER (5)
  { id: 'peru_blockade',        commodity: 'copper', multiplier: 1.7,  duration: 100, emoji: '🟫', headline: 'Peru roadblocks halt copper concentrate trucks',     tone: 'good' },
  { id: 'lme_warehouse_drain',  commodity: 'copper', multiplier: 1.6,  duration: 90,  emoji: '🟫', headline: 'LME warehouse stocks fall to seven-year low',       tone: 'good' },
  { id: 'grid_buildout',        commodity: 'copper', multiplier: 1.5,  duration: 120, emoji: '🟫', headline: 'European grid spend lifts long-dated copper curve', tone: 'good' },
  { id: 'china_property_drag',  commodity: 'copper', multiplier: 0.7,  duration: 95,  emoji: '🟫', headline: 'China property starts crater — copper bid fades',  tone: 'bad'  },
  { id: 'scrap_floods_market',  commodity: 'copper', multiplier: 0.7,  duration: 80,  emoji: '🟫', headline: 'Scrap supply floods market — refined premium collapses', tone: 'bad' },

  // WHEAT (5)
  { id: 'aussie_drought',       commodity: 'wheat',  multiplier: 1.7,  duration: 105, emoji: '🌾', headline: 'Australian wheat belt bakes through forecast period', tone: 'good' },
  { id: 'export_ban_india',     commodity: 'wheat',  multiplier: 1.6,  duration: 95,  emoji: '🌾', headline: 'India tightens wheat export ban — global tightness deepens', tone: 'good' },
  { id: 'frost_kansas',         commodity: 'wheat',  multiplier: 1.5,  duration: 80,  emoji: '🌾', headline: 'Kansas frost damages emerging winter wheat crop',   tone: 'good' },
  { id: 'argentina_harvest',    commodity: 'wheat',  multiplier: 0.7,  duration: 100, emoji: '🌾', headline: 'Argentine harvest beats — South American supply heavy', tone: 'bad' },
  { id: 'usda_yield_up',        commodity: 'wheat',  multiplier: 0.65, duration: 90,  emoji: '🌾', headline: 'USDA lifts yield estimate — wheat limit-down at the open', tone: 'bad' },

  // CROSS-ASSET (4)
  { id: 'risk_off_panic',       commodity: '*',      multiplier: 0.7,  duration: 70,  emoji: '📉', headline: 'Risk-off across the complex — every desk de-grossing', tone: 'bad' },
  { id: 'china_stim_broad',     commodity: '*',      multiplier: 1.5,  duration: 90,  emoji: '📈', headline: 'Beijing fires the stimulus bazooka — commods bid',  tone: 'good' },
  { id: 'fed_pause',            commodity: '*',      multiplier: 1.4,  duration: 75,  emoji: '📈', headline: 'Fed pauses — dollar slips, hard assets catch a bid', tone: 'good' },
  { id: 'liquidity_event',      commodity: '*',      multiplier: 0.7,  duration: 65,  emoji: '📉', headline: 'Funding stress — macro funds dump everything correlated', tone: 'bad' },
]

// Tone-aware multiplier resolver.
// Each active news now requires a player REACTION within the deadline window.
// If they react correctly → big bonus. Wrong direction → real loss. Hedge or
// no-react → mild / neutral. This turns passive news into an active mini-game.
//
// reaction: 'long' | 'short' | 'hedge' | 'flat' | null (not yet decided)
export function resolveNewsMultiplier(news, evDef) {
  const reaction = news.reaction
  const strength = evDef.multiplier   // re-uses existing field as "strength"
  const tone = evDef.tone             // 'good' (bullish) or 'bad' (bearish)

  // Pre-decision (waiting for player): no impact on revenue yet
  if (reaction == null) return 1.0
  if (reaction === 'flat')  return 1.0
  if (reaction === 'hedge') return 1.10

  // Bullish news: longs profit, shorts lose
  if (tone === 'good') {
    if (reaction === 'long')  return Math.max(strength, 1.5)   // big win
    if (reaction === 'short') return 0.5                        // real loss
  }
  // Bearish news: shorts profit (inverted), longs lose
  if (tone === 'bad') {
    if (reaction === 'short') return Math.max(1 / strength, 1.5) // flip the bad news
    if (reaction === 'long')  return 0.4                          // double the pain
  }
  return 1.0
}

// Returns multipliers keyed by commodity for the active news set.
export function newsMultipliersFor(activeNews) {
  const out = {}
  for (const ev of (activeNews || [])) {
    const evDef = NEWS_EVENTS.find(n => n.id === ev.id)
    if (!evDef) continue
    const k = evDef.commodity
    out[k] = (out[k] ?? 1) * resolveNewsMultiplier(ev, evDef)
  }
  return out
}

// Roll a random news event (weighted slightly toward good news).
export function rollNewsEvent(rng = Math.random) {
  // 65% good, 35% bad — over time it's roughly net positive
  const goodPool = NEWS_EVENTS.filter(n => n.tone === 'good')
  const badPool  = NEWS_EVENTS.filter(n => n.tone === 'bad')
  const pool = rng() < 0.65 ? goodPool : badPool
  return pool[Math.floor(rng() * pool.length)]
}
