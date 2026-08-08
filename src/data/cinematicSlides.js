// cinematicSlides.js
// Content for Career Feature 2 (DayOneCinematic) — the 4-5 slide
// prologue that fires on day 1 of every Career save.
//
// Each slide is one moment in the cold open. Per the design bible:
//   Slide 1: year + era + defining headline
//   Slide 2: city + place flavor
//   Slide 3: firm + MD quote
//   Slide 4: player seat + desk expectation
//   Slide 5 (optional, era-themed runs only): foundational era event
//
// No photography — slides are typographic + colour-block design tokens,
// gold serif over warm-dark. Looks premium without needing assets.

// ─── Per-era opening copy ──────────────────────────────────────────────────

export const ERA_OPENING = {
  peak_oil: {
    yearLabel: 'July 2008',
    headline: 'Oil at $147. Everyone you know is rich and you have just been hired.',
    accent: '#E07A3B',
    glyph: '🛢',
    sub: 'The Peak Oil bull market is at its loudest moment.',
  },
  green_transition: {
    yearLabel: 'Spring 2034',
    headline: 'Brussels just banned the engine. Copper is the new oil. You are at the door.',
    accent: '#3FB37A',
    glyph: '⚡',
    sub: 'Fossil fuels in retreat. Lithium up, grids straining.',
  },
  inflation_shock: {
    yearLabel: 'Autumn 2022',
    headline: 'CPI prints 9.1%. The Fed is panicking. The desk is celebrating.',
    accent: '#D4AF37',
    glyph: '🪙',
    sub: 'Real rates negative. Gold rips. Agri rolls.',
  },
  sanctions_world: {
    yearLabel: 'A Tuesday in 2024',
    headline: 'Treasury added three trading houses to the SDN list before breakfast.',
    accent: '#B85042',
    glyph: '🚫',
    sub: 'Compliance officers outnumber traders. Payment rails seize without warning.',
  },
  soft_commodities: {
    yearLabel: 'Q2 2023',
    headline: 'NOAA upgraded El Niño to strong. Coffee gapped 8% on the open.',
    accent: '#7CB342',
    glyph: '🌾',
    sub: 'Weather is the boss. WASDE rules. Chocolatiers cry.',
  },
  replay_2008: {
    yearLabel: 'September 2008',
    headline: 'A tier-1 bank missed funding overnight. The interbank market is freezing.',
    accent: '#565A60',
    glyph: '⚠',
    sub: 'Counter-party panic. Copper crashes. Gold haven flows.',
  },
}

// ─── Per-city opening copy ─────────────────────────────────────────────────

export const CITY_OPENING = {
  LONDON: {
    line: 'London. The City. The Asian session has closed; Europe is opening. You are expected at the desk at 7:30.',
    sub: 'Lloyds across the road. The Bank a five-minute walk. Bonus pool decided in March.',
    accent: '#2B4C7E',
    glyph: '🇬🇧',
  },
  GENEVA: {
    line: 'Geneva. Lake on the right, the Rhône on the left. The world\'s commodity flows route through this lake.',
    sub: 'Discretion is the house style. Every memo is read.',
    accent: '#565A60',
    glyph: '🏔',
  },
  SINGAPORE: {
    line: 'Singapore. Marina Bay. The Asian session opens at 9; you are expected at the desk at 8.',
    sub: 'The window of overlap with Europe is short. The relentless do well here.',
    accent: '#744210',
    glyph: '🌃',
  },
  DUBAI: {
    line: 'Dubai. DIFC. The Gulf desks set the tone for the day; you are part of that tone now.',
    sub: 'Tax-free pay. Heat is a feature. OPEC headlines hit at unsocial hours.',
    accent: '#9C4221',
    glyph: '🌅',
  },
  HOUSTON: {
    line: 'Houston. Energy capital of the world. Refinery cracks, pipeline politics, hurricane season.',
    sub: 'Lunch at a steakhouse. Bonus paid in March. WTI basis is the local language.',
    accent: '#2C5282',
    glyph: '🤠',
  },
  CHICAGO: {
    line: 'Chicago. The pit\'s ghost still hangs over the Loop. Grains, livestock, and the weather.',
    sub: 'CME wakes the world up at 8:30am Central. You will be there at 7.',
    accent: '#553C9A',
    glyph: '🌽',
  },
  NEW_YORK: {
    line: 'New York. Lower Manhattan. NYMEX, ICE US, and a thousand hedge funds breathing down your neck.',
    sub: 'Coffee from the cart. Bonus from the Bahamas account. Pace from the train.',
    accent: '#2A4365',
    glyph: '🗽',
  },
  SHANGHAI: {
    line: 'Shanghai. SHFE opens at 9. The state is the biggest counter-party at every desk on the floor.',
    sub: 'Speak softly. Read what is not in the memo. Lunch is at noon, exactly.',
    accent: '#742A2A',
    glyph: '🐉',
  },
  SAO_PAULO: {
    line: 'São Paulo. The B3 opens at 10. Soy, sugar, iron — the country trades what it grows and digs.',
    sub: 'BRL volatility is the texture of every position. Coffee on the rooftop.',
    accent: '#22543D',
    glyph: '🌳',
  },
  LAGOS: {
    line: 'Lagos. Victoria Island. West Africa\'s energy capital. The Bonny Light premium is the local pulse.',
    sub: 'Power cuts on the floor are routine. Generators kick in within a beat.',
    accent: '#7B341E',
    glyph: '🌍',
  },
}

