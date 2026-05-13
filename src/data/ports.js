// Major ports with approximate lat/lon, commodity specialisms, and map coordinates
// in our SVG world space (we'll map these to x/y at render time).

export const PORTS = [
  { id: 'rotterdam',   name: 'Rotterdam',    country: 'Netherlands', lat: 51.9,  lon: 4.5,    commodities: ['CRUDE','NATGAS','COPPER'], size: 1.0 },
  { id: 'houston',     name: 'Houston',      country: 'USA',         lat: 29.75, lon: -95.35, commodities: ['CRUDE','NATGAS'],         size: 0.95 },
  { id: 'singapore',   name: 'Singapore',    country: 'Singapore',   lat: 1.29,  lon: 103.85, commodities: ['NATGAS','COPPER','CRUDE'],size: 0.95 },
  { id: 'dubai',       name: 'Jebel Ali',    country: 'UAE',         lat: 24.99, lon: 55.13,  commodities: ['GOLD','CRUDE'],           size: 0.8 },
  { id: 'shanghai',    name: 'Shanghai',     country: 'China',       lat: 31.23, lon: 121.47, commodities: ['COPPER','NATGAS'],        size: 0.95 },
  { id: 'mumbai',      name: 'Mumbai',       country: 'India',       lat: 18.94, lon: 72.83,  commodities: ['GOLD','WHEAT'],           size: 0.7 },
  { id: 'santos',      name: 'Santos',       country: 'Brazil',      lat: -23.97,lon: -46.33, commodities: ['WHEAT'],                  size: 0.7 },
  { id: 'odessa',      name: 'Odessa',       country: 'Ukraine',     lat: 46.48, lon: 30.72,  commodities: ['WHEAT'],                  size: 0.6, disruption: 'blackSea' },
  { id: 'novorossiysk',name: 'Novorossiysk', country: 'Russia',      lat: 44.72, lon: 37.77,  commodities: ['WHEAT','CRUDE'],          size: 0.6 },
  { id: 'rastanura',   name: 'Ras Tanura',   country: 'Saudi Arabia',lat: 26.70, lon: 50.17,  commodities: ['CRUDE'],                  size: 0.85 },
  { id: 'valdez',      name: 'Valdez',       country: 'USA (AK)',    lat: 61.13, lon: -146.35,commodities: ['CRUDE'],                  size: 0.5 },
  { id: 'rosales',     name: 'Puerto Rosales',country:'Argentina',   lat: -38.9, lon: -62.0,  commodities: ['WHEAT'],                  size: 0.5 },
  { id: 'mombasa',     name: 'Mombasa',      country: 'Kenya',       lat: -4.04, lon: 39.67,  commodities: ['WHEAT'],                  size: 0.45 },
  { id: 'durban',      name: 'Durban',       country: 'South Africa',lat: -29.87,lon: 31.02,  commodities: ['COPPER'],                 size: 0.55 },
  { id: 'valparaiso',  name: 'Valparaíso',   country: 'Chile',       lat: -33.05,lon: -71.62, commodities: ['COPPER'],                 size: 0.6 },
  { id: 'qingdao',     name: 'Qingdao',      country: 'China',       lat: 36.07, lon: 120.38, commodities: ['WHEAT','COPPER'],         size: 0.7 }
]

export const PORT_BY_ID = Object.fromEntries(PORTS.map(p => [p.id, p]))

