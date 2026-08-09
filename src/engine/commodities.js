// Commodity definitions: base price, volatility, mean reversion, trend bias, seasonal pattern.
// These parameters are the starting point for the GBM-with-mean-reversion price generator.
//
// The roster has been expanded from the original 5 to 30 across energy, metals,
// grains, softs, and livestock. The original 5 (CRUDE, NATGAS, GOLD, COPPER,
// WHEAT) keep their IDs so existing event tables, themes, and saves still work.

export const COMMODITIES = {
  // ─── ENERGY ───────────────────────────────────────────────────────────────
  CRUDE: {
    id: 'CRUDE',
    name: 'Crude Oil WTI',
    symbol: 'CL',
    unit: 'bbl',
    group: 'energy',
    colour: '#F59E0B',
    base: 82,
    vol: 0.018,
    mr: 0.05,
    trend: -0.0002,
    seasonal: { amp: 0.03, phase: 0 }, // slightly higher in winter (month 0 = jan peak)
    sparkColour: '#F59E0B'
  },
  BRENT: {
    id: 'BRENT',
    name: 'Crude Oil Brent',
    symbol: 'BZ',
    unit: 'bbl',
    group: 'energy',
    colour: '#FB923C',
    base: 85,
    vol: 0.018,
    mr: 0.05,
    trend: 0,
    seasonal: { amp: 0.03, phase: 0 },
    sparkColour: '#FB923C'
  },
  NATGAS: {
    id: 'NATGAS',
    name: 'Natural Gas Henry Hub',
    symbol: 'NG',
    unit: 'MMBtu',
    group: 'energy',
    colour: '#60A5FA',
    base: 2.80,
    vol: 0.032,
    mr: 0.08,
    trend: 0,
    seasonal: { amp: 0.30, phase: 0 }, // 40% winter, -20% summer
    sparkColour: '#60A5FA'
  },
  TTF_GAS: {
    id: 'TTF_GAS',
    name: 'EU Natural Gas TTF',
    symbol: 'TTF',
    unit: 'MWh',
    group: 'energy',
    colour: '#3B82F6',
    base: 35,
    vol: 0.040,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.35, phase: 0 },
    sparkColour: '#3B82F6'
  },
  GASOLINE: {
    id: 'GASOLINE',
    name: 'RBOB Gasoline',
    symbol: 'RB',
    unit: 'gal',
    group: 'energy',
    colour: '#FACC15',
    base: 2.40,
    vol: 0.022,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.08, phase: 6 },
    sparkColour: '#FACC15'
  },
  HEATING_OIL: {
    id: 'HEATING_OIL',
    name: 'Heating Oil',
    symbol: 'HO',
    unit: 'gal',
    group: 'energy',
    colour: '#F472B6',
    base: 2.80,
    vol: 0.020,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.12, phase: 0 },
    sparkColour: '#F472B6'
  },
  COAL: {
    id: 'COAL',
    name: 'API2 Coal',
    symbol: 'TX',
    unit: 't',
    group: 'energy',
    colour: '#475569',
    base: 115,
    vol: 0.018,
    mr: 0.05,
    trend: -0.0002,
    seasonal: { amp: 0.10, phase: 0 },
    sparkColour: '#475569'
  },
  URANIUM: {
    id: 'URANIUM',
    name: 'Uranium U3O8',
    symbol: 'UX',
    unit: 'lb',
    group: 'energy',
    colour: '#10B981',
    base: 65,
    vol: 0.025,
    mr: 0.04,
    trend: 0.0003,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#10B981'
  },
  CARBON: {
    id: 'CARBON',
    name: 'EU Carbon ETS',
    symbol: 'EUA',
    unit: 't',
    group: 'energy',
    colour: '#22C55E',
    base: 85,
    vol: 0.022,
    mr: 0.05,
    trend: 0.0004,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#22C55E'
  },

  // ─── METALS ───────────────────────────────────────────────────────────────
  GOLD: {
    id: 'GOLD',
    name: 'Gold OTC',
    symbol: 'XAU',
    unit: 'oz',
    group: 'metals',
    colour: '#EEB765',
    base: 1920,
    vol: 0.008,
    mr: 0.03,
    trend: 0.0001,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#EEB765'
  },
  SILVER: {
    id: 'SILVER',
    name: 'Silver OTC',
    symbol: 'XAG',
    unit: 'oz',
    group: 'metals',
    colour: '#94A3B8',
    base: 24,
    vol: 0.014,
    mr: 0.04,
    trend: 0.0001,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#94A3B8'
  },
  PLATINUM: {
    id: 'PLATINUM',
    name: 'Platinum',
    symbol: 'XPT',
    unit: 'oz',
    group: 'metals',
    colour: '#D1D5DB',
    base: 950,
    vol: 0.012,
    mr: 0.04,
    trend: 0,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#D1D5DB'
  },
  PALLADIUM: {
    id: 'PALLADIUM',
    name: 'Palladium',
    symbol: 'XPD',
    unit: 'oz',
    group: 'metals',
    colour: '#E5E7EB',
    base: 1200,
    vol: 0.020,
    mr: 0.04,
    trend: -0.0003,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#E5E7EB'
  },
  COPPER: {
    id: 'COPPER',
    name: 'Copper LME',
    symbol: 'HG',
    unit: 't',
    group: 'metals',
    colour: '#EA580C',
    base: 8400,
    vol: 0.014,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.02, phase: 3 },
    sparkColour: '#EA580C'
  },
  ALUMINIUM: {
    id: 'ALUMINIUM',
    name: 'Aluminium LME',
    symbol: 'AL',
    unit: 't',
    group: 'metals',
    colour: '#CBD5E1',
    base: 2300,
    vol: 0.015,
    mr: 0.05,
    trend: 0,
    seasonal: { amp: 0.02, phase: 3 },
    sparkColour: '#CBD5E1'
  },
  NICKEL: {
    id: 'NICKEL',
    name: 'Nickel LME',
    symbol: 'NI',
    unit: 't',
    group: 'metals',
    colour: '#A78BFA',
    base: 18000,
    vol: 0.024,
    mr: 0.04,
    trend: 0,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#A78BFA'
  },
  ZINC: {
    id: 'ZINC',
    name: 'Zinc LME',
    symbol: 'ZN',
    unit: 't',
    group: 'metals',
    colour: '#7DD3FC',
    base: 2600,
    vol: 0.014,
    mr: 0.05,
    trend: 0,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#7DD3FC'
  },
  IRON_ORE: {
    id: 'IRON_ORE',
    name: 'Iron Ore',
    symbol: 'IO',
    unit: 't',
    group: 'metals',
    colour: '#B91C1C',
    base: 110,
    vol: 0.025,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#B91C1C'
  },
  LITHIUM: {
    id: 'LITHIUM',
    name: 'Lithium Carbonate',
    symbol: 'LI',
    unit: 't',
    group: 'metals',
    colour: '#EC4899',
    base: 22000,
    vol: 0.035,
    mr: 0.04,
    trend: 0.0005,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#EC4899'
  },
  COBALT: {
    id: 'COBALT',
    name: 'Cobalt',
    symbol: 'CO',
    unit: 't',
    group: 'metals',
    colour: '#3730A3',
    base: 30000,
    vol: 0.028,
    mr: 0.04,
    trend: 0.0002,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#3730A3'
  },

  // ─── GRAINS ───────────────────────────────────────────────────────────────
  WHEAT: {
    id: 'WHEAT',
    name: 'Wheat CBOT',
    symbol: 'ZW',
    unit: 'bu',
    group: 'grains',
    colour: '#84CC16',
    base: 580,
    vol: 0.021,
    mr: 0.07,
    trend: 0,
    seasonal: { amp: 0.08, phase: 7 }, // softer in july/aug (phase shifted)
    sparkColour: '#84CC16'
  },
  WHEAT_KS: {
    id: 'WHEAT_KS',
    name: 'Wheat Kansas HRW',
    symbol: 'KW',
    unit: 'bu',
    group: 'grains',
    colour: '#A16207',
    base: 620,
    vol: 0.021,
    mr: 0.07,
    trend: 0,
    seasonal: { amp: 0.08, phase: 7 },
    sparkColour: '#A16207'
  },
  CORN: {
    id: 'CORN',
    name: 'Corn CBOT',
    symbol: 'ZC',
    unit: 'bu',
    group: 'grains',
    colour: '#EAB308',
    base: 460,
    vol: 0.018,
    mr: 0.07,
    trend: 0,
    seasonal: { amp: 0.07, phase: 6 },
    sparkColour: '#EAB308'
  },
  SOYBEAN: {
    id: 'SOYBEAN',
    name: 'Soybeans CBOT',
    symbol: 'ZS',
    unit: 'bu',
    group: 'grains',
    colour: '#65A30D',
    base: 1350,
    vol: 0.020,
    mr: 0.07,
    trend: 0,
    seasonal: { amp: 0.06, phase: 6 },
    sparkColour: '#65A30D'
  },
  RICE: {
    id: 'RICE',
    name: 'Rough Rice',
    symbol: 'ZR',
    unit: 'cwt',
    group: 'grains',
    colour: '#FBBF24',
    base: 16,
    vol: 0.022,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.05, phase: 8 },
    sparkColour: '#FBBF24'
  },

  // ─── SOFTS ────────────────────────────────────────────────────────────────
  COFFEE: {
    id: 'COFFEE',
    name: 'Coffee Arabica',
    symbol: 'KC',
    unit: 'lb',
    group: 'softs',
    colour: '#7C2D12',
    base: 165,
    vol: 0.028,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.05, phase: 5 },
    sparkColour: '#7C2D12'
  },
  COCOA: {
    id: 'COCOA',
    name: 'Cocoa',
    symbol: 'CC',
    unit: 't',
    group: 'softs',
    colour: '#92400E',
    base: 3400,
    vol: 0.026,
    mr: 0.06,
    trend: 0.0002,
    seasonal: { amp: 0.04, phase: 8 },
    sparkColour: '#92400E'
  },
  SUGAR: {
    id: 'SUGAR',
    name: 'Sugar #11',
    symbol: 'SB',
    unit: 'lb',
    group: 'softs',
    colour: '#FCD34D',
    base: 0.22,
    vol: 0.020,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.06, phase: 9 },
    sparkColour: '#FCD34D'
  },
  COTTON: {
    id: 'COTTON',
    name: 'Cotton',
    symbol: 'CT',
    unit: 'lb',
    group: 'softs',
    colour: '#F1F5F9',
    base: 0.88,
    vol: 0.018,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.05, phase: 8 },
    sparkColour: '#F1F5F9'
  },
  PALM_OIL: {
    id: 'PALM_OIL',
    name: 'Palm Oil',
    symbol: 'PO',
    unit: 't',
    group: 'softs',
    colour: '#EA580C',
    base: 900,
    vol: 0.020,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.04, phase: 6 },
    sparkColour: '#EA580C'
  }
}

