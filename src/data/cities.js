// The ten cities. Each has a tint colour, MD character, buildings, commodity focus.
// The original five (London, Geneva, Singapore, Dubai, Houston) are the default
// career path. The five additions (Chicago, New York, Shanghai, São Paulo, Lagos)
// are reachable via World Map travel, transfer market, and future promotion paths.

export const CITIES = {
  LONDON: {
    id: 'LONDON',
    name: 'London',
    country: 'United Kingdom',
    tint: '#2B4C7E',
    md: { name: 'R. Hartwell', firm: 'Hartwell Commodities', style: 'Old-school City. Speaks in understatement.' },
    focus: ['CRUDE', 'GOLD'],
    skyline: 'london',
    buildings: [
      { id: 'desk',    name: 'Trading Desk',       x: 40, y: 45, role: 'home',    costEnergy: 0  },
      { id: 'canteen', name: 'Staff Canteen',      x: 55, y: 50, role: 'rest',    costEnergy: -10 },
      { id: 'mdOffice',name: "MD's Office",        x: 60, y: 40, role: 'md',      costEnergy: 5  },
      { id: 'research',name: 'Research Floor',     x: 48, y: 35, role: 'research',costEnergy: 8  },
      { id: 'bar',     name: 'The City Bar',       x: 70, y: 55, role: 'network', costEnergy: 12 },
      { id: 'lloyds',  name: 'Lloyds of London',   x: 72, y: 42, role: 'intel',   costEnergy: 10 },
      { id: 'gym',     name: 'Gym',                x: 35, y: 58, role: 'rest',    costEnergy: -8 },
      { id: 'park',    name: 'St. James\'s Park',  x: 28, y: 48, role: 'rest',    costEnergy: -5 }
    ]
  },
  GENEVA: {
    id: 'GENEVA',
    name: 'Geneva',
    country: 'Switzerland',
    tint: '#565A60',
    md: { name: 'M. Voss',    firm: 'Voss Trading SA', style: 'Clinical, precise, reads every memo.' },
    focus: ['CRUDE', 'WHEAT'],
    skyline: 'geneva',
    buildings: [
      { id: 'desk',    name: 'Trading Floor',      x: 45, y: 50, role: 'home',    costEnergy: 0 },
      { id: 'mdOffice',name: "Voss's Office",       x: 60, y: 42, role: 'md',      costEnergy: 6 },
      { id: 'research',name: 'Analytics Lab',      x: 50, y: 38, role: 'research',costEnergy: 9 },
      { id: 'lake',    name: 'Lake Promenade',     x: 30, y: 55, role: 'rest',    costEnergy: -7 },
      { id: 'cafe',    name: 'Quai Gustave Café',  x: 36, y: 48, role: 'network', costEnergy: 8 },
      { id: 'un',      name: 'UN Geneva',          x: 68, y: 36, role: 'intel',   costEnergy: 10 },
      { id: 'ship',    name: 'Shipping Brokers',   x: 72, y: 52, role: 'intel',   costEnergy: 10 },
      { id: 'apt',     name: 'Apartment',          x: 55, y: 62, role: 'rest',    costEnergy: -12 }
    ]
  },
  SINGAPORE: {
    id: 'SINGAPORE',
    name: 'Singapore',
    country: 'Singapore',
    tint: '#744210',
    md: { name: 'L. Tan',     firm: 'Tan Energy Markets', style: 'Relentless, always on the phone to Asia.' },
    focus: ['NATGAS', 'COPPER'],
    skyline: 'singapore',
    buildings: [
      { id: 'desk',    name: 'Trading Floor',      x: 50, y: 50, role: 'home',    costEnergy: 0 },
      { id: 'mdOffice',name: "Tan's Corner",        x: 64, y: 44, role: 'md',      costEnergy: 6 },
      { id: 'research',name: 'Asia Desk',          x: 55, y: 38, role: 'research',costEnergy: 9 },
      { id: 'port',    name: 'Keppel Port',        x: 72, y: 58, role: 'intel',   costEnergy: 12 },
      { id: 'mbay',    name: 'Marina Bay',         x: 40, y: 55, role: 'network', costEnergy: 10 },
      { id: 'hawker',  name: 'Hawker Centre',      x: 32, y: 48, role: 'rest',    costEnergy: -8 },
      { id: 'gym',     name: 'Gym',                x: 45, y: 60, role: 'rest',    costEnergy: -6 },
      { id: 'apt',     name: 'Apartment',          x: 55, y: 64, role: 'rest',    costEnergy: -12 }
    ]
  },
  DUBAI: {
    id: 'DUBAI',
    name: 'Dubai',
    country: 'UAE',
    tint: '#7B341E',
    md: { name: 'K. Rashid',  firm: 'Rashid Bullion & Crude', style: 'Warm, generous, remembers everything.' },
    focus: ['GOLD', 'CRUDE'],
    skyline: 'dubai',
    buildings: [
      { id: 'desk',    name: 'Trading Floor',      x: 50, y: 50, role: 'home',    costEnergy: 0 },
      { id: 'mdOffice',name: "Rashid's Office",     x: 62, y: 40, role: 'md',      costEnergy: 6 },
      { id: 'souk',    name: 'Gold Souk',          x: 28, y: 44, role: 'intel',   costEnergy: 10 },
      { id: 'dmcc',    name: 'DMCC Tower',         x: 70, y: 50, role: 'network', costEnergy: 9 },
      { id: 'research',name: 'Research Suite',     x: 45, y: 35, role: 'research',costEnergy: 9 },
      { id: 'desert',  name: 'Desert Drive',       x: 36, y: 62, role: 'rest',    costEnergy: -7 },
      { id: 'marina',  name: 'Dubai Marina',       x: 56, y: 62, role: 'rest',    costEnergy: -9 },
      { id: 'apt',     name: 'Apartment',          x: 50, y: 68, role: 'rest',    costEnergy: -12 }
    ]
  },
  HOUSTON: {
    id: 'HOUSTON',
    name: 'Houston',
    country: 'USA',
    tint: '#652B19',
    md: { name: 'J. Reyes',   firm: 'Reyes Energy Partners', style: 'Blunt, hungry, runs the floor like a kitchen.' },
    focus: ['CRUDE', 'NATGAS'],
    skyline: 'houston',
    buildings: [
      { id: 'desk',    name: 'Trading Pit',        x: 50, y: 50, role: 'home',    costEnergy: 0 },
      { id: 'mdOffice',name: "Reyes's Office",      x: 60, y: 40, role: 'md',      costEnergy: 6 },
      { id: 'research',name: 'EIA Watch Desk',     x: 48, y: 36, role: 'research',costEnergy: 9 },
      { id: 'refinery',name: 'Gulf Refinery Tour', x: 72, y: 52, role: 'intel',   costEnergy: 14 },
      { id: 'ranch',   name: 'Weekend Ranch',      x: 30, y: 58, role: 'rest',    costEnergy: -10 },
      { id: 'bbq',     name: 'BBQ Joint',          x: 36, y: 48, role: 'network', costEnergy: 8 },
      { id: 'gym',     name: 'Gym',                x: 42, y: 60, role: 'rest',    costEnergy: -6 },
      { id: 'apt',     name: 'Apartment',          x: 55, y: 64, role: 'rest',    costEnergy: -12 }
    ]
  },

  CHICAGO: {
    id: 'CHICAGO',
    name: 'Chicago',
    country: 'USA',
    tint: '#7B5E3A',
    md: { name: 'M-B. Halloran', firm: 'Halloran Grain & Livestock', style: 'Old CBOT family. Five generations on the floor. Wears boots to the office.' },
    focus: ['CORN', 'WHEAT_KS'],
    skyline: 'chicago',
    buildings: [
      { id: 'desk',     name: 'Trading Pit',         x: 50, y: 50, role: 'home',     costEnergy: 0 },
      { id: 'mdOffice', name: "Halloran's Office",    x: 60, y: 42, role: 'md',       costEnergy: 6 },
      { id: 'research', name: 'USDA WASDE Desk',     x: 48, y: 36, role: 'research', costEnergy: 9 },
      { id: 'cbot',     name: 'Board of Trade Floor',x: 72, y: 50, role: 'intel',    costEnergy: 12 },
      { id: 'tap',      name: 'Loop Tap Room',       x: 36, y: 48, role: 'network',  costEnergy: 8 },
      { id: 'fmkt',     name: 'Farmers Market',      x: 28, y: 56, role: 'intel',    costEnergy: 10 },
      { id: 'park',     name: 'Lakefront Run',       x: 30, y: 60, role: 'rest',     costEnergy: -8 },
      { id: 'apt',      name: 'Brownstone',          x: 55, y: 64, role: 'rest',     costEnergy: -12 }
    ]
  },

  NEW_YORK: {
    id: 'NEW_YORK',
    name: 'New York',
    country: 'USA',
    tint: '#2A3F5C',
    md: { name: 'B. Schreiber', firm: 'Schreiber Global Macro', style: "Goldman alum. Brutal hours. Forgives no excuses. Pays the best comp in the world." },
    focus: ['GOLD', 'SILVER'],
    skyline: 'new_york',
    buildings: [
      { id: 'desk',     name: 'Trading Floor',       x: 50, y: 50, role: 'home',     costEnergy: 0 },
      { id: 'mdOffice', name: "Schreiber's Office",   x: 62, y: 40, role: 'md',       costEnergy: 6 },
      { id: 'research', name: 'Macro Research',      x: 48, y: 36, role: 'research', costEnergy: 9 },
      { id: 'fed',      name: 'NY Fed Plaza',        x: 72, y: 52, role: 'intel',    costEnergy: 10 },
      { id: 'nyse',     name: 'NYSE Floor',          x: 70, y: 44, role: 'intel',    costEnergy: 10 },
      { id: 'midtown',  name: 'Midtown Bar',         x: 36, y: 48, role: 'network',  costEnergy: 12 },
      { id: 'park',     name: 'Central Park Loop',   x: 28, y: 58, role: 'rest',     costEnergy: -7 },
      { id: 'apt',      name: 'Tribeca Loft',        x: 55, y: 64, role: 'rest',     costEnergy: -12 }
    ]
  },

  SHANGHAI: {
    id: 'SHANGHAI',
    name: 'Shanghai',
    country: 'China',
    tint: '#8C2D2D',
    md: { name: 'Z. Wei', firm: 'Wei Capital', style: 'Party-adjacent. Cautious. Never says no outright. Says yes only when the deal is done.' },
    focus: ['IRON_ORE', 'COPPER'],
    skyline: 'shanghai',
    buildings: [
      { id: 'desk',     name: 'Trading Floor',       x: 50, y: 50, role: 'home',     costEnergy: 0 },
      { id: 'mdOffice', name: "Wei's Suite",          x: 62, y: 40, role: 'md',       costEnergy: 6 },
      { id: 'research', name: 'Asia Metals Desk',    x: 48, y: 36, role: 'research', costEnergy: 9 },
      { id: 'sgx',      name: 'SHFE Visit',          x: 72, y: 50, role: 'intel',    costEnergy: 12 },
      { id: 'bund',     name: 'The Bund',            x: 36, y: 48, role: 'network',  costEnergy: 10 },
      { id: 'teahouse', name: 'Yuyuan Tea House',    x: 28, y: 54, role: 'network',  costEnergy: 9 },
      { id: 'gym',      name: 'Gym',                 x: 42, y: 60, role: 'rest',     costEnergy: -6 },
      { id: 'apt',      name: 'Pudong Apartment',    x: 55, y: 64, role: 'rest',     costEnergy: -12 }
    ]
  },

  SAO_PAULO: {
    id: 'SAO_PAULO',
    name: 'São Paulo',
    country: 'Brazil',
    tint: '#5C7A2E',
    md: { name: 'B. Costa', firm: 'Costa Soft Commodities', style: 'Loud. Generous. Talks his book aggressively. Always right about half the time.' },
    focus: ['COFFEE', 'SOYBEAN'],
    skyline: 'sao_paulo',
    buildings: [
      { id: 'desk',     name: 'Trading Floor',        x: 50, y: 50, role: 'home',     costEnergy: 0 },
      { id: 'mdOffice', name: "Costa's Office",        x: 62, y: 42, role: 'md',       costEnergy: 6 },
      { id: 'research', name: 'Softs Research Desk',  x: 48, y: 36, role: 'research', costEnergy: 9 },
      { id: 'santos',   name: 'Santos Port Visit',    x: 72, y: 52, role: 'intel',    costEnergy: 14 },
      { id: 'cafe',     name: 'Pinheiros Café',       x: 36, y: 48, role: 'network',  costEnergy: 8 },
      { id: 'fazenda',  name: 'Coffee Fazenda Tour',  x: 28, y: 56, role: 'intel',    costEnergy: 14 },
      { id: 'beach',    name: 'Weekend on the Coast', x: 30, y: 62, role: 'rest',     costEnergy: -10 },
      { id: 'apt',      name: 'Vila Madalena Flat',   x: 55, y: 64, role: 'rest',     costEnergy: -12 }
    ]
  },

  LAGOS: {
    id: 'LAGOS',
    name: 'Lagos',
    country: 'Nigeria',
    tint: '#558B3E',
    md: { name: 'C. Adebayo', firm: 'Adebayo Trading Group', style: 'Trained at Glencore. Returned home with capital. Now the most powerful trader in West Africa.' },
    focus: ['CRUDE', 'BRENT'],
    skyline: 'lagos',
    buildings: [
      { id: 'desk',     name: 'Trading Floor',        x: 50, y: 50, role: 'home',     costEnergy: 0 },
      { id: 'mdOffice', name: "Adebayo's Office",      x: 62, y: 40, role: 'md',       costEnergy: 6 },
      { id: 'research', name: 'Niger Delta Desk',     x: 48, y: 36, role: 'research', costEnergy: 9 },
      { id: 'port',     name: 'Apapa Port Visit',     x: 72, y: 52, role: 'intel',    costEnergy: 14 },
      { id: 'market',   name: 'Balogun Market',       x: 28, y: 50, role: 'intel',    costEnergy: 12 },
      { id: 'club',     name: 'Victoria Island Club', x: 36, y: 56, role: 'network',  costEnergy: 12 },
      { id: 'gym',      name: 'Gym',                  x: 42, y: 60, role: 'rest',     costEnergy: -6 },
      { id: 'apt',      name: 'Ikoyi Apartment',      x: 55, y: 64, role: 'rest',     costEnergy: -12 }
    ]
  }
}

export const CITY_ORDER = ['LONDON', 'GENEVA', 'SINGAPORE', 'DUBAI', 'HOUSTON', 'CHICAGO', 'NEW_YORK', 'SHANGHAI', 'SAO_PAULO', 'LAGOS']

export const UNIVERSITIES = [
  'University of Exeter',
  'University of Cambridge',
  'University of Oxford',
  'Imperial College London',
  'London School of Economics',
  'University College London',
  "King's College London",
  'University of Warwick',
  'University of Edinburgh',
  'University of Manchester',
  'University of Bristol',
  'University of Nottingham',
  'Durham University',
  'University of St Andrews'
]
