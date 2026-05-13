// Lifestyle assets — what a commodity trader spends their bonus on.
// Original asset library for COmodex. Categories: property, vehicle, watch, lifestyle.
//
// Each asset has: id, category, name, tier, price, city (where applicable),
// upkeep (annual), prestige (used by event triggers), description, emoji
//
// Prestige tiers loosely:
//   1-2  starter
//   3-5  established
//   6-8  flex
//   9-10 legacy

export const ASSET_CATEGORIES = [
  { id: 'property', label: 'Property',  emoji: '🏠' },
  { id: 'vehicle',  label: 'Vehicles',  emoji: '🚗' },
  { id: 'watch',    label: 'Watches',   emoji: '⌚' },
  { id: 'lifestyle',label: 'Lifestyle', emoji: '🥂' },
]

// Annual upkeep is roughly 2-5% of value for property, smaller for movables.
export const LIFESTYLE_ASSETS = [
  // ─── PROPERTY ─────────────────────────────────────────────────────────────
  // Each city has ~4 tiers: starter studio → mid → premium → trophy

  // London
  { id: 'prop_lon_studio',     category: 'property', name: 'Studio in Whitechapel',        city: 'London',    tier: 1,  price:  280_000, upkeep:  6_000, prestige: 1, description: 'A flat above a kebab shop. The starter rung.', emoji: '🏠' },
  { id: 'prop_lon_clapham',    category: 'property', name: 'Two-bed in Clapham',           city: 'London',    tier: 2,  price:  720_000, upkeep: 12_000, prestige: 3, description: 'Floorboards. Roof terrace. Common views.',     emoji: '🏠' },
  { id: 'prop_lon_notting',    category: 'property', name: 'Townhouse, Notting Hill',      city: 'London',    tier: 3,  price: 2_400_000, upkeep: 32_000, prestige: 6, description: 'Pastel terrace. Carriage lamp. The full move.', emoji: '🏘️' },
  { id: 'prop_lon_mayfair',    category: 'property', name: 'Mayfair flat',                 city: 'London',    tier: 4,  price: 4_800_000, upkeep: 64_000, prestige: 8, description: 'Doorman. Park view. Address that makes things easier.', emoji: '🏛️' },
  { id: 'prop_lon_estate',     category: 'property', name: 'Cotswold estate',              city: 'London',    tier: 5,  price:12_500_000, upkeep:140_000, prestige:10, description: 'Twelve bedrooms. Stone walls. The weekend escape.', emoji: '🏰' },

  // New York
  { id: 'prop_ny_walkup',      category: 'property', name: 'Walk-up in the East Village',  city: 'New York',  tier: 1,  price:  450_000, upkeep:  8_000, prestige: 1, description: 'Five floors of stairs. Steam radiators.',         emoji: '🏠' },
  { id: 'prop_ny_chelsea',     category: 'property', name: 'Chelsea condo',                city: 'New York',  tier: 2,  price: 1_200_000, upkeep: 18_000, prestige: 3, description: 'Doorman building. Glass kitchen. Solid Wi-Fi.',  emoji: '🏢' },
  { id: 'prop_ny_brownstone',  category: 'property', name: 'Park Slope brownstone',        city: 'New York',  tier: 3,  price: 3_200_000, upkeep: 42_000, prestige: 6, description: 'Stoop. Garden. The quiet move.',                  emoji: '🏘️' },
  { id: 'prop_ny_penthouse',   category: 'property', name: 'Tribeca loft',                 city: 'New York',  tier: 4,  price: 6_500_000, upkeep: 85_000, prestige: 8, description: 'Cast-iron columns. Rooftop. Cathedral light.',     emoji: '🏛️' },

  // Singapore
  { id: 'prop_sg_hdb',         category: 'property', name: 'Condo in Toa Payoh',           city: 'Singapore', tier: 1,  price:  520_000, upkeep:  9_000, prestige: 1, description: 'Modest. Clean. Air-conditioned.',                emoji: '🏠' },
  { id: 'prop_sg_bukit',       category: 'property', name: 'Bukit Timah townhouse',        city: 'Singapore', tier: 2,  price: 1_800_000, upkeep: 24_000, prestige: 3, description: 'Banyan trees. Pool. The expat staple.',         emoji: '🏘️' },
  { id: 'prop_sg_marina',      category: 'property', name: 'Marina Bay penthouse',         city: 'Singapore', tier: 4,  price: 7_800_000, upkeep:100_000, prestige: 9, description: 'Skyline view. Cantilevered pool. The flex.',     emoji: '🌆' },

  // Geneva
  { id: 'prop_ge_apartment',   category: 'property', name: 'Old Town apartment',           city: 'Geneva',    tier: 2,  price: 1_650_000, upkeep: 22_000, prestige: 4, description: 'Cobbled street. Lake walk. Quiet wealth.',       emoji: '🏠' },
  { id: 'prop_ge_villa',       category: 'property', name: 'Lakeside villa',               city: 'Geneva',    tier: 4,  price: 5_400_000, upkeep: 70_000, prestige: 8, description: 'Vineyards behind. Lake in front. Mountains beyond.', emoji: '🏡' },
  { id: 'prop_ge_chalet',      category: 'property', name: 'Verbier chalet',               city: 'Geneva',    tier: 5,  price: 9_800_000, upkeep:120_000, prestige: 9, description: 'Ski-in. Cedar. Heated everything.',              emoji: '🏔️' },

  // Houston
  { id: 'prop_hou_condo',      category: 'property', name: 'Midtown condo',                city: 'Houston',   tier: 1,  price:  320_000, upkeep:  5_500, prestige: 1, description: 'Two-bed, two-bath, two miles from the office.',  emoji: '🏠' },
  { id: 'prop_hou_river',      category: 'property', name: 'River Oaks colonial',          city: 'Houston',   tier: 3,  price: 2_100_000, upkeep: 28_000, prestige: 6, description: 'Live oaks. Pool. Five minutes from the desk.',   emoji: '🏘️' },
  { id: 'prop_hou_ranch',      category: 'property', name: 'Hill Country ranch',           city: 'Houston',   tier: 4,  price: 4_200_000, upkeep: 55_000, prestige: 8, description: 'Three hundred acres. Cattle optional. Sky.',     emoji: '🌾' },

  // Trophy / no-city tier
  { id: 'prop_dubai_palm',     category: 'property', name: 'Palm Jumeirah villa',          city: 'Dubai',     tier: 5,  price:11_500_000, upkeep:150_000, prestige:10, description: 'Private beach. Brand-new everything. Always warm.', emoji: '🏝️' },
  { id: 'prop_caribbean',      category: 'property', name: 'Caribbean compound',           city: '—',         tier: 5,  price:18_000_000, upkeep:200_000, prestige:10, description: 'Private cove. Staff. Fly the helicopter in.',    emoji: '🏝️' },

  // ─── VEHICLES ─────────────────────────────────────────────────────────────
  { id: 'veh_oyster',          category: 'vehicle', name: 'Annual travel pass',            tier: 0, price:    1_400, upkeep:  1_400, prestige: 0, description: 'How most of London actually gets to work.', emoji: '🚇' },
  { id: 'veh_company',         category: 'vehicle', name: 'Company car (Audi A4)',         tier: 1, price:        0, upkeep:      0, prestige: 1, description: 'Provided. Reasonable. Faintly anonymous.',  emoji: '🚗' },
  { id: 'veh_rover',           category: 'vehicle', name: 'Range Rover Sport',             tier: 2, price:  110_000, upkeep:  9_000, prestige: 3, description: 'The school-run flex. Heated everything.',  emoji: '🚙' },
  { id: 'veh_porsche',         category: 'vehicle', name: 'Porsche 911',                   tier: 3, price:  140_000, upkeep: 11_000, prestige: 5, description: 'Daily-able sports car. Tasteful spec.',     emoji: '🏎️' },
  { id: 'veh_aston_dbx',       category: 'vehicle', name: 'Aston Martin DBX',              tier: 3, price:  220_000, upkeep: 15_000, prestige: 6, description: 'British SUV with a snarl. School run with menace.', emoji: '🏎️' },
  { id: 'veh_vintage_e',       category: 'vehicle', name: 'Vintage E-Type',                tier: 4, price:  320_000, upkeep: 18_000, prestige: 7, description: 'Garage queen. Sundays only. Heads turn.',  emoji: '🚙' },
  { id: 'veh_ferrari',         category: 'vehicle', name: 'Ferrari 296 GTB',               tier: 4, price:  400_000, upkeep: 22_000, prestige: 8, description: 'Hybrid V6. Loud. Fast enough to lose your licence.', emoji: '🏎️' },
  { id: 'veh_mclaren',         category: 'vehicle', name: 'McLaren 750S',                  tier: 5, price:  520_000, upkeep: 28_000, prestige: 9, description: 'Mid-engine. Race-bred. People film you.',  emoji: '🏎️' },
  { id: 'veh_mercedes_g',      category: 'vehicle', name: 'Mercedes G-Wagon',              tier: 3, price:  260_000, upkeep: 16_000, prestige: 6, description: 'Brick on wheels. Trader uniform.',         emoji: '🚙' },
  { id: 'veh_jet_share',       category: 'vehicle', name: 'NetJets card share',            tier: 5, price:  650_000, upkeep:120_000, prestige: 9, description: '25 hours of private flight per year. The real upgrade.', emoji: '✈️' },
  { id: 'veh_yacht',           category: 'vehicle', name: 'Yacht (40m)',                   tier: 5, price: 8_500_000, upkeep:600_000, prestige:10, description: 'Crew of eight. Mediterranean summer plus running costs that hurt.', emoji: '🛥️' },

  // ─── WATCHES ──────────────────────────────────────────────────────────────
  { id: 'watch_steel_sport',   category: 'watch', name: 'Steel sport chronograph',         tier: 1, price:    4_500, upkeep:    100, prestige: 2, description: 'First real watch. Reliable. People notice.',  emoji: '⌚' },
  { id: 'watch_dive',          category: 'watch', name: 'Vintage dive watch',              tier: 2, price:    9_000, upkeep:    200, prestige: 3, description: 'Patina. Heritage. Quietly knowing.',           emoji: '⌚' },
  { id: 'watch_dress',         category: 'watch', name: 'Slim dress watch',                tier: 2, price:   14_000, upkeep:    300, prestige: 4, description: 'Two hands. White dial. The grown-up choice.', emoji: '⌚' },
  { id: 'watch_nautical',      category: 'watch', name: 'Steel sports flagship',           tier: 3, price:   42_000, upkeep:    500, prestige: 6, description: 'Five-year waitlist. You waited. It came.',    emoji: '⌚' },
  { id: 'watch_chrono_gold',   category: 'watch', name: 'Yellow gold chronograph',         tier: 3, price:   58_000, upkeep:    600, prestige: 7, description: 'Heavy. Warm. Unsubtle in a good way.',         emoji: '⌚' },
  { id: 'watch_perpetual',     category: 'watch', name: 'Perpetual calendar',              tier: 4, price:   95_000, upkeep:    900, prestige: 8, description: 'Knows the date until 2100. You do not need to.', emoji: '⌚' },
  { id: 'watch_minute',        category: 'watch', name: 'Minute repeater',                 tier: 5, price:  280_000, upkeep:  1_400, prestige: 9, description: 'Chimes the time. A piece of music on your wrist.', emoji: '⌚' },
  { id: 'watch_tourbillon',    category: 'watch', name: 'Tourbillon collector piece',      tier: 5, price:  450_000, upkeep:  2_000, prestige:10, description: 'Mechanical art. Auction-house attention.',     emoji: '⌚' },

  // ─── LIFESTYLE ────────────────────────────────────────────────────────────
  { id: 'life_gym_premium',    category: 'lifestyle', name: 'Premium gym membership',      tier: 2, price:    3_500, upkeep:  3_500, prestige: 2, description: 'The one with the eucalyptus towels.',         emoji: '💪' },
  { id: 'life_pt',             category: 'lifestyle', name: 'Personal trainer (3x/week)',  tier: 3, price:    8_000, upkeep:  8_000, prestige: 3, description: 'Same time every morning. He does not care that you are tired.', emoji: '🏋️' },
  { id: 'life_club_soho',      category: 'lifestyle', name: 'Members\' club',              tier: 3, price:   12_000, upkeep:  4_500, prestige: 5, description: 'Quiet rooms. Loud people. Fees.',              emoji: '🥃' },
  { id: 'life_club_legacy',    category: 'lifestyle', name: 'Legacy gentlemen\'s club',    tier: 5, price:   45_000, upkeep:  9_000, prestige: 8, description: 'Three references and a wait. Old portraits.', emoji: '🎩' },
  { id: 'life_wine',           category: 'lifestyle', name: 'Wine cellar (curated)',       tier: 3, price:   85_000, upkeep:  6_000, prestige: 6, description: 'Burgundy. Some Bordeaux. A few investments.', emoji: '🍷' },
  { id: 'life_art',            category: 'lifestyle', name: 'Art collection (emerging)',   tier: 4, price:  220_000, upkeep:  4_000, prestige: 7, description: 'Names you saw at Frieze. Bets on the next decade.', emoji: '🖼️' },
  { id: 'life_horse',          category: 'lifestyle', name: 'Race horse share',            tier: 4, price:  180_000, upkeep: 35_000, prestige: 7, description: 'Quarter-share in a two-year-old. Mostly losses, occasional Sundays.', emoji: '🐎' },
  { id: 'life_f1',             category: 'lifestyle', name: 'F1 Paddock Club season',      tier: 4, price:  120_000, upkeep:120_000, prestige: 7, description: 'Ten weekends. Champagne. Brand exposure to no one.', emoji: '🏁' },
  { id: 'life_charity',        category: 'lifestyle', name: 'Foundation board seat',       tier: 4, price:  100_000, upkeep: 50_000, prestige: 8, description: 'Annual donation. Photos. Real impact, depending.',  emoji: '🤝' },

  // ─── ADDED PASS ───────────────────────────────────────────────────────────
  // Properties (4)
  { id: 'prop_lon_cotswold',   category: 'property', name: 'Cotswold weekender',           city: 'London',    tier: 3,  price: 1_950_000, upkeep: 28_000, prestige: 5, description: 'Honey-stone cottage. Three hours and a different life.', emoji: '🏡' },
  { id: 'prop_ny_hamptons',    category: 'property', name: 'Hamptons shingle house',       city: 'New York',  tier: 4,  price: 5_200_000, upkeep: 70_000, prestige: 8, description: 'Cedar siding. Hedges. Memorial Day onwards.',     emoji: '🏖️' },
  { id: 'prop_sg_sentosa',     category: 'property', name: 'Sentosa Cove villa',           city: 'Singapore', tier: 4,  price: 6_400_000, upkeep: 88_000, prestige: 8, description: 'Mooring at the door. Air-conditioned silence.',  emoji: '🏝️' },
  { id: 'prop_ge_chamonix',    category: 'property', name: 'Chamonix valley apartment',    city: 'Geneva',    tier: 3,  price: 2_300_000, upkeep: 30_000, prestige: 6, description: 'South-facing balcony. Mont Blanc. Coffee at the lift station.', emoji: '🏔️' },

  // Vehicles (4) — generic descriptors only
  { id: 'veh_sport_estate',    category: 'vehicle', name: 'Twin-turbo sport estate',       tier: 3, price:  130_000, upkeep:  9_500, prestige: 5, description: 'Family car with bad intentions. The school run, accelerated.', emoji: '🚙' },
  { id: 'veh_hot_hatch',       category: 'vehicle', name: 'Hot hatch coupe',               tier: 2, price:   55_000, upkeep:  4_500, prestige: 3, description: 'The honest one. Quick. Cheap to run, almost.', emoji: '🚗' },
  { id: 'veh_vintage_coupe',   category: 'vehicle', name: 'Vintage twin-cam coupe',        tier: 4, price:  280_000, upkeep: 16_000, prestige: 7, description: 'Carburettors. Wood-rim wheel. Always slightly broken.', emoji: '🚗' },
  { id: 'veh_electric_saloon', category: 'vehicle', name: 'Long-range electric saloon',    tier: 2, price:  120_000, upkeep:  6_000, prestige: 3, description: 'Silent. Quick. The future, briefly.', emoji: '🚗' },

  // Watches (3) — generic
  { id: 'watch_field',         category: 'watch', name: 'Field watch on canvas',           tier: 1, price:    2_400, upkeep:     50, prestige: 1, description: 'Tool watch. Honest. Wears with anything.', emoji: '⌚' },
  { id: 'watch_pilot',         category: 'watch', name: 'Pilot chronograph',               tier: 2, price:   18_000, upkeep:    320, prestige: 4, description: 'Big crown for gloves you do not own.', emoji: '⌚' },
  { id: 'watch_skeleton',      category: 'watch', name: 'Skeletonised tonneau',            tier: 4, price:  165_000, upkeep:  1_100, prestige: 9, description: 'Movement on display. Subtle as a klaxon.', emoji: '⌚' },

  // Lifestyle (4)
  { id: 'life_chef_weekly',    category: 'lifestyle', name: 'Private chef (weekly)',       tier: 3, price:   24_000, upkeep: 24_000, prestige: 4, description: 'Sunday cook. Six meals in the fridge by Monday.', emoji: '🍽️' },
  { id: 'life_ski_chalet',     category: 'lifestyle', name: 'Annual ski chalet lease',     tier: 4, price:  140_000, upkeep:140_000, prestige: 6, description: 'Two weeks. Cedar. Someone else makes the fires.', emoji: '⛷️' },
  { id: 'life_cigar_locker',   category: 'lifestyle', name: 'Cigar locker (private club)', tier: 3, price:    8_500, upkeep:  3_500, prestige: 4, description: 'Climate-controlled. Discreetly named. Mostly Cuban.', emoji: '🚬' },
  { id: 'life_tailor_house',   category: 'lifestyle', name: 'House tailor (annual)',       tier: 3, price:   18_000, upkeep: 12_000, prestige: 5, description: 'Two suits, four shirts. They know your shoulders.', emoji: '🧵' },
]

// Lookup helpers
export function assetById(id) {
  return LIFESTYLE_ASSETS.find(a => a.id === id) || null
}

// Cache total prestige for an array of owned asset ids
export function totalPrestige(ownedIds) {
  return (ownedIds || []).reduce((sum, id) => {
    const a = assetById(id)
    return a ? sum + (a.prestige || 0) : sum
  }, 0)
}

// Sum recurring upkeep across owned assets
export function totalUpkeep(ownedIds) {
  return (ownedIds || []).reduce((sum, id) => {
    const a = assetById(id)
    return a ? sum + (a.upkeep || 0) : sum
  }, 0)
}

// Sum book value (purchase price) of owned assets — used for net worth
export function totalAssetValue(ownedIds) {
  return (ownedIds || []).reduce((sum, id) => {
    const a = assetById(id)
    return a ? sum + (a.price || 0) : sum
  }, 0)
}

// Highest-prestige owned asset, used for the run-end "trophy" line
export function trophyAsset(ownedIds) {
  let best = null
  for (const id of (ownedIds || [])) {
    const a = assetById(id)
    if (a && (!best || a.prestige > best.prestige)) best = a
  }
  return best
}
