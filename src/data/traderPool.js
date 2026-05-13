// Trader name + spec pool for procedural firm hiring.
// All names fictional. Used by firmEngine to spawn unique traders.

export const FIRST_NAMES = [
  'James','Sarah','Marcus','Emily','Tom','Priya','David','Naomi','Hassan','Sofia',
  'Ben','Yuki','Kwame','Olivia','Raj','Anna','Felix','Chen','Zara','Theo',
  'Mira','Aiden','Tara','Lucas','Aisha','Will','Lena','Sam','Naz','Ravi',
  'Elena','Jack','Mia','Carlos','Lilian','Hugo','Indira','Max','Camille','Otto',
  'Iris','Devon','Anya','Noah','Maya','Hassan','Nina','Cole','Joon','Etienne',
]

export const LAST_NAMES = [
  'Whitlow','Chen','Webb','Klein','Park','Khouri','Mendez','Oduya','Nakamura','Patel',
  'Singh','Reyes','Carlsen','Holmberg','Arnold','Tanaka','Marston','Caldwell','Vance','Wexler',
  'Holbrook','Ramaswamy','Denmark','Larsen','Dubois','Costa','Fitzgerald','Morgenstern','Bahari','Petrov',
  'Sato','Albright','Greco','Bauer','Khan','Lindqvist','Asante','Romano','Hayashi','Cole',
]

// Tier defines a trader's skill range, salary, and rarity.
// Used by both auto-spawn (Half 1) and the hire roster (Half 2).
export const TRADER_TIERS = [
  {
    key: 'junior',
    label: 'Junior',
    skillRange: [3, 5],
    salaryRange: [55_000,   80_000],   // annual
    rarity: 0.55,
    color: '#A0AEC0',
    description: 'Eager. Mostly does the homework.',
  },
  {
    key: 'analyst',
    label: 'Analyst',
    skillRange: [5, 7],
    salaryRange: [85_000,  140_000],
    rarity: 0.25,
    color: '#63B3ED',
    description: 'Builds the models everyone else uses.',
  },
  {
    key: 'senior',
    label: 'Senior Trader',
    skillRange: [7, 9],
    salaryRange: [180_000, 280_000],
    rarity: 0.15,
    color: '#48BB78',
    description: 'Runs their own book. Knows the desk.',
  },
  {
    key: 'star',
    label: 'Star',
    skillRange: [9, 10],
    salaryRange: [320_000, 600_000],
    rarity: 0.04,
    color: '#C8A84B',
    description: 'Headlines. Headhunted constantly. Worth it.',
  },
  {
    key: 'legend',
    label: 'Legend',
    skillRange: [10, 11],
    salaryRange: [800_000, 1_500_000],
    rarity: 0.01,
    color: '#FC8181',
    description: 'Once a generation. Career-defining hire.',
  },
]

export const SPECIALIZATIONS = [
  { key: 'crude',  label: 'Crude Oil',   bonus: 1.10, emoji: '🛢️' },
  { key: 'natgas', label: 'Natural Gas', bonus: 1.10, emoji: '🔥' },
  { key: 'gold',   label: 'Gold',        bonus: 1.10, emoji: '🥇' },
  { key: 'copper', label: 'Copper',      bonus: 1.10, emoji: '🟫' },
  { key: 'wheat',  label: 'Grains',      bonus: 1.10, emoji: '🌾' },
  { key: 'general',label: 'Generalist',  bonus: 1.00, emoji: '📊' },
]

// Pull a random first+last name (no repeats within a roster handled at caller).
export function randomName(rng) {
  const f = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]
  const l = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]
  return `${f} ${l}`
}

// Roll a tier weighted by rarity.
export function rollTier(rng) {
  const r = rng()
  let cum = 0
  for (const t of TRADER_TIERS) {
    cum += t.rarity
    if (r <= cum) return t
  }
  return TRADER_TIERS[0]
}

// Roll within a tier's ranges.
export function rollSkill(tier, rng) {
  const [a, b] = tier.skillRange
  return a + rng() * (b - a)
}
export function rollSalary(tier, rng) {
  const [a, b] = tier.salaryRange
  return Math.round(a + rng() * (b - a))
}
export function rollSpecialization(rng) {
  return SPECIALIZATIONS[Math.floor(rng() * SPECIALIZATIONS.length)]
}
