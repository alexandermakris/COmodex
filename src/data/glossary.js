export const GLOSSARY = [
  // ── TRADING ──────────────────────────────────────────────────────────────
  {
    term: 'Long',
    definition: 'You buy an asset expecting its price to rise. If the price goes up, you profit. If it falls, you lose. "Going long oil" means you own (or have bought futures on) oil.',
    category: 'trading',
  },
  {
    term: 'Short',
    definition: 'You sell an asset you do not currently own, expecting its price to fall. You later buy it back at a lower price to close the position and pocket the difference. High risk if the price rises instead.',
    category: 'trading',
  },
  {
    term: 'Leverage',
    definition: 'Using borrowed money (or margin) to control a position larger than your own capital. Leverage amplifies both gains and losses. 10x leverage means a 1% move in the market equals a 10% move in your P&L.',
    category: 'trading',
  },
  {
    term: 'Notional',
    definition: 'The total face value of a position. If you hold 10 futures contracts for 1,000 barrels of oil at $80/barrel, the notional is $800,000 — even if you only put up a fraction of that as margin.',
    category: 'trading',
  },
  {
    term: 'Margin',
    definition: 'The deposit you must post with a broker or exchange to open and maintain a leveraged position. It is a performance bond, not a cost. If your position moves against you, you may receive a "margin call" requiring you to add more funds.',
    category: 'trading',
  },
  {
    term: 'Stop-Loss',
    definition: 'A pre-set order that automatically closes your position if the price moves against you by a defined amount. It caps your maximum loss on a trade and is a fundamental risk management tool.',
    category: 'trading',
  },
  {
    term: 'Take-Profit',
    definition: 'A pre-set order that automatically closes your position once it has made a target level of profit. It locks in gains without requiring you to watch the screen constantly.',
    category: 'trading',
  },
  {
    term: 'Spread Trade',
    definition: 'Simultaneously buying one contract and selling a related one — for example, buying June crude oil futures and selling September crude oil futures. You profit from the change in the price difference (the spread) rather than the outright price level.',
    category: 'trading',
  },
  {
    term: 'Options (Call / Put)',
    definition: 'A call option gives you the right (but not the obligation) to buy an asset at a set price before a set date. A put option gives you the right to sell. Options are used to hedge or to speculate with limited downside (you can only lose the premium paid).',
    category: 'trading',
  },
  {
    term: 'Strike Price',
    definition: 'The fixed price at which an option holder can buy (call) or sell (put) the underlying asset. If crude oil is at $85 and your call strike is $80, the option is in-the-money.',
    category: 'trading',
  },
  {
    term: 'Premium',
    definition: 'The price you pay to buy an option. It is the maximum you can lose if you simply buy (not sell) options. Premium reflects the option\'s intrinsic value plus time value and implied volatility.',
    category: 'trading',
  },
  {
    term: 'ITM / OTM',
    definition: 'In-The-Money (ITM) means exercising the option right now would be profitable. Out-Of-The-Money (OTM) means it would not. A call is ITM when the market price is above the strike; a put is ITM when the market price is below the strike.',
    category: 'trading',
  },
  {
    term: 'P&L',
    definition: 'Profit and Loss — your running score as a trader. Daily P&L shows today\'s gain or loss on open and closed positions. Cumulative P&L shows performance over time. Every trader lives by their P&L.',
    category: 'trading',
  },
  {
    term: 'Basis',
    definition: 'The difference between the spot (cash) price of a commodity and the futures price. Basis can be positive or negative and reflects storage costs, transportation, quality differentials, and supply/demand at a specific location.',
    category: 'trading',
  },
  {
    term: 'Contango',
    definition: 'When future delivery prices are higher than the current spot price. Common in oil when storage is cheap and plentiful. Traders holding physical inventory pay a cost to roll futures forward ("negative roll yield").',
    category: 'trading',
  },
  {
    term: 'Backwardation',
    definition: 'When the spot price is higher than future delivery prices. Signals tight near-term supply or high immediate demand. Traders holding inventory earn a positive roll yield — the market pays you to hold the commodity.',
    category: 'trading',
  },
  {
    term: 'Forward Curve',
    definition: 'A graph showing the prices of futures contracts at various delivery dates from today out months or years into the future. It tells you what the market collectively expects prices to be over time and reflects storage costs, seasonality, and supply expectations.',
    category: 'trading',
  },
  {
    term: 'Roll Yield',
    definition: 'The gain or loss generated when a futures contract nears expiry and you close it, opening a new position in a later-dated contract. In backwardation you earn positive roll yield; in contango you pay negative roll yield.',
    category: 'trading',
  },
  {
    term: 'Position Sizing',
    definition: 'Deciding how large a trade to make relative to your total capital. Proper position sizing — often expressed as a fixed percentage of equity per trade — is what keeps a single bad trade from blowing up your entire book.',
    category: 'trading',
  },
  {
    term: 'Mark-to-Market',
    definition: 'Valuing all open positions at today\'s current market prices to calculate real-time P&L. Exchanges do this daily and automatically debit or credit your margin account. It prevents losses from piling up undetected.',
    category: 'trading',
  },

  // ── COMMODITIES ───────────────────────────────────────────────────────────
  {
    term: 'WTI Crude',
    definition: 'West Texas Intermediate — the main US oil benchmark, priced at Cushing, Oklahoma. Trades on the NYMEX exchange. Slightly lighter and sweeter (less sulphur) than Brent, and used to price most US domestic crude production.',
    category: 'commodities',
  },
  {
    term: 'Brent Crude',
    definition: 'The global oil benchmark, priced in the North Sea. Over 70% of the world\'s internationally traded crude is priced relative to Brent. Traded on the ICE exchange in London. The Brent-WTI spread is one of the most watched differentials in energy markets.',
    category: 'commodities',
  },
  {
    term: 'Henry Hub',
    definition: 'The benchmark pricing point for natural gas in the United States, located in Louisiana. Henry Hub futures trade on NYMEX and serve as the reference price for gas contracts across North America.',
    category: 'commodities',
  },
  {
    term: 'LME Copper',
    definition: 'Copper traded on the London Metal Exchange — the world\'s primary marketplace for industrial metals. LME copper is often called "Dr. Copper" because its price is seen as a leading indicator of global economic health (strong demand = strong economy).',
    category: 'commodities',
  },
  {
    term: 'CBOT Wheat',
    definition: 'Soft red winter wheat futures traded on the Chicago Board of Trade (CBOT), part of the CME Group. One of the most important agricultural benchmarks and heavily influenced by US crop reports, weather, and export demand.',
    category: 'commodities',
  },
  {
    term: 'Benchmark',
    definition: 'A standard reference price for a commodity. Most physical trades are priced as a differential (plus or minus) to a benchmark. Major benchmarks include Brent (crude oil), Henry Hub (natural gas), LME copper, and CBOT wheat.',
    category: 'commodities',
  },
  {
    term: 'Spot Price',
    definition: 'The current market price for immediate delivery of a commodity. Distinguished from futures prices, which are for delivery at a future date. The spot price reflects real-time supply and demand in the physical market.',
    category: 'commodities',
  },
  {
    term: 'Futures',
    definition: 'A standardised contract to buy or sell a specific quantity of a commodity at a pre-agreed price on a future date. Traded on exchanges (e.g. NYMEX, ICE, LME). Used by producers to lock in selling prices and by consumers to lock in buying prices — and by traders to speculate.',
    category: 'commodities',
  },
  {
    term: 'Physical Market',
    definition: 'Trading of actual, tangible commodities (barrels of oil, tonnes of copper, bushels of wheat) that will be physically delivered. Contrasted with the paper (futures/derivatives) market. Large trading houses like Vitol and Trafigura operate primarily in physical markets.',
    category: 'commodities',
  },
  {
    term: 'Commodity Merchant',
    definition: 'A company that buys and sells physical commodities, often taking ownership of the cargo and managing logistics (shipping, storage, blending). Examples: Vitol, Trafigura, Glencore, Mercuria, Gunvor. They profit from finding pricing inefficiencies across geography, time, and quality.',
    category: 'commodities',
  },
  {
    term: 'Trading House',
    definition: 'Another name for a large commodity merchant — a firm whose primary business is trading physical commodities rather than producing or consuming them. They are the middlemen of global commodity flows and often have enormous revenues relative to their headcount.',
    category: 'commodities',
  },

  // ── MACRO ─────────────────────────────────────────────────────────────────
  {
    term: 'GDP',
    definition: 'Gross Domestic Product — the total monetary value of all goods and services produced in a country in a year. Strong GDP growth signals rising industrial activity, which typically means higher commodity demand. A recession (negative GDP growth) tends to crush commodity prices.',
    category: 'macro',
  },
  {
    term: 'PMI',
    definition: 'Purchasing Managers\' Index — a monthly survey of purchasing managers at companies. A reading above 50 indicates expansion; below 50 indicates contraction. One of the most watched leading indicators for commodity demand because it captures factory and construction activity.',
    category: 'macro',
  },
  {
    term: 'CPI',
    definition: 'Consumer Price Index — the primary measure of inflation, tracking how much a basket of everyday goods costs over time. High CPI can lead central banks to raise interest rates, which strengthens the dollar and often pressures commodity prices.',
    category: 'macro',
  },
  {
    term: 'Federal Reserve',
    definition: 'The central bank of the United States ("the Fed"). It sets US interest rates and controls the money supply. Its decisions ripple through global commodity markets because commodities are priced in USD — a strong Fed policy shift can move oil and gold significantly within hours.',
    category: 'macro',
  },
  {
    term: 'FOMC',
    definition: 'Federal Open Market Committee — the Fed committee that sets US interest rate policy. FOMC meetings (roughly every 6 weeks) and the subsequent press conference are among the highest-impact macro events on the trading calendar.',
    category: 'macro',
  },
  {
    term: 'Central Bank',
    definition: 'A government institution that controls monetary policy for a country or region — setting interest rates and managing the money supply. Key examples: the Federal Reserve (US), European Central Bank (ECB), Bank of England (BoE), People\'s Bank of China (PBoC).',
    category: 'macro',
  },
  {
    term: 'Interest Rates',
    definition: 'The cost of borrowing money, set by central banks. Higher rates make the USD stronger (which pressures commodity prices) and increase the cost of carrying physical inventory. Lower rates tend to be bullish for commodities and gold in particular.',
    category: 'macro',
  },
  {
    term: 'Real Interest Rate',
    definition: 'The nominal interest rate minus inflation. Real rates matter enormously for gold: when real rates are negative (inflation exceeds nominal rates), gold becomes more attractive because the "cost" of holding it (forgoing interest) falls. Many commodity cycles track real rate movements.',
    category: 'macro',
  },
  {
    term: 'USD Index (DXY)',
    definition: 'An index measuring the value of the US dollar against a basket of major currencies. Because most commodities are priced in USD globally, a rising DXY typically makes commodities more expensive for foreign buyers and pushes prices lower. A falling DXY tends to support commodity prices.',
    category: 'macro',
  },
  {
    term: 'Risk-On / Risk-Off',
    definition: 'Market sentiment states. "Risk-on" means investors are confident and buying higher-risk assets (stocks, growth commodities like copper, oil). "Risk-off" means they are fearful and moving to safe havens (USD, gold, government bonds). Commodity traders must understand which regime is active.',
    category: 'macro',
  },
  {
    term: 'Geopolitical Risk',
    definition: 'The risk that political events — wars, sanctions, embargoes, coups, elections — disrupt commodity supply chains. The Middle East and oil, Russia and natural gas, and the Congo and cobalt are classic examples. Geopolitical risk is one of the hardest factors to price.',
    category: 'macro',
  },
  {
    term: 'Supply Shock',
    definition: 'A sudden unexpected disruption to the supply of a commodity. Can be caused by wars, natural disasters, OPEC decisions, infrastructure failures, or sanctions. Supply shocks typically cause sharp, rapid price spikes. The 2022 Russia-Ukraine conflict was a major supply shock for gas and wheat.',
    category: 'macro',
  },

  // ── RISK ──────────────────────────────────────────────────────────────────
  {
    term: 'Drawdown',
    definition: 'The percentage decline in your portfolio or trading book from its highest point to its lowest before recovering. A drawdown of 20% means you lost 20% from peak before bouncing back. Drawdown limits are a core part of risk management — many desks will cut a trader\'s position size if they hit a defined drawdown.',
    category: 'risk',
  },
  {
    term: 'VaR (Value at Risk)',
    definition: 'A statistical estimate of the maximum loss your portfolio could suffer over a given time period at a given confidence level. For example, a 1-day 99% VaR of $1 million means: on 99 out of 100 days, you should not lose more than $1 million. Banks and trading desks use VaR as a key limit metric.',
    category: 'risk',
  },
  {
    term: 'Sharpe Ratio',
    definition: 'A measure of risk-adjusted return. It divides your excess returns (above the risk-free rate) by the volatility of those returns. A Sharpe ratio above 1.0 is considered acceptable; above 2.0 is excellent. It tells you how much return you earned per unit of risk taken.',
    category: 'risk',
  },
  {
    term: 'Correlation',
    definition: 'A measure of how closely two assets move together. Correlation of +1 means they move in perfect lockstep; -1 means they move in opposite directions; 0 means no relationship. Traders use correlation to understand how much genuine diversification their portfolio has.',
    category: 'risk',
  },
  {
    term: 'Diversification',
    definition: 'Spreading risk across assets that do not all move together. If you hold long oil, long copper, and long wheat, and they all fall together in a risk-off selloff, you are less diversified than you think. True diversification comes from low correlations between positions.',
    category: 'risk',
  },
  {
    term: 'Beta',
    definition: 'A measure of how sensitive an asset or portfolio is to moves in a broader market or benchmark. A beta of 1.5 to crude oil means your book moves 1.5% for every 1% move in crude. High beta = higher risk and higher potential reward.',
    category: 'risk',
  },
  {
    term: 'Volatility',
    definition: 'How much an asset\'s price fluctuates over time, usually expressed as annualised standard deviation. High volatility means large price swings (more risk, more opportunity). Implied volatility is what options markets are pricing in for future volatility. Realised volatility is what actually happened.',
    category: 'risk',
  },
  {
    term: 'Mean Reversion',
    definition: 'The tendency of prices or spreads to return to their historical average over time. Many commodity spread trades are built on the assumption of mean reversion. However, structural shifts (new supply sources, demand destruction) can permanently break historical averages.',
    category: 'risk',
  },
  {
    term: 'Black Swan Event',
    definition: 'An extremely rare, unpredictable event with massive market impact — named after Nassim Taleb\'s book. Examples: the 2008 financial crisis, COVID-19, oil going negative in April 2020. Risk models based purely on historical data chronically underestimate black swan probability.',
    category: 'risk',
  },

  // ── CAREER ────────────────────────────────────────────────────────────────
  {
    term: 'Commodity Trader',
    definition: 'A professional who buys and sells commodities (physical or derivative) to generate profit for their firm. Roles range from junior traders executing orders to senior traders managing multi-billion dollar books and making independent market calls.',
    category: 'career',
  },
  {
    term: 'Analyst',
    definition: 'An entry-level or early-career role focused on research, data analysis, and supporting traders. Commodity analysts model supply/demand balances, track price drivers, and write trade ideas. Strong analysts often progress to junior trader roles.',
    category: 'career',
  },
  {
    term: 'VP (Vice President)',
    definition: 'A senior title (especially at investment banks and trading houses) typically reached after 5–8 years. VPs manage their own positions or sub-books, mentor juniors, and are expected to generate consistent P&L. The title inflation in finance means VP is mid-seniority, not top-level.',
    category: 'career',
  },
  {
    term: 'MD (Managing Director)',
    definition: 'Managing Director — typically the most senior trader or business head title below partner/C-suite. MDs own large books, manage teams, and are responsible for significant P&L. At trading houses the equivalent title might be "Partner" or "Desk Head."',
    category: 'career',
  },
  {
    term: 'Desk Head',
    definition: 'The senior trader who runs a specific trading desk (e.g. the crude oil desk or the base metals desk). Responsible for the desk\'s overall P&L, risk limits, and personnel. Reports to senior management or a division head.',
    category: 'career',
  },
  {
    term: 'Book (Trading Book)',
    definition: 'The collection of all open positions managed by a trader or desk. "Running a book" means being responsible for a portfolio of live trades. Senior traders have larger books with wider risk limits. Your book is your professional scorecard.',
    category: 'career',
  },
  {
    term: 'P&L Attribution',
    definition: 'Breaking down your total profit and loss to understand exactly what drove it — which trades, which market moves, which timing decisions. Interviewers ask about P&L attribution to check that candidates understand why they made or lost money, not just that they did.',
    category: 'career',
  },
  {
    term: 'Compliance',
    definition: 'The team and function that ensures traders follow all laws, regulations, and internal policies. Compliance officers monitor trading activity for market abuse, insider trading, and breaches of position limits. Ignoring compliance can end a career permanently.',
    category: 'career',
  },
  {
    term: 'FCA',
    definition: 'Financial Conduct Authority — the UK financial regulator. Authorises and supervises financial firms and individuals. Commodity traders working in London with financial instruments (futures, options, swaps) often need FCA registration. Breaches can result in fines and bans.',
    category: 'career',
  },
  {
    term: 'MNPI (Material Non-Public Information)',
    definition: 'Any significant information about a company or market that is not yet publicly available. Trading on MNPI is insider trading — illegal in most jurisdictions and grounds for criminal prosecution. Traders must have robust processes to manage information barriers ("Chinese walls").',
    category: 'career',
  },
  {
    term: 'Desk Limits',
    definition: 'Risk limits set by senior management that cap the maximum exposure a trading desk can take. These include position limits (max size), VaR limits, and stop-loss limits. Breaching desk limits is a serious event that triggers immediate review.',
    category: 'career',
  },
  {
    term: 'Headhunter',
    definition: 'A recruiter specialising in senior or specialised roles, typically paid by the hiring firm (not the candidate). In commodity trading, headhunters are the primary way experienced traders move between firms. Building a relationship with the right headhunter matters more as your career progresses.',
    category: 'career',
  },
  {
    term: 'Internship Programme',
    definition: 'A structured 8–12 week placement for students (usually penultimate year). The primary recruiting pipeline for graduate analyst roles at investment banks and increasingly at trading houses. Performance and networking during an internship are decisive for receiving a full-time offer.',
    category: 'career',
  },
  {
    term: 'Buy-Side vs Sell-Side',
    definition: 'Sell-side firms (banks, brokers) sell financial products and services to clients. Buy-side firms (hedge funds, asset managers) invest money. In commodities, the line blurs: trading houses are neither — they are physical merchants. Hedge funds focusing on commodities are buy-side.',
    category: 'career',
  },

  // ── BRIEF SHORTHAND (terms that show up in the daily desk note) ───────────
  {
    term: 'OPEC Compliance',
    definition: 'How closely OPEC members are sticking to their agreed oil production quotas, as a percentage. High compliance (above ~90%) means members are holding back supply as promised — bullish for crude. Low compliance (below ~80%) means members are over-producing — bearish.',
    category: 'commodities',
    match: ['OPEC compliance', 'compliance'],
  },
  {
    term: 'EIA Inventories',
    definition: 'The weekly US crude oil stockpile report from the Energy Information Administration. An "inventory draw" (stocks falling) signals demand outpacing supply — bullish for crude. A "build" (stocks rising) is bearish. One of the most market-moving scheduled data releases in energy.',
    category: 'commodities',
    match: ['EIA', 'inventory draw', 'inventory draws', 'inventory build', 'inventory builds', 'draws'],
  },
  {
    term: 'HDD (Heating Degree Days)',
    definition: 'A measure of how cold the weather is, used to forecast heating demand. The colder it gets, the higher the HDD reading and the more natural gas is burned for heating — a key bullish driver for gas prices in winter.',
    category: 'commodities',
    match: ['HDD', 'heating degree days', 'heating demand'],
  },
  {
    term: 'Crack Spread',
    definition: 'The profit margin a refinery makes from turning crude oil into refined products like petrol and diesel. A wide crack spread means refining is highly profitable, encouraging refiners to buy more crude — bullish for demand. It is a core indicator of refining economics.',
    category: 'commodities',
    match: ['crack spread', 'crack spreads'],
  },
  {
    term: 'Refinery Utilisation',
    definition: 'The percentage of a refinery\'s total capacity that is actually in use. High utilisation (above ~90%) means strong demand for crude oil as feedstock — bullish. Low utilisation, often during maintenance season, reduces crude demand.',
    category: 'commodities',
    match: ['refinery utilisation', 'refinery utilization', 'refining capacity'],
  },
  {
    term: 'Geopolitical Premium',
    definition: 'The extra amount baked into a commodity\'s price to account for the risk of supply disruption from wars, sanctions, or political instability. When tensions rise (e.g. in the Middle East for oil), the premium widens and prices climb even before any actual supply is lost.',
    category: 'macro',
    match: ['geopolitical premium', 'geopolitical risk premium', 'risk premium'],
  },
]

