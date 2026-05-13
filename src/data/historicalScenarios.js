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
  }
]