export const COMMODITY_LIST = Object.values(COMMODITIES)

// Real-world listing venue per contract — descriptive metadata for the
// market screens (no gameplay effect).
export const EXCHANGES = {
  CRUDE: 'NYMEX', BRENT: 'ICE', NATGAS: 'NYMEX', TTF_GAS: 'ICE ENDEX',
  GASOLINE: 'NYMEX', HEATING_OIL: 'NYMEX', COAL: 'ICE', URANIUM: 'NYMEX',
  CARBON: 'ICE', GOLD: 'COMEX', SILVER: 'COMEX', PLATINUM: 'NYMEX',
  PALLADIUM: 'NYMEX', COPPER: 'COMEX', ALUMINIUM: 'LME', NICKEL: 'LME',
  ZINC: 'LME', IRON_ORE: 'SGX', LITHIUM: 'CME', COBALT: 'LME',
  WHEAT: 'CBOT', WHEAT_KS: 'KCBT', CORN: 'CBOT', SOYBEAN: 'CBOT',
  RICE: 'CBOT', COFFEE: 'ICE', COCOA: 'ICE', SUGAR: 'ICE', COTTON: 'ICE',
  PALM_OIL: 'BURSA',
}

// Group helpers for the markets page and filters.
export const COMMODITY_GROUPS = [
  { id: 'energy',  label: 'Energy'  },
  { id: 'metals',  label: 'Metals'  },
  { id: 'grains',  label: 'Grains'  },
  { id: 'softs',   label: 'Softs'   },
]

