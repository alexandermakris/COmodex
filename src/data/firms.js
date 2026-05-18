// Firm roster. Each firm has prestige tier, salary multiplier, capital allocation,
// culture, city offices, entry requirements, and a personality.
//
// Prestige tiers: 1 = entry-level, 2 = mid-tier, 3 = elite.
// The player starts at their city's default tier-1 firm and can apply to move.

export const FIRMS = {
  // London
  hartwell: {
    id: 'hartwell', name: 'Hartwell Commodities', shortName: 'Hartwell',
    prestige: 2, city: 'LONDON', focus: ['CRUDE', 'GOLD'],
    culture: 'Old-school City institution. Conservative risk culture, values loyalty.',
    salaryMult: 1.0, bookMult: 1.0, difficulty: 'medium',
    md: 'R. Hartwell', entryMinRank: 'analyst',
    description: 'A name that means something in the Square Mile. Hartwell has traded crude since before the North Sea peaked.'
  },
  sterling: {
    id: 'sterling', name: 'Sterling Trading Group', shortName: 'Sterling',
    prestige: 1, city: 'LONDON', focus: ['WHEAT', 'COPPER'],
    culture: 'Scrappy mid-tier shop. Lower pay, looser rules, faster learning.',
    salaryMult: 0.75, bookMult: 0.6, difficulty: 'easy',
    md: 'D. Okafor', entryMinRank: 'intern',
    description: 'Where half the industry started. Sterling does not pay well, but it teaches you everything.'
  },
  mercurix: {
    id: 'mercurix', name: 'Mercurix SA', shortName: 'Mercurix',
    prestige: 3, city: 'LONDON', focus: ['CRUDE', 'NATGAS', 'COPPER'],
    culture: 'Elite. Ruthless performance culture. Enormous books, enormous pressure.',
    salaryMult: 1.6, bookMult: 2.5, difficulty: 'hard',
    md: 'A. Mercier', entryMinRank: 'trader',
    description: 'The firm everyone wants on their CV. Mercurix runs more crude than most countries consume.'
  },

  // Geneva — entry tier (prestige 1)
  alphaGrain: {
    id: 'alphaGrain', name: 'Alpha Grain SA', shortName: 'Alpha Grain',
    prestige: 1, city: 'GENEVA', focus: ['WHEAT', 'CRUDE'],
    culture: 'Lean Geneva boutique. Grain-focused, low-ego, teaches the physical market from day one.',
    salaryMult: 0.8, bookMult: 0.7, difficulty: 'easy',
    md: 'F. Dubois', entryMinRank: 'intern',
    description: 'A small grain-focused house off the Rue du Rhône. Not glamorous, but you will learn every side of the physical market before you touch paper.'
  },

  // Geneva
  voss: {
    id: 'voss', name: 'Voss Trading SA', shortName: 'Voss',
    prestige: 2, city: 'GENEVA', focus: ['CRUDE', 'WHEAT'],
    culture: 'Clinical, precise, documentation-heavy. Swiss efficiency.',
    salaryMult: 1.1, bookMult: 1.2, difficulty: 'medium',
    md: 'M. Voss', entryMinRank: 'analyst',
    description: 'Geneva\'s quiet powerhouse. Voss trades grain and crude with Swiss precision.'
  },
  trafiyoura: {
    id: 'trafiyoura', name: 'Trafiyoura Group', shortName: 'Trafiyoura',
    prestige: 3, city: 'GENEVA', focus: ['CRUDE', 'COPPER', 'WHEAT'],
    culture: 'Global scale. Physical trading giants. Intimidating, prestigious.',
    salaryMult: 1.5, bookMult: 3.0, difficulty: 'hard',
    md: 'J-P. Laurent', entryMinRank: 'senior',
    description: 'One of the big five. Trafiyoura moves more physical commodity tonnage than most traders will see in a lifetime.'
  },

  // Singapore
  tan: {
    id: 'tan', name: 'Tan Energy Markets', shortName: 'Tan Energy',
    prestige: 2, city: 'SINGAPORE', focus: ['NATGAS', 'COPPER'],
    culture: 'Relentless Asian-session intensity. Always on the phone.',
    salaryMult: 1.0, bookMult: 1.1, difficulty: 'medium',
    md: 'L. Tan', entryMinRank: 'analyst',
    description: 'Singapore\'s homegrown energy desk. Tan has the deepest LNG book east of Suez.'
  },
  eastStrait: {
    id: 'eastStrait', name: 'East Strait Trading', shortName: 'East Strait',
    prestige: 1, city: 'SINGAPORE', focus: ['NATGAS', 'WHEAT'],
    culture: 'Lean operation. High autonomy, low bureaucracy.',
    salaryMult: 0.8, bookMult: 0.7, difficulty: 'easy',
    md: 'P. Lim', entryMinRank: 'intern',
    description: 'A small shop with big ambition. East Strait gives juniors real responsibility early.'
  },

  // Dubai — entry tier (prestige 1)
  emiratesRaw: {
    id: 'emiratesRaw', name: 'Emirates Raw Materials', shortName: 'Emirates Raw',
    prestige: 1, city: 'DUBAI', focus: ['CRUDE', 'GOLD'],
    culture: 'Fast, informal, relationship-first. Great first desk for learning Gulf market dynamics.',
    salaryMult: 0.85, bookMult: 0.75, difficulty: 'easy',
    md: 'S. Al-Mansoori', entryMinRank: 'intern',
    description: 'Based in DIFC. Emirates Raw is where Gulf careers begin — crude-heavy with a strong gold sidebook and an open-door culture.'
  },

  // Dubai
  rashid: {
    id: 'rashid', name: 'Rashid Bullion & Crude', shortName: 'Rashid B&C',
    prestige: 2, city: 'DUBAI', focus: ['GOLD', 'CRUDE'],
    culture: 'Warm, relationship-driven. Trust matters more than spreadsheets.',
    salaryMult: 1.05, bookMult: 1.3, difficulty: 'medium',
    md: 'K. Rashid', entryMinRank: 'analyst',
    description: 'The gold desk that half of DMCC respects and the other half envies.'
  },
  gulfMeridian: {
    id: 'gulfMeridian', name: 'Gulf Meridian Capital', shortName: 'Gulf Meridian',
    prestige: 3, city: 'DUBAI', focus: ['CRUDE', 'GOLD', 'NATGAS'],
    culture: 'Sovereign-adjacent. Enormous capital, conservative deployment.',
    salaryMult: 1.8, bookMult: 4.0, difficulty: 'hard',
    md: 'H. Al-Fayed', entryMinRank: 'senior',
    description: 'Backed by sovereign wealth. Gulf Meridian writes cheques that move markets.'
  },

  // Houston — entry tier (prestige 1)
  ranchland: {
    id: 'ranchland', name: 'Ranchland Trading Co.', shortName: 'Ranchland',
    prestige: 1, city: 'HOUSTON', focus: ['CRUDE', 'NATGAS'],
    culture: 'Flat hierarchy, Texas-sized work ethic. Gets you on the floor and into real crude markets fast.',
    salaryMult: 0.75, bookMult: 0.65, difficulty: 'easy',
    md: 'B. McCready', entryMinRank: 'intern',
    description: 'A no-frills Houston shop run by a former Reyes EP trader. If you want to understand crude markets from the ground up, Ranchland is where you start.'
  },

  // Houston
  reyes: {
    id: 'reyes', name: 'Reyes Energy Partners', shortName: 'Reyes EP',
    prestige: 2, city: 'HOUSTON', focus: ['CRUDE', 'NATGAS'],
    culture: 'Blunt, hungry, runs the floor like a kitchen. Results only.',
    salaryMult: 1.0, bookMult: 1.0, difficulty: 'medium',
    md: 'J. Reyes', entryMinRank: 'analyst',
    description: 'Houston crude from the inside. Reyes trades the Gulf like the Gulf trades itself.'
  },
  vitora: {
    id: 'vitora', name: 'Vitora Inc.', shortName: 'Vitora',
    prestige: 3, city: 'HOUSTON', focus: ['CRUDE', 'NATGAS'],
    culture: 'Global energy major. Deep bench, deep pockets, deep expectations.',
    salaryMult: 1.7, bookMult: 3.5, difficulty: 'hard',
    md: 'S. Chen', entryMinRank: 'trader',
    description: 'The energy major that doesn\'t need an introduction. Vitora runs barrels around the world.'
  },

  // Chicago
  prairie: {
    id: 'prairie', name: 'Prairie Grain Co.', shortName: 'Prairie',
    prestige: 1, city: 'CHICAGO', focus: ['CORN', 'WHEAT_KS'],
    culture: 'Midwest practical. Long lunches, longer memories. Teaches agri from the ground up.',
    salaryMult: 0.85, bookMult: 0.7, difficulty: 'easy',
    md: 'D. Schroeder', entryMinRank: 'intern',
    description: 'A small grain house on LaSalle Street. Prairie does not pay the best, but they will know your name.'
  },
  halloran: {
    id: 'halloran', name: 'Halloran Grain & Livestock', shortName: 'Halloran',
    prestige: 2, city: 'CHICAGO', focus: ['CORN', 'SOYBEAN', 'WHEAT_KS'],
    culture: 'Five-generation CBOT family. Old-school floor culture in an electronic age.',
    salaryMult: 1.05, bookMult: 1.1, difficulty: 'medium',
    md: 'M-B. Halloran', entryMinRank: 'analyst',
    description: 'A CBOT name since 1937. Halloran traded grain when the trains still mattered.'
  },

  // New York
  bedrock: {
    id: 'bedrock', name: 'Bedrock Capital', shortName: 'Bedrock',
    prestige: 1, city: 'NEW_YORK', focus: ['GOLD', 'SILVER'],
    culture: 'Mid-tier macro shop. Crisp culture, decent pay, fast learning.',
    salaryMult: 0.9, bookMult: 0.8, difficulty: 'easy',
    md: 'C. Becker', entryMinRank: 'intern',
    description: 'A mid-Manhattan macro shop. Bedrock will hire you out of college if you have the chops.'
  },
  schreiber: {
    id: 'schreiber', name: 'Schreiber Global Macro', shortName: 'Schreiber',
    prestige: 3, city: 'NEW_YORK', focus: ['GOLD', 'SILVER', 'CRUDE'],
    culture: 'Goldman alum founder. Brutal hours. Forgives no excuses. Best comp in the world.',
    salaryMult: 1.8, bookMult: 4.0, difficulty: 'hard',
    md: 'B. Schreiber', entryMinRank: 'senior',
    description: 'The macro fund every recruiter mentions and few people actually survive. Three years there and you can write your ticket.'
  },

  // Shanghai
  jadeRiver: {
    id: 'jadeRiver', name: 'Jade River Trading', shortName: 'Jade River',
    prestige: 1, city: 'SHANGHAI', focus: ['IRON_ORE', 'COPPER'],
    culture: 'New, hungry, mainland-focused. Asks long hours and gives long careers.',
    salaryMult: 0.85, bookMult: 0.8, difficulty: 'easy',
    md: 'Q. Chen', entryMinRank: 'intern',
    description: 'A Pudong-based metals desk founded in 2017. Jade River grew fast on iron and copper.'
  },
  wei: {
    id: 'wei', name: 'Wei Capital', shortName: 'Wei',
    prestige: 2, city: 'SHANGHAI', focus: ['IRON_ORE', 'COPPER', 'COAL'],
    culture: 'Party-adjacent. Cautious. Documents every conversation. Promotes for patience.',
    salaryMult: 1.1, bookMult: 1.2, difficulty: 'medium',
    md: 'Z. Wei', entryMinRank: 'analyst',
    description: 'A Shanghai institution. Wei Capital trades half the iron ore in the Yangtze delta.'
  },

  // São Paulo
  pampas: {
    id: 'pampas', name: 'Pampas Soft Commodities', shortName: 'Pampas',
    prestige: 1, city: 'SAO_PAULO', focus: ['COFFEE', 'SUGAR'],
    culture: 'Brazilian boutique. Warm, fast-moving, weather-obsessed.',
    salaryMult: 0.85, bookMult: 0.7, difficulty: 'easy',
    md: 'I. Lima', entryMinRank: 'intern',
    description: 'A boutique softs house in Pinheiros. Pampas trades coffee, sugar, and the weather forecast.'
  },
  costa: {
    id: 'costa', name: 'Costa Soft Commodities', shortName: 'Costa',
    prestige: 2, city: 'SAO_PAULO', focus: ['COFFEE', 'SOYBEAN', 'SUGAR'],
    culture: 'Loud, generous, talks its book. Mostly right.',
    salaryMult: 1.05, bookMult: 1.1, difficulty: 'medium',
    md: 'B. Costa', entryMinRank: 'analyst',
    description: 'One of the larger softs houses in Brazil. Costa\'s name moves the Santos basis.'
  },

  // Lagos
  delta: {
    id: 'delta', name: 'Delta Crude Brokers', shortName: 'Delta',
    prestige: 1, city: 'LAGOS', focus: ['CRUDE', 'BRENT'],
    culture: 'Scrappy, fast, learns by doing. The desk to start at in West Africa.',
    salaryMult: 0.85, bookMult: 0.7, difficulty: 'easy',
    md: 'I. Okafor', entryMinRank: 'intern',
    description: 'A Niger Delta crude desk. Delta will throw you at real flows in your first month.'
  },
  adebayo: {
    id: 'adebayo', name: 'Adebayo Trading Group', shortName: 'Adebayo',
    prestige: 2, city: 'LAGOS', focus: ['CRUDE', 'BRENT', 'GOLD'],
    culture: 'Founder-led. Disciplined. Connected. The most powerful trading floor in West Africa.',
    salaryMult: 1.15, bookMult: 1.3, difficulty: 'medium',
    md: 'C. Adebayo', entryMinRank: 'analyst',
    description: 'Adebayo trained at Glencore, then came home. His firm now moves the African crude market.'
  }
}

export const FIRM_LIST = Object.values(FIRMS)

// Firms available in each city
export function firmsInCity(cityId) {
  return FIRM_LIST.filter(f => f.city === cityId)
}

// Default (entry) firm for a city — the tier-1 or tier-2 firm that accepts interns/graduates
export function defaultFirmForCity(cityId) {
  const city = firmsInCity(cityId)
  return city.find(f => f.prestige === 1) || city.find(f => f.prestige === 2) || city[0]
}

// Can the player apply to this firm given their current rank?
export function canApplyToFirm(firm, rankId) {
  const RANK_ORDER = ['intern', 'graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner']
  const playerIdx = RANK_ORDER.indexOf(rankId)
  const minIdx = RANK_ORDER.indexOf(firm.entryMinRank)
  return playerIdx >= minIdx
}