// Major trade routes. Each carries a stable route ID used in the UI, event wiring
// and save state — e.g. RT-CRUDE-01 = Ras Tanura → Rotterdam crude. These IDs
// must never change once shipped (save compatibility).
// chokepoint tags drive event-based disruption selection.
export const ROUTES = [
  { id: 'RT-CRUDE-01', label: 'Ras Tanura → Rotterdam',  from: 'rastanura',    to: 'rotterdam', commodities: ['CRUDE'],          volume: 100, chokepoints: ['suez','hormuz'] },
  { id: 'RT-CRUDE-02', label: 'Ras Tanura → Singapore',  from: 'rastanura',    to: 'singapore', commodities: ['CRUDE'],          volume: 120, chokepoints: ['hormuz','malacca'] },
  { id: 'RT-CRUDE-03', label: 'Houston → Rotterdam',     from: 'houston',      to: 'rotterdam', commodities: ['CRUDE','NATGAS'], volume: 90,  chokepoints: ['gom'] },
  { id: 'HOU-LNG-03',  label: 'Houston → Singapore LNG', from: 'houston',      to: 'singapore', commodities: ['NATGAS'],         volume: 60,  chokepoints: ['gom','panama','malacca'] },
  { id: 'RT-CRUDE-04', label: 'Valdez → Singapore',      from: 'valdez',       to: 'singapore', commodities: ['CRUDE'],          volume: 30,  chokepoints: [] },
  { id: 'NOV-WHEAT-01',label: 'Novorossiysk → Mumbai',   from: 'novorossiysk', to: 'mumbai',    commodities: ['WHEAT'],          volume: 40,  chokepoints: ['bosphorus','suez'] },
  { id: 'ODE-WHEAT-02',label: 'Odessa → Mombasa',        from: 'odessa',       to: 'mombasa',   commodities: ['WHEAT'],          volume: 35,  chokepoints: ['bosphorus','suez'] },
  { id: 'SAN-WHEAT-01',label: 'Santos → Shanghai',       from: 'santos',       to: 'shanghai',  commodities: ['WHEAT'],          volume: 55,  chokepoints: [] },
  { id: 'ARG-WHEAT-01',label: 'Puerto Rosales → Singapore', from: 'rosales',   to: 'singapore', commodities: ['WHEAT'],          volume: 35,  chokepoints: [] },
  { id: 'CHI-COPPER-01',label:'Valparaíso → Shanghai',   from: 'valparaiso',   to: 'shanghai',  commodities: ['COPPER'],         volume: 70,  chokepoints: [] },
  { id: 'ZA-COPPER-01',label: 'Durban → Shanghai',       from: 'durban',       to: 'shanghai',  commodities: ['COPPER'],         volume: 50,  chokepoints: [] },
  { id: 'AE-GOLD-01',  label: 'Jebel Ali → Mumbai',      from: 'dubai',        to: 'mumbai',    commodities: ['GOLD'],           volume: 40,  chokepoints: ['hormuz'] },
  { id: 'AE-GOLD-02',  label: 'Jebel Ali → Singapore',   from: 'dubai',        to: 'singapore', commodities: ['GOLD','CRUDE'],   volume: 40,  chokepoints: ['hormuz','malacca'] },
  { id: 'ARG-WHEAT-02',label: 'Santos → Rotterdam',      from: 'santos',       to: 'rotterdam', commodities: ['WHEAT'],          volume: 45,  chokepoints: [] },
  { id: 'CHI-COPPER-02',label:'Valparaíso → Rotterdam',  from: 'valparaiso',   to: 'rotterdam', commodities: ['COPPER'],         volume: 35,  chokepoints: ['panama'] },
  { id: 'NOV-WHEAT-02',label: 'Novorossiysk → Qingdao',  from: 'novorossiysk', to: 'qingdao',   commodities: ['WHEAT'],          volume: 30,  chokepoints: ['bosphorus','suez','malacca'] }
]

export const ROUTE_BY_ID = Object.fromEntries(ROUTES.map(r => [r.id, r]))

// Vessel type specifications. label is shown in the UI; cap is cargo capacity
// in the native unit for that commodity (bbl for CRUDE, mmBtu for NATGAS, etc).
export const VESSEL_TYPES = {
  VLCC:   { label: 'VLCC Supertanker',        speed: 14, cap: 2_000_000, commodities: ['CRUDE'] },
  AFRA:   { label: 'Aframax Tanker',          speed: 14, cap: 750_000,   commodities: ['CRUDE'] },
  PMAX:   { label: 'Panamax Bulk Carrier',    speed: 12, cap: 75_000,    commodities: ['WHEAT','COPPER'] },
  CAPE:   { label: 'Capesize Bulk Carrier',   speed: 11, cap: 180_000,   commodities: ['COPPER','WHEAT'] },
  LNG:    { label: 'LNG Carrier',             speed: 17, cap: 170_000,   commodities: ['NATGAS'] },
  CONT:   { label: 'Container Vessel',        speed: 18, cap: 50_000,    commodities: ['GOLD'] }
}

// Vessel name parts for procedural naming
export const NAME_PREFIXES = ['Oceanic','Gulf','Arctic','Pacific','Atlantic','Baltic','Horizon','Nordic','Delta','Orient','Sunrise','Meridian','Polaris','Andromeda','Liberty','Silver','Golden','Crystal','Imperial','Sterling']
export const NAME_SUFFIXES = ['Pioneer','Mariner','Harvest','Voyager','Spirit','Navigator','Majesty','Trader','Explorer','Venture','Phoenix','Serenity','Pride','Endurance','Legacy','Champion','Titan','Crown','Dawn','Summit']

// ID prefix by vessel type — human-friendly vessel IDs like VSL-001, LNG-014, CAPE-031
export const VESSEL_ID_PREFIX = {
  VLCC: 'VSL', AFRA: 'VSL', PMAX: 'BULK', CAPE: 'CAPE', LNG: 'LNG', CONT: 'CONT'
}
