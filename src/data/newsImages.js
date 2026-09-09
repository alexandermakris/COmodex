// newsImages.js — the tagged photo pool behind the MARKET NEWS tile.
//
// The simulation cannot generate photographs at runtime; instead every
// news item carries a TAG and the tile draws a photo from that tag's pool,
// rotating by day so the desk never looks frozen. Growing the pool needs
// no code: drop production renders into public/news/<tag>/ and list them
// here — same drop-in pattern as the character catalogue.
//
// Tags: energy · grains · metals · crisis · geneva

export const NEWS_IMAGES = {
  energy: [
    '/news/energy/opec_tanker_dusk.jpg',   // from the approved DESK design
  ],
  grains: [],
  metals: [],
  crisis: [],
  geneva: [],
}

const COMMODITY_TAG = {
  CRUDE: 'energy', BRENT: 'energy', NATGAS: 'energy', GASOLINE: 'energy', HEATING_OIL: 'energy',
  WHEAT: 'grains', CORN: 'grains', SOYBEAN: 'grains', COFFEE: 'grains', COCOA: 'grains', SUGAR: 'grains',
  GOLD: 'metals', COPPER: 'metals', SILVER: 'metals', IRON_ORE: 'metals',
}

export function tagForCommodity(id) {
  return COMMODITY_TAG[id] || 'geneva'
}

/** A photo for the tag, rotated by seed; null when the pool has none yet. */
export function imageForTag(tag, seed = 0) {
  const pool = NEWS_IMAGES[tag]?.length ? NEWS_IMAGES[tag]
    : NEWS_IMAGES.energy.length ? NEWS_IMAGES.energy : null
  if (!pool) return null
  return pool[Math.abs(seed) % pool.length]
}