// ─── Defaults / fallbacks ─────────────────────────────────────────────────

export const DEFAULT_ERA = {
  yearLabel: 'The present',
  headline: 'A day like any other. Until it isn\'t.',
  accent: '#EEB765',
  glyph: '◆',
  sub: 'Markets open in three minutes.',
}

export const DEFAULT_CITY = {
  line: 'A trading floor in a city that matters.',
  sub: 'You will know your way around inside a week.',
  accent: '#EEB765',
  glyph: '◆',
}

// ─── MD quotes — per-MD signature line ────────────────────────────────────
// Indexed by city's md.name (matches src/data/cities.js).

export const MD_OPENING = {
  'R. Hartwell':   'Don\'t make money on day one. Just don\'t lose any.',
  'M. Voss':       'Read the room before you read the chart.',
  'L. Tan':        'You will sleep when the Asian session sleeps. So: never.',
  'K. Al-Mansouri':'OPEC speaks; you listen. Then you trade.',
  'D. Calloway':   'In Houston we work the basis. Learn it in week one or leave in week two.',
  'J. Reilly':     'You will be wrong fifty-one percent of the time. Aim to be very wrong less often.',
  'S. Goldfarb':   'Liquidity is a courtesy. Don\'t take it for granted.',
  'C. Wang':       'The state is the largest player. Position accordingly.',
  'P. Mendes':     'Watch the FX. The dollar is the trade beneath every trade.',
  'O. Adebayo':    'Bonny Light is your morning prayer. Get it right.',
}

export const DEFAULT_MD_QUOTE = 'Welcome to the desk. Let\'s see what you can do.'

// ─── Seat-line: closing slide ─────────────────────────────────────────────

export function seatLine(state) {
  const cash = (state.cash || 50000).toLocaleString('en-US')
  return `You have $${cash}. The desk's annual target is $5m. You are one of seven analysts. Show us what we hired.`
}

// ─── Slide assembly ───────────────────────────────────────────────────────
// Pull the four (or five) slides for the current run.

export function buildSlides(state, city, era) {
  const eraOpen = (era && ERA_OPENING[era.id]) || DEFAULT_ERA
  const cityOpen = (city && CITY_OPENING[city.id]) || DEFAULT_CITY
  const mdName = city?.md?.name || ''
  const mdQuote = MD_OPENING[mdName] || DEFAULT_MD_QUOTE
  const mdFirm = city?.md?.firm || 'the firm'

  const slides = [
    {
      key: 'era',
      eyebrow: eraOpen.yearLabel,
      headline: eraOpen.headline,
      sub: eraOpen.sub,
      accent: eraOpen.accent,
      glyph: eraOpen.glyph,
    },
    {
      key: 'city',
      eyebrow: city?.name || 'Your city',
      headline: cityOpen.line,
      sub: cityOpen.sub,
      accent: cityOpen.accent,
      glyph: cityOpen.glyph,
    },
    {
      key: 'md',
      eyebrow: mdName ? `${mdName} — MD, ${mdFirm}` : 'The MD',
      headline: `“${mdQuote}”`,
      sub: city?.md?.style || 'You will learn their tells inside a month.',
      accent: '#EEB765',
      glyph: '◆',
    },
    {
      key: 'seat',
      eyebrow: 'Your seat',
      headline: seatLine(state),
      sub: 'Day one of a long story. Take it slow.',
      accent: '#EEB765',
      glyph: '▸',
    },
  ]

  // Era-themed runs get a fifth slide: the era's foundational news event.
  if (era?.headline && era.id !== 'peak_oil' && era.id !== 'inflation_shock') {
    slides.push({
      key: 'era-event',
      eyebrow: 'On the wire this morning',
      headline: era.headline,
      sub: 'This is the world you have walked into. Welcome.',
      accent: eraOpen.accent,
      glyph: '⏵',
    })
  }

  return slides
}
