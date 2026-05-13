// The five cities. Each has a tint colour, MD character, buildings, commodity focus.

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
    tint: '#4A5568',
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
  }
}

export const CITY_ORDER = ['LONDON', 'GENEVA', 'SINGAPORE', 'DUBAI', 'HOUSTON']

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
