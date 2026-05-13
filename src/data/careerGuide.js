export const CAREER_GUIDE = {
  overview: {
    title: 'What Is Commodity Trading?',
    body: `Commodity trading is the buying and selling of raw materials — energy (crude oil, natural gas, LNG), metals (copper, aluminium, gold), and agricultural products (wheat, corn, soybeans, coffee) — to generate profit from price movements and market inefficiencies.

Unlike stock trading, commodity markets are deeply connected to the physical world. A drought in Ukraine, a hurricane in the Gulf of Mexico, a strike at a Chilean copper mine — these are not abstract news stories, they are the trade ideas of commodity traders.

There are two broad approaches: physical trading (actually owning and moving barrels of oil or tonnes of metal) and derivatives trading (using futures, options, and swaps to take price exposure without handling the physical commodity). The largest trading houses — Palatine Energy, Longreach Resources, Hadrian Commodities, Meridian Grain — blend both.

Commodity markets sit at the intersection of geopolitics, macroeconomics, logistics, and finance. It is one of the most intellectually demanding and financially rewarding careers in finance, but it rewards curiosity, resilience, and a genuine interest in how the world works — not just quant skill or academic credentials.

Global commodity markets turn over trillions of dollars annually. The top commodity traders earn far more than most investment bankers. The lifestyle is intense: early mornings, real-time decision-making, global travel, and the constant awareness that markets are never truly closed. But for those who thrive in it, commodity trading is one of the most engaging careers in the world.`,
  },

  firmTypes: [
    {
      name: 'Investment Banks',
      description:
        'The trading arms of major tier-one banks run commodity desks that trade derivatives, structured products, and increasingly physical commodities. They serve corporate clients who need to hedge risk while also trading for the bank\'s own account (though proprietary trading has shrunk post-2008 regulation).',
      examples: ['Marston Hartwell Global Commodities', 'Helvetic Reserve Commodities', 'Belisarius Trading Commodities Desk', 'Silverthorn Markets Commodities'],
      pros: [
        'Structured graduate programmes with strong training',
        'Brand recognition on your CV',
        'Broad exposure to financial products and client work',
        'Clear career ladder with defined promotion criteria',
      ],
      cons: [
        'Heavy compliance and regulatory constraints post-Dodd-Frank / MiFID II',
        'Proprietary trading is limited; much work is client-facilitation',
        'Comp is strong but below top trading houses at senior levels',
        'Large bureaucracy; slow decision-making',
      ],
    },
    {
      name: 'Commodity Trading Houses',
      description:
        'The pure-play merchants — Palatine Energy, Longreach Resources, Hadrian Commodities, Meridian Grain, Aurora Grain Partners, Cromer Carbon — are the engines of global commodity flows. They buy physical cargoes, arrange shipping, manage storage, blend grades, and sell on to end-users. They also run substantial derivatives books to hedge and speculate. Revenue can exceed $200–400 billion annually at the top firms despite relatively small headcounts (5,000–15,000 people). These firms are privately held or employee-owned, which means partners can accumulate significant wealth.',
      examples: ['Palatine Energy', 'Longreach Resources', 'Hadrian Commodities', 'Meridian Grain', 'Aurora Grain Partners', 'Cromer Carbon'],
      pros: [
        'Closest to the physical market — you understand how commodities actually move',
        'Partnership structures mean enormous long-term upside for top performers',
        'Faster progression than banks if you perform',
        'Global offices and genuine cross-commodity exposure',
      ],
      cons: [
        'Harder to break into as a graduate (fewer structured programmes)',
        'Privately held — no public information on culture or performance',
        'Intense and unforgiving; the bar for performance is very high',
        'Less brand recognition outside the industry',
      ],
    },
    {
      name: 'Commodity-Focused Hedge Funds',
      description:
        'These funds trade commodity markets using both fundamental and quantitative strategies. Some are pure systematic (algorithmic) — running quant signal books across the curve. Others are discretionary — concentrated single-PM books with deep fundamental views, or multi-manager pod platforms allocating across specialist commodity teams. Compensation is performance-fee driven and can be spectacular in a good year.',
      examples: ['Kestrel Capital', 'Polestar Capital', 'Northford Macro', 'Fenmark Capital', 'Archer Lane Partners'],
      pros: [
        'Highest earning potential — performance fees are uncapped',
        'Small teams; your ideas directly move the P&L',
        'Intellectual freedom to express macro and fundamental views',
        'Meritocratic — results matter more than seniority',
      ],
      cons: [
        'Extremely high pressure; funds close or pods get cut if performance is poor',
        'Usually requires prior trading desk experience — rare to enter directly from university',
        'Less job security than banks or trading houses',
        'Secretive culture; difficult to evaluate before joining',
      ],
    },
    {
      name: 'Energy Majors',
      description:
        'The trading arms of major oil and gas companies — the in-house desks of the international oil majors — are among the largest commodity traders in the world, often rivalling the top merchants in volume. They trade their own production and third-party cargoes. Trading is both a profit centre and a risk management function for the parent company.',
      examples: ['Olympia Trading & Supply', 'Ironside Markets Energy', 'Belisarius Integrated Trading', 'Helvetic Reserve Fuels & Lubricants'],
      pros: [
        'Large, structured graduate intake with formal training',
        'Hybrid between physical trading and corporate environment',
        'Stability of a major listed corporation',
        'Global rotation opportunities across the supply chain',
      ],
      cons: [
        'More bureaucratic than pure trading houses',
        'Compensation is competitive but rarely matches the top trading house partnership upside',
        'Subject to corporate ESG and political pressures on commodity exposure',
        'Career decisions often influenced by corporate politics as much as performance',
      ],
    },
    {
      name: 'Specialist Brokers',
      description:
        'Specialist brokerage firms act as intermediaries between buyers and sellers of commodity contracts. Brokers do not take their own market risk (they earn commissions on the trades they arrange) but they develop deep market knowledge and extensive industry networks. A strong brokerage career can lead to trading house or hedge fund roles.',
      examples: ['Archer Lane Brokerage', 'Fenmark Execution Services', 'Cromer Carbon Brokers', 'Northford Macro Voice Desk', 'Belisarius Freight Investor Services'],
      pros: [
        'Excellent entry point into the industry for those without a top investment bank offer',
        'Build a market network very quickly',
        'Understand market microstructure and price discovery deeply',
        'Good base for moving to a principal trading role later',
      ],
      cons: [
        'Income is commission-based — volatile and relationship-dependent',
        'Seen as a stepping stone rather than a destination by many traders',
        'Market disrupted by electronification of commodity markets',
        'Less prestige than a bank or top trading house on a CV',
      ],
    },
  ],

  roles: [
    {
      title: 'Intern',
      description:
        'A 8–12 week placement, usually for penultimate-year students. You rotate across desks, support traders and analysts, build models, and attend morning meetings. The primary goal is to receive a full-time graduate offer.',
      typicalDay:
        'Arrive early (7:00–7:30am). Attend the desk morning meeting. Run a daily price report or supply/demand update. Build or update a model (e.g., an oil balance spreadsheet). Shadow a trader on a live position. Attend a client call or internal presentation. Prepare a trade idea to present at end of week.',
      salary: '£50,000–£70,000 annualised (banks). Trading houses vary but can be competitive.',
      path: 'Strong intern → full-time analyst offer. Most graduate analyst hires at banks and trading houses come from their own internship programmes.',
    },
    {
      title: 'Graduate Analyst',
      description:
        'The entry-level full-time role, typically lasting 1–3 years. You support senior traders, run market analysis, maintain pricing models, and execute smaller orders. At trading houses you may be given small proprietary risk from day one.',
      typicalDay:
        'Market open prep: update price screens, check overnight news. Run the desk\'s daily market commentary. Execute hedging orders for senior traders. Update the desk P&L spreadsheet. Attend a supply/demand call. In the afternoon, research a specific market — e.g., US nat gas storage trends. End of day: reconcile positions.',
      salary: '£60,000–£90,000 base + bonus (investment banks). Trading houses: £50,000–£80,000 base with higher bonus potential. Total comp can reach £120,000–£200,000 in a good year.',
      path: 'Analyst → Junior Trader (promotion typically at year 2–4 depending on firm and performance).',
    },
    {
      title: 'Junior Trader',
      description:
        'You manage a small proprietary risk position or run the overnight/weekend book for a senior trader. Expected to develop independent market views and execute them. P&L responsibility begins here. Most firms promote analysts who demonstrate strong market instincts and sound risk management.',
      typicalDay:
        'Open the desk: check overnight moves in Asian markets, LME open, ICE open. Update your position sheet. Adjust hedges or add to positions based on news flow. Attend the morning trading call. Actively manage a live crude or metals position. Talk to brokers and counterparts for market colour. End of day: P&L attribution and reporting.',
      salary: '£80,000–£130,000 base. Total comp including bonus: £150,000–£400,000+ at a good trading house or hedge fund in a strong year.',
      path: 'Junior Trader → Trader (typically year 4–7). Promotion depends on cumulative P&L, risk discipline, and ability to develop independent market views.',
    },
    {
      title: 'Trader',
      description:
        'A full trader runs their own book with meaningful risk limits. Expected to generate consistent annual P&L, develop trade ideas independently, and mentor juniors. This is the career destination for many — a senior trader at a top trading house or bank is extremely well-compensated.',
      typicalDay:
        'Strategic review of the book each morning: what is working, what is not. Execute new positions or adjust existing ones. Conduct a call with a physical counterpart or refinery. Review the forward curve for roll opportunities. Present a trade idea to the desk head. Interview a junior analyst for the team.',
      salary: '£120,000–£250,000 base. Total comp including bonus: £300,000–£1,500,000+ at top trading houses. At hedge funds, P&L sharing can make comp uncapped in strong years.',
      path: 'Trader → Senior Trader / Desk Head (year 8–15). The most successful traders either build their own team internally or go to a hedge fund.',
    },
    {
      title: 'Senior Trader / Desk Head',
      description:
        'Runs a trading desk with full P&L accountability. Manages a team of traders, analysts, and operators. Sets the desk\'s strategic direction, manages risk limits, and reports to senior leadership. At trading houses, senior desk heads often become partners.',
      typicalDay:
        'Morning: review the entire desk P&L and overnight moves. Weekly risk committee meeting. One-on-ones with traders on the desk. Meet with the CFO on capital allocation. Call with a major counterpart (e.g. a refinery or mining company) on a physical deal structure. Afternoon: review a new hire candidate with HR.',
      salary: 'Total comp: £800,000–£5,000,000+ at top trading houses. At tier-one bank equivalents: £500,000–£2,000,000+. Partnership distributions at private trading houses can be substantially higher.',
      path: 'Desk Head → VP / Partner / C-Suite. At trading houses, the apex is a partner stake in the firm. At banks, the equivalent is MD and potentially Global Head of Commodities.',
    },
    {
      title: 'VP / Partner',
      description:
        'The most senior trading roles. At investment banks this is Managing Director (MD); at trading houses it is typically "Partner." Partners share in the firm\'s overall profits, not just their desk\'s P&L. They represent the firm externally, set strategy, manage large client relationships, and attract talent.',
      typicalDay:
        'No two days are alike. Board-level strategy discussions. Major physical deal structuring. Regulatory and compliance oversight. Representing the firm at industry conferences (LME Week, IP Week). Recruiting top talent. Managing senior client relationships.',
      salary: 'Partners at major trading houses (Palatine Energy, Longreach Resources, Hadrian Commodities) can earn £5,000,000–£50,000,000+ in years with strong commodity markets. MDs at investment banks: £1,000,000–£5,000,000 total comp.',
      path: 'The endpoint of the career. Some VPs/Partners launch their own trading funds or advisory firms.',
    },
  ],

  howToBreakIn: [
    {
      step: 1,
      title: 'Choose Your Target Firms and Pathways',
      description:
        'Decide early whether you are targeting investment banks (Marston Hartwell, Helvetic Reserve, Silverthorn Markets), trading houses (Palatine Energy, Longreach Resources, Hadrian Commodities, Meridian Grain), or energy majors. Each has different recruiting timelines and requirements. Banks recruit 18 months ahead via structured programmes; trading houses often recruit later and value commodity-specific knowledge more.',
    },
    {
      step: 2,
      title: 'Study a Relevant Degree (but It Is Not Everything)',
      description:
        'Economics, finance, engineering, maths, and physics are all strong backgrounds. Trading houses in particular value engineers and scientists who can model supply/demand physically. But a humanities student with genuine commodity market knowledge and strong analytical skills can absolutely break in. Your degree opens doors; your knowledge and drive keeps them open.',
    },
    {
      step: 3,
      title: 'Build Genuine Commodity Market Knowledge',
      description:
        'Read the Financial Times Commodities section daily. Follow the EIA (Energy Information Administration) weekly reports, the IEA Oil Market Report, and LME warehouse data. Understand what moves each commodity you care about. Interviewers will probe this deeply — "what is your view on copper prices and why?" requires a real answer, not a rehearsed one. Track a commodity over several months and understand the key supply and demand drivers.',
    },
    {
      step: 4,
      title: 'Apply for Spring Weeks and Summer Internships',
      description:
        'Spring weeks (1-week insight programmes at banks, typically for first-years) and summer internships (10–12 weeks, for penultimate-year students) are the primary entry points at investment banks. Apply as early as applications open — deadlines are often October–November for the following summer. Trading houses have fewer structured programmes but increasingly offer internships — research each firm individually.',
    },
    {
      step: 5,
      title: 'Develop Excel and Data Skills',
      description:
        'Every commodity analyst and trader uses Excel heavily for position tracking, P&L analysis, and market modelling. Learn advanced Excel (pivot tables, VBA basics, INDEX/MATCH). Python is increasingly valued for data analysis of commodity price time series. Familiarity with a professional market data terminal is a significant advantage — many universities offer limited access.',
    },
    {
      step: 6,
      title: 'Network Intelligently',
      description:
        'Attend commodity finance events, energy conferences, and university trading society events. Connect with traders and analysts on LinkedIn — a personalised, thoughtful message referencing their specific work has a much higher reply rate than generic requests. University alumni networks at firms are underused — a fellow alumnus is usually willing to have a 20-minute call. Informational interviews are not about asking for a job; they are about learning and building a relationship.',
    },
    {
      step: 7,
      title: 'Prepare Rigorously for Interviews',
      description:
        'Commodity trading interviews combine: (1) market knowledge questions ("walk me through an oil trade"), (2) numeracy/mental maths tests, (3) case studies (analyse this supply/demand scenario), and (4) competency questions (tell me about a time you managed risk). Practice mental maths. Prepare 3–5 specific commodity trade ideas with a clear rationale, risk factors, and how you would size and monitor the trade. Read the interview prep section of this guide.',
    },
    {
      step: 8,
      title: 'Consider Adjacent Entry Points',
      description:
        'If you cannot get a direct trading role immediately, commodity brokerage, trade finance (banks\' commodity lending teams), operations/logistics at a trading house, or energy risk management at a utility are all credible adjacent routes that build relevant skills and networks. Many senior traders started in one of these roles before transitioning to a trading desk.',
    },
  ],

  interviewQuestions: [
    {
      question: 'Walk me through an oil trade from start to finish.',
      hint: 'They want to know if you understand the physical and financial mechanics simultaneously. A strong answer covers: identifying the trade idea (price dislocation, arbitrage, or directional view), structuring the position (physical cargo or futures?), risk management (what is your stop-loss, what could go wrong?), and execution. Mention the forward curve, the cost of shipping and storage if relevant, and how you would unwind the position.',
    },
    {
      question: 'What moves copper prices?',
      hint: 'This tests whether you understand that commodities are driven by supply AND demand fundamentals — not just sentiment. For copper: demand side (Chinese construction and manufacturing PMI, EV transition, grid investment), supply side (Chilean and Peruvian mine output, strike risk, concentrate treatment charges), macro (USD strength, real interest rates), and inventory (LME warehouse stocks as a real-time signal). A great answer connects all four layers.',
    },
    {
      question: 'What is the difference between contango and backwardation, and what does each tell you about the market?',
      hint: 'This is a classic. Contango = futures higher than spot (market expects prices to rise, or storage is cheap and plentiful). Backwardation = spot higher than futures (tight near-term supply, immediate demand premium). They want to know if you understand the implications: roll yield, the cost of carry for physical players, and what these structures signal about market balance. Bonus points for mentioning a real current example.',
    },
    {
      question: 'Tell me about a trade you have followed or would put on right now. What is your thesis, what could go wrong?',
      hint: 'This is the most important question in most commodity trading interviews. You must have a real, specific, well-researched trade idea ready — not a vague directional view. Structure your answer: the idea and why, the key catalysts, how you would express it (outright long/short, spread, options), your stop-loss, and the key risks to your thesis. Showing you have thought about what could go wrong is as important as the idea itself.',
    },
    {
      question: 'How would you do P&L attribution on a losing week?',
      hint: 'They are testing risk management maturity. A good answer covers: breaking down P&L by position (which specific trade lost money), by market factor (was it price, basis, FX, time decay?), distinguishing between losses due to bad process vs. bad luck, and what you would do differently. The interviewer wants to see that you learn from losses rather than rationalise them.',
    },
    {
      question: 'Oil inventories come out 5 million barrels higher than expected. Walk me through your decision in the next 60 seconds.',
      hint: 'Fast-thinking, real-time question. Key considerations: the market will move quickly — you need to act before it reprices. If you are long crude, do you cut the position or hold? What was your pre-trade stop-loss? Is this inventory build temporary (refinery maintenance) or structural? What does the forward curve do? Where is the physical market trading? They want to see that you have a process, not just a reaction.',
    },
    {
      question: 'The Fed raises interest rates by 50bps unexpectedly. What happens to commodity prices?',
      hint: 'Macro linkages question. Key chain: higher rates → stronger USD → commodities (priced in USD) become more expensive for foreign buyers → demand destruction pressure → prices fall. However: if hiking is due to high inflation (itself partially driven by commodity prices), the causality is more complex. Gold usually falls immediately. Industrial metals (copper, oil) fall on demand outlook. Also mention: higher carry costs for physical inventory holders. Show you understand second-order effects.',
    },
    {
      question: 'How would you manage a position that is down 15% against you?',
      hint: 'Risk management and discipline question. The answer interviewers want to hear: (1) check whether your original thesis is still valid or whether the market is telling you something you did not know, (2) do NOT average into a losing position without fresh fundamental justification, (3) if you had a pre-defined stop-loss, honour it — discipline matters more than being right on this trade, (4) do a structured P&L attribution to understand what drove the loss. Showing emotional discipline is key.',
    },
    {
      question: 'What are the three biggest risks to your commodity of interest in the next 12 months?',
      hint: 'Demonstrates depth of fundamental knowledge. For any commodity you name, you should have specific, current, and well-articulated risk factors — not generic "supply and demand" answers. For oil: Iran sanctions, OPEC+ cohesion, US shale growth trajectory, and China demand recovery. For copper: Chinese property sector weakness, Chilean mine ramp-up, strike risk. Show that you track these markets regularly.',
    },
    {
      question: 'Why do you want to trade commodities specifically, rather than equities or FX?',
      hint: 'They are testing genuine motivation. The best answers are specific and personal — a genuine interest in how physical markets work, the connection to the real world (geopolitics, weather, supply chains), the appeal of fundamental analysis vs. purely quantitative approaches. Avoid generic "I love markets" answers. If you have a specific experience — a project, an internship, even a news story that hooked you — use it. Authenticity matters enormously here.',
    },
  ],

  usefulCertifications: [
    {
      name: 'CFA (Chartered Financial Analyst)',
      description:
        'A globally recognised credential covering investment analysis, portfolio management, and ethics. Three levels, each requiring ~300 hours of study. Level 1 can be started during university.',
      relevance:
        'Most valued at investment banks and asset managers. Less critical at trading houses, but demonstrates rigorous financial knowledge and commitment. Useful if you want to move between trading and research roles.',
    },
    {
      name: 'CAIA (Chartered Alternative Investment Analyst)',
      description:
        'Focused on alternative investments including commodities, hedge funds, private equity, and real assets. Two levels. Less widely known than CFA but directly relevant to commodity fund roles.',
      relevance:
        'Good credential for roles at commodity-focused hedge funds or alternative investment managers. Demonstrates direct interest in the asset class.',
    },
    {
      name: 'CMT (Chartered Market Technician)',
      description:
        'Focuses on technical analysis — chart patterns, indicators, and market timing. Three levels. More widely used in trading than in research.',
      relevance:
        'Useful supplementary credential for traders, particularly in liquid futures markets. Technical analysis is used alongside fundamental analysis in many commodity trading desks.',
    },
    {
      name: 'FRM (Financial Risk Manager)',
      description:
        'Awarded by GARP (Global Association of Risk Professionals). Covers quantitative risk analysis, market risk, credit risk, and operational risk. Two parts.',
      relevance:
        'Valued for risk management roles at banks and trading houses. Directly applicable to VaR modelling, stress testing, and position limit management. Good credential if you aim for a risk or quant trading role.',
    },
  ],

  booksAndResources: [
    {
      title: 'Cargoes: How the Merchants Move the World',
      author: 'A long-form investigative history of the trading houses',
      why: 'The definitive account of how commodity trading houses — Palatine Energy, Hadrian Commodities, Longreach Resources — shaped the modern world. Reads like a thriller but is meticulously reported. Essential reading to understand what commodity trading houses actually do and the scale of what is possible in the industry.',
    },
    {
      title: 'Commodity Trading Manual',
      author: 'Chicago Board of Trade (CME Group)',
      why: 'The textbook covering how commodity futures markets work from the ground up — hedging, basis trading, options, and delivery mechanics. Dense but authoritative. Ideal for building foundational knowledge before interviewing.',
    },
    {
      title: 'The New Market Wizards',
      author: 'Jack D. Schwager',
      why: 'Interviews with some of the world\'s best traders across asset classes. Multiple commodity traders featured. Invaluable for understanding trading psychology, risk discipline, position sizing, and the mindset of professional trading — lessons that are not taught in any textbook.',
    },
    {
      title: 'Hot Commodities',
      author: 'Jim Rogers',
      why: 'A highly readable introduction to commodity markets from a macro investor\'s perspective. Covers why commodities move in long multi-decade cycles and how to think about supply/demand from a big-picture perspective. Good for developing macro commodity intuition.',
    },
    {
      title: 'Energy Risk: Valuing and Managing Energy Derivatives',
      author: 'Dragana Pilipovic',
      why: 'The technical reference for energy derivatives pricing and risk management. Covers forward curves, volatility modelling, and options on energy commodities. More quantitative — ideal for those targeting derivatives-heavy roles at banks or hedge funds.',
    },
    {
      title: 'The Daily Wire Feeds',
      author: 'Live market data and news',
      why: 'No book replaces the habit of reading commodity market news daily. The major wire-service commodities desks and the FT Commodities page are non-negotiable reading. Follow the IEA Monthly Oil Market Report, EIA Weekly Petroleum Status Report, and USDA WASDE report for agricultural markets. Develop the habit early — interviewers will ask what you have been reading.',
    },
  ],
}
