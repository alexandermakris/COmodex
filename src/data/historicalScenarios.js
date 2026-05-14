// Real historical commodity trading scenarios.
// Each scenario uses real dates, real headlines, and real price moves.

export const HISTORICAL_SCENARIOS = [
  {
    id: 'oil_crash_2020',
    title: 'The 2020 Oil Crash',
    subtitle: 'March 2020 — COVID demand collapse meets Saudi price war',
    difficulty: 'Hard',
    commodity: 'CRUDE',
    description:
      'COVID-19 lockdowns destroy global oil demand just as Saudi Arabia and Russia abandon production cuts and flood the market. WTI crude falls from $53 to below $20 — and briefly trades negative for the first time in history.',
    learningObjectives: [
      'How demand shocks interact with supply decisions',
      'Reading geopolitical signals before they move prices',
      'Managing positions during extreme volatility',
      'When to hold conviction vs. cut losses'
    ],
    startingConditions: {
      crudePrice: 53,
      narrative:
        'It is late February 2020. COVID-19 is spreading rapidly in Europe. OPEC and Russia are meeting to discuss production cuts. Your crude book has been flat — the market is uncertain.'
    },
    events: [
      {
        day: 1,
        title: 'OPEC-Russia talks collapse',
        description:
          'Saudi Arabia and Russia fail to agree on production cuts. Saudi announces it will raise production and cut prices. Crude falls 25% on Sunday night.',
        priceImpact: -0.25,
        educational:
          'Supply decisions can move prices as fast as demand shocks. When a price war begins between major producers, the market re-prices immediately.'
      },
      {
        day: 3,
        title: 'WHO declares pandemic',
        description:
          'COVID-19 officially declared a pandemic. Global travel bans announced. Oil demand forecasts cut by 10m bbl/day.',
        priceImpact: -0.12,
        educational:
          'Demand destruction at this scale is rare. Aviation alone represents 8% of global oil demand — its near-elimination is immediately reflected in crude prices.'
      },
      {
        day: 7,
        title: 'US shale producers in distress',
        description:
          'WTI falls below $30. US shale producers need $45+ to break even. Bankruptcies expected.',
        priceImpact: -0.08,
        educational:
          "The shale industry's high breakeven costs made it vulnerable. Low oil prices are good for consumers but devastating for producers — understanding this duality is core to commodity analysis."
      },
      {
        day: 14,
        title: 'Storage approaching capacity',
        description:
          'Cushing, Oklahoma storage 70% full. Concerns about physical storage constraints emerge.',
        priceImpact: -0.15,
        educational:
          'Physical storage constraints are unique to commodities. When there is literally no room to store crude, the spot price can go negative — producers pay buyers to take barrels off their hands.'
      },
      {
        day: 21,
        title: 'WTI May contract goes negative',
        description:
          'For the first time in history, oil futures trade below zero. WTI May settles at -$37/barrel.',
        priceImpact: -0.80,
        educational:
          'Negative prices occur when the cost of storage exceeds the value of the commodity. This happened because the May contract expired with no buyers willing to take physical delivery.'
      },
      {
        day: 35,
        title: 'OPEC+ emergency cut agreement',
        description:
          'Largest ever production cut agreed: 9.7m bbl/day. Crude begins recovering.',
        priceImpact: 0.25,
        educational:
          'Even after extreme events, markets eventually rebalance. The OPEC+ cut removed enough supply to stabilise prices — the question for traders was timing the recovery.'
      }
    ],
    outcome:
      'WTI crude fell from $53 to -$37 in 6 weeks before recovering to $40 by June. Traders who understood the storage constraint thesis before the negative price event made extraordinary returns.'
  },
  {
    id: 'energy_crisis_2022',
    title: 'The 2022 European Energy Crisis',
    subtitle: 'February 2022 — Russia invades Ukraine; gas goes to 600%',
    difficulty: 'Extreme',
    commodity: 'NATGAS',
    description:
      "Russia's invasion of Ukraine triggers the worst energy crisis in Europe since the 1970s. Natural gas prices rise 600%. Wheat prices spike 50%. Europe scrambles to replace Russian energy supply.",
    learningObjectives: [
      'How geopolitical events create multi-commodity shocks',
      'The role of physical infrastructure in gas markets',
      'Spread trading: long gas, short equities',
      'When a crisis trades in your favour — and when to exit'
    ],
    startingConditions: {
      gasPriceContext: 'Henry Hub at $4.50, European TTF at $80/MWh',
      narrative:
        'January 2022. Russia has amassed 130,000 troops on the Ukraine border. European gas storage is at 40% — well below seasonal norms. The market is nervous but not yet pricing a full invasion.'
    },
    events: [
      {
        day: 1,
        title: 'Russia invades Ukraine',
        description:
          'Full-scale invasion begins. European leaders announce sanctions. Russia threatens gas supply cutoff.',
        priceImpact: 0.35,
        educational:
          "Russia supplies 40% of Europe's natural gas through pipelines crossing Ukraine. The invasion immediately raised the probability of supply disruption — markets priced this risk instantly."
      },
      {
        day: 5,
        title: 'Nord Stream 2 certification halted',
        description:
          'Germany halts certification of Nord Stream 2 pipeline. Key gas route now blocked.',
        priceImpact: 0.22,
        educational:
          'Infrastructure chokepoints matter in commodity markets. Nord Stream 2 was designed to bypass Ukraine — Germany\'s halt removed a planned new supply route, tightening the market further.'
      },
      {
        day: 10,
        title: 'Ukraine wheat corridor threatened',
        description:
          'Ukraine and Russia together supply 30% of global wheat exports. Port closures begin.',
        priceImpact_wheat: 0.20,
        educational:
          'Geopolitical events rarely impact only one commodity. The same conflict that disrupted gas also blocked wheat exports from the Black Sea — a lesson in cross-commodity correlation.'
      },
      {
        day: 18,
        title: 'Russia cuts gas to Poland and Bulgaria',
        description:
          'Gazprom cuts gas supply to Poland and Bulgaria, demanding payment in roubles.',
        priceImpact: 0.45,
        educational:
          'When Russia weaponised gas supply, European nations scrambled for alternatives: LNG from the US, Norwegian pipeline gas, demand reduction. Each alternative has a cost and timeline — gas prices reflected this.'
      },
      {
        day: 40,
        title: 'Europe announces LNG import push',
        description:
          'US, Qatar agree to ramp LNG exports to Europe. New terminal construction accelerated.',
        priceImpact: -0.15,
        educational:
          'Markets price long-term solutions. Even though new LNG terminals take years to build, the announcement of committed supply shifted the forward curve and eased near-term panic.'
      }
    ],
    outcome:
      'European TTF gas hit €340/MWh in August 2022, up 600% from January. Traders who understood the physical infrastructure constraints and LNG limitations in advance captured the move.'
  },
  {
    id: 'copper_supercycle_2021',
    title: 'The Copper Supercycle',
    subtitle: '2021 — Green transition + China stimulus = metals supercycle',
    difficulty: 'Medium',
    commodity: 'COPPER',
    description:
      'Post-COVID stimulus, the green energy transition, and Chinese infrastructure spending converge to drive copper to 10-year highs. The thesis: decarbonisation is enormously copper-intensive.',
    learningObjectives: [
      'Understanding structural (multi-year) commodity themes',
      'How EV adoption drives copper demand',
      "China's role as the marginal buyer in base metals",
      'Positioning ahead of a confirmed trend'
    ],
    startingConditions: {
      copperPrice: 7800,
      narrative:
        'January 2021. COVID vaccines are being rolled out. Governments are announcing massive green infrastructure spending. Copper is at $7,800/MT — up 50% from COVID lows but the structural thesis suggests much higher.'
    },
    events: [
      {
        day: 1,
        title: 'US infrastructure bill passes',
        description:
          '$1.2 trillion infrastructure package. Significant allocation to EV charging and grid upgrades. Copper demand estimate raised by analysts.',
        priceImpact: 0.08,
        educational:
          'Each EV requires 4x more copper than a combustion vehicle. Grid upgrades, wind turbines, and solar panels are also copper-intensive. The green transition is structurally bullish for copper.'
      },
      {
        day: 8,
        title: 'China PMI beats expectations',
        description:
          'China manufacturing PMI at 51.9. Industrial activity recovering strongly. Copper imports rise.',
        priceImpact: 0.06,
        educational:
          'China consumes 55% of global copper. When Chinese manufacturing accelerates, copper demand rises proportionally. PMI is the leading indicator traders watch most closely.'
      },
      {
        day: 20,
        title: 'Peru mine disruption',
        description:
          "Labour strike at Las Bambas, Peru's largest copper mine. Production halted.",
        priceImpact: 0.09,
        educational:
          'Peru produces 10% of global copper. Labour disputes at major mines are a supply-side shock — they reduce available supply while demand continues. Chile and Peru together supply 40% of global copper.'
      },
      {
        day: 35,
        title: 'LME copper inventory falls to 10-year low',
        description:
          'Exchange warehouses nearly empty. Physical tightness becoming extreme.',
        priceImpact: 0.12,
        educational:
          'LME inventory levels are a real-time signal of physical market balance. Very low inventory means buyers are taking physical delivery — demand is genuinely exceeding supply.'
      },
      {
        day: 50,
        title: 'Goldman Sachs calls $15,000 copper',
        description:
          'Major bank publishes supercycle report. Retail and institutional investors pile in.',
        priceImpact: 0.15,
        educational:
          "When research reports confirm a theme that's already trading, it often accelerates the move — but also increases the risk of being wrong-footed when sentiment reverses. Manage your exit as carefully as your entry."
      }
    ],
    outcome:
      'Copper peaked at $10,720/MT in May 2021, up 37% year-to-date. The structural thesis proved correct over 3 years — but with significant volatility in between. Position sizing and patience determined whether traders profited.'
  },

  {
    id: 'lehman_week_2008',
    title: 'Lehman Week',
    subtitle: 'September 2008 — Financial contagion meets the commodity bubble',
    difficulty: 'Hard',
    commodity: 'CRUDE',
    description:
      'Lehman Brothers files for bankruptcy on September 15, 2008. Credit markets seize. Commodity prices that peaked in July begin a violent collapse. Crude falls from $145 in July to $33 by December. Trading through the crisis means surviving the unwind, not just calling the direction.',
    learningObjectives: [
      'How financial-system stress propagates into commodity prices',
      'The role of forced liquidation in cross-asset crashes',
      'Reading the curve — when contango signals real demand destruction',
      'Position sizing when correlation goes to one'
    ],
    startingConditions: {
      crudePrice: 100,
      narrative:
        'It is the morning of Monday, September 15, 2008. Lehman has filed overnight. Equities are gapping down. Commodities are off their July highs but still rich. Your desk is long crude.'
    },
    events: [
      {
        day: 1,
        title: 'Lehman bankruptcy confirmed',
        description: 'Risk markets gap down 4%. Crude opens -6%. Commodity hedge funds report mass redemption requests.',
        priceImpact: -0.06,
        educational: 'When the financial system seizes, hedge funds and CTAs are forced to liquidate winning positions to cover margin elsewhere. The bid disappears across asset classes simultaneously.'
      },
      {
        day: 3,
        title: 'AIG bailout',
        description: 'US government takes over AIG. Counterparty risk fears surge. Money market funds break the buck.',
        priceImpact: -0.04,
        educational: 'Counterparty risk in OTC commodity derivatives is suddenly real. Bid-offer spreads widen dramatically. Physical traders demand cash, not paper.'
      },
      {
        day: 10,
        title: 'TARP fails first vote',
        description: 'Congress rejects the $700bn bailout. Risk markets crash. Dollar squeezes higher as global USD funding seizes.',
        priceImpact: -0.09,
        educational: 'Commodities priced in dollars get hit twice in a dollar shortage — by general risk-off and by a stronger dollar. Cross-asset correlations approach 1.0.'
      },
      {
        day: 25,
        title: 'OPEC emergency cut',
        description: 'OPEC announces a 1.5m bpd production cut to stem the price collapse. Market ignores it. Crude continues lower.',
        priceImpact: -0.05,
        educational: 'In a demand-destruction shock, supply cuts are inadequate. The market is repricing the entire demand curve, not balancing inventories.'
      },
      {
        day: 45,
        title: 'Curve flips into deep contango',
        description: 'Front-month WTI trades $20 below 12-month forward. Storage plays emerge as the only profitable trade.',
        priceImpact: -0.10,
        educational: 'Deep contango signals collapsed near-term demand. Traders with storage capacity (or who can charter ships as floating storage) can buy spot and sell forward, capturing the spread.'
      }
    ],
    outcome:
      'Crude bottomed near $33 in December 2008 — down 77% from the July peak. Most commodity hedge funds had their worst year on record. Survivors had reduced exposure aggressively in August, kept dry powder, and bought the bottom in Q1 2009.'
  },

  {
    id: 'nickel_squeeze_2022',
    title: 'The Nickel Squeeze',
    subtitle: 'March 2022 — Short squeeze + LME trading halt',
    difficulty: 'Hard',
    commodity: 'NICKEL',
    description:
      'In four days in March 2022, LME nickel doubles, then doubles again. A Chinese tycoon\'s short position implodes against the backdrop of Russian sanctions. The London Metal Exchange suspends trading and cancels trades — the first time in 36 years. Counterparties argue in court for months.',
    learningObjectives: [
      'How short squeezes form when supply is constrained',
      'The role of exchange action in extreme markets',
      'Reading the open interest signal',
      'When a trade goes from "right" to "uncloseable"'
    ],
    startingConditions: {
      crudePrice: 24000,
      narrative:
        'It is March 7, 2022. Russia has invaded Ukraine. Nickel has been bid for weeks on supply fears. You have heard rumours of a large Chinese short position held by Tsingshan, a major stainless steel producer. The market is whispery.'
    },
    events: [
      {
        day: 1,
        title: 'Nickel breaks $50,000/t',
        description: 'Price doubles intraday on a wave of short covering. Rumours fly about who is being squeezed.',
        priceImpact: 1.00,
        educational: 'When a short squeeze hits a commodity with low free float, prices can move multiples of normal range in hours. The squeeze feeds itself — margin calls force more covering.'
      },
      {
        day: 2,
        title: 'Nickel breaks $100,000/t',
        description: 'Price doubles again before the open. Tsingshan reported to face $8bn in losses. LME halts trading at 08:15 London.',
        priceImpact: 1.00,
        educational: 'Exchanges retain the right to halt markets. When a single counterparty\'s default would create systemic risk, halts become preferable to letting the squeeze run.'
      },
      {
        day: 3,
        title: 'LME cancels Tuesday trades',
        description: 'The exchange announces it will cancel all trades executed on Tuesday — restoring the market to Monday\'s close. Counterparties on the right side of the trade lose their gains.',
        priceImpact: -0.50,
        educational: 'Trade cancellation is the most dramatic exchange action available. It preserves systemic stability but breaks the implicit contract that "trades stand." Litigation followed for years.'
      },
      {
        day: 10,
        title: 'Trading resumes with limits',
        description: 'LME nickel re-opens with price limits at 5% per session. Volume collapses. Liquidity is impaired for months.',
        priceImpact: -0.10,
        educational: 'After a market dislocation, liquidity returns slowly. Bid-offer spreads stay wide, position limits tighten, and many participants exit altogether.'
      }
    ],
    outcome:
      'Tsingshan negotiated a standstill agreement with its banks and avoided default. LME faced multiple lawsuits over the trade cancellation. Nickel volume on the exchange dropped 40% over the following year as participants moved to OTC markets.'
  },

  {
    id: 'russia_invasion_2022',
    title: 'The Friday Before',
    subtitle: 'February 2022 — Geopolitical commodity shock',
    difficulty: 'Hard',
    commodity: 'BRENT',
    description:
      'On Thursday February 24, 2022, Russia invades Ukraine. Energy, grains, and metals all gap higher overnight. The trade was "obvious" with hindsight; reading the signals beforehand was much harder. This scenario tests positioning into a known-unknown.',
    learningObjectives: [
      'Pricing tail risk before consensus accepts it',
      'How sanctions translate into commodity flows',
      'The Russian energy and grain footprint in global trade',
      'When to take risk off vs lean into a developing thesis'
    ],
    startingConditions: {
      crudePrice: 92,
      narrative:
        'It is February 18, 2022. Russia has 150,000 troops on the Ukrainian border. Markets are pricing a 30-40% probability of invasion. The G7 is debating sanctions. Your desk is moderately long crude.'
    },
    events: [
      {
        day: 1,
        title: 'Putin recognises breakaway regions',
        description: 'Russia recognises Donetsk and Luhansk as independent. Markets sell off, then recover. Sanctions disappointment leads to relief rally.',
        priceImpact: 0.02,
        educational: 'Markets often misprice the first step of an escalation. The "limited recognition" outcome was seen as a contained scenario — wrongly.'
      },
      {
        day: 5,
        title: 'Invasion begins',
        description: 'Russian forces cross the border in full. Brent gaps from $94 to $105 overnight. Wheat hits limit-up. EU gas (TTF) doubles in three sessions.',
        priceImpact: 0.12,
        educational: 'When a tail risk materialises, the gap is often larger than the prior implied volatility suggested. Markets had priced 40% probability but the move was bigger than the 60-40 odds implied.'
      },
      {
        day: 8,
        title: 'SWIFT sanctions announced',
        description: 'Russian banks are disconnected from SWIFT. Oil traders refuse to handle Russian cargoes for fear of secondary sanctions. Urals crude trades at $30 discount to Brent.',
        priceImpact: 0.08,
        educational: 'Sanctions create two-tier markets. Sanctioned barrels still trade — but at huge discounts, and through opaque buyers willing to take the legal risk.'
      },
      {
        day: 20,
        title: 'Brent peaks above $130',
        description: 'Brent touches $139 intraday. White House releases SPR barrels. Talk of a price cap emerges.',
        priceImpact: 0.10,
        educational: 'Price spikes invite policy responses. SPR releases, demand destruction at the consumer level, and political pressure all combine to cap a sustained rally.'
      },
      {
        day: 60,
        title: 'EU caps Russian crude at $60',
        description: 'EU implements the $60 price cap. Greek shipowners initially refuse to lift cargoes. Eventually a "shadow fleet" of older tankers emerges to carry sanctioned barrels at the discount.',
        priceImpact: -0.04,
        educational: 'Sanctions never fully prevent trade — they create friction, inefficiency, and political risk. Understanding the workarounds is as important as understanding the rules.'
      }
    ],
    outcome:
      'Brent traded in a $90-130 range for most of 2022 before settling back to $85 by year-end. Wheat tripled then collapsed. EU gas hit €300/MWh, an 8x move from pre-invasion. Traders long energy and short euro were paid; traders short energy were destroyed.'
  },

  {
    id: 'aramco_strike_2019',
    title: 'Drones Over Abqaiq',
    subtitle: 'September 2019 — Single-day supply shock',
    difficulty: 'Medium',
    commodity: 'BRENT',
    description:
      'On Saturday September 14, 2019, drones strike Saudi Aramco\'s Abqaiq processing facility — the heart of the kingdom\'s oil infrastructure. 5.7 million barrels per day, 5% of world supply, go offline overnight. The market opens to the largest single-event supply shock in history.',
    learningObjectives: [
      'How instantaneous supply shocks propagate through markets',
      'The role of the Saudi spare capacity buffer',
      'Reading geopolitical risk premium vs realised shock',
      'Position sizing when the gap is bigger than your range'
    ],
    startingConditions: {
      crudePrice: 60,
      narrative:
        'It is Friday September 13, 2019. Crude has been quiet — trading in a narrow $58-62 range. The Iran-Saudi proxy conflict in Yemen has flared periodically. You hold a small long position. The weekend approaches.'
    },
    events: [
      {
        day: 1,
        title: 'Drone strike confirmed Saturday',
        description: 'Houthi rebels claim responsibility. Saudi confirms Abqaiq and Khurais are offline. 5.7m bpd of processing capacity halted.',
        priceImpact: 0.0,
        educational: 'Markets are closed on weekends. The full price reaction will happen on Sunday/Monday Asian open — but traders can hedge or position via Singapore overnight if they have access.'
      },
      {
        day: 2,
        title: 'Sunday open: Brent +19%',
        description: 'Brent opens at $72 — the largest single-day gain since the 1990 Gulf War. WTI gaps to $63 from $54.',
        priceImpact: 0.19,
        educational: 'Gap risk is real. The market repriced overnight; there was no chance to enter or exit at intermediate prices. Pre-positioning beat reacting.'
      },
      {
        day: 5,
        title: 'Saudi promises rapid recovery',
        description: 'Aramco says production will be fully restored within weeks, not months. SPR release pledged by US. Prices begin to retrace.',
        priceImpact: -0.07,
        educational: 'Spare capacity is the global oil market\'s safety valve. When Saudi (or the SPR) can compensate quickly, the geopolitical premium fades faster than it built.'
      },
      {
        day: 14,
        title: 'Aramco confirms full restoration',
        description: 'Output back to pre-strike levels. Geopolitical premium evaporates. Brent back below $60 by month-end.',
        priceImpact: -0.10,
        educational: 'The market over-reacts on the way up and over-corrects on the way down. The "scary headline" trade often round-trips entirely within 30 days.'
      }
    ],
    outcome:
      'Brent traded back to $60 within 30 days of the strike. Saudi spare capacity restored production faster than expected. Traders who shorted the spike post-recovery were rewarded; traders who chased the rally were not.'
  },

  {
    id: 'texas_freeze_2021',
    title: 'The Texas Freeze',
    subtitle: 'February 2021 — Weather, ERCOT, and the natgas blowout',
    difficulty: 'Medium',
    commodity: 'NATGAS',
    description:
      'In mid-February 2021, an Arctic blast hits Texas. Power grids fail. Natural gas wellheads freeze. ERCOT power prices spike to $9,000/MWh — 360x the normal level. Henry Hub natgas more than doubles. Energy traders make and lose fortunes in 72 hours.',
    learningObjectives: [
      'How extreme weather translates into commodity prices',
      'The role of physical constraints in price discovery',
      'Reading the regional vs national natgas market',
      'Risk management when historical ranges are useless'
    ],
    startingConditions: {
      crudePrice: 2.80,
      narrative:
        'It is February 10, 2021. Weather models are showing an unusual cold front penetrating into Texas next week. Most traders are dismissing it — Texas has cold snaps every few years. You\'ve been watching the Permian basin natgas spreads.'
    },
    events: [
      {
        day: 1,
        title: 'Polar vortex arrives',
        description: 'Temperatures in Houston drop to 12°F. Power demand surges. Natgas wells in the Permian and Eagle Ford freeze and cannot deliver.',
        priceImpact: 0.40,
        educational: 'Texas natgas is unique — much production happens at the wellhead with no winterisation. Cold weather doesn\'t just spike demand; it also crashes supply.'
      },
      {
        day: 2,
        title: 'ERCOT prices hit $9,000',
        description: 'Power grid begins rotating blackouts. Wholesale power hits the regulatory ceiling. Some natgas trades at $1,200/MMBtu — 400x normal.',
        priceImpact: 1.50,
        educational: 'When physical infrastructure fails, prices have no ceiling. Regional natgas can decouple completely from the national Henry Hub benchmark.'
      },
      {
        day: 4,
        title: 'Henry Hub front-month +120%',
        description: 'National benchmark spikes as Gulf Coast LNG export terminals divert gas back into the domestic market.',
        priceImpact: 0.30,
        educational: 'Regional shocks bleed into national benchmarks when physical flows shift. The natgas market is more regional than it appears.'
      },
      {
        day: 10,
        title: 'Cold front lifts; prices collapse',
        description: 'Temperatures normalise. Wells return to production. Henry Hub drops back below $3 within a week.',
        priceImpact: -0.40,
        educational: 'Weather-driven spikes have short half-lives. The setup matters more than the resolution — most of the move happens in 48 hours.'
      }
    ],
    outcome:
      'Some traders made annual P&Ls in 48 hours. Others (notably some merchant power players) were bankrupted by the spike. ERCOT changed its market design in response. The lesson: extreme weather can change everything overnight.'
  },

  {
    id: 'uk_gilt_2022',
    title: 'The Gilt Crisis',
    subtitle: 'September 2022 — Sovereign credibility breaks',
    difficulty: 'Hard',
    commodity: 'GOLD',
    description:
      'On Friday September 23, 2022, the UK announces a £45bn unfunded tax cut "mini-budget." Sterling collapses. Gilts crash. Pension funds face margin calls. The Bank of England is forced to intervene. Gold, the dollar, and inflation hedges all react.',
    learningObjectives: [
      'How sovereign credibility loss moves commodities',
      'The link between bond markets and gold/dollar',
      'Reading central bank tolerance for currency moves',
      'Pension-fund forced selling as a cross-asset signal'
    ],
    startingConditions: {
      crudePrice: 1660,
      narrative:
        'It is September 22, 2022. The new UK Chancellor will deliver a mini-budget tomorrow. Sterling has been weak. Inflation is running at 9.9%. Gold has been range-bound at $1650-1700. You hold a small long-gold position.'
    },
    events: [
      {
        day: 1,
        title: 'Mini-budget announced',
        description: '£45bn of unfunded tax cuts announced. Sterling drops 3.6% intraday. Gilts crash. 30-year yields spike 100bp in two sessions.',
        priceImpact: 0.02,
        educational: 'When markets lose faith in sovereign fiscal credibility, the currency falls and bond yields spike — but gold also gets bid as the "no-government" asset.'
      },
      {
        day: 3,
        title: 'Sterling hits all-time low',
        description: 'GBP/USD touches 1.0382 — lowest ever recorded. Dollar index surges. Gold gets pulled down by dollar strength despite the chaos.',
        priceImpact: -0.04,
        educational: 'Gold has two opposing drivers in a sovereign crisis: the safe-haven bid pushes it up, but USD strength (the alternative safe haven) pulls it down. The dollar usually wins short-term.'
      },
      {
        day: 5,
        title: 'BoE emergency intervention',
        description: 'Bank of England launches emergency gilt-buying programme — a U-turn on QT. Pension funds had faced £200bn of margin calls.',
        priceImpact: 0.03,
        educational: 'When central banks U-turn under market pressure, the entire credibility framework wobbles. Gold benefits from the loss of confidence in monetary policy, not just from rate moves.'
      },
      {
        day: 30,
        title: 'PM resigns; tax cuts reversed',
        description: 'Liz Truss resigns after 49 days. Tax cuts almost entirely reversed. Sterling recovers. Gold settles into a new range.',
        priceImpact: 0.04,
        educational: 'Political reversals can be as fast as the original move. Trading the round-trip — short the chaos, long the resolution — is often more profitable than trading the headline.'
      }
    ],
    outcome:
      'The Liz Truss government became the shortest in UK history. Gilts stabilised within weeks. Gold ended October at $1633 — barely changed from the start of the crisis. The lesson: gold doesn\'t reward chaos; it rewards loss of confidence in real yields.'
  }
]