// ── Inline-definition matching ──────────────────────────────────────────────
// Surface phrases (case-insensitive, boundary-aware) that should become
// tappable in generated copy, each mapped to its glossary entry. Covers the
// base term, sensible aliases, and the awkward parenthetical/slash terms.
const EXTRA_MATCHES = {
  'Long': ['going long', 'long position'],
  'Short': ['going short', 'short position'],
  'Leverage': ['leveraged'],
  'Stop-Loss': ['stop-loss', 'stop loss'],
  'Take-Profit': ['take-profit', 'take profit'],
  'Options (Call / Put)': ['call option', 'put option', 'options'],
  'ITM / OTM': ['ITM', 'OTM', 'in-the-money', 'out-of-the-money'],
  'P&L': ['P&L'],
  'Mark-to-Market': ['mark-to-market', 'marked to market'],
  'VaR (Value at Risk)': ['VaR'],
  'USD Index (DXY)': ['DXY', 'USD index', 'dollar index'],
  'Real Interest Rate': ['real rates', 'real rate'],
  'VP (Vice President)': ['VP'],
  'MD (Managing Director)': ['MD'],
  'MNPI (Material Non-Public Information)': ['MNPI'],
  'Risk-On / Risk-Off': ['risk-on', 'risk-off'],
  'Book (Trading Book)': ['trading book'],
}

// One ordered list of { phrase, entry }, longest phrase first so multi-word
// matches win over the single words inside them. Built once at module load.
export const GLOSSARY_MATCHERS = (() => {
  const out = []
  for (const entry of GLOSSARY) {
    const phrases = new Set()
    const base = entry.term.replace(/\s*\(.*?\)\s*/g, '').trim()
    if (base && !base.includes('/')) phrases.add(base)
    for (const p of (EXTRA_MATCHES[entry.term] || [])) phrases.add(p)
    for (const p of (entry.match || [])) phrases.add(p)
    for (const phrase of phrases) {
      if (phrase.length >= 2) out.push({ phrase, entry })
    }
  }
  return out.sort((a, b) => b.phrase.length - a.phrase.length)
})()
