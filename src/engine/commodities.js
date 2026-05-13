// Commodity definitions: base price, volatility, mean reversion, trend bias, seasonal pattern.
// These parameters are the starting point for the GBM-with-mean-reversion price generator.

export const COMMODITIES = {
  CRUDE: {
    id: 'CRUDE',
    name: 'Crude Oil WTI',
    symbol: 'CL',
    unit: 'bbl',
    colour: '#F59E0B',
    base: 82,
    vol: 0.018,
    mr: 0.05,
    trend: -0.0002,
    seasonal: { amp: 0.03, phase: 0 }, // slightly higher in winter (month 0 = jan peak)
    sparkColour: '#F59E0B'
  },
  NATGAS: {
    id: 'NATGAS',
    name: 'Natural Gas Henry Hub',
    symbol: 'NG',
    unit: 'MMBtu',
    colour: '#60A5FA',
    base: 2.80,
    vol: 0.032,
    mr: 0.08,
    trend: 0,
    seasonal: { amp: 0.30, phase: 0 }, // 40% winter, -20% summer
    sparkColour: '#60A5FA'
  },
  GOLD: {
    id: 'GOLD',
    name: 'Gold OTC',
    symbol: 'XAU',
    unit: 'oz',
    colour: '#C8A84B',
    base: 1920,
    vol: 0.008,
    mr: 0.03,
    trend: 0.0001,
    seasonal: { amp: 0, phase: 0 },
    sparkColour: '#C8A84B'
  },
  COPPER: {
    id: 'COPPER',
    name: 'Copper LME',
    symbol: 'HG',
    unit: 'MT',
    colour: '#EA580C',
    base: 8400,
    vol: 0.014,
    mr: 0.06,
    trend: 0,
    seasonal: { amp: 0.02, phase: 3 },
    sparkColour: '#EA580C'
  },
  WHEAT: {
    id: 'WHEAT',
    name: 'Wheat CBOT',
    symbol: 'ZW',
    unit: 'bu',
    colour: '#84CC16',
    base: 580,
    vol: 0.021,
    mr: 0.07,
    trend: 0,
    seasonal: { amp: 0.08, phase: 7 }, // softer in july/aug (phase shifted)
    sparkColour: '#84CC16'
  }
}

export const COMMODITY_LIST = Object.values(COMMODITIES)

// Variable -> commodity price impact coefficients (daily % impact per unit of variable z-score)
// Positive means the variable pushes price up when it rises above its mean.
export const PRICE_COEFFS = {
  CRUDE: {
    usd: -0.0018,
    risk: -0.0003,
    freight: 0.0010,
    opec: 0.0022,       // more compliance = tighter supply = higher price
    eia: -0.0025,       // higher inventory = bearish
    refinery: 0.0012,
    geo: 0.0030
  },
  NATGAS: {
    usd: -0.0010,
    risk: -0.0002,
    storage: -0.0028,
    hdd: 0.0035,
    lng: 0.0018,
    indDemand: 0.0015
  },
  GOLD: {
    usd: -0.0020,
    risk: -0.0010,
    realRate: -0.0032,
    cbBuying: 0.0015,
    geo: 0.0022,
    inflation: 0.0014
  },
  COPPER: {
    usd: -0.0015,
    risk: 0.0004,
    freight: -0.0004,
    pmi: 0.0032,
    infra: 0.0020,
    mineDisrupt: 0.0025,
    ev: 0.0010
  },
  WHEAT: {
    usd: -0.0008,
    risk: -0.0002,
    freight: 0.0012,
    blackSea: 0.0040,
    harvest: -0.0028,
    foodAlert: 0.0018
  }
}