export function commoditiesByGroup(groupId) {
  return COMMODITY_LIST.filter(c => c.group === groupId)
}

// Variable -> commodity price impact coefficients (daily % impact per unit of variable z-score)
// Positive means the variable pushes price up when it rises above its mean.
// New commodities reuse existing variables to keep the engine simple — adding
// new variables comes in a later wave.
export const PRICE_COEFFS = {
  // Energy
  CRUDE: {
    usd: -0.0018, risk: -0.0003, freight: 0.0010, opec: 0.0022,
    eia: -0.0025, refinery: 0.0012, geo: 0.0030
  },
  BRENT: {
    usd: -0.0020, risk: -0.0003, freight: 0.0012, opec: 0.0025,
    eia: -0.0020, refinery: 0.0010, geo: 0.0035
  },
  NATGAS: {
    usd: -0.0010, risk: -0.0002, storage: -0.0028, hdd: 0.0035,
    lng: 0.0018, indDemand: 0.0015
  },
  TTF_GAS: {
    usd: -0.0008, risk: -0.0003, storage: -0.0025, hdd: 0.0030,
    lng: 0.0022, geo: 0.0040
  },
  GASOLINE: {
    usd: -0.0015, risk: -0.0002, refinery: 0.0030, opec: 0.0010, eia: -0.0015
  },
  HEATING_OIL: {
    usd: -0.0015, risk: -0.0002, refinery: 0.0020, hdd: 0.0028, eia: -0.0015
  },
  COAL: {
    usd: -0.0010, risk: -0.0002, hdd: 0.0020, indDemand: 0.0022, pmi: 0.0015
  },
  URANIUM: {
    usd: -0.0010, risk: 0.0003, indDemand: 0.0015, geo: 0.0010
  },
  CARBON: {
    usd: -0.0005, indDemand: 0.0020, pmi: 0.0015, geo: 0.0010
  },

  // Metals
  GOLD: {
    usd: -0.0020, risk: -0.0010, realRate: -0.0032, cbBuying: 0.0015,
    geo: 0.0022, inflation: 0.0014
  },
  SILVER: {
    usd: -0.0022, risk: -0.0008, realRate: -0.0028, indDemand: 0.0020,
    inflation: 0.0015
  },
  PLATINUM: {
    usd: -0.0015, mineDisrupt: 0.0025, indDemand: 0.0020, ev: -0.0010
  },
  PALLADIUM: {
    usd: -0.0018, mineDisrupt: 0.0028, indDemand: 0.0022, geo: 0.0020,
    ev: -0.0015
  },
  COPPER: {
    usd: -0.0015, risk: 0.0004, freight: -0.0004, pmi: 0.0032,
    infra: 0.0020, mineDisrupt: 0.0025, ev: 0.0010
  },
  ALUMINIUM: {
    usd: -0.0016, risk: 0.0003, pmi: 0.0028, indDemand: 0.0025, infra: 0.0018
  },
  NICKEL: {
    usd: -0.0014, mineDisrupt: 0.0030, ev: 0.0035, indDemand: 0.0018
  },
  ZINC: {
    usd: -0.0014, pmi: 0.0028, infra: 0.0020, mineDisrupt: 0.0020
  },
  IRON_ORE: {
    usd: -0.0014, pmi: 0.0040, infra: 0.0030, mineDisrupt: 0.0025
  },
  LITHIUM: {
    usd: -0.0010, ev: 0.0050, mineDisrupt: 0.0030, pmi: 0.0015
  },
  COBALT: {
    usd: -0.0010, mineDisrupt: 0.0040, ev: 0.0030, geo: 0.0015
  },

  // Grains
  WHEAT: {
    usd: -0.0008, risk: -0.0002, freight: 0.0012, blackSea: 0.0040,
    harvest: -0.0028, foodAlert: 0.0018
  },
  WHEAT_KS: {
    usd: -0.0008, risk: -0.0002, freight: 0.0012, blackSea: 0.0030,
    harvest: -0.0030, foodAlert: 0.0018
  },
  CORN: {
    usd: -0.0008, freight: 0.0010, harvest: -0.0030, blackSea: 0.0015,
    foodAlert: 0.0020
  },
  SOYBEAN: {
    usd: -0.0010, freight: 0.0012, harvest: -0.0028, pmi: 0.0015,
    foodAlert: 0.0018
  },
  RICE: {
    usd: -0.0008, harvest: -0.0030, foodAlert: 0.0025, geo: 0.0010
  },

  // Softs
  COFFEE: {
    usd: -0.0008, harvest: -0.0035, foodAlert: 0.0015
  },
  COCOA: {
    usd: -0.0008, harvest: -0.0030, foodAlert: 0.0018, geo: 0.0015
  },
  SUGAR: {
    usd: -0.0010, harvest: -0.0025, foodAlert: 0.0012
  },
  COTTON: {
    usd: -0.0010, harvest: -0.0028, pmi: 0.0015
  },
  PALM_OIL: {
    usd: -0.0010, harvest: -0.0025, foodAlert: 0.0015, geo: 0.0012
  }
}
